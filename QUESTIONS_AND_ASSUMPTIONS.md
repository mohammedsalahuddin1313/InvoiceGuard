# InvoiceGuard — Questions & Assumptions

## 1. Questions Considered

While interpreting the challenge, I considered the following questions:

| Question | Decision / Assumption |
|---|---|
| Which invoice formats should be supported? | The initial prototype supports PDF invoices. |
| Should scanned invoices be supported? | The current version focuses on PDFs containing readable text. OCR support is a future improvement. |
| Which languages should be supported? | English-language invoices are the initial focus. |
| Is there an existing supplier database? | No supplier database or external verification service was provided. |
| How should duplicate invoices be identified? | Use normalized vendor name and invoice number as the initial matching criteria. |
| Should AI approve or reject invoices? | No. AI extracts information, while deterministic checks identify inconsistencies. Final approval remains a human responsibility. |
| What should happen when information is missing or unclear? | Missing values and extraction warnings should be surfaced for human review rather than invented or silently accepted. |
| Should the application integrate with a payment system? | No payment integration is required for this prototype. |

## 2. Key Assumptions

Since the challenge did not specify every operational detail, the following assumptions guided implementation:

### Invoice Input
- Users upload PDF invoices through the web application.
- The initial implementation targets PDFs with extractable text.
- Invoice layouts may vary between suppliers.

### Data Extraction
- Google Gemini is used to extract structured invoice information.
- Only information supported by the invoice content should be extracted.
- Missing numerical values are represented as null.
- Missing text values are represented as empty strings.
- AI-generated values are treated as extracted information, not verified facts.

### Verification
- Arithmetic checks are performed independently of AI extraction.
- Missing information and calculation discrepancies require human attention.
- A one-cent discrepancy is still reported rather than silently corrected.
- A successful consistency check does not establish invoice authenticity.

### Duplicate Detection
- Vendor names and invoice numbers are normalized before comparison.
- Matching normalized vendor names and invoice numbers trigger a potential duplicate warning.
- Duplicate matches are treated as review indicators, not proof of fraud.
- Historical invoice records are retained for comparison.

### Human Responsibility
- InvoiceGuard assists clerks but does not authorize payments.
- Users must review extracted information and verification warnings.
- Uncertain or inconsistent results must be investigated before approval.

### Storage and Privacy
- SQLite is used to store invoice metadata, extracted information, and verification results.
- The database is deployed using persistent storage.
- Uploaded PDF files are currently stored separately and do not have persistent storage configured in the deployed prototype.
- API credentials are stored as environment variables and are not committed to the repository.

## 3. Important Engineering Decisions

### Why use AI for extraction?
Invoice layouts vary, making rigid text-position-based extraction unreliable across different suppliers. Gemini provides a flexible way to interpret invoice content and return structured information.

### Why separate extraction from verification?
AI extraction can be inconsistent or incorrect. Separating extraction from deterministic validation makes it possible to independently check calculations and missing information.

### Why not automatically approve invoices?
A mathematically consistent invoice may still be fraudulent, duplicated under a different identifier, or issued by an unverified supplier. Automated approval would create an unacceptable level of trust in incomplete information.

### Why use SQLite?
SQLite provides lightweight, persistent relational storage suitable for this prototype without requiring a separate database server.

## 4. Known Limitations

- Scanned and image-only invoices are not currently supported.
- Extraction quality depends on invoice readability and layout.
- Duplicate detection uses vendor name and invoice number only.
- Supplier identity is not independently verified.
- Historical invoice details cannot currently be reopened as a complete editable record.
- Uploaded PDF files are not persisted across application redeployments.
- Authentication and role-based access control are not implemented.

## 5. Conclusion

InvoiceGuard is designed as a decision-support tool for invoice processing.

Its primary objective is to reduce manual data entry and highlight inconsistencies while keeping financial approval decisions under human control.

The implementation prioritizes transparency, independent verification, and responsible use of AI over fully automated approval.