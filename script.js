
"use strict";

/* ==========================================
   NEXORA 4.0 — CORE SYSTEM
========================================== */

const STORAGE_KEY = "nexora_business_data";
const DOCS_KEY = "nexora_documents_v1";

const defaultData = {
  products: [],
  sales: []
};

let data = loadData();
let toastTimer;
let currentDocumentId = null;

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return { products: [], sales: [] };

    const parsed = JSON.parse(saved);

    return {
      products: Array.isArray(parsed.products) ? parsed.products : [],
      sales: Array.isArray(parsed.sales) ? parsed.sales : []
    };
  } catch (error) {
    console.error(error);
    return { products: [], sales: [] };
  }
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    showToast("Unable to save business data.");
  }
}

function loadDocuments() {
  try {
    const saved = JSON.parse(localStorage.getItem(DOCS_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

let documents = loadDocuments();

function saveDocuments() {
  try {
    localStorage.setItem(DOCS_KEY, JSON.stringify(documents));
    document.getElementById("saveStatus").textContent = "Saved locally";
    renderDocumentList();
  } catch {
    document.getElementById("saveStatus").textContent = "Save failed";
    showToast("Document storage is full.");
  }
}

/* ==========================================
   UTILITIES
========================================== */

function money(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(Number(value) || 0);
}

function createId() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showToast(message) {
  const toast = document.getElementById("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

function formatDate(date) {
  return new Date(date).toLocaleString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function getProduct(id) {
  return data.products.find(product => product.id === id);
}

/* ==========================================
   CINEMATIC INTRO
========================================== */

const cinematic = document.getElementById("cinematic");
const loginScreen = document.getElementById("loginScreen");
const application = document.getElementById("application");

let introFinished = false;

function finishIntro() {
  if (introFinished) return;

  introFinished = true;
  cinematic.classList.add("leaving");

  setTimeout(() => {
    cinematic.classList.add("hidden");
    openLogin();
  }, 1000);
}

document.getElementById("skipIntro")
  .addEventListener("click", finishIntro);

window.addEventListener("load", () => {
  setTimeout(finishIntro, 6500);
});

/* ==========================================
   LOGIN
========================================== */

const loginForm = document.getElementById("loginForm");
const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const rememberMe = document.getElementById("rememberMe");

function openLogin() {
  loginScreen.classList.remove("hidden");

  const remembered = localStorage.getItem(
    "nexora_remembered_email"
  );

  if (remembered) {
    loginEmail.value = remembered;
    rememberMe.checked = true;
  }
}

loginForm.addEventListener("submit", event => {
  event.preventDefault();

  const email = loginEmail.value.trim();
  const password = loginPassword.value;

  if (!email || !password) return;

  if (rememberMe.checked) {
    localStorage.setItem("nexora_remembered_email", email);
  } else {
    localStorage.removeItem("nexora_remembered_email");
  }

  loginPassword.value = "";

  loginScreen.classList.add("hidden");
  application.classList.remove("hidden");

  renderAll();
  renderDocumentList();

  showToast("Welcome to NEXORA 4.0!");
});

document.getElementById("logoutButton")
  .addEventListener("click", () => {
    application.classList.add("hidden");
    loginScreen.classList.remove("hidden");
    loginPassword.value = "";
  });

/*
  DEMO LOGIN ONLY.

  This is not secure authentication.
  Do not use it to protect real business data.
*/

/* ==========================================
   NAVIGATION
========================================== */

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle("active", page.id === pageId);
  });

  document.querySelectorAll(".nav-button").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === pageId
    );
  });

  if (pageId === "dashboard") renderDashboard();
  if (pageId === "inventory") renderInventory();
  if (pageId === "sales") renderSaleOptions();
  if (pageId === "history") renderHistory();
  if (pageId === "docs") {
    updateWordCount();
    renderDocumentList();
  }
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

/* ==========================================
   INVENTORY MANAGEMENT
========================================== */

const productForm = document.getElementById("productForm");

productForm.addEventListener("submit", event => {
  event.preventDefault();

  const name = document.getElementById("productName").value.trim();
  const price = Number(document.getElementById("productPrice").value);
  const stock = Number(document.getElementById("productStock").value);

  const editingId = document.getElementById("editingProductId").value;

  if (!name || !Number.isFinite(price) || price <= 0 ||
      !Number.isInteger(stock) || stock < 0) {
    showToast("Enter valid product information.");
    return;
  }

  if (editingId) {
    const product = getProduct(editingId);

    if (!product) return;

    product.name = name;
    product.price = price;
    product.stock = stock;

    showToast("Product updated!");
  } else {
    data.products.push({
      id: createId(),
      name,
      price,
      stock,
      createdAt: new Date().toISOString()
    });

    showToast("Product added!");
  }

  saveData();
  resetProductForm();
  renderAll();
});

function editProduct(id) {
  const product = getProduct(id);
  if (!product) return;

  document.getElementById("editingProductId").value = id;
  document.getElementById("productName").value = product.name;
  document.getElementById("productPrice").value = product.price;
  document.getElementById("productStock").value = product.stock;

  document.getElementById("productFormTitle").textContent = "Edit Product";
  document.getElementById("saveProductButton").textContent = "SAVE CHANGES";
  document.getElementById("cancelEdit").classList.remove("hidden");

  productForm.scrollIntoView({ behavior: "smooth" });
}

function resetProductForm() {
  productForm.reset();

  document.getElementById("editingProductId").value = "";
  document.getElementById("productFormTitle").textContent = "Add New Product";
  document.getElementById("saveProductButton").textContent = "ADD PRODUCT +";
  document.getElementById("cancelEdit").classList.add("hidden");
}

document.getElementById("cancelEdit")
  .addEventListener("click", resetProductForm);

function deleteProduct(id) {
  const product = getProduct(id);
  if (!product) return;

  if (!confirm(`Delete "${product.name}" from inventory?`)) return;

  data.products = data.products.filter(item => item.id !== id);

  saveData();
  renderAll();
  showToast("Product deleted.");
}

function renderInventory() {
  const table = document.getElementById("productTable");

  document.getElementById("inventoryCount").textContent =
    `${data.products.length} PRODUCTS`;

  if (!data.products.length) {
    table.innerHTML = `
      <tr>
        <td colspan="5" class="empty-state">
          No products yet. Add your first product above.
        </td>
      </tr>`;
    return;
  }

  table.innerHTML = data.products.map(product => {
    let status = "In Stock";
    let statusClass = "";

    if (product.stock === 0) {
      status = "Out of Stock";
      statusClass = "out";
    } else if (product.stock <= 5) {
      status = "Low Stock";
      statusClass = "low";
    }

    return `
      <tr>
        <td><strong>${escapeHTML(product.name)}</strong></td>
        <td>${money(product.price)}</td>
        <td>${product.stock}</td>
        <td><span class="status ${statusClass}">${status}</span></td>
        <td>
          <button class="table-action" data-edit="${escapeHTML(product.id)}">EDIT</button>
          <button class="table-action delete" data-delete="${escapeHTML(product.id)}">DELETE</button>
        </td>
      </tr>`;
  }).join("");
}

/* ==========================================
   SALES
========================================== */

function renderSaleOptions() {
  const select = document.getElementById("saleProduct");

  select.innerHTML = '<option value="">Choose a product...</option>';

  data.products.forEach(product => {
    if (product.stock <= 0) return;

    const option = document.createElement("option");

    option.value = product.id;
    option.textContent =
      `${product.name} — ${money(product.price)} (${product.stock} available)`;

    select.appendChild(option);
  });

  updateSaleTotal();
}

function updateSaleTotal() {
  const id = document.getElementById("saleProduct").value;
  const quantity = Number(document.getElementById("saleQuantity").value);

  const product = getProduct(id);

  const total = product && quantity > 0
    ? product.price * quantity
    : 0;

  document.getElementById("saleTotal").textContent = money(total);
}

document.getElementById("saleProduct")
  .addEventListener("change", updateSaleTotal);

document.getElementById("saleQuantity")
  .addEventListener("input", updateSaleTotal);

document.getElementById("saleForm")
  .addEventListener("submit", event => {
    event.preventDefault();

    const productId = document.getElementById("saleProduct").value;
    const quantity = Number(document.getElementById("saleQuantity").value);
    const product = getProduct(productId);

    const message = document.getElementById("saleMessage");

    if (!product) {
      message.textContent = "Select a valid product.";
      return;
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      message.textContent = "Enter a valid quantity.";
      return;
    }

    if (quantity > product.stock) {
      message.textContent = `Only ${product.stock} units are available.`;
      return;
    }

    const total = product.price * quantity;

    product.stock -= quantity;

    data.sales.unshift({
      id: createId(),
      productId: product.id,
      productName: product.name,
      quantity,
      price: product.price,
      total,
      date: new Date().toISOString()
    });

    saveData();

    event.target.reset();
    document.getElementById("saleQuantity").value = 1;
    message.textContent = "Transaction completed successfully!";

    renderAll();
    showToast(`Sale recorded: ${money(total)}`);
  });

/* ==========================================
   SALES HISTORY
========================================== */

function renderHistory() {
  const table = document.getElementById("historyTable");

  document.getElementById("historyCount").textContent =
    `${data.sales.length} TRANSACTIONS`;

  if (!data.sales.length) {
    table.innerHTML = `
      <tr>
        <td colspan="4" class="empty-state">
          No sales recorded yet.
        </td>
      </tr>`;
    return;
  }

  table.innerHTML = data.sales.map(sale => `
    <tr>
      <td><strong>${escapeHTML(sale.productName || "Product")}</strong></td>
      <td>${Number(sale.quantity) || 0}</td>
      <td><strong>${money(sale.total)}</strong></td>
      <td>${escapeHTML(formatDate(sale.date))}</td>
    </tr>
  `).join("");
}

/* ==========================================
   DASHBOARD
========================================== */

function renderDashboard() {
  const revenue = data.sales.reduce(
    (sum, sale) => sum + (Number(sale.total) || 0), 0
  );

  document.getElementById("totalRevenue").textContent = money(revenue);
  document.getElementById("totalOrders").textContent = data.sales.length;
  document.getElementById("totalProducts").textContent = data.products.length;

  document.getElementById("lowStockCount").textContent =
    data.products.filter(product => product.stock <= 5).length;

  document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString([], {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    });

  renderChart();
  renderInventorySummary();
  renderRecentActivity();
}

function renderChart() {
  const chart = document.getElementById("revenueChart");
  const days = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setHours(0,0,0,0);
    date.setDate(date.getDate() - i);

    const total = data.sales
      .filter(sale =>
        new Date(sale.date).toDateString() === date.toDateString()
      )
      .reduce((sum, sale) => sum + (Number(sale.total) || 0), 0);

    days.push({
      label: date.toLocaleDateString([], { weekday: "short" }),
      total
    });
  }

  const max = Math.max(...days.map(day => day.total), 1);

  chart.innerHTML = days.map(day => {
    const height = day.total === 0
      ? 3
      : Math.max(5, day.total / max * 100);

    return `
      <div class="chart-column" title="${money(day.total)}">
        <div class="chart-bar" style="height:${height}%"></div>
        <span>${day.label}</span>
      </div>`;
  }).join("");
}

function renderInventorySummary() {
  const totalUnits = data.products.reduce(
    (sum, product) => sum + product.stock, 0
  );

  const low = data.products.filter(
    product => product.stock > 0 && product.stock <= 5
  ).length;

  const out = data.products.filter(
    product => product.stock === 0
  ).length;

  document.getElementById("inventorySummary").innerHTML = `
    <div class="summary-row">
      <span>Total inventory units</span><strong>${totalUnits}</strong>
    </div>
    <div class="summary-row">
      <span>Products in stock</span>
      <strong>${data.products.filter(p => p.stock > 0).length}</strong>
    </div>
    <div class="summary-row">
      <span>Low stock alerts</span><strong>${low}</strong>
    </div>
    <div class="summary-row">
      <span>Out of stock</span><strong>${out}</strong>
    </div>`;
}

function renderRecentActivity() {
  const container = document.getElementById("recentActivity");

  if (!data.sales.length) {
    container.innerHTML =
      '<div class="empty-state">Your latest sales will appear here.</div>';
    return;
  }

  container.innerHTML = data.sales.slice(0,5).map(sale => `
    <div class="activity-row">
      <div>
        <strong>${escapeHTML(sale.productName || "Product")}</strong>
        <small>${sale.quantity} unit(s) · ${escapeHTML(formatDate(sale.date))}</small>
      </div>
      <strong>${money(sale.total)}</strong>
    </div>
  `).join("");
}

/* ==========================================
   TABLE ACTIONS
========================================== */

document.addEventListener("click", event => {
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");

  if (editButton) editProduct(editButton.dataset.edit);
  if (deleteButton) deleteProduct(deleteButton.dataset.delete);
});

/* ==========================================
   NEXORA DOCS — DOCUMENT ENGINE
========================================== */

const editor = document.getElementById("documentEditor");
const documentTitle = document.getElementById("documentTitle");

function updateWordCount() {
  const text = editor.innerText.trim();

  const words = text
    ? text.split(/\s+/).filter(Boolean).length
    : 0;

  document.getElementById("wordCount").textContent =
    `${words} words`;

  document.getElementById("characterCount").textContent =
    `${text.length} characters`;
}

function getCurrentDocument() {
  return {
    id: currentDocumentId || createId(),
    title: documentTitle.value.trim() || "Untitled Document",
    content: editor.innerHTML,
    updatedAt: new Date().toISOString()
  };
}

function saveCurrentDocument() {
  const doc = getCurrentDocument();

  currentDocumentId = doc.id;

  const existing = documents.findIndex(item => item.id === doc.id);

  if (existing >= 0) {
    documents[existing] = doc;
  } else {
    documents.unshift(doc);
  }

  saveDocuments();
}

function openDocument(id) {
  const doc = documents.find(item => item.id === id);
  if (!doc) return;

  currentDocumentId = doc.id;
  documentTitle.value = doc.title;
  editor.innerHTML = doc.content;

  updateWordCount();

  document.getElementById("saveStatus").textContent = "Document opened";

  showToast("Document opened.");
}

function newDocument() {
  currentDocumentId = null;
  documentTitle.value = "Untitled Document";
  editor.innerHTML = "";

  updateWordCount();

  document.getElementById("saveStatus").textContent = "New document";

  showToast("New document created.");
}

function renderDocumentList() {
  const container = document.getElementById("documentList");

  if (!documents.length) {
    container.innerHTML =
      '<p class="muted">No saved documents yet.</p>';
    return;
  }

  container.innerHTML = documents.map(doc => `
    <div class="document-item">
      <div>
        <strong>${escapeHTML(doc.title)}</strong>
        <small style="display:block;color:#89849d;margin-top:4px">
          ${escapeHTML(new Date(doc.updatedAt).toLocaleDateString())}
        </small>
      </div>
      <div>
        <button data-open-doc="${escapeHTML(doc.id)}">OPEN</button>
        <button data-delete-doc="${escapeHTML(doc.id)}">DELETE</button>
      </div>
    </div>
  `).join("");
}

/* Autosave when writing */

let autosaveDelay;

function scheduleDocumentSave() {
  updateWordCount();

  document.getElementById("saveStatus").textContent = "Saving...";

  clearTimeout(autosaveDelay);

  autosaveDelay = setTimeout(() => {
    saveCurrentDocument();
  }, 700);
}

editor.addEventListener("input", scheduleDocumentSave);

documentTitle.addEventListener("input", scheduleDocumentSave);

document.getElementById("saveDocument")
  .addEventListener("click", () => {
    saveCurrentDocument();
    showToast("Document saved.");
  });

document.getElementById("newDocument")
  .addEventListener("click", () => {
    if (editor.innerText.trim() &&
        !confirm("Create a new document? Save your current work first if needed.")) {
      return;
    }

    newDocument();
  });

document.getElementById("documentList")
  .addEventListener("click", event => {
    const openButton = event.target.closest("[data-open-doc]");
    const deleteButton = event.target.closest("[data-delete-doc]");

    if (openButton) {
      if (editor.innerText.trim() &&
          !confirm("Open another document? Your current document is autosaved.")) {
        return;
      }

      saveCurrentDocumentIfNeeded();
      openDocument(openButton.dataset.openDoc);
    }

    if (deleteButton) {
      const id = deleteButton.dataset.deleteDoc;

      if (!confirm("Delete this document permanently?")) return;

      documents = documents.filter(doc => doc.id !== id);

      if (currentDocumentId === id) newDocument();

      saveDocuments();
      showToast("Document deleted.");
    }
  });

function saveCurrentDocumentIfNeeded() {
  if (editor.innerText.trim() || currentDocumentId) {
    saveCurrentDocument();
  }
}

/* ==========================================
   DOCUMENT FORMATTING
========================================== */

document.querySelectorAll("[data-command]").forEach(button => {
  button.addEventListener("click", () => {
    editor.focus();

    document.execCommand(
      button.dataset.command,
      false,
      null
    );

    scheduleDocumentSave();
  });
});

document.getElementById("clearFormat")
  .addEventListener("click", () => {
    editor.focus();
    document.execCommand("removeFormat", false, null);
    scheduleDocumentSave();
  });

/* ==========================================
   DOCUMENT EXPORT
========================================== */

function downloadText(filename, content) {
  const blob = new Blob([content], {
    type: "text/plain;charset=utf-8"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  link.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.getElementById("exportDocument")
  .addEventListener("click", () => {
    const title = documentTitle.value.trim() || "Nexora Document";

    downloadText(
      `${title.replace(/[\\/:*?"<>|]/g, "-")}.txt`,
      editor.innerText
    );

    showToast("Document exported.");
  });

document.getElementById("printDocument")
  .addEventListener("click", () => {
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      showToast("Allow popups to print documents.");
      return;
    }

    const safeTitle = escapeHTML(documentTitle.value);

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${safeTitle}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            max-width: 850px;
            margin: 50px auto;
            padding: 20px;
            color: #222;
            line-height: 1.7;
          }
          h1 { margin-bottom: 30px; }
        </style>
      </head>
      <body>
        <h1>${safeTitle}</h1>
        <main>${editor.innerHTML}</main>
      </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  });

/* ==========================================
   SMART SPELLING CORRECTIONS
========================================== */

/*
  This is a built-in rule-based correction system,
  not an AI service.

  Browser spellcheck is also enabled in the editor.
*/

const corrections = {
  "teh": "the",
  "adn": "and",
  "taht": "that",
  "thier": "their",
  "recieve": "receive",
  "seperate": "separate",
  "definately": "definitely",
  "occured": "occurred",
  "untill": "until",
  "wich": "which",
  "becuase": "because",
  "alot": "a lot",
  "begining": "beginning",
  "succesful": "successful",
  "enviroment": "environment",
  "goverment": "government",
  "managment": "management",
  "buisness": "business",
  "recomend": "recommend",
  "immediatly": "immediately",
  "thier": "their"
};

function findCorrections(text) {
  const found = [];

  for (const [wrong, right] of Object.entries(corrections)) {
    const regex = new RegExp(`\\b${wrong}\\b`, "gi");

    let match;

    while ((match = regex.exec(text)) !== null) {
      found.push({
        wrong: match[0],
        right,
        index: match.index
      });
    }
  }

  return found;
}

function applyCorrection(item) {
  const text = editor.innerText;

  const before = text.slice(0, item.index);
  const after = text.slice(item.index + item.wrong.length);

  editor.innerText = before + item.right + after;

  scheduleDocumentSave();
  runWritingReview();
  showToast("Correction applied.");
}

/* ==========================================
   WRITING RECOMMENDATIONS
========================================== */

function getRecommendations(text) {
  const suggestions = [];

  if (text.length < 100) {
    suggestions.push({
      title: "Add more detail",
      description: "Consider explaining your main idea with additional supporting information."
    });
  }

  if (text && !/[.!?]$/.test(text.trim())) {
    suggestions.push({
      title: "Check your ending",
      description: "Your document may need punctuation at the end."
    });
  }

  if (/\b(very very|really really|good good)\b/i.test(text)) {
    suggestions.push({
      title: "Reduce repetition",
      description: "Consider using a more precise word instead of repeating the same expression."
    });
  }

  if (/\b(thing|stuff)\b/i.test(text)) {
    suggestions.push({
      title: "Improve word choice",
      description: "Try replacing vague words like 'thing' or 'stuff' with specific descriptions."
    });
  }

  const sentences = text.split(/[.!?]+/).filter(s => s.trim());

  const longSentences = sentences.filter(
    sentence => sentence.trim().split(/\s+/).length > 30
  );

  if (longSentences.length) {
    suggestions.push({
      title: "Shorten long sentences",
      description: "Some sentences are longer than 30 words. Splitting them may improve readability."
    });
  }

  if (/\bi\b/.test(text)) {
    suggestions.push({
      title: "Check capitalization",
      description: "Make sure the pronoun 'I' is capitalized."
    });
  }

  if (text && !/[.!?]/.test(text)) {
    suggestions.push({
      title: "Sentence structure",
      description: "Add punctuation to help organize your ideas."
    });
  }

  if (!text.trim()) {
    suggestions.push({
      title: "Start writing",
      description: "Enter some text to receive writing recommendations."
    });
  }

  if (text.trim() && suggestions.length === 0) {
    suggestions.push({
      title: "Looking good!",
      description: "No basic writing improvements were detected. You can still review your document manually."
    });
  }

  return suggestions;
}

/* ==========================================
   WRITING REVIEW
========================================== */

function runWritingReview() {
  const text = editor.innerText;

  const found = findCorrections(text);
  const recommendations = getRecommendations(text);

  const correctionList = document.getElementById("correctionList");
  const recommendationList = document.getElementById("recommendationList");

  document.getElementById("reviewStatus").textContent =
    `${found.length} possible spelling issue(s) found`;

  if (!found.length) {
    correctionList.innerHTML =
      '<div class="suggestion">No matches from the built-in spelling rules.</div>';
  } else {
    correctionList.innerHTML = found.slice(0,30).map((item,index) => `
      <div class="suggestion">
        <strong>${escapeHTML(item.wrong)} → ${escapeHTML(item.right)}</strong>
        Possible spelling correction.
        <button data-fix-index="${index}">APPLY</button>
      </div>
    `).join("");
  }

  recommendationList.innerHTML = recommendations.map(item => `
    <div class="suggestion">
      <strong>${escapeHTML(item.title)}</strong>
      ${escapeHTML(item.description)}
    </div>
  `).join("");

  document.getElementById("correctionList").dataset.items =
    JSON.stringify(found.slice(0,30));
}

document.getElementById("reviewWriting")
  .addEventListener("click", () => {
    runWritingReview();
    showToast("Writing review completed.");
  });

document.getElementById("correctionList")
  .addEventListener("click", event => {
    const button = event.target.closest("[data-fix-index]");
    if (!button) return;

    const items = JSON.parse(
      document.getElementById("correctionList").dataset.items || "[]"
    );

    const item = items[Number(button.dataset.fixIndex)];

    if (item) applyCorrection(item);
  });

/* ==========================================
   BUSINESS BACKUP
========================================== */

document.getElementById("exportBusiness")
  .addEventListener("click", () => {
    const backup = {
      version: "4.0",
      exportedAt: new Date().toISOString(),
      businessData: data,
      documents
    };

    downloadText(
      "nexora-business-backup.json",
      JSON.stringify(backup, null, 2)
    );

    showToast("Business backup exported.");
  });

/* ==========================================
   RENDER EVERYTHING
========================================== */

function renderAll() {
  renderDashboard();
  renderInventory();
  renderSaleOptions();
  renderHistory();
}

/* ==========================================
   STARTUP
========================================== */

updateWordCount();

console.log("NEXORA 4.0 INITIALIZED");
console.log("BUSINESS SYSTEM READY");
console.log("NEXORA DOCS READY");
