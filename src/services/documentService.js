
import fs from "fs/promises";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

const extractPdfText = async (filePath) => {
  try {
    console.log("Reading PDF:", filePath);

    const fileBuffer = await fs.readFile(filePath);

    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(fileBuffer),
      useSystemFonts: true
    });

    const pdfDocument = await loadingTask.promise;

    let extractedText = "";

    for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber++) {
      const page = await pdfDocument.getPage(pageNumber);
      const textContent = await page.getTextContent();

      const pageText = textContent.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");

      extractedText += pageText + "\n";
    }

    console.log("PDF extraction completed successfully");

    return {
      success: true,
      text: extractedText.trim(),
      totalPages: pdfDocument.numPages
    };

  } catch (error) {
    console.error("PDF.js extraction error:", error);
    throw error;
  }
};

export default extractPdfText;
