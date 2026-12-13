
"use strict";

/* ==========================================
   NEXORA 4.1
   BUSINESS APP + SOUNDTRACK 2.0
========================================== */

const STORAGE_KEY = "nexora_business_data";
const DOCS_KEY = "nexora_docs_v1";
const SETTINGS_KEY = "nexora_settings_v1";

const $ = id => document.getElementById(id);

/* ==========================================
   DATA STORAGE
========================================== */

function loadData(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

let data = loadData(STORAGE_KEY, {
  products: [],
  sales: []
});

if (!Array.isArray(data.products)) data.products = [];
if (!Array.isArray(data.sales)) data.sales = [];

let settings = loadData(SETTINGS_KEY, {
  workspace: "My Business"
});

let documents = loadData(DOCS_KEY, {
  title: "Untitled document",
  content: ""
});

let currentPage = "dashboard";

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function saveDocuments() {
  localStorage.setItem(DOCS_KEY, JSON.stringify(documents));
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

/* ==========================================
   NOTIFICATIONS
========================================== */

let toastTimer;

function toast(message) {
  const element = $("toast");
  if (!element) return;

  element.textContent = message;
  element.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    element.classList.remove("show");
  }, 2600);
}

function money(value) {
  return Number(value).toLocaleString("en-US", {
    style: "currency",
    currency: "USD"
  });
}

/* ==========================================
   HTML SAFETY
========================================== */

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

/* ==========================================
   DOWNLOAD HELPER
========================================== */

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ==========================================
   NEXORA SOUNDTRACK 2.0
   CINEMATIC DREAMY SYNTH ENGINE
========================================== */

let audioContext = null;
let masterGain = null;

let musicStarted = false;
let musicMuted = false;
let musicVolume = 0.35;

let musicTimer = null;
let musicGeneration = 0;
let chordIndex = 0;

const CHORD_INTERVAL = 7000;
const PAD_DURATION = 8.4;

/* Original chord progression preserved:
   Cmaj7 → Am7 → Fmaj7 → G6
*/

const chords = [
  [130.81, 164.81, 196.00, 246.94],
  [110.00, 146.83, 174.61, 220.00],
  [123.47, 155.56, 185.00, 233.08],
  [98.00, 130.81, 164.81, 196.00]
];

function initializeMusic() {
  if (audioContext) return true;

  const AudioClass =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioClass) {
    const button = $("music-toggle");
    if (button) button.textContent = "♪ AUDIO UNAVAILABLE";
    return false;
  }

  try {
    audioContext = new AudioClass();

    masterGain = audioContext.createGain();
    masterGain.gain.value = 0;

    masterGain.connect(audioContext.destination);

    return true;
  } catch {
    audioContext = null;
    masterGain = null;
    return false;
  }
}

/* Smooth gain envelope helper */

function setEnvelope(gain, start, peak, attack, release, duration) {
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(peak, start + attack);
  gain.gain.setValueAtTime(
    peak,
    start + duration - release
  );
  gain.gain.linearRampToValueAtTime(
    0,
    start + duration
  );
}

/* ==========================================
   DREAMY CHORD PADS
========================================== */

function createDreamyPad(frequency, duration = PAD_DURATION, volume = 0.065) {
  const now = audioContext.currentTime;

  const oscillator = audioContext.createOscillator();
  const second = audioContext.createOscillator();

  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();

  oscillator.type = "sine";
  second.type = "triangle";

  oscillator.frequency.setValueAtTime(frequency, now);
  second.frequency.setValueAtTime(frequency * 1.003, now);

  /* Gentle detuning creates a fuller sound. */
  oscillator.detune.setValueAtTime(-3, now);
  second.detune.setValueAtTime(4, now);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(850, now);
  filter.Q.setValueAtTime(0.5, now);

  setEnvelope(
    gain,
    now,
    volume,
    2.4,
    2.0,
    duration
  );

  oscillator.connect(filter);
  second.connect(filter);

  filter.connect(gain);
  gain.connect(masterGain);

  oscillator.start(now);
  second.start(now);

  oscillator.stop(now + duration + 0.1);
  second.stop(now + duration + 0.1);
}

/* ==========================================
   ATMOSPHERIC BACKGROUND LAYER
========================================== */

function createAtmosphere(frequency, duration = PAD_DURATION) {
  const now = audioContext.currentTime;

  const oscillator = audioContext.createOscillator();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency * 2, now);
  oscillator.detune.setValueAtTime(-7, now);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(430, now);

  setEnvelope(
    gain,
    now,
    0.012,
    3.0,
    2.5,
    duration
  );

  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);

  oscillator.start(now);
  oscillator.stop(now + duration + 0.1);
}

/* ==========================================
   DREAMY BELL NOTES
========================================== */

function createDreamyBell(frequency, volume = 0.025) {
  const now = audioContext.currentTime;

  const oscillator = audioContext.createOscillator();
  const overtone = audioContext.createOscillator();

  const gain = audioContext.createGain();

  oscillator.type = "sine";
  overtone.type = "sine";

  oscillator.frequency.setValueAtTime(frequency, now);
  overtone.frequency.setValueAtTime(frequency * 2.01, now);

  setEnvelope(
    gain,
    now,
    volume,
    0.08,
    3.8,
    4.2
  );

  oscillator.connect(gain);
  overtone.connect(gain);

  gain.connect(masterGain);

  oscillator.start(now);
  overtone.start(now);

  oscillator.stop(now + 4.3);
  overtone.stop(now + 4.3);
}

/* ==========================================
   SOFT BASS LAYER
========================================== */

function createDreamyBass(frequency) {
  const now = audioContext.currentTime;

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency / 2, now);

  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.035, now + 1.2);
  gain.gain.setTargetAtTime(0.001, now + 3.5, 0.5);

  oscillator.connect(gain);
  gain.connect(masterGain);

  oscillator.start(now);
  oscillator.stop(now + 5);
}

/* ==========================================
   CINEMATIC OPENING SHIMMER
========================================== */

function createOpeningShimmer() {
  if (!audioContext || !masterGain) return;

  const now = audioContext.currentTime;

  const notes = [523.25, 659.25, 783.99];

  notes.forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, now);

    const start = now + index * 0.45;

    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.018, start + 1.2);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      start + 5
    );

    oscillator.connect(gain);
    gain.connect(masterGain);

    oscillator.start(start);
    oscillator.stop(start + 5.1);
  });
}

/* ==========================================
   PLAY CHORD PROGRESSION
========================================== */

function playDreamyChord(generation) {
  if (
    !audioContext ||
    audioContext.state !== "running" ||
    !musicStarted ||
    generation !== musicGeneration
  ) {
    return;
  }

  const chord = chords[chordIndex];

  chord.forEach((frequency, index) => {
    createDreamyPad(
      frequency,
      PAD_DURATION,
      index === 0 ? 0.07 : 0.055
    );

    if (index === 0 || index === 2) {
      createAtmosphere(frequency);
    }
  });

  createDreamyBass(chord[0]);

  /* Gentle melody notes, not on every chord. */
  if (chordIndex === 0 || chordIndex === 2) {
    createDreamyBell(chord[2] * 2);
  } else {
    createDreamyBell(chord[1] * 2, 0.018);
  }

  chordIndex = (chordIndex + 1) % chords.length;

  /* Overlapping pads make the chord changes seamless. */
  musicTimer = setTimeout(() => {
    playDreamyChord(generation);
  }, CHORD_INTERVAL);
}

/* ==========================================
   START SOUNDTRACK
========================================== */

async function startOpeningMusic() {
  if (!initializeMusic()) return;

  try {
    if (audioContext.state === "suspended") {
      await audioContext.resume();
    }

    if (audioContext.state !== "running") return;

    if (musicStarted) {
      updateMusicVolume();
      return;
    }

    musicStarted = true;
    musicGeneration++;

    const generation = musicGeneration;
    const now = audioContext.currentTime;

    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(0, now);

    if (musicMuted) {
      masterGain.gain.setValueAtTime(0, now);
    } else {
      /* Cinematic rise, gentle swell, then settle. */
      const openingLevel = Math.min(musicVolume * 1.15, 0.8);

      masterGain.gain.linearRampToValueAtTime(
        openingLevel,
        now + 7
      );

      masterGain.gain.setTargetAtTime(
        musicVolume,
        now + 8,
        1.8
      );
    }

    chordIndex = 0;

    createOpeningShimmer();
    playDreamyChord(generation);

    updateMusicButton();

  } catch (error) {
    musicStarted = false;
  }
}

/* ==========================================
   STOP SOUNDTRACK
========================================== */

function stopOpeningMusic() {
  if (!audioContext || !masterGain) return;

  musicGeneration++;
  clearTimeout(musicTimer);

  const now = audioContext.currentTime;

  masterGain.gain.cancelScheduledValues(now);

  masterGain.gain.setTargetAtTime(
    0,
    now,
    0.8
  );

  musicStarted = false;

  updateMusicButton();
}

/* ==========================================
   VOLUME CONTROL
========================================== */

function updateMusicVolume() {
  if (!audioContext || !masterGain) return;

  const now = audioContext.currentTime;

  masterGain.gain.cancelScheduledValues(now);

  const targetVolume =
    musicMuted || !musicStarted ? 0 : musicVolume;

  masterGain.gain.setTargetAtTime(
    targetVolume,
    now,
    0.35
  );
}

function updateMusicButton() {
  const button = $("music-toggle");
  if (!button) return;

  button.textContent =
    musicMuted ? "♪ SOUND OFF" : "♪ SOUND ON";
}

/* ==========================================
   MUSIC CONTROLS
========================================== */

if ($("music-volume")) {
  musicVolume = Number($("music-volume").value) / 100;

  if (!Number.isFinite(musicVolume)) {
    musicVolume = 0.35;
  }

  $("music-volume").addEventListener("input", event => {
    musicVolume = Number(event.target.value) / 100;
    updateMusicVolume();
  });
}

if ($("music-toggle")) {
  $("music-toggle").addEventListener("click", async () => {
    musicMuted = !musicMuted;

    if (!musicMuted && !musicStarted) {
      await startOpeningMusic();
    }

    updateMusicVolume();
    updateMusicButton();
  });
}

if ($("settings-mute")) {
  $("settings-mute").addEventListener("click", async () => {
    musicMuted = !musicMuted;

    if (!musicMuted && !musicStarted) {
      await startOpeningMusic();
    }

    updateMusicVolume();
    updateMusicButton();

    toast(musicMuted ? "Music muted." : "Music enabled.");
  });
}

/* ==========================================
   CINEMATIC INTRO
========================================== */

async function showLogin() {
  const cinematic = $("cinematic");
  const loginScreen = $("login-screen");

  if (cinematic) cinematic.classList.add("hidden");
  if (loginScreen) loginScreen.classList.remove("hidden");

  /* Start audio after the user's button click. */
  startOpeningMusic();
}

if ($("enter-button")) {
  $("enter-button").addEventListener("click", showLogin);
}

if ($("skip-intro")) {
  $("skip-intro").addEventListener("click", showLogin);
}

/* ==========================================
   LOGIN
========================================== */

const rememberedEmail =
  localStorage.getItem("nexora_remembered_email");

if (rememberedEmail && $("login-email")) {
  $("login-email").value = rememberedEmail;

  if ($("remember-me")) {
    $("remember-me").checked = true;
  }
}

if ($("login-form")) {
  $("login-form").addEventListener("submit", event => {
    event.preventDefault();

    const email = $("login-email").value.trim();
    const password = $("login-password").value;

    if (!email || !password) return;

    if ($("remember-me").checked) {
      localStorage.setItem("nexora_remembered_email", email);
    } else {
      localStorage.removeItem("nexora_remembered_email");
    }

    $("profile-name").textContent = email.split("@")[0];

    $("login-screen").classList.add("hidden");
    $("app").classList.remove("hidden");

    stopOpeningMusic();

    renderApp();
    toast("Welcome to NEXORA 4.1");
  });
}

if ($("logout-button")) {
  $("logout-button").addEventListener("click", () => {
    $("app").classList.add("hidden");
    $("login-screen").classList.remove("hidden");

    if ($("login-password")) {
      $("login-password").value = "";
    }
  });
}

/* ==========================================
   PAGE NAVIGATION
========================================== */

function showPage(page) {
  if (!$(page)) return;

  currentPage = page;

  document.querySelectorAll(".page").forEach(section => {
    section.classList.toggle("active", section.id === page);
  });

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  const titles = {
    dashboard: "Dashboard",
    inventory: "Inventory",
    sales: "Sales",
    history: "Sales History",
    docs: "NEXORA Docs",
    settings: "Settings"
  };

  if ($("page-title")) {
    $("page-title").textContent = titles[page] || "NEXORA";
  }

  if (page === "dashboard") renderDashboard();
  if (page === "inventory") renderInventory();
  if (page === "sales") renderSaleOptions();
  if (page === "history") renderHistory();
  if (page === "docs") renderDocuments();
  if (page === "settings") renderSettings();
}

document.querySelectorAll(".nav-btn").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.go);
  });
});

/* ==========================================
   DASHBOARD
========================================== */

function renderDashboard() {
  const revenue = data.sales.reduce(
    (total, sale) => total + Number(sale.total || 0),
    0
  );

  const lowStock = data.products.filter(
    product => Number(product.stock) <= 5
  ).length;

  if ($("total-revenue")) {
    $("total-revenue").textContent = money(revenue);
  }

  if ($("total-orders")) {
    $("total-orders").textContent = data.sales.length;
  }

  if ($("total-products")) {
    $("total-products").textContent = data.products.length;
  }

  if ($("low-stock")) {
    $("low-stock").textContent = lowStock;
  }

  const recent = [...data.sales].reverse().slice(0, 5);

  if (!$("recent-sales")) return;

  if (!recent.length) {
    $("recent-sales").innerHTML =
      '<div class="empty-state">No sales recorded yet.</div>';
    return;
  }

  $("recent-sales").innerHTML = recent.map(sale => `
    <div style="display:flex;justify-content:space-between;padding:14px 0;border-bottom:1px solid var(--border);font-size:12px">
      <span>${escapeHTML(sale.product)}</span>
      <strong style="color:var(--light)">${money(sale.total)}</strong>
    </div>
  `).join("");
}

/* ==========================================
   INVENTORY
========================================== */

if ($("product-form")) {
  $("product-form").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("product-name").value.trim();
    const price = Number($("product-price").value);
    const stock = Number($("product-stock").value);

    if (
      !name ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      toast("Please enter valid product information.");
      return;
    }

    data.products.push({
      id: Date.now() + Math.random(),
      name,
      price,
      stock
    });

    saveData();
    event.target.reset();

    renderInventory();
    renderDashboard();

    toast("Product added successfully.");
  });
}

function renderInventory() {
  if (!$("inventory-count") || !$("inventory-table")) return;

  $("inventory-count").textContent =
    `${data.products.length} products`;

  if (!data.products.length) {
    $("inventory-table").innerHTML =
      '<tr><td colspan="5" class="empty-state">No products yet. Add your first product above.</td></tr>';
    return;
  }

  $("inventory-table").innerHTML = data.products.map(product => `
    <tr>
      <td>${escapeHTML(product.name)}</td>
      <td>${money(product.price)}</td>
      <td>${product.stock}</td>
      <td>
        <span class="${product.stock <= 5 ? "status-low" : "status-good"}">
          ${product.stock <= 5 ? "LOW STOCK" : "IN STOCK"}
        </span>
      </td>
      <td>
        <button class="delete-button" data-delete="${product.id}">
          DELETE
        </button>
      </td>
    </tr>
  `).join("");

  document.querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", () => {
      const id = Number(button.dataset.delete);

      const product = data.products.find(
        item => item.id === id
      );

      if (!product) return;
      if (!confirm(`Delete ${product.name}?`)) return;

      data.products = data.products.filter(
        item => item.id !== id
      );

      saveData();
      renderInventory();
      renderDashboard();

      toast("Product deleted.");
    });
  });
}

/* ==========================================
   SALES
========================================== */

function renderSaleOptions() {
  if (!$("sale-product")) return;

  $("sale-product").innerHTML =
    '<option value="">Choose a product</option>' +
    data.products.map(product => `
      <option value="${product.id}" ${product.stock <= 0 ? "disabled" : ""}>
        ${escapeHTML(product.name)} — ${money(product.price)} (${product.stock} available)
      </option>
    `).join("");

  updateSaleTotal();
}

function updateSaleTotal() {
  if (!$("sale-product") || !$("sale-quantity") || !$("sale-total")) {
    return;
  }

  const id = Number($("sale-product").value);
  const quantity = Number($("sale-quantity").value);

  const product = data.products.find(
    item => item.id === id
  );

  $("sale-total").textContent =
    product && quantity > 0
      ? money(product.price * quantity)
      : money(0);
}

if ($("sale-product")) {
  $("sale-product").addEventListener("change", updateSaleTotal);
}

if ($("sale-quantity")) {
  $("sale-quantity").addEventListener("input", updateSaleTotal);
}

if ($("sale-form")) {
  $("sale-form").addEventListener("submit", event => {
    event.preventDefault();

    const id = Number($("sale-product").value);
    const quantity = Number($("sale-quantity").value);

    const product = data.products.find(
      item => item.id === id
    );

    if (
      !product ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > product.stock
    ) {
      toast("Please check the selected product and quantity.");
      return;
    }

    const total = product.price * quantity;

    product.stock -= quantity;

    data.sales.push({
      id: Date.now() + Math.random(),
      product: product.name,
      quantity,
      total,
      date: new Date().toLocaleString()
    });

    saveData();

    $("sale-quantity").value = 1;

    renderSaleOptions();
    renderDashboard();

    toast("Sale successfully recorded!");
  });
}

/* ==========================================
   SALES HISTORY
========================================== */

function renderHistory() {
  if (!$("history-table")) return;

  if (!data.sales.length) {
    $("history-table").innerHTML =
      '<tr><td colspan="4" class="empty-state">No transactions yet.</td></tr>';
    return;
  }

  $("history-table").innerHTML = [...data.sales]
    .reverse()
    .map(sale => `
      <tr>
        <td>${escapeHTML(sale.product)}</td>
        <td>${sale.quantity}</td>
        <td>${money(sale.total)}</td>
        <td>${escapeHTML(sale.date)}</td>
      </tr>
    `).join("");
}

if ($("export-sales")) {
  $("export-sales").addEventListener("click", () => {
    const rows = [
      ["Product", "Quantity", "Total", "Date"],
      ...data.sales.map(sale => [
        sale.product,
        sale.quantity,
        sale.total,
        sale.date
      ])
    ];

    const csv = rows.map(row =>
      row.map(value =>
        `"${String(value).replace(/"/g, '""')}"`
      ).join(",")
    ).join("\n");

    downloadFile("nexora-sales.csv", csv, "text/csv");
    toast("Sales CSV exported.");
  });
}

/* ==========================================
   NEXORA DOCS
========================================== */

function renderDocuments() {
  if (!$("doc-title") || !$("doc-content")) return;

  $("doc-title").value = documents.title || "";
  $("doc-content").value = documents.content || "";

  updateDocumentInfo();
}

let documentSaveTimer;

function updateDocument() {
  if (!$("doc-title") || !$("doc-content")) return;

  documents.title = $("doc-title").value;
  documents.content = $("doc-content").value;

  clearTimeout(documentSaveTimer);

  if ($("save-status")) {
    $("save-status").textContent = "Saving...";
  }

  documentSaveTimer = setTimeout(() => {
    saveDocuments();

    if ($("save-status")) {
      $("save-status").textContent = "All changes saved";
    }
  }, 350);

  updateDocumentInfo();
}

if ($("doc-title")) {
  $("doc-title").addEventListener("input", updateDocument);
}

if ($("doc-content")) {
  $("doc-content").addEventListener("input", updateDocument);
}

function updateDocumentInfo() {
  if (!$("doc-content")) return;

  const text = $("doc-content").value.trim();

  const words = text ? text.split(/\s+/).length : 0;
  const characters = text.length;

  if ($("word-count")) {
    $("word-count").textContent = `${words} words`;
  }

  if ($("doc-info")) {
    $("doc-info").textContent =
      `Words: ${words}\nCharacters: ${characters}`;
  }
}

if ($("save-doc")) {
  $("save-doc").addEventListener("click", () => {
    documents.title = $("doc-title").value;
    documents.content = $("doc-content").value;

    saveDocuments();

    $("save-status").textContent = "All changes saved";
    toast("Document saved.");
  });
}

if ($("new-doc")) {
  $("new-doc").addEventListener("click", () => {
    if (!confirm("Start a new document? Save your current document first if needed.")) {
      return;
    }

    documents = {
      title: "Untitled document",
      content: ""
    };

    saveDocuments();
    renderDocuments();

    if ($("recommendations")) {
      $("recommendations").textContent =
        "Start writing to receive suggestions.";
    }

    toast("New document created.");
  });
}

if ($("download-doc")) {
  $("download-doc").addEventListener("click", () => {
    const title = documents.title.trim() || "NEXORA Document";
    const content = title + "\n\n" + documents.content;

    downloadFile(
      title.replace(/[^a-z0-9]/gi, "_") + ".txt",
      content,
      "text/plain"
    );

    toast("Document exported.");
  });
}

/* ==========================================
   BASIC AUTOCORRECTION
========================================== */

const corrections = {
  "teh": "the",
  "adn": "and",
  "thier": "their",
  "recieve": "receive",
  "becuase": "because",
  "definately": "definitely",
  "seperate": "separate",
  "occured": "occurred",
  "wich": "which",
  "freind": "friend",
  "alot": "a lot",
  "dont": "don't",
  "doesnt": "doesn't",
  "isnt": "isn't",
  "wont": "won't",
  "cant": "can't",
  "shouldnt": "shouldn't",
  "couldnt": "couldn't"
};

function correctText(text) {
  let count = 0;

  const result = text.replace(
    /\b[a-zA-Z']+\b/g,
    word => {
      const replacement = corrections[word.toLowerCase()];

      if (!replacement) return word;

      count++;

      if (word[0] === word[0].toUpperCase()) {
        return replacement[0].toUpperCase() + replacement.slice(1);
      }

      return replacement;
    }
  );

  return { result, count };
}

if ($("fix-text")) {
  $("fix-text").addEventListener("click", () => {
    const result = correctText($("doc-content").value);

    $("doc-content").value = result.result;

    updateDocument();
    saveDocuments();

    toast(
      result.count
        ? `${result.count} common correction(s) applied.`
        : "No common spelling mistakes found."
    );
  });
}

/* ==========================================
   SPELLING CHECK
========================================== */

if ($("check-spelling")) {
  $("check-spelling").addEventListener("click", () => {
    $("doc-content").focus();

    $("recommendations").textContent =
      "Use your browser's built-in spelling suggestions. Words flagged by the spellchecker can usually be right-clicked to see corrections.";

    toast("Browser spelling suggestions are enabled.");
  });
}

/* ==========================================
   WRITING RECOMMENDATIONS
========================================== */

if ($("get-recommendations")) {
  $("get-recommendations").addEventListener("click", () => {
    const text = $("doc-content").value.trim();
    const suggestions = [];

    if (!text) {
      $("recommendations").textContent =
        "Start writing before requesting recommendations.";
      return;
    }

    const words = text.split(/\s+/).filter(Boolean);

    const sentences = text.split(/[.!?]+/).filter(
      sentence => sentence.trim()
    );

    if (words.length < 30) {
      suggestions.push(
        "• Consider adding more information to develop your ideas."
      );
    }

    if (sentences.length > 0) {
      const average = words.length / sentences.length;

      if (average > 25) {
        suggestions.push(
          "• Some sentences may be long. Consider breaking them into shorter sentences."
        );
      }
    }

    if (!/[.!?]$/.test(text)) {
      suggestions.push(
        "• Consider adding punctuation at the end of your document."
      );
    }

    if (!/[A-Z]/.test(text)) {
      suggestions.push(
        "• Check that your sentences begin with capital letters."
      );
    }

    if (!/\n/.test(text) && words.length > 80) {
      suggestions.push(
        "• Consider separating your writing into paragraphs."
      );
    }

    if (!suggestions.length) {
      suggestions.push(
        "• Your document has a good basic structure. Keep refining your ideas!"
      );
    }

    $("recommendations").textContent = suggestions.join("\n");

    toast("Writing recommendations generated.");
  });
}

/* ==========================================
   SETTINGS
========================================== */

function renderSettings() {
  if ($("workspace-input")) {
    $("workspace-input").value = settings.workspace || "";
  }
}

if ($("save-workspace")) {
  $("save-workspace").addEventListener("click", () => {
    settings.workspace =
      $("workspace-input").value.trim() || "My Business";

    saveSettings();

    toast("Workspace settings saved.");
  });
}

if ($("export-data")) {
  $("export-data").addEventListener("click", () => {
    downloadFile(
      "nexora-business-data.json",
      JSON.stringify({
        business: data,
        documents,
        settings
      }, null, 2),
      "application/json"
    );

    toast("Business data exported.");
  });
}

/* ==========================================
   APPLICATION STARTUP
========================================== */

function renderApp() {
  renderDashboard();
  renderInventory();
  renderHistory();
  renderDocuments();
  renderSettings();
}

/* Prepare data without opening the app. */
renderApp();
updateMusicButton();


