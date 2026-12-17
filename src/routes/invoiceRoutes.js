
import express from "express";
import multer from "multer";
import path from "path";
import crypto from "crypto";
import fs from "fs";

import extractPdfText from "../services/documentService.js";
import extractInvoiceData from "../services/geminiService.js";
import verifyInvoice from "../services/verificationService.js";
import db from "../config/database.js";

const router = express.Router();

const uploadDirectory = path.resolve("uploads");

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

// Configure file storage
const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, uploadDirectory);
  },

  filename: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${crypto.randomUUID()}${extension}`);
  }
});

const allowedTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png"
];

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1
  },
  fileFilter: (req, file, callback) => {
    if (!allowedTypes.includes(file.mimetype)) {
      return callback(
        new Error("Only PDF, JPG and PNG files are supported")
      );
    }

    callback(null, true);
  }
});

// Normalize values for duplicate comparison
const normalize = (value) => {
  return String(value || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
};

// GET invoice history
router.get("/history", (req, res) => {
  try {
    const invoices = db.prepare(`
      SELECT
        id,
        vendor,
        invoice_number AS invoiceNumber,
        invoice_date AS invoiceDate,
        total,
        currency,
        status,
        file_name AS fileName,
        duplicate_of AS duplicateOf,
        created_at AS createdAt
      FROM invoices
      ORDER BY id DESC
      LIMIT 100
    `).all();

    return res.status(200).json({
      success: true,
      count: invoices.length,
      invoices
    });

  } catch (error) {
    console.error("Invoice history error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve invoice history."
    });
  }
});

// Upload and process invoice
router.post("/upload", upload.single("invoice"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Please upload an invoice."
    });
  }

  try {
    // PDF processing is currently supported
    if (req.file.mimetype !== "application/pdf") {
      return res.status(415).json({
        success: false,
        message: "Currently, only PDF invoice processing is supported."
      });
    }

    // Step 1: Extract PDF text
    const extractedData = await extractPdfText(req.file.path);

    if (!extractedData.text?.trim()) {
      return res.status(422).json({
        success: false,
        message: "No readable text found in the PDF."
      });
    }

    // Step 2: Extract invoice data using Gemini
    const invoiceData = await extractInvoiceData(extractedData.text);

    console.log(
      "Gemini extraction warnings:",
      invoiceData.extractionWarnings
    );
    
    // Step 3: Verify extracted information
    const verification = verifyInvoice(invoiceData);

    // Step 4: Prepare duplicate detection values
    const vendor = String(invoiceData.vendor || "").trim();
    const invoiceNumber = String(invoiceData.invoiceNumber || "").trim();

    const normalizedVendor = normalize(vendor);
    const normalizedInvoiceNumber = normalize(invoiceNumber);

    let previousInvoice = null;

    // Only compare when both identifying fields are available
    if (normalizedVendor && normalizedInvoiceNumber) {
      previousInvoice = db.prepare(`
        SELECT
          id,
          vendor,
          invoice_number AS invoiceNumber,
          invoice_date AS invoiceDate,
          total,
          created_at AS createdAt
        FROM invoices
        WHERE normalized_vendor = $vendor
          AND normalized_invoice_number = $invoiceNumber
        ORDER BY id ASC
        LIMIT 1
      `).get({
        $vendor: normalizedVendor,
        $invoiceNumber: normalizedInvoiceNumber
      }) || null;
    }

    const isDuplicate = Boolean(previousInvoice);

    const status = isDuplicate
      ? "Potential Duplicate"
      : verification.status;

    const createdAt = new Date().toISOString();

    // Step 5: Save invoice in SQLite
    const insertInvoice = db.prepare(`
      INSERT INTO invoices (
        vendor,
        invoice_number,
        normalized_vendor,
        normalized_invoice_number,
        invoice_date,
        total,
        currency,
        status,
        file_name,
        invoice_data,
        verification_data,
        duplicate_of,
        created_at
      )
      VALUES (
        $vendor,
        $invoiceNumber,
        $normalizedVendor,
        $normalizedInvoiceNumber,
        $invoiceDate,
        $total,
        $currency,
        $status,
        $fileName,
        $invoiceData,
        $verificationData,
        $duplicateOf,
        $createdAt
      )
    `);

    const result = insertInvoice.run({
  $vendor: vendor,
  $invoiceNumber: invoiceNumber,
  $normalizedVendor: normalizedVendor,
  $normalizedInvoiceNumber: normalizedInvoiceNumber,
  $invoiceDate: invoiceData.invoiceDate || null,
  $total: invoiceData.total ?? null,
  $currency: invoiceData.currency || null,
  $status: status,
  $fileName: req.file.originalname,
  $invoiceData: JSON.stringify(invoiceData),
  $verificationData: JSON.stringify(verification),
  $duplicateOf: previousInvoice?.id ?? null,
  $createdAt: createdAt
});

    const savedInvoiceId = Number(result.lastInsertRowid);

    // Step 6: Return complete processing result
    return res.status(200).json({
      success: true,
      message: "Invoice processed and saved successfully.",

      record: {
        id: savedInvoiceId,
        status,
        createdAt
      },

      file: {
        name: req.file.originalname,
        size: req.file.size,
        type: req.file.mimetype
      },

      extraction: {
        totalPages: extractedData.totalPages,
        hasText: true
      },

      invoice: invoiceData,

      verification,

      duplicate: {
        isDuplicate,
        message: isDuplicate
          ? "A previous invoice with the same vendor and invoice number was found. Human review is required."
          : "No matching invoice was found in the stored history.",
        previousInvoice
      }
    });

  } catch (error) {
    console.error("Invoice processing error:", error);

    return res.status(500).json({
      success: false,
      message: "Invoice processing failed. Please try again."
    });
  }
});

export default router;
