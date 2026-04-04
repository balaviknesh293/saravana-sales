const PRODUCTS = [
  "1/4 Jalli",
  "1/2 Jalli",
  "3/4 Jalli",
  "1 1/2 Jalli",
  "M Sand",
  "P Sand",
  "Dust",
  "Cool Dust"
];

const STORAGE_KEY = "sales_dashboard_v1";

const state = {
  customers: [],
  vehicles: [],
  sales: []
};

const refs = {
  tabs: document.getElementById("tabs"),
  panels: document.querySelectorAll(".panel"),
  customerForm: document.getElementById("customerForm"),
  vehicleForm: document.getElementById("vehicleForm"),
  salesForm: document.getElementById("salesForm"),
  monthlyFilterForm: document.getElementById("monthlyFilterForm"),
  customerId: document.getElementById("customerId"),
  customerName: document.getElementById("customerName"),
  customerAddress: document.getElementById("customerAddress"),
  vehicleNumber: document.getElementById("vehicleNumber"),
  vehicleCustomer: document.getElementById("vehicleCustomer"),
  saleDate: document.getElementById("saleDate"),
  slipNo: document.getElementById("slipNo"),
  saleCustomer: document.getElementById("saleCustomer"),
  saleVehicle: document.getElementById("saleVehicle"),
  saleMaterial: document.getElementById("saleMaterial"),
  saleQuantity: document.getElementById("saleQuantity"),
  saleAmount: document.getElementById("saleAmount"),
  saleAmountWithGst: document.getElementById("saleAmountWithGst"),
  reportMonth: document.getElementById("reportMonth"),
  totalCustomers: document.getElementById("totalCustomers"),
  totalVehicles: document.getElementById("totalVehicles"),
  totalSales: document.getElementById("totalSales"),
  totalAmountWithGst: document.getElementById("totalAmountWithGst"),
  customerTable: document.getElementById("customerTable"),
  vehicleTable: document.getElementById("vehicleTable"),
  salesTable: document.getElementById("salesTable"),
  recentSalesTable: document.getElementById("recentSalesTable"),
  monthlySummaryTable: document.getElementById("monthlySummaryTable"),
  monthlySalesTable: document.getElementById("monthlySalesTable"),
  exportAllExcelBtn: document.getElementById("exportAllExcelBtn"),
  exportAllPdfBtn: document.getElementById("exportAllPdfBtn"),
  exportSalesExcelBtn: document.getElementById("exportSalesExcelBtn"),
  exportMonthExcelBtn: document.getElementById("exportMonthExcelBtn"),
  exportMonthPdfBtn: document.getElementById("exportMonthPdfBtn")
};

let currentMonthlyData = [];

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    state.customers = parsed.customers || [];
    state.vehicles = parsed.vehicles || [];
    state.sales = parsed.sales || [];
  } catch (error) {
    console.error("Failed to parse stored data", error);
  }
}

function persistState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function money(value) {
  const num = Number(value || 0);
  return num.toFixed(2);
}

function formatDate(dateValue) {
  if (!dateValue) return "";
  const dt = new Date(dateValue);
  return dt.toLocaleDateString("en-IN");
}

function toMonthKey(dateValue) {
  const dt = new Date(dateValue);
  if (Number.isNaN(dt.getTime())) return "";
  const month = String(dt.getMonth() + 1).padStart(2, "0");
  const day = String(dt.getDate()).padStart(2, "0");
  return `${dt.getFullYear()}-${month}-${day}`;
}

function getCustomer(customerId) {
  return state.customers.find((c) => c.id === customerId);
}

function getVehicle(vehicleId) {
  return state.vehicles.find((v) => v.id === vehicleId);
}

function getVehicleByNumber(vehicleNumber) {
  return state.vehicles.find((v) => v.vehicleNumber.toLowerCase() === vehicleNumber.toLowerCase());
}

function renderTabs() {
  refs.tabs.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-tab]");
    if (!btn) return;
    const target = btn.dataset.tab;
    document.querySelectorAll(".tab").forEach((tab) => tab.classList.remove("active"));
    btn.classList.add("active");
    refs.panels.forEach((panel) => panel.classList.toggle("active", panel.id === target));
  });
}

function renderCustomerAndVehicleOptions() {
  const customerOptions = state.customers
    .map((customer) => `<option value="${customer.id}">${customer.id} - ${customer.name}</option>`)
    .join("");
  refs.vehicleCustomer.innerHTML = `<option value="">Select Customer</option>${customerOptions}`;
  refs.saleCustomer.innerHTML = `<option value="">Select Customer</option>${customerOptions}`;
}

function renderMaterialOptions() {
  refs.saleMaterial.innerHTML = `<option value="">Select Material</option>${PRODUCTS.map((p) => `<option value="${p}">${p}</option>`).join("")}`;
}

function renderSaleVehicleOptions(customerId = "") {
  const filtered = customerId ? state.vehicles.filter((vehicle) => vehicle.customerId === customerId) : state.vehicles;
  refs.saleVehicle.innerHTML = `<option value="">Select Vehicle</option>${filtered
    .map((vehicle) => `<option value="${vehicle.id}">${vehicle.vehicleNumber}</option>`)
    .join("")}`;
}

function renderCustomersTable() {
  refs.customerTable.innerHTML = state.customers
    .map(
      (customer) => `
      <tr>
        <td>${customer.id}</td>
        <td>${customer.name}</td>
        <td>${customer.address}</td>
        <td>${formatDate(customer.createdAt)}</td>
      </tr>`
    )
    .join("");
}

function renderVehiclesTable() {
  refs.vehicleTable.innerHTML = state.vehicles
    .map((vehicle) => {
      const customer = getCustomer(vehicle.customerId);
      return `
      <tr>
        <td>${vehicle.vehicleNumber}</td>
        <td>${customer ? customer.id : "-"}</td>
        <td>${customer ? customer.name : "-"}</td>
        <td>${formatDate(vehicle.createdAt)}</td>
      </tr>`;
    })
    .join("");
}

function saleRow(sale) {
  const customer = getCustomer(sale.customerId);
  const vehicle = getVehicle(sale.vehicleId);
  return `
    <tr>
      <td>${formatDate(sale.date)}</td>
      <td>${sale.slipNo}</td>
      <td>${customer ? customer.name : "-"}</td>
      <td>${vehicle ? vehicle.vehicleNumber : "-"}</td>
      <td>${sale.material}</td>
      <td>${sale.quantity}</td>
      <td>${money(sale.amount)}</td>
      <td>${money(sale.amountWithGst)}</td>
    </tr>
  `;
}

function renderSalesTable() {
  const sortedSales = [...state.sales].sort((a, b) => new Date(b.date) - new Date(a.date));
  refs.salesTable.innerHTML = sortedSales.map((sale) => saleRow(sale)).join("");
  refs.recentSalesTable.innerHTML = sortedSales.slice(0, 8).map((sale) => saleRow(sale)).join("");
}

function renderDashboardStats() {
  refs.totalCustomers.textContent = String(state.customers.length);
  refs.totalVehicles.textContent = String(state.vehicles.length);
  refs.totalSales.textContent = String(state.sales.length);
  const total = state.sales.reduce((sum, sale) => sum + Number(sale.amountWithGst || 0), 0);
  refs.totalAmountWithGst.textContent = money(total);
}

function renderMonthlyTables(monthValue) {
  if (!monthValue) {
    refs.monthlySummaryTable.innerHTML = "";
    refs.monthlySalesTable.innerHTML = "";
    currentMonthlyData = [];
    return;
  }

  const selected = state.sales.filter((sale) => toMonthKey(sale.date).startsWith(monthValue));
  currentMonthlyData = selected;
  refs.monthlySalesTable.innerHTML = selected
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .map((sale) => saleRow(sale))
    .join("");

  const grouped = new Map();
  selected.forEach((sale) => {
    if (!grouped.has(sale.material)) {
      grouped.set(sale.material, { material: sale.material, quantity: 0, amount: 0, amountWithGst: 0 });
    }
    const row = grouped.get(sale.material);
    row.quantity += Number(sale.quantity || 0);
    row.amount += Number(sale.amount || 0);
    row.amountWithGst += Number(sale.amountWithGst || 0);
  });

  refs.monthlySummaryTable.innerHTML = [...grouped.values()]
    .sort((a, b) => a.material.localeCompare(b.material))
    .map(
      (row) => `
      <tr>
        <td>${row.material}</td>
        <td>${row.quantity.toFixed(2)}</td>
        <td>${money(row.amount)}</td>
        <td>${money(row.amountWithGst)}</td>
      </tr>`
    )
    .join("");
}

function renderAll() {
  renderCustomerAndVehicleOptions();
  renderMaterialOptions();
  renderSaleVehicleOptions(refs.saleCustomer.value);
  renderCustomersTable();
  renderVehiclesTable();
  renderSalesTable();
  renderDashboardStats();
  renderMonthlyTables(refs.reportMonth.value);
}

function addCustomer(event) {
  event.preventDefault();
  const id = refs.customerId.value.trim();
  const name = refs.customerName.value.trim();
  const address = refs.customerAddress.value.trim();

  if (!id || !name || !address) {
    alert("Please fill customer ID, name, and address.");
    return;
  }

  const exists = state.customers.some((c) => c.id.toLowerCase() === id.toLowerCase());
  if (exists) {
    alert("Customer ID already exists. Please use a unique ID.");
    return;
  }

  state.customers.push({
    id,
    name,
    address,
    createdAt: new Date().toISOString()
  });
  persistState();
  refs.customerForm.reset();
  renderAll();
}

function addVehicle(event) {
  event.preventDefault();
  const vehicleNumber = refs.vehicleNumber.value.trim();
  const customerId = refs.vehicleCustomer.value;

  if (!vehicleNumber || !customerId) {
    alert("Please enter vehicle number and select customer.");
    return;
  }

  if (getVehicleByNumber(vehicleNumber)) {
    alert("Vehicle number already exists.");
    return;
  }

  state.vehicles.push({
    id: crypto.randomUUID(),
    vehicleNumber,
    customerId,
    createdAt: new Date().toISOString()
  });
  persistState();
  refs.vehicleForm.reset();
  renderAll();
}

function addSale(event) {
  event.preventDefault();
  const sale = {
    id: crypto.randomUUID(),
    date: refs.saleDate.value,
    slipNo: refs.slipNo.value.trim(),
    customerId: refs.saleCustomer.value,
    vehicleId: refs.saleVehicle.value,
    material: refs.saleMaterial.value,
    quantity: Number(refs.saleQuantity.value),
    amount: Number(refs.saleAmount.value),
    amountWithGst: Number(refs.saleAmountWithGst.value)
  };

  const missing =
    !sale.date ||
    !sale.slipNo ||
    !sale.customerId ||
    !sale.vehicleId ||
    !sale.material ||
    Number.isNaN(sale.quantity) ||
    Number.isNaN(sale.amount) ||
    Number.isNaN(sale.amountWithGst);

  if (missing) {
    alert("Please fill all sales fields.");
    return;
  }

  const duplicateSlip = state.sales.some((entry) => entry.slipNo.toLowerCase() === sale.slipNo.toLowerCase());
  if (duplicateSlip) {
    alert("Slip number already exists.");
    return;
  }

  const selectedVehicle = getVehicle(sale.vehicleId);
  if (!selectedVehicle || selectedVehicle.customerId !== sale.customerId) {
    alert("Selected vehicle is not linked to selected customer.");
    return;
  }

  state.sales.push(sale);
  persistState();
  refs.salesForm.reset();
  refs.saleDate.value = new Date().toISOString().slice(0, 10);
  renderAll();
}

function toSalesRows(sales) {
  return sales.map((sale) => {
    const customer = getCustomer(sale.customerId);
    const vehicle = getVehicle(sale.vehicleId);
    return {
      Date: formatDate(sale.date),
      SlipNo: sale.slipNo,
      CustomerId: customer ? customer.id : "",
      CustomerName: customer ? customer.name : "",
      VehicleNo: vehicle ? vehicle.vehicleNumber : "",
      Material: sale.material,
      Quantity: sale.quantity,
      Amount: sale.amount,
      AmountWithGst: sale.amountWithGst
    };
  });
}

function exportExcel(fileName, sheets) {
  if (!window.XLSX) {
    alert("Excel library failed to load.");
    return;
  }
  const wb = XLSX.utils.book_new();
  sheets.forEach((sheet) => {
    const ws = XLSX.utils.json_to_sheet(sheet.rows);
    XLSX.utils.book_append_sheet(wb, ws, sheet.name);
  });
  XLSX.writeFile(wb, fileName);
}

function exportPdf(fileName, title, headers, body) {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    alert("PDF library failed to load.");
    return;
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF("l", "mm", "a4");
  doc.setFontSize(14);
  doc.text(title, 14, 12);
  doc.autoTable({
    head: [headers],
    body,
    startY: 18,
    styles: { fontSize: 8 }
  });
  doc.save(fileName);
}

function exportAllExcel() {
  exportExcel("sales-dashboard-all.xlsx", [
    { name: "Customers", rows: state.customers.map((c) => ({ CustomerID: c.id, Name: c.name, Address: c.address, Created: formatDate(c.createdAt) })) },
    {
      name: "Vehicles",
      rows: state.vehicles.map((v) => {
        const c = getCustomer(v.customerId);
        return {
          VehicleNo: v.vehicleNumber,
          CustomerID: c ? c.id : "",
          CustomerName: c ? c.name : "",
          Created: formatDate(v.createdAt)
        };
      })
    },
    { name: "Sales", rows: toSalesRows(state.sales) }
  ]);
}

function exportSalesExcel() {
  exportExcel("sales-records.xlsx", [{ name: "Sales", rows: toSalesRows(state.sales) }]);
}

function exportMonthExcel() {
  const monthValue = refs.reportMonth.value;
  renderMonthlyTables(monthValue);
  const summaryRows = [];
  const map = new Map();
  currentMonthlyData.forEach((sale) => {
    if (!map.has(sale.material)) {
      map.set(sale.material, { Material: sale.material, TotalQuantity: 0, TotalAmount: 0, TotalAmountWithGst: 0 });
    }
    const row = map.get(sale.material);
    row.TotalQuantity += Number(sale.quantity || 0);
    row.TotalAmount += Number(sale.amount || 0);
    row.TotalAmountWithGst += Number(sale.amountWithGst || 0);
  });
  map.forEach((value) => {
    summaryRows.push({
      Material: value.Material,
      TotalQuantity: Number(value.TotalQuantity.toFixed(2)),
      TotalAmount: Number(value.TotalAmount.toFixed(2)),
      TotalAmountWithGst: Number(value.TotalAmountWithGst.toFixed(2))
    });
  });
  exportExcel(`monthly-report-${monthValue || "all"}.xlsx`, [
    { name: "Monthly Summary", rows: summaryRows },
    { name: "Monthly Sales", rows: toSalesRows(currentMonthlyData) }
  ]);
}

function exportAllPdf() {
  const body = toSalesRows(state.sales).map((row) => [
    row.Date,
    row.SlipNo,
    row.CustomerId,
    row.CustomerName,
    row.VehicleNo,
    row.Material,
    row.Quantity,
    row.Amount,
    row.AmountWithGst
  ]);
  exportPdf(
    "sales-dashboard-all.pdf",
    "All Sales Records",
    ["Date", "SlipNo", "CustomerID", "Customer", "Vehicle", "Material", "Qty", "Amount", "AmountGST"],
    body
  );
}

function exportMonthPdf() {
  const monthValue = refs.reportMonth.value;
  renderMonthlyTables(monthValue);
  const body = toSalesRows(currentMonthlyData).map((row) => [
    row.Date,
    row.SlipNo,
    row.CustomerId,
    row.CustomerName,
    row.VehicleNo,
    row.Material,
    row.Quantity,
    row.Amount,
    row.AmountWithGst
  ]);
  exportPdf(
    `monthly-report-${monthValue || "all"}.pdf`,
    `Monthly Report ${monthValue || ""}`,
    ["Date", "SlipNo", "CustomerID", "Customer", "Vehicle", "Material", "Qty", "Amount", "AmountGST"],
    body
  );
}

function bindEvents() {
  refs.customerForm.addEventListener("submit", addCustomer);
  refs.vehicleForm.addEventListener("submit", addVehicle);
  refs.salesForm.addEventListener("submit", addSale);
  refs.monthlyFilterForm.addEventListener("submit", (event) => {
    event.preventDefault();
    renderMonthlyTables(refs.reportMonth.value);
  });
  refs.saleCustomer.addEventListener("change", () => renderSaleVehicleOptions(refs.saleCustomer.value));
  refs.exportAllExcelBtn.addEventListener("click", exportAllExcel);
  refs.exportAllPdfBtn.addEventListener("click", exportAllPdf);
  refs.exportSalesExcelBtn.addEventListener("click", exportSalesExcel);
  refs.exportMonthExcelBtn.addEventListener("click", exportMonthExcel);
  refs.exportMonthPdfBtn.addEventListener("click", exportMonthPdf);
}

function initializeDefaults() {
  refs.saleDate.value = new Date().toISOString().slice(0, 10);
  refs.reportMonth.value = new Date().toISOString().slice(0, 7);
}

function init() {
  loadState();
  renderTabs();
  bindEvents();
  initializeDefaults();
  renderAll();
}

init();
