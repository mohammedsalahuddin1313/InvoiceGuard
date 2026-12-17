
import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is missing from .env");
}

const ai = new GoogleGenAI({ apiKey });

const nullableNumber = {
  anyOf: [
    { type: "number" },
    { type: "null" }
  ]
};

const invoiceSchema = {
  type: "object",
  properties: {
    vendor: { type: "string" },
    invoiceNumber: { type: "string" },
    invoiceDate: { type: "string" },
    dueDate: { type: "string" },
    billTo: { type: "string" },
    shipTo: { type: "string" },
    currency: { type: "string" },
    subtotal: nullableNumber,
    discount: nullableNumber,
    shipping: nullableNumber,
    tax: nullableNumber,
    total: nullableNumber,
    balanceDue: nullableNumber,

    lineItems: {
      type: "array",
      items: {
        type: "object",
        properties: {
          description: { type: "string" },
          quantity: nullableNumber,
          unitPrice: nullableNumber,
          amount: nullableNumber
        },
        required: [
          "description",
          "quantity",
          "unitPrice",
          "amount"
        ],
        additionalProperties: false
      }
    },

    notes: { type: "string" },
    terms: { type: "string" },
    orderId: { type: "string" },

    extractionWarnings: {
      type: "array",
      items: { type: "string" }
    }
  },

  required: [
    "vendor",
    "invoiceNumber",
    "invoiceDate",
    "dueDate",
    "billTo",
    "shipTo",
    "currency",
    "subtotal",
    "discount",
    "shipping",
    "tax",
    "total",
    "balanceDue",
    "lineItems",
    "notes",
    "terms",
    "orderId",
    "extractionWarnings"
  ],

  additionalProperties: false
};

const extractInvoiceData = async (invoiceText) => {
  if (!invoiceText?.trim()) {
    throw new Error("Invoice text is empty");
  }

  const maxAttempts = 3;
  let response;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(
        `Gemini extraction attempt ${attempt}/${maxAttempts}`
      );

      response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",

        contents: `
You are an invoice data extraction assistant.

Extract information from the invoice text.

Rules:

1. Extract only information explicitly available in the invoice.
2. Never invent missing information.
3. Use empty strings for missing text fields.
4. Use null for missing numerical fields.
5. Convert unambiguous dates to YYYY-MM-DD.
6. Extract monetary values as numbers.
7. Preserve printed amounts exactly. Never modify printed values.
8. Never recalculate or silently correct invoice amounts.
9. Report only genuine extraction uncertainties, illegible text, missing information, or contradictions in extractionWarnings.
10. Do not report arithmetic discrepancies as extraction warnings. Arithmetic validation is performed separately by the application.
11. Do not describe correct or matching values as inconsistencies.
12. Never decide whether an invoice is genuine or safe to pay.


INVOICE TEXT:
${invoiceText}
        `,

        config: {
          responseMimeType: "application/json",
          responseJsonSchema: invoiceSchema,
          temperature: 0.1
        }
      });

      break;

    } catch (error) {
      console.error("Gemini API error:", error.message);

      const retryable = [429, 500, 502, 503, 504].includes(
        error.status
      );

      if (!retryable || attempt === maxAttempts) {
        throw error;
      }

      const delay = attempt * 2000;

      console.log(`Retrying in ${delay / 1000} seconds...`);

      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  if (!response?.text) {
    throw new Error("Gemini returned an empty response");
  }

  try {
    const invoiceData = JSON.parse(response.text);

    console.log("Gemini invoice extraction successful");

    return invoiceData;

  } catch (error) {
    console.error("Invalid Gemini JSON:", error);

    throw new Error("Gemini returned invalid JSON");
  }
};

export default extractInvoiceData;
