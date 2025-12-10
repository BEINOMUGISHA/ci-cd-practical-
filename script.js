// Random utils (crypto-first where possible)
const rng = {
  int(min, max) {
    min = Math.ceil(min); max = Math.floor(max);
    if (max < min) throw new Error("Max must be ≥ min");
    const range = max - min + 1;
    // Use crypto for uniform ints up to 2^32 range
    const buf = new Uint32Array(1);
    window.crypto.getRandomValues(buf);
    return min + (buf[0] % range);
  },
  float(min = 0, max = 1, decimals = 3) {
    const buf = new Uint32Array(1);
    window.crypto.getRandomValues(buf);
    const r = buf[0] / 2 ** 32;
    const v = min + r * (max - min);
    return Number(v.toFixed(decimals));
  },
  hexColor() {
    const bytes = new Uint8Array(3);
    window.crypto.getRandomValues(bytes);
    return "#" + [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");
  },
  string(len = 12, charset = "alnum") {
    const sets = {
      alpha: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
      alnum: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",
      hex: "0123456789abcdef",
      ascii: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.~",
    };
    const chars = sets[charset] || sets.alnum;
    const out = [];
    const bytes = new Uint8Array(len);
    window.crypto.getRandomValues(bytes);
    for (let i = 0; i < len; i++) {
      out.push(chars[bytes[i] % chars.length]);
    }
    return out.join("");
  },
  uuidv4() {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map(b => b.toString(16).padStart(2, "0"));
    return `${hex[0]}${hex[1]}${hex[2]}${hex[3]}-${hex[4]}${hex[5]}-${hex[6]}${hex[7]}-${hex[8]}${hex[9]}-${hex[10]}${hex[11]}${hex[12]}${hex[13]}${hex[14]}${hex[15]}`;
  },
  password({ length = 16, upper = true, lower = true, digits = true, symbols = false } = {}) {
    const U = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const L = "abcdefghijklmnopqrstuvwxyz";
    const D = "0123456789";
    const S = "!@#$%^&*()_+-=[]{}|;:,.<>?/";
    let pool = "";
    if (upper) pool += U;
    if (lower) pool += L;
    if (digits) pool += D;
    if (symbols) pool += S;
    if (!pool) throw new Error("Select at least one character set");
    const ensure = [];
    if (upper) ensure.push(U[rng.int(0, U.length - 1)]);
    if (lower) ensure.push(L[rng.int(0, L.length - 1)]);
    if (digits) ensure.push(D[rng.int(0, D.length - 1)]);
    if (symbols) ensure.push(S[rng.int(0, S.length - 1)]);
    const bytes = new Uint8Array(length - ensure.length);
    window.crypto.getRandomValues(bytes);
    const body = [...bytes].map(b => pool[b % pool.length]);
    const result = [...ensure, ...body];
    // Shuffle (Fisher–Yates)
    for (let i = result.length - 1; i > 0; i--) {
      const j = rng.int(0, i);
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result.join("");
  },
  sample(arr = []) {
    if (!arr.length) throw new Error("Array is empty");
    return arr[rng.int(0, arr.length - 1)];
  }
};

// DOM helpers
const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
function setOut(id, value) {
  const el = document.getElementById(id);
  el.textContent = String(value);
  addHistory(id, value);
}
async function copyFromOut(id) {
  const text = document.getElementById(id).textContent;
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    toast("Copied!");
  } catch {
    toast("Copy failed");
  }
}

// History
const HISTORY_KEY = "random-history";
function addHistory(kind, value) {
  const item = { kind, value, at: new Date().toISOString() };
  const list = getHistory();
  list.unshift(item);
  const trimmed = list.slice(0, 20);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
  renderHistory();
}
function getHistory() {
  const raw = localStorage.getItem(HISTORY_KEY);
  try { return raw ? JSON.parse(raw) : []; } catch { return []; }
}
function renderHistory() {
  const ul = $("#historyList");
  const list = getHistory();
  ul.innerHTML = list.map(i =>
    `<li><code>${escapeHtml(i.value)}</code><small>${i.kind} • ${new Date(i.at).toLocaleString()}</small></li>`
  ).join("");
}
function clearHistory() {
  localStorage.removeItem(HISTORY_KEY);
  renderHistory();
}
function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

// Toast
let toastTimeout;
function toast(msg) {
  let t = document.getElementById("toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    t.style.position = "fixed";
    t.style.bottom = "16px";
    t.style.left = "50%";
    t.style.transform = "translateX(-50%)";
    t.style.padding = "8px 12px";
    t.style.borderRadius = "8px";
    t.style.background = "rgba(0,0,0,0.7)";
    t.style.color = "#fff";
    t.style.fontWeight = "600";
    t.style.zIndex = "9999";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.opacity = "1";
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { t.style.opacity = "0"; }, 1200);
}

// Theme toggle
function getThemeRoot() { return document.documentElement; }
function currentThemeIsLight() { return getThemeRoot().classList.contains("light"); }
function toggleTheme() { getThemeRoot().classList.toggle("light"); }

// Wire up UI
function init() {
  $("#themeToggle").addEventListener("click", toggleTheme);

  $("#genInt").addEventListener("click", () => {
    const min = Number($("#intMin").value);
    const max = Number($("#intMax").value);
    try {
      setOut("intOut", rng.int(min, max));
    } catch (e) { toast(e.message); }
  });

  $("#genFloat").addEventListener("click", () => {
    const min = Number($("#floatMin").value);
    const max = Number($("#floatMax").value);
    const decimals = Number($("#floatDecimals").value);
    try {
      setOut("floatOut", rng.float(min, max, decimals));
    } catch (e) { toast(e.message); }
  });

  $("#genColor").addEventListener("click", () => {
    const c = rng.hexColor();
    setOut("colorOut", c);
    $("#colorSwatch").style.background = c;
  });

  $("#genStr").addEventListener("click", () => {
    const len = Number($("#strLen").value);
    const charset = $("#strCharset").value;
    try {
      setOut("strOut", rng.string(len, charset));
    } catch (e) { toast(e.message); }
  });

  $("#genUuid").addEventListener("click", () => setOut("uuidOut", rng.uuidv4()));

  $("#genPwd").addEventListener("click", () => {
    const length = Number($("#pwdLen").value);
    const upper = $("#pwdUpper").checked;
    const lower = $("#pwdLower").checked;
    const digits = $("#pwdDigits").checked;
    const symbols = $("#pwdSymbols").checked;
    try {
      setOut("pwdOut", rng.password({ length, upper, lower, digits, symbols }));
    } catch (e) { toast(e.message); }
  });

  $("#genSample").addEventListener("click", () => {
    const raw = $("#arrInput").value;
    const arr = raw.split(",").map(s => s.trim()).filter(Boolean);
    try {
      setOut("arrOut", rng.sample(arr));
    } catch (e) { toast(e.message); }
  });

  // Copy buttons
  $$(".copy").forEach(btn => {
    btn.addEventListener("click", () => copyFromOut(btn.dataset.target));
  });

  // Clear history
  $("#clearHistory").addEventListener("click", clearHistory);

  renderHistory();
}

document.addEventListener("DOMContentLoaded", init);