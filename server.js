const fs = require("fs");
const path = require("path");
const express = require("express");
const session = require("express-session");
const SQLiteStoreFactory = require("connect-sqlite3");
const bcrypt = require("bcryptjs");
const SheetsStore = require("./src/sheetsStore");

const PRODUCTS = ["1/4 Jalli", "1/2 Jalli", "3/4 Jalli", "1 1/2 Jalli", "M Sand", "P Sand", "Dust", "Cool Dust", "Boulder", "Soling"];
const SQLiteStore = SQLiteStoreFactory(session);
const app = express();
const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.join(process.cwd(), "local-data");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const store = new SheetsStore();

app.use(express.json());
const sessionOptions = {
  secret: process.env.SESSION_SECRET || "change-me-before-production",
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 60 * 8
  }
};

if (process.env.USE_SQLITE_SESSION === "1") {
  try {
    sessionOptions.store = new SQLiteStore({
      db: "sessions.db",
      dir: DATA_DIR
    });
  } catch (_error) {
    // fallback to memory store
  }
}

app.use(session(sessionOptions));

function nowIso() {
  return new Date().toISOString();
}

function toPublicUser(user) {
  return { id: user.id, username: user.username, role: user.role, createdAt: user.createdAt };
}

function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (req.session.user?.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function byId(arr) {
  return new Map(arr.map((x) => [x.id, x]));
}

function customerBalance(customerId, entries) {
  return entries
    .filter((e) => e.customerId === customerId)
    .reduce((sum, e) => sum + (e.entryType === "add" ? Number(e.amount || 0) : -Number(e.amount || 0)), 0);
}

async function ensureAdminUser() {
  const users = await store.getTable("users");
  const admin = users.find((u) => u.username.toLowerCase() === "admin");
  if (admin) return;
  const password = process.env.ADMIN_PASSWORD || "admin123";
  const passwordHash = bcrypt.hashSync(password, 10);
  users.push({ id: store.nextId(users), username: "admin", passwordHash, role: "admin", createdAt: nowIso() });
  await store.setTable("users", users);
}

app.post("/api/auth/login", asyncHandler(async (req, res) => {
  const username = String(req.body.username || "").trim();
  const password = String(req.body.password || "");
  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required." });
  }

  const users = await store.getTable("users");
  const user = users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(401).json({ message: "Invalid username or password." });
  }

  req.session.user = toPublicUser(user);
  return res.json({ user: req.session.user });
}));

app.post("/api/auth/logout", requireAuth, (req, res) => {
  req.session.destroy(() => {
    res.json({ message: "Logged out" });
  });
});

app.get("/api/auth/me", (req, res) => {
  res.json({ user: req.session.user || null });
});

app.get("/api/materials", requireAuth, (_req, res) => {
  res.json({ products: PRODUCTS });
});

app.get("/api/dashboard", requireAuth, asyncHandler(async (_req, res) => {
  const [customers, vehicles, sales] = await Promise.all([store.getTable("customers"), store.getTable("vehicles"), store.getTable("sales")]);
  const customerMap = byId(customers);
  const vehicleMap = byId(vehicles);
  const sortedSales = [...sales].sort((a, b) => `${b.date}-${b.id}`.localeCompare(`${a.date}-${a.id}`));

  const recentSales = sortedSales.slice(0, 8).map((s) => ({
    id: s.id,
    date: s.date,
    slipNo: s.slipNo,
    material: s.material,
    quantity: s.quantity,
    amount: s.amount,
    gstAmount: s.gstAmount,
    totalAmount: s.totalAmount,
    customerName: customerMap.get(s.customerId)?.name || "",
    vehicleNumber: vehicleMap.get(s.vehicleId)?.vehicleNumber || ""
  }));

  res.json({
    totalCustomers: customers.length,
    totalVehicles: vehicles.length,
    totalSales: sales.length,
    totalAmount: sales.reduce((sum, s) => sum + Number(s.totalAmount || 0), 0),
    recentSales
  });
}));

app.get("/api/customers", requireAuth, asyncHandler(async (_req, res) => {
  const [customers, balanceEntries] = await Promise.all([store.getTable("customers"), store.getTable("balanceEntries")]);
  const rows = customers
    .map((c) => ({ ...c, balance: customerBalance(c.id, balanceEntries) }))
    .sort((a, b) => b.id - a.id);
  res.json({ customers: rows });
}));

app.post("/api/customers", requireAuth, asyncHandler(async (req, res) => {
  const name = String(req.body.name || "").trim();
  const address = String(req.body.address || "").trim();
  if (!name || !address) {
    return res.status(400).json({ message: "Name and address are required." });
  }

  const customers = await store.getTable("customers");
  const id = store.nextId(customers);
  const customer = {
    id,
    customerCode: `CUST-${String(id).padStart(4, "0")}`,
    name,
    address,
    createdAt: nowIso()
  };
  customers.push(customer);
  await store.setTable("customers", customers);
  res.status(201).json({ customer });
}));

app.delete("/api/customers/:id", requireAuth, asyncHandler(async (req, res) => {
  const customerId = Number(req.params.id);
  if (!customerId) return res.status(400).json({ message: "Invalid customer id." });

  const [customers, vehicles, sales, balanceEntries] = await Promise.all([
    store.getTable("customers"),
    store.getTable("vehicles"),
    store.getTable("sales"),
    store.getTable("balanceEntries")
  ]);

  if (!customers.some((c) => c.id === customerId)) {
    return res.status(404).json({ message: "Customer not found." });
  }

  const nextCustomers = customers.filter((c) => c.id !== customerId);
  const nextVehicles = vehicles.filter((v) => v.customerId !== customerId);
  const deletedVehicleIds = new Set(vehicles.filter((v) => v.customerId === customerId).map((v) => v.id));
  const nextSales = sales.filter((s) => s.customerId !== customerId && !deletedVehicleIds.has(s.vehicleId));
  const nextBalances = balanceEntries.filter((b) => b.customerId !== customerId);

  await store.setTable("customers", nextCustomers);
  await store.setTable("vehicles", nextVehicles);
  await store.setTable("sales", nextSales);
  await store.setTable("balanceEntries", nextBalances);

  res.json({ message: "Customer deleted." });
}));

app.get("/api/vehicles", requireAuth, asyncHandler(async (_req, res) => {
  const [vehicles, customers] = await Promise.all([store.getTable("vehicles"), store.getTable("customers")]);
  const customerMap = byId(customers);
  const rows = vehicles
    .map((v) => ({
      ...v,
      customerName: customerMap.get(v.customerId)?.name || "",
      customerCode: customerMap.get(v.customerId)?.customerCode || ""
    }))
    .sort((a, b) => b.id - a.id);

  res.json({ vehicles: rows });
}));

app.post("/api/vehicles", requireAuth, asyncHandler(async (req, res) => {
  const vehicleNumber = String(req.body.vehicleNumber || "").trim();
  const customerId = Number(req.body.customerId);
  if (!vehicleNumber || !customerId) {
    return res.status(400).json({ message: "Vehicle number and customer are required." });
  }

  const [vehicles, customers] = await Promise.all([store.getTable("vehicles"), store.getTable("customers")]);
  if (!customers.some((c) => c.id === customerId)) {
    return res.status(400).json({ message: "Customer not found." });
  }
  if (vehicles.some((v) => v.vehicleNumber.toLowerCase() === vehicleNumber.toLowerCase())) {
    return res.status(409).json({ message: "Vehicle number must be unique." });
  }

  const vehicle = { id: store.nextId(vehicles), vehicleNumber, customerId, createdAt: nowIso() };
  vehicles.push(vehicle);
  await store.setTable("vehicles", vehicles);

  const customer = customers.find((c) => c.id === customerId);
  res.status(201).json({ vehicle: { ...vehicle, customerName: customer.name, customerCode: customer.customerCode } });
}));

app.delete("/api/vehicles/:id", requireAuth, asyncHandler(async (req, res) => {
  const vehicleId = Number(req.params.id);
  if (!vehicleId) return res.status(400).json({ message: "Invalid vehicle id." });

  const [vehicles, sales] = await Promise.all([store.getTable("vehicles"), store.getTable("sales")]);
  if (!vehicles.some((v) => v.id === vehicleId)) {
    return res.status(404).json({ message: "Vehicle not found." });
  }

  await store.setTable("vehicles", vehicles.filter((v) => v.id !== vehicleId));
  await store.setTable("sales", sales.filter((s) => s.vehicleId !== vehicleId));

  res.json({ message: "Vehicle deleted." });
}));

app.get("/api/sales", requireAuth, asyncHandler(async (_req, res) => {
  const [sales, customers, vehicles] = await Promise.all([store.getTable("sales"), store.getTable("customers"), store.getTable("vehicles")]);
  const customerMap = byId(customers);
  const vehicleMap = byId(vehicles);
  const rows = sales
    .map((s) => ({
      ...s,
      customerName: customerMap.get(s.customerId)?.name || "",
      customerCode: customerMap.get(s.customerId)?.customerCode || "",
      vehicleNumber: vehicleMap.get(s.vehicleId)?.vehicleNumber || ""
    }))
    .sort((a, b) => `${b.date}-${b.id}`.localeCompare(`${a.date}-${a.id}`));
  res.json({ sales: rows });
}));

app.post("/api/sales", requireAuth, asyncHandler(async (req, res) => {
  const date = String(req.body.date || "").trim();
  const slipNo = String(req.body.slipNo || "").trim();
  const customerId = Number(req.body.customerId);
  const vehicleId = Number(req.body.vehicleId);
  const material = String(req.body.material || "").trim();
  const quantity = Number(req.body.quantity);
  const ratePerUnit = Number(req.body.ratePerUnit);
  const amount = Number((quantity * ratePerUnit).toFixed(2));
  const gstAmount = Number(req.body.gstAmount);
  const totalAmount = amount + gstAmount;

  if (!date || !slipNo || !customerId || !vehicleId || !material) {
    return res.status(400).json({ message: "Please fill all required sales fields." });
  }
  if (!PRODUCTS.includes(material)) {
    return res.status(400).json({ message: "Invalid product material." });
  }
  if ([quantity, ratePerUnit, amount, gstAmount].some((v) => Number.isNaN(v) || v < 0)) {
    return res.status(400).json({ message: "Quantity, rate per unit and amounts must be valid positive numbers." });
  }

  const [sales, customers, vehicles] = await Promise.all([store.getTable("sales"), store.getTable("customers"), store.getTable("vehicles")]);

  if (sales.some((s) => s.slipNo.toLowerCase() === slipNo.toLowerCase())) {
    return res.status(409).json({ message: "Slip no must be unique." });
  }

  const vehicle = vehicles.find((v) => v.id === vehicleId);
  if (!vehicle) return res.status(400).json({ message: "Vehicle not found." });
  if (vehicle.customerId !== customerId) {
    return res.status(400).json({ message: "Vehicle is not linked to selected customer." });
  }

  const sale = {
    id: store.nextId(sales),
    date,
    slipNo,
    customerId,
    vehicleId,
    material,
    quantity,
    ratePerUnit,
    amount,
    gstAmount,
    totalAmount,
    createdBy: req.session.user.id,
    createdAt: nowIso()
  };
  sales.push(sale);
  await store.setTable("sales", sales);

  const customer = customers.find((c) => c.id === customerId);
  res.status(201).json({
    sale: {
      ...sale,
      customerName: customer?.name || "",
      customerCode: customer?.customerCode || "",
      vehicleNumber: vehicle.vehicleNumber
    }
  });
}));

app.delete("/api/sales/:id", requireAuth, asyncHandler(async (req, res) => {
  const saleId = Number(req.params.id);
  if (!saleId) return res.status(400).json({ message: "Invalid sale id." });
  const sales = await store.getTable("sales");
  if (!sales.some((s) => s.id === saleId)) return res.status(404).json({ message: "Sale not found." });
  await store.setTable("sales", sales.filter((s) => s.id !== saleId));
  res.json({ message: "Sale deleted." });
}));

app.get("/api/reports/monthly", requireAuth, asyncHandler(async (req, res) => {
  const month = String(req.query.month || "").trim();
  if (!/^\d{4}-\d{2}$/.test(month)) {
    return res.status(400).json({ message: "Month must be in YYYY-MM format." });
  }
  const [sales, customers, vehicles] = await Promise.all([store.getTable("sales"), store.getTable("customers"), store.getTable("vehicles")]);
  const customerMap = byId(customers);
  const vehicleMap = byId(vehicles);

  const filtered = sales.filter((s) => s.date.startsWith(month));
  const rows = filtered
    .map((s) => ({
      ...s,
      customerName: customerMap.get(s.customerId)?.name || "",
      customerCode: customerMap.get(s.customerId)?.customerCode || "",
      vehicleNumber: vehicleMap.get(s.vehicleId)?.vehicleNumber || ""
    }))
    .sort((a, b) => `${a.date}-${a.id}`.localeCompare(`${b.date}-${b.id}`));

  const mat = new Map();
  for (const s of filtered) {
    if (!mat.has(s.material)) mat.set(s.material, { material: s.material, totalQuantity: 0, totalAmount: 0, totalGst: 0, grandTotal: 0 });
    const m = mat.get(s.material);
    m.totalQuantity += Number(s.quantity || 0);
    m.totalAmount += Number(s.amount || 0);
    m.totalGst += Number(s.gstAmount || 0);
    m.grandTotal += Number(s.totalAmount || 0);
  }

  const summary = [...mat.values()].sort((a, b) => a.material.localeCompare(b.material)).map((m) => ({
    ...m,
    totalQuantity: Number(m.totalQuantity.toFixed(2)),
    totalAmount: Number(m.totalAmount.toFixed(2)),
    totalGst: Number(m.totalGst.toFixed(2)),
    grandTotal: Number(m.grandTotal.toFixed(2))
  }));

  res.json({ month, sales: rows, summary });
}));

app.get("/api/reports/daily", requireAuth, asyncHandler(async (req, res) => {
  const date = String(req.query.date || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ message: "Date must be in YYYY-MM-DD format." });
  }
  const [sales, customers, vehicles] = await Promise.all([store.getTable("sales"), store.getTable("customers"), store.getTable("vehicles")]);
  const customerMap = byId(customers);
  const vehicleMap = byId(vehicles);

  const filtered = sales.filter((s) => s.date === date);
  const rows = filtered
    .map((s) => ({
      ...s,
      customerName: customerMap.get(s.customerId)?.name || "",
      customerCode: customerMap.get(s.customerId)?.customerCode || "",
      vehicleNumber: vehicleMap.get(s.vehicleId)?.vehicleNumber || ""
    }))
    .sort((a, b) => a.id - b.id);

  const mat = new Map();
  for (const s of filtered) {
    if (!mat.has(s.material)) mat.set(s.material, { material: s.material, totalQuantity: 0, totalAmount: 0, totalGst: 0, grandTotal: 0 });
    const m = mat.get(s.material);
    m.totalQuantity += Number(s.quantity || 0);
    m.totalAmount += Number(s.amount || 0);
    m.totalGst += Number(s.gstAmount || 0);
    m.grandTotal += Number(s.totalAmount || 0);
  }
  const summary = [...mat.values()].sort((a, b) => a.material.localeCompare(b.material));

  res.json({ date, sales: rows, summary });
}));

app.get("/api/reports/customer/:id", requireAuth, asyncHandler(async (req, res) => {
  const customerId = Number(req.params.id);
  if (!customerId) return res.status(400).json({ message: "Invalid customer id." });

  const [customers, vehicles, sales, balances] = await Promise.all([
    store.getTable("customers"),
    store.getTable("vehicles"),
    store.getTable("sales"),
    store.getTable("balanceEntries")
  ]);

  const customer = customers.find((c) => c.id === customerId);
  if (!customer) return res.status(404).json({ message: "Customer not found." });

  const vehicleMap = byId(vehicles);
  const customerSales = sales.filter((s) => s.customerId === customerId).sort((a, b) => `${b.date}-${b.id}`.localeCompare(`${a.date}-${a.id}`));
  const salesRows = customerSales.map((s) => ({ ...s, vehicleNumber: vehicleMap.get(s.vehicleId)?.vehicleNumber || "" }));

  const totals = {
    salesCount: customerSales.length,
    totalQty: Number(customerSales.reduce((sum, s) => sum + Number(s.quantity || 0), 0).toFixed(2)),
    totalAmount: Number(customerSales.reduce((sum, s) => sum + Number(s.amount || 0), 0).toFixed(2)),
    totalGst: Number(customerSales.reduce((sum, s) => sum + Number(s.gstAmount || 0), 0).toFixed(2)),
    grandTotal: Number(customerSales.reduce((sum, s) => sum + Number(s.totalAmount || 0), 0).toFixed(2)),
    balance: Number(customerBalance(customerId, balances).toFixed(2))
  };
  totals.grandTotalWithBalance = Number((totals.grandTotal + totals.balance).toFixed(2));

  const mat = new Map();
  for (const s of customerSales) {
    if (!mat.has(s.material)) mat.set(s.material, { material: s.material, totalQty: 0, totalAmount: 0, totalGst: 0, grandTotal: 0 });
    const m = mat.get(s.material);
    m.totalQty += Number(s.quantity || 0);
    m.totalAmount += Number(s.amount || 0);
    m.totalGst += Number(s.gstAmount || 0);
    m.grandTotal += Number(s.totalAmount || 0);
  }

  const materialSummary = [...mat.values()].map((m) => ({
    ...m,
    totalQty: Number(m.totalQty.toFixed(2)),
    totalAmount: Number(m.totalAmount.toFixed(2)),
    totalGst: Number(m.totalGst.toFixed(2)),
    grandTotal: Number(m.grandTotal.toFixed(2))
  }));

  const balanceEntries = balances.filter((b) => b.customerId === customerId).sort((a, b) => `${b.entryDate}-${b.id}`.localeCompare(`${a.entryDate}-${a.id}`));

  res.json({ customer, totals, materialSummary, sales: salesRows, balanceEntries });
}));

app.get("/api/users", requireAuth, requireAdmin, asyncHandler(async (_req, res) => {
  const users = await store.getTable("users");
  res.json({ users: users.map(toPublicUser).sort((a, b) => a.id - b.id) });
}));

app.post("/api/users", requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const username = String(req.body.username || "").trim();
  const password = String(req.body.password || "");
  const role = String(req.body.role || "").trim() || "staff";
  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required." });
  }
  if (!["admin", "staff"].includes(role)) {
    return res.status(400).json({ message: "Role must be admin or staff." });
  }

  const users = await store.getTable("users");
  if (users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
    return res.status(409).json({ message: "Username already exists." });
  }

  const user = {
    id: store.nextId(users),
    username,
    passwordHash: bcrypt.hashSync(password, 10),
    role,
    createdAt: nowIso()
  };
  users.push(user);
  await store.setTable("users", users);
  res.status(201).json({ user: toPublicUser(user) });
}));

app.get("/api/balances", requireAuth, asyncHandler(async (_req, res) => {
  const [customers, entries] = await Promise.all([store.getTable("customers"), store.getTable("balanceEntries")]);

  const balances = customers
    .map((c) => ({ customerId: c.id, customerName: c.name, customerCode: c.customerCode, balance: customerBalance(c.id, entries) }))
    .sort((a, b) => a.customerName.localeCompare(b.customerName));

  const customerMap = byId(customers);
  const rows = entries
    .map((e) => ({ ...e, customerName: customerMap.get(e.customerId)?.name || "" }))
    .sort((a, b) => `${b.entryDate}-${b.id}`.localeCompare(`${a.entryDate}-${a.id}`));

  res.json({ balances, entries: rows });
}));

app.post("/api/balances", requireAuth, asyncHandler(async (req, res) => {
  const customerId = Number(req.body.customerId);
  const entryDate = String(req.body.entryDate || "").trim();
  const entryType = String(req.body.entryType || "").trim();
  const amount = Number(req.body.amount);
  const note = String(req.body.note || "").trim();

  if (!customerId || !entryDate || !["add", "subtract"].includes(entryType) || Number.isNaN(amount) || amount <= 0) {
    return res.status(400).json({ message: "Customer, date, type, and valid amount are required." });
  }

  const [customers, entries] = await Promise.all([store.getTable("customers"), store.getTable("balanceEntries")]);
  const customer = customers.find((c) => c.id === customerId);
  if (!customer) {
    return res.status(404).json({ message: "Customer not found." });
  }

  const entry = {
    id: store.nextId(entries),
    customerId,
    entryDate,
    entryType,
    amount,
    note,
    createdBy: req.session.user.id,
    createdAt: nowIso()
  };
  entries.push(entry);
  await store.setTable("balanceEntries", entries);
  res.status(201).json({ entry: { ...entry, customerName: customer.name } });
}));

app.delete("/api/balances/:id", requireAuth, asyncHandler(async (req, res) => {
  const entryId = Number(req.params.id);
  if (!entryId) {
    return res.status(400).json({ message: "Invalid balance entry id." });
  }
  const entries = await store.getTable("balanceEntries");
  if (!entries.some((e) => e.id === entryId)) {
    return res.status(404).json({ message: "Balance entry not found." });
  }
  await store.setTable("balanceEntries", entries.filter((e) => e.id !== entryId));
  return res.json({ message: "Balance entry deleted." });
}));

app.use(express.static(path.join(process.cwd(), "public")));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: err.message || "Internal server error." });
});

async function start() {
  await store.init();
  await ensureAdminUser();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error("Startup error:", error.message);
  process.exit(1);
});
