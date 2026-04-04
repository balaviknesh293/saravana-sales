const refs = {
  loginShell: document.getElementById("loginShell"),
  appShell: document.getElementById("appShell"),
  loginForm: document.getElementById("loginForm"),
  loginUsername: document.getElementById("loginUsername"),
  loginPassword: document.getElementById("loginPassword"),
  navLogoutBtn: document.getElementById("navLogoutBtn"),
  menuToggle: document.getElementById("menuToggle"),
  accessTab: document.getElementById("accessTab"),
  userManagementBlock: document.getElementById("userManagementBlock"),
  userForm: document.getElementById("userForm"),
  newUsername: document.getElementById("newUsername"),
  newPassword: document.getElementById("newPassword"),
  newRole: document.getElementById("newRole"),
  tabs: document.getElementById("tabs"),
  panels: document.querySelectorAll(".panel"),
  customerForm: document.getElementById("customerForm"),
  vehicleForm: document.getElementById("vehicleForm"),
  salesForm: document.getElementById("salesForm"),
  balanceForm: document.getElementById("balanceForm"),
  customerDashboardForm: document.getElementById("customerDashboardForm"),
  monthlyFilterForm: document.getElementById("monthlyFilterForm"),
  dailyFilterForm: document.getElementById("dailyFilterForm"),
  customerName: document.getElementById("customerName"),
  customerAddress: document.getElementById("customerAddress"),
  vehicleNumber: document.getElementById("vehicleNumber"),
  vehicleCustomer: document.getElementById("vehicleCustomer"),
  balanceDate: document.getElementById("balanceDate"),
  balanceCustomer: document.getElementById("balanceCustomer"),
  balanceType: document.getElementById("balanceType"),
  balanceAmount: document.getElementById("balanceAmount"),
  balanceNote: document.getElementById("balanceNote"),
  customerDashboardSelect: document.getElementById("customerDashboardSelect"),
  cdBalance: document.getElementById("cdBalance"),
  cdSalesCount: document.getElementById("cdSalesCount"),
  cdTotalQty: document.getElementById("cdTotalQty"),
  cdGrandTotal: document.getElementById("cdGrandTotal"),
  saleDate: document.getElementById("saleDate"),
  slipNo: document.getElementById("slipNo"),
  saleCustomer: document.getElementById("saleCustomer"),
  saleVehicle: document.getElementById("saleVehicle"),
  saleMaterial: document.getElementById("saleMaterial"),
  saleQuantity: document.getElementById("saleQuantity"),
  saleRatePerUnit: document.getElementById("saleRatePerUnit"),
  saleAmount: document.getElementById("saleAmount"),
  saleGstAmount: document.getElementById("saleGstAmount"),
  saleTotalAmount: document.getElementById("saleTotalAmount"),
  reportMonth: document.getElementById("reportMonth"),
  reportDate: document.getElementById("reportDate"),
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
  dailySummaryTable: document.getElementById("dailySummaryTable"),
  dailySalesTable: document.getElementById("dailySalesTable"),
  balanceSummaryTable: document.getElementById("balanceSummaryTable"),
  balanceEntriesTable: document.getElementById("balanceEntriesTable"),
  customerDashboardSummaryTable: document.getElementById("customerDashboardSummaryTable"),
  customerDashboardSalesTable: document.getElementById("customerDashboardSalesTable"),
  customerDashboardTxnTable: document.getElementById("customerDashboardTxnTable"),
  exportAllExcelBtn: document.getElementById("exportAllExcelBtn"),
  exportAllPdfBtn: document.getElementById("exportAllPdfBtn"),
  exportSalesExcelBtn: document.getElementById("exportSalesExcelBtn"),
  exportMonthExcelBtn: document.getElementById("exportMonthExcelBtn"),
  exportMonthPdfBtn: document.getElementById("exportMonthPdfBtn"),
  exportDayExcelBtn: document.getElementById("exportDayExcelBtn"),
  exportDayPdfBtn: document.getElementById("exportDayPdfBtn"),
  exportCustomerExcelBtn: document.getElementById("exportCustomerExcelBtn"),
  exportCustomerPdfBtn: document.getElementById("exportCustomerPdfBtn"),
  toastContainer: document.getElementById("toastContainer")
};

const state = {
  me: null,
  materials: [],
  customers: [],
  vehicles: [],
  sales: [],
  dashboard: {
    totalCustomers: 0,
    totalVehicles: 0,
    totalSales: 0,
    totalAmount: 0,
    recentSales: []
  },
  monthly: {
    month: "",
    sales: [],
    summary: []
  },
  daily: {
    date: "",
    sales: [],
    summary: []
  },
  balance: {
    balances: [],
    entries: []
  },
  customerDashboard: {
    customer: null,
    totals: {
      balance: 0,
      salesCount: 0,
      totalQty: 0,
      grandTotal: 0,
      grandTotalWithBalance: 0
    },
    materialSummary: [],
    sales: [],
    balanceEntries: []
  }
};

function api(path, options = {}) {
  return fetch(path, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    credentials: "include"
  }).then(async (response) => {
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const message = data && typeof data.message === "string" ? data.message : `Request failed (${response.status})`;
      const err = new Error(message);
      err.status = response.status;
      err.path = path;
      throw err;
    }
    return data || {};
  });
}

function money(value) {
  return Number(value || 0).toFixed(2);
}

function qty(value) {
  return Number(value || 0).toFixed(2);
}

function formatDate(dateValue) {
  const dt = new Date(dateValue);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toLocaleDateString("en-IN");
}

function showError(error) {
  showToast(error.message || "Something went wrong.", "error");
}

function showToast(message, type = "info") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  refs.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3200);
}

function setAuthView() {
  if (state.me) {
    refs.loginShell.classList.add("hidden");
    refs.appShell.classList.remove("hidden");
    refs.accessTab.textContent = `Access (${state.me.username})`;
    refs.accessTab.classList.toggle("hidden", state.me.role !== "admin");
    if (state.me.role !== "admin" && document.querySelector(".panel.active")?.id === "access") {
      showPanel("dashboard");
    }
  } else {
    refs.loginShell.classList.remove("hidden");
    refs.appShell.classList.add("hidden");
  }
}

function showPanel(panelId) {
  refs.panels.forEach((panel) => panel.classList.toggle("active", panel.id === panelId));
  document.querySelectorAll(".tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.tab === panelId));
  refs.tabs.classList.remove("is-open");
}

function renderTabs() {
  refs.tabs.addEventListener("click", (event) => {
    const actionBtn = event.target.closest("[data-action='logout']");
    if (actionBtn) {
      handleLogout();
      return;
    }
    const tabBtn = event.target.closest("[data-tab]");
    if (!tabBtn) return;
    showPanel(tabBtn.dataset.tab);
  });
  refs.menuToggle.addEventListener("click", () => {
    refs.tabs.classList.toggle("is-open");
  });
  document.addEventListener("click", (event) => {
    const insideNav = event.target.closest(".nav-wrap");
    if (!insideNav) {
      refs.tabs.classList.remove("is-open");
    }
  });
}

function renderCustomerOptions() {
  const options = state.customers.map((customer) => `<option value="${customer.id}">${customer.name}</option>`).join("");
  const currentCdSelection = refs.customerDashboardSelect.value;
  refs.vehicleCustomer.innerHTML = `<option value="">Select Customer</option>${options}`;
  refs.saleCustomer.innerHTML = `<option value="">Select Customer</option>${options}`;
  refs.balanceCustomer.innerHTML = `<option value="">Select Customer</option>${options}`;
  refs.customerDashboardSelect.innerHTML = `<option value="">Select Customer</option>${options}`;
  if (currentCdSelection) {
    refs.customerDashboardSelect.value = currentCdSelection;
  }
}

function renderVehicleOptionsForCustomer(customerId = "") {
  const filtered = customerId ? state.vehicles.filter((vehicle) => vehicle.customerId === Number(customerId)) : state.vehicles;
  refs.saleVehicle.innerHTML = `<option value="">Select Vehicle</option>${filtered
    .map((vehicle) => `<option value="${vehicle.id}">${vehicle.vehicleNumber}</option>`)
    .join("")}`;
}

function renderMaterialOptions() {
  refs.saleMaterial.innerHTML = `<option value="">Select Material</option>${state.materials.map((p) => `<option value="${p}">${p}</option>`).join("")}`;
}

function renderCustomersTable() {
  refs.customerTable.innerHTML = state.customers
    .map(
      (customer) => `
      <tr>
        <td>${customer.name}</td>
        <td>${customer.address}</td>
        <td>${money(customer.balance)}</td>
        <td>${formatDate(customer.createdAt)}</td>
        <td><button class="ghost-btn small danger" data-delete="customer" data-id="${customer.id}">Delete</button></td>
      </tr>`
    )
    .join("");
}

function renderVehiclesTable() {
  refs.vehicleTable.innerHTML = state.vehicles
    .map(
      (vehicle) => `
      <tr>
        <td>${vehicle.vehicleNumber}</td>
        <td>${vehicle.customerName}</td>
        <td>${formatDate(vehicle.createdAt)}</td>
        <td><button class="ghost-btn small danger" data-delete="vehicle" data-id="${vehicle.id}">Delete</button></td>
      </tr>`
    )
    .join("");
}

function saleRow(sale) {
  return `
    <tr>
      <td>${formatDate(sale.date)}</td>
      <td>${sale.slipNo}</td>
      <td>${sale.customerName}</td>
      <td>${sale.vehicleNumber}</td>
      <td>${sale.material}</td>
      <td>${qty(sale.quantity)}</td>
      <td>${money(sale.ratePerUnit)}</td>
      <td>${money(sale.amount)}</td>
      <td>${money(sale.gstAmount)}</td>
      <td>${money(sale.totalAmount)}</td>
      <td><button class="ghost-btn small danger" data-delete="sale" data-id="${sale.id}">Delete</button></td>
    </tr>
  `;
}

function renderSalesTable() {
  refs.salesTable.innerHTML = state.sales.map((sale) => saleRow(sale)).join("");
}

function renderDashboard() {
  refs.totalCustomers.textContent = String(state.dashboard.totalCustomers || 0);
  refs.totalVehicles.textContent = String(state.dashboard.totalVehicles || 0);
  refs.totalSales.textContent = String(state.dashboard.totalSales || 0);
  refs.totalAmountWithGst.textContent = money(state.dashboard.totalAmount || 0);
  refs.recentSalesTable.innerHTML = (state.dashboard.recentSales || []).map((sale) => saleRow(sale)).join("");
}

function renderMonthly() {
  refs.monthlySummaryTable.innerHTML = state.monthly.summary
    .map(
      (item) => `
      <tr>
        <td>${item.material}</td>
        <td>${item.totalQuantity}</td>
        <td>${money(item.totalAmount)}</td>
        <td>${money(item.totalGst)}</td>
        <td>${money(item.grandTotal)}</td>
      </tr>
    `
    )
    .join("");

  refs.monthlySalesTable.innerHTML = state.monthly.sales.map((sale) => saleRow(sale)).join("");
}

function renderDaily() {
  refs.dailySummaryTable.innerHTML = state.daily.summary
    .map(
      (item) => `
      <tr>
        <td>${item.material}</td>
        <td>${item.totalQuantity}</td>
        <td>${money(item.totalAmount)}</td>
        <td>${money(item.totalGst)}</td>
        <td>${money(item.grandTotal)}</td>
      </tr>
    `
    )
    .join("");
  refs.dailySalesTable.innerHTML = state.daily.sales.map((sale) => saleRow(sale)).join("");
}

function renderBalance() {
  refs.balanceSummaryTable.innerHTML = state.balance.balances
    .map(
      (row) => `
      <tr>
        <td>${row.customerName}</td>
        <td>${money(row.balance)}</td>
      </tr>`
    )
    .join("");

  refs.balanceEntriesTable.innerHTML = state.balance.entries
    .map(
      (entry) => `
      <tr>
        <td>${formatDate(entry.entryDate)}</td>
        <td>${entry.customerName}</td>
        <td>${entry.entryType}</td>
        <td>${money(entry.amount)}</td>
        <td>${entry.note || ""}</td>
        <td><button class="ghost-btn small danger" data-delete="balance" data-id="${entry.id}">Delete</button></td>
      </tr>`
    )
    .join("");
}

function renderCustomerDashboard() {
  refs.cdBalance.textContent = money(state.customerDashboard.totals.balance || 0);
  refs.cdSalesCount.textContent = String(state.customerDashboard.totals.salesCount || 0);
  refs.cdTotalQty.textContent = Number(state.customerDashboard.totals.totalQty || 0).toFixed(2);
  refs.cdGrandTotal.textContent = money(
    state.customerDashboard.totals.grandTotalWithBalance ??
      (Number(state.customerDashboard.totals.grandTotal || 0) + Number(state.customerDashboard.totals.balance || 0))
  );

  refs.customerDashboardSummaryTable.innerHTML = state.customerDashboard.materialSummary
    .map(
      (item) => `
      <tr>
        <td>${item.material}</td>
        <td>${Number(item.totalQty || 0).toFixed(2)}</td>
        <td>${money(item.totalAmount)}</td>
        <td>${money(item.totalGst)}</td>
        <td>${money(item.grandTotal)}</td>
      </tr>
    `
    )
    .join("");

  refs.customerDashboardSalesTable.innerHTML = state.customerDashboard.sales
    .map(
      (sale) => `
      <tr>
        <td>${formatDate(sale.date)}</td>
        <td>${sale.slipNo}</td>
        <td>${sale.vehicleNumber}</td>
        <td>${sale.material}</td>
        <td>${qty(sale.quantity)}</td>
        <td>${money(sale.ratePerUnit)}</td>
        <td>${money(sale.amount)}</td>
        <td>${money(sale.gstAmount)}</td>
        <td>${money(sale.totalAmount)}</td>
      </tr>
    `
    )
    .join("");

  refs.customerDashboardTxnTable.innerHTML = (state.customerDashboard.balanceEntries || [])
    .map(
      (entry) => `
      <tr>
        <td>${formatDate(entry.entryDate)}</td>
        <td>${entry.entryType}</td>
        <td>${money(entry.amount)}</td>
        <td>${entry.note || ""}</td>
      </tr>
    `
    )
    .join("");
}

function renderAll() {
  renderCustomerOptions();
  renderVehicleOptionsForCustomer(refs.saleCustomer.value);
  renderMaterialOptions();
  renderCustomersTable();
  renderVehiclesTable();
  renderSalesTable();
  renderDashboard();
  renderMonthly();
  renderDaily();
  renderBalance();
  renderCustomerDashboard();
}

function getPreferredCustomerDashboardId() {
  const selected = Number(refs.customerDashboardSelect.value);
  if (selected && state.customers.some((customer) => customer.id === selected)) {
    return selected;
  }
  return state.customers[0]?.id || 0;
}

async function loadDashboard() {
  const [dashboard, customers, vehicles, sales, materials] = await Promise.all([
    api("/api/dashboard"),
    api("/api/customers"),
    api("/api/vehicles"),
    api("/api/sales"),
    api("/api/materials")
  ]);
  state.dashboard = dashboard;
  state.customers = customers.customers;
  state.vehicles = vehicles.vehicles;
  state.sales = sales.sales;
  state.materials = materials.products;
}

async function loadMonthly(month) {
  if (!month) return;
  const report = await api(`/api/reports/monthly?month=${encodeURIComponent(month)}`);
  state.monthly = report;
  renderMonthly();
}

async function loadDaily(date) {
  if (!date) return;
  const report = await api(`/api/reports/daily?date=${encodeURIComponent(date)}`);
  state.daily = report;
  renderDaily();
}

async function loadBalances() {
  try {
    const report = await api("/api/balances");
    state.balance = report;
  } catch (error) {
    if (error.status === 404) {
      state.balance = { balances: [], entries: [] };
      renderBalance();
      return;
    }
    throw error;
  }
  renderBalance();
}

async function loadCustomerDashboard(customerId) {
  const id = Number(customerId);
  if (!id) {
    state.customerDashboard = {
      customer: null,
      totals: { balance: 0, salesCount: 0, totalQty: 0, grandTotal: 0, grandTotalWithBalance: 0 },
      materialSummary: [],
      sales: [],
      balanceEntries: []
    };
    renderCustomerDashboard();
    return;
  }
  try {
    const report = await api(`/api/reports/customer/${id}`);
    state.customerDashboard = report;
  } catch (error) {
    if (error.status !== 404) {
      throw error;
    }
    const customer = state.customers.find((c) => c.id === id) || null;
    const sales = state.sales.filter((sale) => Number(sale.customerId) === id);
    const totals = sales.reduce(
      (acc, sale) => {
        acc.salesCount += 1;
        acc.totalQty += Number(sale.quantity || 0);
        acc.grandTotal += Number(sale.totalAmount || 0);
        return acc;
      },
      { balance: 0, salesCount: 0, totalQty: 0, grandTotal: 0, grandTotalWithBalance: 0 }
    );

    const balanceEntries = (state.balance.entries || []).filter((entry) => Number(entry.customerId) === id);
    totals.balance = balanceEntries.reduce((acc, entry) => acc + (entry.entryType === "add" ? Number(entry.amount || 0) : -Number(entry.amount || 0)), 0);
    totals.grandTotalWithBalance = totals.grandTotal + totals.balance;

    const materialMap = new Map();
    sales.forEach((sale) => {
      if (!materialMap.has(sale.material)) {
        materialMap.set(sale.material, { material: sale.material, totalQty: 0, totalAmount: 0, totalGst: 0, grandTotal: 0 });
      }
      const row = materialMap.get(sale.material);
      row.totalQty += Number(sale.quantity || 0);
      row.totalAmount += Number(sale.amount || 0);
      row.totalGst += Number(sale.gstAmount || 0);
      row.grandTotal += Number(sale.totalAmount || 0);
    });

    state.customerDashboard = {
      customer,
      totals,
      materialSummary: [...materialMap.values()],
      sales,
      balanceEntries
    };
  }
  refs.customerDashboardSelect.value = String(id);
  renderCustomerDashboard();
}

async function handleLogout() {
  try {
    await api("/api/auth/logout", { method: "POST" });
    state.me = null;
    setAuthView();
  } catch (error) {
    showError(error);
  }
}

function toSalesRows(sales) {
  return sales.map((sale) => ({
    Date: formatDate(sale.date),
    SlipNo: sale.slipNo,
    Customer: sale.customerName,
    VehicleNo: sale.vehicleNumber,
    Material: sale.material,
    Quantity: sale.quantity,
    RatePerUnit: sale.ratePerUnit,
    Amount: sale.amount,
    GST: sale.gstAmount,
    Total: sale.totalAmount
  }));
}

function toCustomerSalesRows(sales) {
  return sales.map((sale) => ({
    Date: formatDate(sale.date),
    SlipNo: sale.slipNo,
    VehicleNo: sale.vehicleNumber,
    Material: sale.material,
    Quantity: sale.quantity,
    RatePerUnit: sale.ratePerUnit,
    Amount: sale.amount,
    GST: sale.gstAmount,
    Total: sale.totalAmount
  }));
}

function exportExcel(fileName, sheets) {
  if (!window.XLSX) {
    showToast("Excel library not loaded.", "error");
    return;
  }
  const wb = XLSX.utils.book_new();
  sheets.forEach((sheet) => {
    const ws = XLSX.utils.json_to_sheet(sheet.rows);
    XLSX.utils.book_append_sheet(wb, ws, sheet.name);
  });
  XLSX.writeFile(wb, fileName);
}

function exportPdf(fileName, title, rows) {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    showToast("PDF library not loaded.", "error");
    return;
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF("l", "mm", "a4");
  doc.setFontSize(14);
  doc.text(title, 14, 12);
  doc.autoTable({
    head: [["Date", "SlipNo", "Customer", "Vehicle", "Material", "Qty", "Rate/Unit", "Amount", "GST", "Total"]],
    body: rows.map((row) => [
      row.Date,
      row.SlipNo,
      row.Customer,
      row.VehicleNo,
      row.Material,
      row.Quantity,
      row.RatePerUnit,
      row.Amount,
      row.GST,
      row.Total
    ]),
    startY: 18,
    styles: { fontSize: 8 }
  });
  doc.save(fileName);
}

function bindFormEvents() {
  refs.loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      const response = await api("/api/auth/login", {
        method: "POST",
        body: {
          username: refs.loginUsername.value.trim(),
          password: refs.loginPassword.value
        }
      });
      state.me = response.user;
      refs.loginForm.reset();
      setAuthView();
      await loadDashboard();
      await loadBalances();
      await loadCustomerDashboard(getPreferredCustomerDashboardId());
      await loadMonthly(refs.reportMonth.value);
      renderAll();
    } catch (error) {
      showError(error);
    }
  });

  refs.navLogoutBtn.addEventListener("click", handleLogout);

  refs.userForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await api("/api/users", {
        method: "POST",
        body: {
          username: refs.newUsername.value.trim(),
          password: refs.newPassword.value,
          role: refs.newRole.value
        }
      });
      refs.userForm.reset();
      showToast("New user created.", "success");
    } catch (error) {
      showError(error);
    }
  });

  refs.customerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await api("/api/customers", {
        method: "POST",
        body: {
          name: refs.customerName.value.trim(),
          address: refs.customerAddress.value.trim()
        }
      });
      refs.customerForm.reset();
      await loadDashboard();
      await loadBalances();
      await loadCustomerDashboard(getPreferredCustomerDashboardId());
      renderAll();
    } catch (error) {
      showError(error);
    }
  });

  refs.vehicleForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await api("/api/vehicles", {
        method: "POST",
        body: {
          vehicleNumber: refs.vehicleNumber.value.trim(),
          customerId: Number(refs.vehicleCustomer.value)
        }
      });
      refs.vehicleForm.reset();
      await loadDashboard();
      await loadBalances();
      await loadCustomerDashboard(getPreferredCustomerDashboardId());
      renderAll();
    } catch (error) {
      showError(error);
    }
  });

  refs.saleCustomer.addEventListener("change", () => renderVehicleOptionsForCustomer(refs.saleCustomer.value));
  const recalcSaleTotal = () => {
    const quantity = Number(refs.saleQuantity.value) || 0;
    const ratePerUnit = Number(refs.saleRatePerUnit.value) || 0;
    const amount = quantity * ratePerUnit;
    refs.saleAmount.value = amount.toFixed(2);
    const gst = Number(refs.saleGstAmount.value) || 0;
    refs.saleTotalAmount.value = (amount + gst).toFixed(2);
  };
  refs.saleQuantity.addEventListener("input", recalcSaleTotal);
  refs.saleRatePerUnit.addEventListener("input", recalcSaleTotal);
  refs.saleGstAmount.addEventListener("input", recalcSaleTotal);

  refs.salesForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await api("/api/sales", {
        method: "POST",
        body: {
          date: refs.saleDate.value,
          slipNo: refs.slipNo.value.trim(),
          customerId: Number(refs.saleCustomer.value),
          vehicleId: Number(refs.saleVehicle.value),
          material: refs.saleMaterial.value,
          quantity: Number(refs.saleQuantity.value),
          ratePerUnit: Number(refs.saleRatePerUnit.value),
          gstAmount: Number(refs.saleGstAmount.value)
        }
      });
      refs.salesForm.reset();
      refs.saleDate.value = new Date().toISOString().slice(0, 10);
      refs.saleTotalAmount.value = "";
      await loadDashboard();
      await loadMonthly(refs.reportMonth.value);
      await loadDaily(refs.reportDate.value);
      await loadBalances();
      await loadCustomerDashboard(getPreferredCustomerDashboardId());
      renderAll();
    } catch (error) {
      showError(error);
    }
  });

  refs.monthlyFilterForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await loadMonthly(refs.reportMonth.value);
    } catch (error) {
      showError(error);
    }
  });

  refs.dailyFilterForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await loadDaily(refs.reportDate.value);
    } catch (error) {
      showError(error);
    }
  });

  refs.balanceForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await api("/api/balances", {
        method: "POST",
        body: {
          entryDate: refs.balanceDate.value,
          customerId: Number(refs.balanceCustomer.value),
          entryType: refs.balanceType.value,
          amount: Number(refs.balanceAmount.value),
          note: refs.balanceNote.value.trim()
        }
      });
      refs.balanceForm.reset();
      refs.balanceDate.value = new Date().toISOString().slice(0, 10);
      refs.balanceType.value = "add";
      await loadDashboard();
      await loadBalances();
      await loadCustomerDashboard(getPreferredCustomerDashboardId());
      renderAll();
    } catch (error) {
      showError(error);
    }
  });

  refs.customerDashboardForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await loadCustomerDashboard(refs.customerDashboardSelect.value);
    } catch (error) {
      showError(error);
    }
  });

  refs.exportAllExcelBtn.addEventListener("click", () => {
    exportExcel("sales-dashboard-all.xlsx", [
      { name: "Customers", rows: state.customers.map((c) => ({ Name: c.name, Address: c.address, Created: formatDate(c.createdAt) })) },
      { name: "Vehicles", rows: state.vehicles.map((v) => ({ VehicleNo: v.vehicleNumber, CustomerName: v.customerName, Created: formatDate(v.createdAt) })) },
      { name: "Sales", rows: toSalesRows(state.sales) }
    ]);
  });

  refs.exportSalesExcelBtn.addEventListener("click", () => {
    exportExcel("sales-records.xlsx", [{ name: "Sales", rows: toSalesRows(state.sales) }]);
  });

  refs.exportMonthExcelBtn.addEventListener("click", () => {
    exportExcel(`monthly-report-${state.monthly.month || refs.reportMonth.value}.xlsx`, [
      { name: "Summary", rows: state.monthly.summary },
      { name: "Sales", rows: toSalesRows(state.monthly.sales) }
    ]);
  });

  refs.exportAllPdfBtn.addEventListener("click", () => {
    exportPdf("sales-dashboard-all.pdf", "All Sales Records", toSalesRows(state.sales));
  });

  refs.exportMonthPdfBtn.addEventListener("click", () => {
    exportPdf(`monthly-report-${state.monthly.month || refs.reportMonth.value}.pdf`, "Monthly Report", toSalesRows(state.monthly.sales));
  });

  refs.exportDayExcelBtn.addEventListener("click", () => {
    exportExcel(`daily-report-${state.daily.date || refs.reportDate.value}.xlsx`, [
      { name: "Summary", rows: state.daily.summary },
      { name: "Sales", rows: toSalesRows(state.daily.sales) }
    ]);
  });

  refs.exportDayPdfBtn.addEventListener("click", () => {
    exportPdf(`daily-report-${state.daily.date || refs.reportDate.value}.pdf`, "Daily Report", toSalesRows(state.daily.sales));
  });

  refs.exportCustomerExcelBtn.addEventListener("click", () => {
    const customerName = (state.customerDashboard.customer?.name || "customer").replace(/[\\/:*?"<>|]/g, "_");
    exportExcel(`customer-report-${customerName}.xlsx`, [
      {
        name: "Totals",
        rows: [
          {
            Customer: state.customerDashboard.customer?.name || "",
            Balance: Number(state.customerDashboard.totals.balance || 0).toFixed(2),
            SalesCount: state.customerDashboard.totals.salesCount || 0,
            TotalQuantity: Number(state.customerDashboard.totals.totalQty || 0).toFixed(2),
            GrandTotal: Number(state.customerDashboard.totals.grandTotal || 0).toFixed(2),
            GrandTotalWithBalance: Number(
              state.customerDashboard.totals.grandTotalWithBalance ??
                (Number(state.customerDashboard.totals.grandTotal || 0) + Number(state.customerDashboard.totals.balance || 0))
            ).toFixed(2)
          }
        ]
      },
      { name: "Material Summary", rows: state.customerDashboard.materialSummary || [] },
      { name: "Sales", rows: toCustomerSalesRows(state.customerDashboard.sales || []) },
      { name: "Transactions", rows: (state.customerDashboard.balanceEntries || []).map((entry) => ({ Date: formatDate(entry.entryDate), Type: entry.entryType, Amount: entry.amount, Note: entry.note || "" })) }
    ]);
  });

  refs.exportCustomerPdfBtn.addEventListener("click", () => {
    if (!state.customerDashboard.customer) {
      showToast("Please select a customer first.", "info");
      return;
    }
    if (!window.jspdf || !window.jspdf.jsPDF) {
      showToast("PDF library not loaded.", "error");
      return;
    }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF("l", "mm", "a4");
    const customerName = state.customerDashboard.customer.name;
    doc.setFontSize(14);
    doc.text(`Customer Report - ${customerName}`, 14, 12);

    doc.autoTable({
      startY: 18,
      head: [["Balance", "Sales Count", "Total Qty", "Grand Total", "Grand Total + Balance"]],
      body: [[
        money(state.customerDashboard.totals.balance),
        String(state.customerDashboard.totals.salesCount || 0),
        Number(state.customerDashboard.totals.totalQty || 0).toFixed(2),
        money(state.customerDashboard.totals.grandTotal),
        money(
          state.customerDashboard.totals.grandTotalWithBalance ??
            (Number(state.customerDashboard.totals.grandTotal || 0) + Number(state.customerDashboard.totals.balance || 0))
        )
      ]],
      styles: { fontSize: 9 }
    });

    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 6,
      head: [["Material", "Qty", "Amount", "GST", "Total"]],
      body: (state.customerDashboard.materialSummary || []).map((row) => [row.material, Number(row.totalQty || 0).toFixed(2), money(row.totalAmount), money(row.totalGst), money(row.grandTotal)]),
      styles: { fontSize: 8 }
    });

    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 6,
      head: [["Date", "Slip No", "Vehicle", "Material", "Qty", "Rate/Unit", "Amount", "GST", "Total"]],
      body: (state.customerDashboard.sales || []).map((sale) => [
        formatDate(sale.date),
        sale.slipNo,
        sale.vehicleNumber,
        sale.material,
        sale.quantity,
        money(sale.ratePerUnit),
        money(sale.amount),
        money(sale.gstAmount),
        money(sale.totalAmount)
      ]),
      styles: { fontSize: 8 }
    });

    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 6,
      head: [["Date", "Type", "Amount", "Note"]],
      body: (state.customerDashboard.balanceEntries || []).map((entry) => [formatDate(entry.entryDate), entry.entryType, money(entry.amount), entry.note || ""]),
      styles: { fontSize: 8 }
    });

    doc.save(`customer-report-${customerName.replace(/[\\/:*?"<>|]/g, "_")}.pdf`);
  });

  document.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-delete]");
    if (!btn) return;
    const type = btn.getAttribute("data-delete");
    const id = Number(btn.getAttribute("data-id"));
    if (!id || !type) return;

    try {
      if (type === "customer") {
        await api(`/api/customers/${id}`, { method: "DELETE" });
      } else if (type === "vehicle") {
        await api(`/api/vehicles/${id}`, { method: "DELETE" });
      } else if (type === "sale") {
        await api(`/api/sales/${id}`, { method: "DELETE" });
      } else if (type === "balance") {
        await api(`/api/balances/${id}`, { method: "DELETE" });
      }
      await loadDashboard();
      await loadBalances();
      await loadMonthly(refs.reportMonth.value);
      await loadDaily(refs.reportDate.value);
      await loadCustomerDashboard(getPreferredCustomerDashboardId());
      renderAll();
      showToast(`${type} record deleted.`, "success");
    } catch (error) {
      if (error.status === 404) {
        showToast(`Delete endpoint not found (${error.path}). Restart backend with latest code.`, "error");
        return;
      }
      showError(error);
    }
  });
}

async function init() {
  renderTabs();
  bindFormEvents();
  refs.saleDate.value = new Date().toISOString().slice(0, 10);
  refs.balanceDate.value = new Date().toISOString().slice(0, 10);
  refs.reportMonth.value = new Date().toISOString().slice(0, 7);
  refs.reportDate.value = new Date().toISOString().slice(0, 10);
  try {
    const me = await api("/api/auth/me");
    state.me = me.user;
    setAuthView();
    if (state.me) {
      await loadDashboard();
      await loadBalances();
      await loadCustomerDashboard(getPreferredCustomerDashboardId());
      await loadMonthly(refs.reportMonth.value);
      await loadDaily(refs.reportDate.value);
      renderAll();
    }
  } catch (error) {
    state.me = null;
    setAuthView();
  }
}

init();
