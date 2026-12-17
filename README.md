# InvoiceGuard
### AI-Powered Invoice Extraction and Verification

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Railway-success)](https://invoiceguard-production-88f0723f.up.railway.app/)
[![Node.js](https://img.shields.io/badge/Node.js-26-green)](https://nodejs.org/)
[![AI](https://img.shields.io/badge/AI-Google%20Gemini-blue)](https://ai.google.dev/)
[![Database](https://img.shields.io/badge/Database-SQLite-lightgrey)](https://www.sqlite.org/)

**Live Application:** https://invoiceguard-production-88f0723f.up.railway.app/  
**GitHub Repository:** https://github.com/mohammedsalahuddin1313/InvoiceGuard

---

## 1. The Problem

Processing supplier invoices manually is time-consuming and prone to human error. When an organization receives hundreds of invoices, manually entering vendor details, invoice numbers, dates, line items, and totals increases the risk of incorrect entries and duplicate payments.

InvoiceGuard addresses this problem by extracting invoice information using AI and checking the extracted data for inconsistencies before a clerk makes an approval decision.

The goal is not to automate payment approval. It is to help people identify information that appears consistent and invoices that require further investigation.

## 2. What InvoiceGuard Does

InvoiceGuard is a web-based invoice extraction and verification application.

### Key Features

- **PDF Upload:** Upload supplier invoices through the dashboard.
- **AI-Powered Extraction:** Uses Google Gemini to extract structured invoice information.
- **Structured Invoice Details:** Extracts vendor, invoice number, invoice date, due date, currency, subtotal, discount, shipping, tax, total, balance due, and line items.
- **Arithmetic Verification:** Checks line-item calculations and invoice total calculations.
- **Missing Information Detection:** Identifies important fields that are missing or unavailable.
- **Duplicate Detection:** Checks previously stored invoices using normalized vendor names and invoice numbers.
- **Invoice History:** Stores extracted invoice records and verification results in SQLite.
- **Review Statuses:** Highlights invoices that require human attention.

### Review Statuses

| Status | Meaning |
|---|---|
| Looks Consistent | Available checks did not identify an inconsistency. This does not establish authenticity or payment safety. |
| Needs Review | Missing information, extraction warnings, or verification issues require human attention. |
| Potential Duplicate | A previously stored invoice has the same normalized vendor name and invoice number. |

## 3. How It Works

1. A clerk uploads a PDF invoice.
2. The backend extracts readable text from the PDF.
3. The extracted text is sent to Google Gemini.
4. Gemini returns structured invoice information in JSON format.
5. The verification engine checks arithmetic, missing fields, and other consistency rules.
6. The application checks invoice history for potential duplicates.
7. The invoice data and verification results are stored in SQLite.
8. The dashboard displays the extracted information, verification results, and invoice history.

### Architecture

**Frontend:** HTML, CSS, JavaScript  
**Backend:** Node.js and Express.js  
**AI Extraction:** Google Gemini API  
**PDF Processing:** PDF.js (`pdfjs-dist`)  
**Database:** SQLite using Node.js built-in SQLite support  
**Deployment:** Railway

## 4. Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Dashboard structure |
| CSS3 | Styling and responsive layout |
| JavaScript | Frontend interactions |
| Node.js | Backend runtime |
| Express.js | REST API and server |
| Google Gemini | Invoice information extraction |
| PDF.js | PDF text extraction |
| SQLite | Invoice and verification history |
| Multer | Handling PDF uploads |
| Railway | Application hosting |

## 5. Project Structure

```text
InvoiceGuard/
│
├── public/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── src/
│   ├── app.js
│   │
│   ├── config/
│   │   └── database.js
│   │
│   ├── routes/
│   │   └── invoiceRoutes.js
│   │
│   ├── services/
│   │   ├── documentService.js
│   │   ├── geminiService.js
│   │   └── verificationService.js
│   │
│   └── types/
│       └── pdf-parse.d.ts
│
├── .gitignore
├── package.json
└── package-lock.json
```

## 6. Getting Started

### Prerequisites

- Node.js (a recent version with built-in SQLite support)
- npm
- Google Gemini API key

### Installation

Clone the repository:

```bash
git clone https://github.com/mohammedsalahuddin1313/InvoiceGuard.git
```

Navigate to the project directory:

```bash
cd InvoiceGuard
```

Install dependencies:

```bash
npm install
```

### Environment Variables

Create a `.env` file in the project root:

```env
PORT=5000
GEMINI_API_KEY=your_gemini_api_key
```

Replace `your_gemini_api_key` with your own Gemini API key.

**Important:** Never commit `.env` or expose your API key publicly.

### Run Locally

Start the development server:

```bash
npm run dev
```

For production mode:

```bash
npm start
```

Open:

```text
http://localhost:5000
```

## 7. API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Checks whether the API is running |
| POST | `/api/invoices/upload` | Uploads and processes an invoice |
| GET | `/api/invoices/history` | Retrieves stored invoice history |

## 8. Verification and Responsible AI

InvoiceGuard separates AI extraction from deterministic verification.

Gemini is responsible for interpreting invoice text and extracting structured information. The verification service independently checks the extracted values.

Examples of checks include:

- Whether required invoice information is available.
- Whether quantity multiplied by unit price matches the line-item amount.
- Whether line-item amounts agree with the subtotal when sufficient data is available.
- Whether subtotal, discount, shipping, and tax reconcile with the printed total.
- Whether balance due matches the total.
- Whether the invoice matches a previously stored vendor and invoice number.

Missing values are not silently treated as verified information. Uncertain extraction results are surfaced for human review.

**Important:** An invoice marked "Looks Consistent" is not guaranteed to be genuine, fraud-free, or safe to pay. Final approval must remain with a human reviewer.

## 9. Testing and Verification

Testing was performed using sample PDF invoices during development and through the deployed application.

Verified scenarios include:

- Successful PDF upload and processing.
- Extraction of invoice information using Gemini.
- Detection of a line-item arithmetic discrepancy.
- Identification of missing tax information.
- Detection of a repeated invoice using vendor name and invoice number.
- Storage and retrieval of invoice history.

A separate verification log should document at least five test invoices, including the input scenario, extracted results, verification outcome, errors observed, and how the result was checked.

## 10. Assumptions and Current Limitations

- The current application processes PDFs containing readable text.
- Scanned or image-only invoices requiring OCR are not currently supported.
- Extraction quality depends on the clarity and structure of the invoice.
- Gemini may return different extraction results for the same invoice, so extracted values require verification.
- Duplicate detection currently relies on normalized vendor name and invoice number; it does not establish whether two invoices are fraudulent.
- Vendor identity is not independently verified against an external supplier database.
- The prototype does not integrate with a payment or accounting system.
- Uploaded PDF files are stored separately from the persistent SQLite database. On Railway, the database uses persistent storage, but uploaded files are not currently mounted to persistent storage.

## 11. AI Tool Usage

Google Gemini is used within the application for invoice data extraction.

AI-assisted development was also used during implementation and debugging. The developer reviewed, tested, and integrated the generated suggestions and remains responsible for the submitted code.

Development conversations and relevant AI-use transcripts are provided separately as part of the challenge submission.

## 12. Future Improvements

- OCR support for scanned invoices and images.
- Editable extracted invoice fields for clerical corrections.
- More advanced duplicate detection using invoice amounts, dates, and supplier identifiers.
- Improved extraction reliability for complex invoice tables.
- Reopening complete historical invoice details.
- Stronger authentication, access control, and audit trails.
- Persistent storage and retention controls for uploaded invoice documents.
- Export of verified invoice information.

## 13. Deployment

InvoiceGuard is deployed on Railway.

**Live Demo:** https://invoiceguard-production-88f0723f.up.railway.app/

The Gemini API key is configured as a Railway environment variable. SQLite data is stored using a persistent Railway volume.

---

**Built as a practical invoice extraction and verification prototype for the SmartDocs Associate Developer — Early Careers challenge.**
