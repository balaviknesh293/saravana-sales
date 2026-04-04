const { google } = require("googleapis");
const fs = require("fs");

const TABLES = {
  users: {
    sheet: "users",
    headers: ["id", "username", "passwordHash", "role", "createdAt"],
    parse(row) {
      return {
        id: Number(row.id || 0),
        username: row.username || "",
        passwordHash: row.passwordHash || "",
        role: row.role || "",
        createdAt: row.createdAt || ""
      };
    }
  },
  customers: {
    sheet: "customers",
    headers: ["id", "customerCode", "name", "address", "createdAt"],
    parse(row) {
      return {
        id: Number(row.id || 0),
        customerCode: row.customerCode || "",
        name: row.name || "",
        address: row.address || "",
        createdAt: row.createdAt || ""
      };
    }
  },
  vehicles: {
    sheet: "vehicles",
    headers: ["id", "vehicleNumber", "customerId", "createdAt"],
    parse(row) {
      return {
        id: Number(row.id || 0),
        vehicleNumber: row.vehicleNumber || "",
        customerId: Number(row.customerId || 0),
        createdAt: row.createdAt || ""
      };
    }
  },
  sales: {
    sheet: "sales",
    headers: ["id", "date", "slipNo", "customerId", "vehicleId", "material", "quantity", "ratePerUnit", "amount", "gstAmount", "totalAmount", "createdBy", "createdAt"],
    parse(row) {
      return {
        id: Number(row.id || 0),
        date: row.date || "",
        slipNo: row.slipNo || "",
        customerId: Number(row.customerId || 0),
        vehicleId: Number(row.vehicleId || 0),
        material: row.material || "",
        quantity: Number(row.quantity || 0),
        ratePerUnit: Number(row.ratePerUnit || 0),
        amount: Number(row.amount || 0),
        gstAmount: Number(row.gstAmount || 0),
        totalAmount: Number(row.totalAmount || 0),
        createdBy: Number(row.createdBy || 0),
        createdAt: row.createdAt || ""
      };
    }
  },
  balanceEntries: {
    sheet: "balance_entries",
    headers: ["id", "customerId", "entryDate", "entryType", "amount", "note", "createdBy", "createdAt"],
    parse(row) {
      return {
        id: Number(row.id || 0),
        customerId: Number(row.customerId || 0),
        entryDate: row.entryDate || "",
        entryType: row.entryType || "",
        amount: Number(row.amount || 0),
        note: row.note || "",
        createdBy: Number(row.createdBy || 0),
        createdAt: row.createdAt || ""
      };
    }
  }
};

function getGoogleCredentials() {
  if (process.env.GOOGLE_SERVICE_ACCOUNT_FILE) {
    const raw = fs.readFileSync(process.env.GOOGLE_SERVICE_ACCOUNT_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return {
      client_email: parsed.client_email,
      private_key: parsed.private_key
    };
  }

  if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    const parsed = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
    return {
      client_email: parsed.client_email,
      private_key: parsed.private_key
    };
  }

  if (process.env.GOOGLE_CLIENT_EMAIL && process.env.GOOGLE_PRIVATE_KEY) {
    return {
      client_email: process.env.GOOGLE_CLIENT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n")
    };
  }

  throw new Error("Google credentials missing. Set GOOGLE_SERVICE_ACCOUNT_JSON or GOOGLE_CLIENT_EMAIL + GOOGLE_PRIVATE_KEY.");
}

class SheetsStore {
  constructor() {
    this.spreadsheetId = process.env.GOOGLE_SHEET_ID || "";
    if (!this.spreadsheetId) {
      throw new Error("GOOGLE_SHEET_ID is required.");
    }

    const credentials = getGoogleCredentials();
    this.auth = new google.auth.JWT({
      email: credentials.client_email,
      key: credentials.private_key,
      scopes: ["https://www.googleapis.com/auth/spreadsheets"]
    });
    this.sheets = google.sheets({ version: "v4", auth: this.auth });
  }

  async init() {
    await this.ensureTables();
  }

  async ensureTables() {
    const meta = await this.sheets.spreadsheets.get({ spreadsheetId: this.spreadsheetId });
    const existing = new Set((meta.data.sheets || []).map((s) => s.properties.title));

    for (const table of Object.values(TABLES)) {
      if (!existing.has(table.sheet)) {
        await this.sheets.spreadsheets.batchUpdate({
          spreadsheetId: this.spreadsheetId,
          requestBody: { requests: [{ addSheet: { properties: { title: table.sheet } } }] }
        });
      }
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `${table.sheet}!A1`,
        valueInputOption: "RAW",
        requestBody: { values: [table.headers] }
      });
    }
  }

  async getTable(name) {
    const table = TABLES[name];
    if (!table) throw new Error(`Unknown table ${name}`);
    const resp = await this.sheets.spreadsheets.values.get({
      spreadsheetId: this.spreadsheetId,
      range: `${table.sheet}!A2:Z`
    });
    const values = resp.data.values || [];
    return values
      .map((row) => {
        const mapped = {};
        table.headers.forEach((h, idx) => {
          mapped[h] = row[idx] || "";
        });
        return table.parse(mapped);
      })
      .filter((row) => row.id > 0);
  }

  async setTable(name, rows) {
    const table = TABLES[name];
    if (!table) throw new Error(`Unknown table ${name}`);
    await this.sheets.spreadsheets.values.clear({
      spreadsheetId: this.spreadsheetId,
      range: `${table.sheet}!A2:Z`
    });
    if (!rows.length) return;
    const values = rows.map((row) => table.headers.map((h) => (row[h] ?? "").toString()));
    await this.sheets.spreadsheets.values.update({
      spreadsheetId: this.spreadsheetId,
      range: `${table.sheet}!A2`,
      valueInputOption: "RAW",
      requestBody: { values }
    });
  }

  nextId(rows) {
    return rows.reduce((max, row) => Math.max(max, Number(row.id || 0)), 0) + 1;
  }
}

module.exports = SheetsStore;
