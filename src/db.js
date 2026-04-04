const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");
const bcrypt = require("bcryptjs");

const DATA_DIR = path.join(process.cwd(), "local-data");
const DB_PATH = path.join(DATA_DIR, "app.db");

function openDatabase() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    return new Database(DB_PATH);
  } catch (error) {
    console.warn("Falling back to in-memory DB due file open issue:", error.message);
    return new Database(":memory:");
  }
}

function initSchema(targetDb) {
  targetDb.pragma("foreign_keys = ON");
  targetDb.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin', 'staff')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_code TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS vehicles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vehicle_number TEXT NOT NULL UNIQUE COLLATE NOCASE,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sales (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sale_date TEXT NOT NULL,
  slip_no TEXT NOT NULL UNIQUE COLLATE NOCASE,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
  material TEXT NOT NULL,
  quantity REAL NOT NULL CHECK(quantity >= 0),
  amount REAL NOT NULL CHECK(amount >= 0),
  gst_amount REAL NOT NULL DEFAULT 0 CHECK(gst_amount >= 0),
  amount_with_gst REAL NOT NULL CHECK(amount_with_gst >= 0),
  created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS customer_balance_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  entry_date TEXT NOT NULL,
  entry_type TEXT NOT NULL CHECK(entry_type IN ('add', 'subtract')),
  amount REAL NOT NULL CHECK(amount >= 0),
  note TEXT,
  created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

  const salesColumns = targetDb.prepare("PRAGMA table_info(sales)").all();
  const hasGstAmount = salesColumns.some((col) => col.name === "gst_amount");
  if (!hasGstAmount) {
    targetDb.exec("ALTER TABLE sales ADD COLUMN gst_amount REAL NOT NULL DEFAULT 0");
    targetDb.exec("UPDATE sales SET gst_amount = CASE WHEN amount_with_gst >= amount THEN amount_with_gst - amount ELSE 0 END");
  }
}

let db = openDatabase();
try {
  initSchema(db);
} catch (error) {
  console.warn("Falling back to in-memory DB due schema init issue:", error.message);
  try {
    db.close();
  } catch (_error) {
    // Ignore close errors when DB handle is not usable.
  }
  db = new Database(":memory:");
  initSchema(db);
}

const adminUser = db.prepare("SELECT id FROM users WHERE username = ?").get("admin");
if (!adminUser) {
  const defaultPassword = process.env.ADMIN_PASSWORD || "admin123";
  const hash = bcrypt.hashSync(defaultPassword, 10);
  db.prepare("INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)").run("admin", hash, "admin");
}

module.exports = db;
