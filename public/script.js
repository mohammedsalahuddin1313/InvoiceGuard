
const API_BASE = "/api/invoices";

const uploadForm = document.getElementById("uploadForm");
const invoiceFile = document.getElementById("invoiceFile");
const dropZone = document.getElementById("dropZone");
const processButton = document.getElementById("processButton");
const uploadMessage = document.getElementById("uploadMessage");

let selectedFile = null;

// Safe text rendering
const escapeHTML = (value) => {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[character];
  });
};

const formatMoney = (amount, currency = "$") => {
  if (amount === null || amount === undefined || amount === "") {
    return "—";
  }

  const number = Number(amount);

  if (!Number.isFinite(number)) {
    return "—";
  }

  return `${currency}${number.toFixed(2)}`;
};

const formatDate = (date) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
};

const formatDateTime = (date) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

const getStatusClass = (status) => {
  if (status === "Potential Duplicate") {
    return "status-duplicate";
  }

  if (status === "Looks Consistent") {
    return "status-consistent";
  }

  return "status-review";
};

const showMessage = (message, type = "") => {
  uploadMessage.textContent = message;
  uploadMessage.className = `message ${type}`;
};

// File selection
invoiceFile.addEventListener("change", () => {
  const file = invoiceFile.files[0];

  if (!file) return;

  if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) {
    selectedFile = null;
    invoiceFile.value = "";
    document.getElementById("fileTitle").textContent =
      "Choose an invoice PDF";
    document.getElementById("fileDescription").textContent =
      "Click here to browse your files";

    showMessage("Please select a valid PDF file.", "error");
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    selectedFile = null;
    invoiceFile.value = "";
    showMessage("File size must be less than 10 MB.", "error");
    return;
  }

  selectedFile = file;

  document.getElementById("fileTitle").textContent = file.name;
  document.getElementById("fileDescription").textContent =
    `${(file.size / 1024).toFixed(1)} KB · Ready to process`;

  showMessage("Invoice selected successfully.", "success");
});

// Drag and drop
dropZone.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropZone.classList.add("dragging");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragging");
});

dropZone.addEventListener("drop", (event) => {
  event.preventDefault();
  dropZone.classList.remove("dragging");

  const file = event.dataTransfer.files[0];

  if (!file) return;

  if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) {
    showMessage("Please drop a valid PDF file.", "error");
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    showMessage("File size must be less than 10 MB.", "error");
    return;
  }

  selectedFile = file;

  document.getElementById("fileTitle").textContent = file.name;
  document.getElementById("fileDescription").textContent =
    `${(file.size / 1024).toFixed(1)} KB · Ready to process`;

  showMessage("Invoice selected successfully.", "success");
});

// Upload invoice
uploadForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!selectedFile) {
    showMessage("Please select an invoice PDF first.", "error");
    return;
  }

  const formData = new FormData();
  formData.append("invoice", selectedFile);

  processButton.disabled = true;
  processButton.textContent = "Processing...";
  showMessage("Extracting and verifying invoice information...");

  try {
    const response = await fetch(`${API_BASE}/upload`, {
      method: "POST",
      body: formData
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Invoice processing failed.");
    }

    showMessage("Invoice processed and saved successfully.", "success");

    displayResult(result);

    await loadHistory();

    document.getElementById("resultSection").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    selectedFile = null;
    invoiceFile.value = "";

    document.getElementById("fileTitle").textContent =
      "Choose an invoice PDF";

    document.getElementById("fileDescription").textContent =
      "Click here to browse your files";

  } catch (error) {
    console.error("Upload error:", error);
    showMessage(error.message, "error");

  } finally {
    processButton.disabled = false;
    processButton.textContent = "Process Invoice";
  }
});

// Display invoice result
const displayResult = (result) => {
  const section = document.getElementById("resultSection");
  const invoice = result.invoice;
  const verification = result.verification;
  const duplicate = result.duplicate;

  section.classList.remove("hidden");

  const status = result.record?.status || verification.status;

  const statusElement = document.getElementById("resultStatus");

  statusElement.textContent = status;
  statusElement.className = `status-badge ${getStatusClass(status)}`;

  document.getElementById("resultSummary").textContent =
    verification.summary;

  const details = [
    ["Vendor", invoice.vendor],
    ["Invoice Number", invoice.invoiceNumber],
    ["Invoice Date", invoice.invoiceDate],
    ["Due Date", invoice.dueDate],
    ["Bill To", invoice.billTo],
    ["Ship To", invoice.shipTo],
    ["Subtotal", formatMoney(invoice.subtotal, invoice.currency)],
    ["Discount", formatMoney(invoice.discount, invoice.currency)],
    ["Shipping", formatMoney(invoice.shipping, invoice.currency)],
    ["Tax", formatMoney(invoice.tax, invoice.currency)],
    ["Total", formatMoney(invoice.total, invoice.currency)],
    ["Balance Due", formatMoney(invoice.balanceDue, invoice.currency)]
  ];

  document.getElementById("invoiceDetails").innerHTML =
    details.map(([label, value]) => `
      <div class="detail-card">
        <span>${escapeHTML(label)}</span>
        <strong>${escapeHTML(value || "—")}</strong>
      </div>
    `).join("");

  // Duplicate warning
  const duplicateNotice = document.getElementById("duplicateNotice");

  if (duplicate?.isDuplicate) {
    duplicateNotice.innerHTML = `
      <div class="duplicate-notice">
        <strong>⚠ Potential duplicate detected</strong>
        <p>${escapeHTML(duplicate.message)}</p>
        <p>Previous invoice ID: ${escapeHTML(
          duplicate.previousInvoice?.id
        )}</p>
      </div>
    `;
  } else {
    duplicateNotice.innerHTML = "";
  }

  // Line items
  const lineItems = Array.isArray(invoice.lineItems)
    ? invoice.lineItems
    : [];

  document.getElementById("lineItemsBody").innerHTML =
    lineItems.length
      ? lineItems.map((item) => `
          <tr>
            <td>${escapeHTML(item.description || "—")}</td>
            <td>${escapeHTML(item.quantity ?? "—")}</td>
            <td>${escapeHTML(formatMoney(item.unitPrice, invoice.currency))}</td>
            <td>${escapeHTML(formatMoney(item.amount, invoice.currency))}</td>
          </tr>
        `).join("")
      : `<tr><td colspan="4" class="empty-state">No line items extracted.</td></tr>`;

  // Verification checks
  const checks = Array.isArray(verification.checks)
    ? verification.checks
    : [];

  document.getElementById("verificationChecks").innerHTML =
    checks.map((check) => `
      <div class="check-item">
        <span class="check-icon ${check.passed ? "passed" : "failed"}">
          ${check.passed ? "✓" : "!"}
        </span>
        <div>
          <strong>${escapeHTML(
            check.name.replaceAll("_", " ")
          )}</strong>
          <p>${escapeHTML(check.message)}</p>
        </div>
      </div>
    `).join("");
};

// Load invoice history
const loadHistory = async () => {
  const historyBody = document.getElementById("historyBody");

  try {
    const response = await fetch(`${API_BASE}/history`);

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error("Could not retrieve invoice history.");
    }

    const invoices = result.invoices || [];

    // Dashboard counts
    document.getElementById("totalCount").textContent =
      invoices.length;

    document.getElementById("reviewCount").textContent =
      invoices.filter(invoice =>
        invoice.status === "Needs Review"
      ).length;

    document.getElementById("duplicateCount").textContent =
      invoices.filter(invoice =>
        invoice.status === "Potential Duplicate"
      ).length;

    document.getElementById("consistentCount").textContent =
      invoices.filter(invoice =>
        invoice.status === "Looks Consistent"
      ).length;

    // History table
    if (invoices.length === 0) {
      historyBody.innerHTML = `
        <tr>
          <td colspan="6" class="empty-state">
            No invoices have been uploaded yet.
          </td>
        </tr>
      `;
      return;
    }

    historyBody.innerHTML = invoices.map((invoice) => `
      <tr class="history-row">
        <td><strong>${escapeHTML(invoice.vendor)}</strong></td>
        <td>${escapeHTML(invoice.invoiceNumber)}</td>
        <td>${escapeHTML(formatDate(invoice.invoiceDate))}</td>
        <td>${escapeHTML(formatMoney(invoice.total, invoice.currency))}</td>
        <td>
          <span class="status-badge ${getStatusClass(invoice.status)}">
            ${escapeHTML(invoice.status)}
          </span>
        </td>
        <td>${escapeHTML(formatDateTime(invoice.createdAt))}</td>
      </tr>
    `).join("");

  } catch (error) {
    console.error("History error:", error);

    historyBody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-state">
          Unable to load invoice history. Please refresh.
        </td>
      </tr>
    `;
  }
};

// Navigation buttons
document.getElementById("topUploadButton").addEventListener("click", () => {
  document.getElementById("upload").scrollIntoView({
    behavior: "smooth"
  });
});

document.getElementById("refreshButton").addEventListener("click", () => {
  loadHistory();
});

// Initial dashboard load
loadHistory();
