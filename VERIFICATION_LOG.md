# InvoiceGuard — Verification Log

## Purpose

This document records the test invoices used to evaluate InvoiceGuard's extraction, validation, duplicate detection, and human-review workflow.

All tests should use synthetic invoices. Extraction results are checked against the original invoice documents rather than assumed to be correct.

## Test Environment

- Application: InvoiceGuard
- Backend: Node.js and Express
- Database: SQLite
- AI extraction: Google Gemini
- Document extraction: PDF.js
- Deployment: Railway

## Test Results

### Test 1 — Standard Digital PDF Invoice

**Test input:** SuperStore invoice #4820  
**Document:** `invoice_Aaron Hawkins_4820.pdf`  
**Document type:** Text-based PDF  
**Result:** Processed successfully

**Observed extraction:**
- Vendor: SuperStore
- Invoice number: 4820
- Invoice date: 2012-12-08
- Subtotal: $3,122.43
- Discount: $624.49
- Shipping: $226.63
- Tax: Not extracted
- Total: $2,724.57

**Verification findings:**
- The invoice was successfully processed.
- Tax information was missing.
- The line-item calculation contained a $0.01 discrepancy.
- InvoiceGuard flagged the invoice for human review.

**Outcome:** Needs Review

**Manual verification:** Compared extracted values and arithmetic against the invoice's printed information.

### Test 2 — Duplicate Invoice Upload

**Test input:** Re-upload of SuperStore invoice #4820.

**Expected behaviour:** Detect an existing invoice with the same normalized vendor and invoice number.

**Observed result:**
- Duplicate detected.
- Second record linked to the original record.
- Status changed to Potential Duplicate.

**Outcome:** Duplicate detection successful.

**Manual verification:** Checked the invoice history and duplicate reference.

### Test 3 — Repeated AI Extraction Consistency

**Test input:** Same SuperStore invoice uploaded again.

**Observed result:**
- Gemini returned different line-item extraction values on the repeated upload.
- Some numerical line-item fields were returned as null.
- Gemini included an extraction warning about the complex line-item structure.

**Outcome:** Demonstrated that AI extraction can vary between attempts.

**Manual verification:** Compared both extraction results with the original PDF.

**Engineering observation:** AI-generated data must not be treated as authoritative. Missing or uncertain fields must trigger human review.

### Test 4 — Invoice History Persistence

**Test input:** Retrieve previously processed invoices through the history endpoint.

**Expected behaviour:** Return stored invoice records.

**Observed result:**
- History endpoint returned two invoice records.
- Extracted invoice data and verification information were stored in SQLite.

**Outcome:** History retrieval successful.

**Manual verification:** Checked the API response and stored records.

### Test 5 — Missing Invoice Number (Synthetic Invoice)

**Test input:** Synthetic SUPERSTORE SUPPLIES invoice  
**Invoice date:** 15 December 2026  
**Invoice number:** Intentionally left blank  
**Total:** INR 4,600.00

**Expected behaviour:** InvoiceGuard should identify the missing invoice number and require human review.

**Observed extraction:**
- Vendor: SUPERSTORE SUPPLIES
- Invoice number: Missing
- Invoice date: 2026-12-15
- Subtotal: INR 4,600.00
- Discount: INR 100.00
- Shipping: INR 100.00
- Tax: INR 0.00
- Total: INR 4,600.00

**Verification findings:**
- Required vendor check passed.
- Required invoice number check correctly flagged the missing value.
- Required invoice date and total checks passed.
- All three line-item calculations passed.
- Subtotal, discount and total calculations passed.
- Tax information was extracted.
- Balance due could not be verified because the value was missing.

**Outcome:** Needs Review

**Manual verification:** Compared the extracted fields and verification checks against the synthetic PDF.

**Conclusion:** InvoiceGuard correctly identified the missing invoice number and prevented the invoice from being treated as ready for approval.

### Test 6 — Incorrect Invoice Total (Synthetic Invoice)

**Test input:** SUPERSTORE SUPPLIES invoice  
**Invoice number:** SYN-2026-002  
**Invoice date:** 16 December 2026  
**Document type:** Digital PDF

**Expected behaviour:** Detect that the printed invoice total does not match the calculated total.

**Observed extraction:**
- Vendor: SUPERSTORE SUPPLIES
- Invoice number: SYN-2026-002
- Subtotal: INR 4,600.00
- Discount: INR 100.00
- Shipping: INR 100.00
- Tax: INR 0.00
- Printed total: INR 5,000.00
- Balance due: INR 5,000.00

**Expected total:** INR 4,600.00

**Detected discrepancy:** INR 400.00

**Verification findings:**
- All three line-item calculations passed.
- Subtotal calculation passed.
- Discount validation passed.
- Total calculation correctly flagged a mismatch.
- Balance due matched the printed invoice total.

**Outcome:** Needs Review

**Manual verification:** Independently recalculated the total using the printed subtotal, discount, shipping and tax values, then compared it with the invoice.

**Conclusion:** InvoiceGuard correctly detected the deliberately incorrect printed total and required human review.

### Test 7 — Clean Synthetic Invoice

**Test input:** SUPERSTORE SUPPLIES invoice  
**Invoice number:** SYN-2026-004  
**Invoice date:** 17 December 2026  
**Document type:** Digital PDF

**Expected behaviour:** Extract all required fields and pass automated arithmetic and consistency checks.

**Observed extraction:**
- Vendor: SUPERSTORE SUPPLIES
- Invoice number: SYN-2026-004
- Subtotal: INR 4,600.00
- Discount: INR 100.00
- Shipping: INR 100.00
- Tax: INR 0.00
- Total: INR 4,600.00
- Balance due: INR 4,600.00

**Verification findings:**
- All required field checks passed.
- All three line-item calculations passed.
- Subtotal calculation passed.
- Discount validation passed.
- Total calculation passed.
- Tax information was extracted.
- Balance due matched the invoice total.
- No duplicate was detected.

**Outcome:** Looks Consistent

**Manual verification:** Compared the extracted values against the synthetic PDF and independently recalculated the invoice total.

**Conclusion:** InvoiceGuard correctly identified a mathematically consistent invoice and assigned Looks Consistent. Human review is still required before any payment decision.

---

## Overall Findings

The tests demonstrate that InvoiceGuard can process digital PDF invoices, extract structured information, identify arithmetic discrepancies, detect duplicate invoice numbers, and retrieve previously stored records.

The repeated extraction test also demonstrated an important limitation: AI extraction may produce inconsistent results for the same document.

InvoiceGuard therefore uses deterministic validation alongside AI extraction and does not automatically approve invoices for payment.

## Known Testing Limitations

- Scanned PDFs without an embedded text layer are not currently supported by the PDF text extraction workflow.
- Extraction quality depends on document structure and Gemini's interpretation.
- Duplicate detection currently relies primarily on normalized vendor name and invoice number.
- The current prototype does not verify supplier identity or invoice authenticity.
- All invoices require human review before any payment decision.

