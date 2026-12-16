
const toCents = (value) => {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return null;
  }

  return Math.round((number + Number.EPSILON) * 100);
};

const formatMoney = (cents, currency = "$") => {
  if (cents === null || cents === undefined) {
    return "Unavailable";
  }

  return `${currency}${(cents / 100).toFixed(2)}`;
};

const verifyInvoice = (invoice) => {
  const checks = [];
  const warnings = [];

  const currency = invoice.currency || "";

  const addCheck = (
    name,
    passed,
    successMessage,
    failureMessage
  ) => {
    checks.push({
      name,
      passed,
      message: passed ? successMessage : failureMessage,
      severity: passed ? "info" : "warning"
    });

    if (!passed) {
      warnings.push(failureMessage);
    }
  };

  // 1. Check required invoice information
  const requiredFields = [
    {
      name: "required_vendor",
      label: "Vendor",
      value: invoice.vendor
    },
    {
      name: "required_invoice_number",
      label: "Invoice number",
      value: invoice.invoiceNumber
    },
    {
      name: "required_invoice_date",
      label: "Invoice date",
      value: invoice.invoiceDate
    },
    {
      name: "required_total_amount",
      label: "Total amount",
      value: invoice.total
    }
  ];

  for (const field of requiredFields) {
    const isPresent =
      field.value !== null &&
      field.value !== undefined &&
      field.value !== "";

    addCheck(
      field.name,
      isPresent,
      `${field.label} is available.`,
      `${field.label} is missing.`
    );
  }

  // 2. Verify line-item calculations
  let lineItemsTotal = 0;
  let allLineItemsValid = true;

  if (
    !Array.isArray(invoice.lineItems) ||
    invoice.lineItems.length === 0
  ) {
    allLineItemsValid = false;

    addCheck(
      "line_items_present",
      false,
      "Line items are available.",
      "No line items were extracted."
    );
  } else {
    for (const [index, item] of invoice.lineItems.entries()) {
      const quantity =
        item.quantity === null ||
        item.quantity === undefined ||
        item.quantity === ""
          ? null
          : Number(item.quantity);

      const unitPrice = toCents(item.unitPrice);
      const amount = toCents(item.amount);

      const valid =
        quantity !== null &&
        Number.isFinite(quantity) &&
        quantity > 0 &&
        unitPrice !== null &&
        amount !== null;

      if (!valid) {
        allLineItemsValid = false;

        addCheck(
          `line_item_${index + 1}`,
          false,
          `Line item ${index + 1} is valid.`,
          `Line item ${index + 1} has missing or invalid quantity or price.`
        );

        continue;
      }

      const expectedAmount = Math.round(quantity * unitPrice);

      lineItemsTotal += amount;

      const passed = expectedAmount === amount;

      if (!passed) {
        allLineItemsValid = false;
      }

      addCheck(
        `line_item_${index + 1}_calculation`,
        passed,
        `Line item ${index + 1} calculation is consistent.`,
        `Line item ${index + 1} mismatch: expected ${formatMoney(expectedAmount, currency)}, but invoice shows ${formatMoney(amount, currency)}.`
      );
    }
  }

  // 3. Verify subtotal against line-item amounts
  const subtotal = toCents(invoice.subtotal);

  if (subtotal === null) {
    addCheck(
      "subtotal_calculation",
      false,
      "Subtotal is available.",
      "Subtotal is missing or invalid."
    );
  } else if (allLineItemsValid && invoice.lineItems.length > 0) {
    addCheck(
      "subtotal_calculation",
      lineItemsTotal === subtotal,
      "Subtotal matches the sum of line items.",
      `Subtotal mismatch: line items total ${formatMoney(lineItemsTotal, currency)}, but subtotal shows ${formatMoney(subtotal, currency)}.`
    );
  }

  // 4. Verify discount
  const discount = toCents(invoice.discount);

  if (discount !== null && subtotal !== null) {
    const discountIsValid =
      discount >= 0 && discount <= subtotal;

    addCheck(
      "discount_validity",
      discountIsValid,
      "Discount amount is within the subtotal.",
      "Discount amount is invalid or exceeds the subtotal."
    );
  }

  // 5. Verify final total
  const shipping = toCents(invoice.shipping);
  const tax = toCents(invoice.tax);
  const total = toCents(invoice.total);

  const canCheckTotal =
    subtotal !== null &&
    discount !== null &&
    shipping !== null &&
    total !== null;

  if (canCheckTotal) {
    // Missing tax is temporarily treated as zero for arithmetic.
    // A separate check below ensures this assumption is visible.
    const expectedTotal =
      subtotal - discount + shipping + (tax ?? 0);

    addCheck(
      "total_calculation",
      expectedTotal === total,
      "Final total matches the extracted amounts.",
      `Total mismatch: expected ${formatMoney(expectedTotal, currency)}, but invoice shows ${formatMoney(total, currency)}.`
    );
  } else {
    addCheck(
      "total_calculation",
      false,
      "Final total calculation is consistent.",
      "Cannot verify the final total because one or more required amounts are missing."
    );
  }

  // 6. Flag missing tax information
  addCheck(
    "tax_information",
    tax !== null,
    "Tax information was extracted.",
    "Tax amount could not be extracted. The final total calculation may be incomplete."
  );

  // 7. Compare balance due with total
  const balanceDue = toCents(invoice.balanceDue);

  if (total !== null && balanceDue !== null) {
    addCheck(
      "balance_due",
      total === balanceDue,
      "Balance due matches the invoice total.",
      "Balance due differs from the invoice total. Payments or adjustments may need checking."
    );
  } else {
    addCheck(
      "balance_due",
      false,
      "Balance due matches the invoice total.",
      "Balance due or invoice total is missing, so this check could not be completed."
    );
  }

  // 8. Include AI extraction warnings
  if (Array.isArray(invoice.extractionWarnings)) {
    for (const warning of invoice.extractionWarnings) {
      if (warning) {
        warnings.push(`AI extraction warning: ${warning}`);
      }
    }
  }

  // 9. Determine review status
  const hasWarnings = warnings.length > 0;

  return {
    status: hasWarnings
      ? "Needs Review"
      : "Looks Consistent",

    approvalEligible: false,

    humanReviewRequired: true,

    summary: hasWarnings
      ? "Potential issues were found. A clerk must review this invoice before any payment decision."
      : "No issues were detected by the automated checks. Human review is still required.",

    checks,

    warnings
  };
};

export default verifyInvoice;
