
import fs from "fs";
import path from "path";
import { DatabaseSync } from "node:sqlite";

const dataDirectory = path.resolve("data");

if (!fs.existsSync(dataDirectory)) {
  fs.mkdirSync(dataDirectory, { recursive: true });
}

const databasePath = path.join(dataDirectory, "invoiceguard.db");

const db = new DatabaseSync(databasePath);

db.exec(`
  CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vendor TEXT NOT NULL,
    invoice_number TEXT NOT NULL,
    normalized_vendor TEXT NOT NULL,
    normalized_invoice_number TEXT NOT NULL,
    invoice_date TEXT,
    total REAL,
    currency TEXT,
    status TEXT NOT NULL,
    file_name TEXT,
    invoice_data TEXT NOT NULL,
    verification_data TEXT NOT NULL,
    duplicate_of INTEGER,
    created_at TEXT NOT NULL,
    FOREIGN KEY (duplicate_of) REFERENCES invoices(id)
  );

  CREATE INDEX IF NOT EXISTS idx_invoice_duplicate
  ON invoices(normalized_vendor, normalized_invoice_number);
`);

console.log("SQLite database connected:", databasePath);

export default db;
