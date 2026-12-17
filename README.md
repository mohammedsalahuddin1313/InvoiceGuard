# InvoiceGuard: The Invoice That Almost Got Paid — Mohammed Salahuddin

## The problem, in my words

Accounts teams process hundreds of supplier invoices, often manually entering information from PDFs. This creates opportunities for data-entry mistakes, incorrect calculations, and duplicate payments.

InvoiceGuard aims to reduce this manual effort by extracting invoice information automatically and independently checking it for inconsistencies before a human makes an approval decision.

## Questions I asked (and the answers), and questions I'd still ask

**Questions considered:**

- Which invoice formats should be supported?
- Should duplicate invoices be detected?
- Can AI independently approve invoices?
- What should happen when extracted information is incomplete?

**Answers and decisions:**

- The prototype supports digital PDF invoices.
- Duplicate detection uses normalized vendor names and invoice numbers.
- AI extraction does not authorize payment.
- Missing or uncertain information requires human review.

**Questions I'd still ask:**

- Are scanned PDFs and image formats required?
- Are there multiple currencies and invoice languages?
- Is an existing supplier database available?
- What duplicate-detection rules does the council currently follow?

## Assumptions I made

- The initial version processes English-language digital PDF invoices.
- Gemini is used for extracting structured invoice information.
- The application uses uploaded invoice history for duplicate detection.
- Missing fields and arithmetic inconsistencies should trigger manual review.
- The prototype does not connect to a payment or accounting system.
- Invoice authenticity cannot be guaranteed through extraction and arithmetic checks alone.

## What I built and how to run it

InvoiceGuard is a web application with:

- PDF invoice upload and text extraction.
- Gemini-powered structured invoice extraction.
- Editable invoice information.
- Line-item arithmetic and total validation.
- Missing information and inconsistency detection.
- Potential duplicate invoice detection.
- Invoice history and dashboard statistics.
- Three result categories: Looks Consistent, Needs Review, and Potential Duplicate.

**Technology stack:**

- Frontend: HTML, CSS, JavaScript
- Backend: Node.js and Express.js
- AI: Google Gemini API
- PDF processing: PDF.js
- Database: SQLite
- Deployment: Railway

**Run locally:**

1. Clone the repository.
2. Run `npm install`.
3. Create a `.env` file containing:

   `PORT=5000`

   `GEMINI_API_KEY=your_api_key`

4. Run `npm run dev`.
5. Open `http://localhost:5000`.

Never commit API keys or confidential invoice documents.

## How I checked it works

I tested the application