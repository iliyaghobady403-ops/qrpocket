import { encodeText, toSvg } from "./src/qr.js";
import { CARD_TYPES, buildPayload } from "./src/payloads.js";
import { encryptJSON, decryptJSON } from "./src/vault.js";
import { icon } from "./src/icons.js";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const COLORS = [["#c2410c", "#f59e0b"], ["#0ea5e9", "#22d3ee"], ["#059669", "#84cc16"], ["#ea580c", "#facc15"], ["#e11d48", "#f97316"], ["#334155", "#0f172a"], ["#1d4ed8", "#0891b2"], ["#be123c", "#7f1d1d"]];
const LS_CARDS = "qrpocket.cards.v1", LS_VAULT = "qrpocket.vault.v1";
const uid = () => Math.random().toString(36).slice(2, 10);

const DEMO = [
  { id: uid(), type: "wifi", title: "Home Wi-Fi", color: 1, data: { ssid: "Pocket-5G", password: "sunset-2026!", security: "WPA" } },
  { id: uid(), type: "telegram", title: "Telegram · @qyyur", color: 6, data: { handle: "qyyur" } },
  { id: uid(), type: "contact", title: "Alex Rivera", color: 0, data: { first: "Alex", last: "Rivera", phone: "+1 415 555 0134", email: "alex@example.com", org: "Studio North", title: "Product Designer", url: "example.com" } },
  { id: uid(), type: "ice", title: "Emergency (ICE)", color: 4, data: { name: "Alex Rivera", blood: "O+", allergies: "Penicillin", contactName: "Sam Rivera", contactPhone: "+1 415 555 0199" } },
  { id: uid(), type: "url", title: "QRPocket on GitHub", color: 5, data: { url: "https://github.com/iliyaghobady403-ops/qrpocket" } },
];

const state = { cards: [], priv: [], pin: null, vaultBlob: null, idx: 0, editing: null, formType: "wifi", formColor: 0 };

function load() {
  try { state.cards = JSON.parse(localStorage.getItem(LS_CARDS)) ?? null; } catch { state.cards = null; }
  if (!Array.isArray(state.cards)) { state.cards = structuredClone(DEMO); saveCards(); }
  try { state.vaultBlob = JSON.parse(localStorage.getItem(LS_VAULT)); } catch { state.vaultBlob = null; }
}
const saveCards = () => localStorage.setItem(LS_CARDS, JSON.stringify(state.cards));
async function saveVault() {
  if (!state.pin) return;
  state.vaultBlob = await encryptJSON(state.priv, state.pin);
  localStorage.setItem(LS_VAULT, JSON.stringify(state.vaultBlob));
}
const allCards = () => [...state.cards, ...state.priv.map((c) => ({ ...c, private: true }))];
const lockedCount = () => (state.vaultBlob && !state.pin ? 1 : 0);

function qrSvg(card) {
  const payload = buildPayload(card);
  return toSvg(encodeText(payload, "M"), { border: 2 });
}
function subtitle(card) {
  const d = card.data || {};
  switch (card.type) {
    case "wifi": return "Scan to join · " + (d.security || "WPA");
    case "contact": return [d.title, d.org].filter(Boolean).join(" · ") || d.phone || "Contact card";
    case "ice": return "Blood " + (d.blood || "?") + " · ICE " + (d.contactName || "");
    default: try { return buildPayload(card).replace(/\r?\n/g, " "); } catch { return ""; }
  }
}

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("on");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 1800);
}

// ---------- Wallet ----------
function renderWallet() {
  const cards = allCards();
  state.idx = Math.min(state.idx, Math.max(0, cards.length - 1));
  const deck = $("#deck");
  let html = cards.map((c, i) => {
    const [a, b] = COLORS[c.color % COLORS.length];
    const t = CARD_TYPES[c.type];
    let qr;
    try { qr = qrSvg(c); } catch (e) { qr = '<span style="color:#000">' + esc(e.message) + "</span>"; }
    return '<article class="wcard" data-i="' + i + '" style="background:linear-gradient(145deg,' + a + "," + b + ')">' +
      '<div class="wt"><div class="em">' + icon(c.type) + '</div><div><div class="lab">' + esc(t.label) + (c.private ? " · private" : "") + '</div><div class="ti">' + esc(c.title) + "</div></div></div>" +
      '<div class="qr-tile" style="margin-top:16px">' + qr + '</div><div class="sub">' + esc(subtitle(c)) + "</div></article>";
  }).join("");
  if (lockedCount()) html += '<article class="wcard locked" data-locked="1" style="background:linear-gradient(145deg,#27272a,#09090b)"><div class="wt"><div class="em">' + icon("lock") + '</div><div><div class="lab">Vault</div><div class="ti">Private cards</div></div></div><div class="qr-tile" style="margin-top:16px">Tap to unlock<br>with your PIN</div><div class="sub">AES-256-GCM encrypted on this device</div></article>';
  if (!html) html = '<article class="wcard locked" style="background:#18181b"><div class="ti">No cards yet</div><div class="qr-tile" style="margin-top:16px">Tap “Add” below</div></article>';
  deck.innerHTML = html;
  $("#dots").innerHTML = cards.map((_, i) => "<i" + (i === state.idx ? ' class="on"' : "") + "></i>").join("");
  $("#list").innerHTML = cards.map((c, i) => {
    const [a, b] = COLORS[c.color % COLORS.length];
    return '<div class="li" data-i="' + i + '"><div class="sw" style="background:linear-gradient(145deg,' + a + "," + b + ')">' + icon(c.type, 18) + '</div><div class="grow"><div class="nm">' + esc(c.title) + (c.private ? " " + icon("lock", 13) : "") + '</div><div class="ty">' + esc(CARD_TYPES[c.type].label) + " · " + esc(subtitle(c)).slice(0, 60) + "</div></div><span class='dim'>›</span></div>";
  }).join("") || '<p class="muted small">No cards. Add one from the Add tab.</p>';
  ["#showBtn", "#shareBtn", "#moreBtn"].forEach((s) => ($(s).disabled = !cards.length));
}
function scrollToCard(i, smooth = true) {
  const el = $("#deck").children[i];
  if (el) $("#deck").scrollTo({ left: el.offsetLeft - ($("#deck").clientWidth - el.clientWidth) / 2, behavior: smooth ? "smooth" : "instant" });
}
$("#deck").addEventListener("scroll", () => {
  const d = $("#deck"), mid = d.scrollLeft + d.clientWidth / 2;
  let best = 0, bd = Infinity;
  [...d.children].forEach((el, i) => { const dd = Math.abs(el.offsetLeft + el.clientWidth / 2 - mid); if (dd < bd) { bd = dd; best = i; } });
  const n = allCards().length;
  if (best < n && best !== state.idx) { state.idx = best; [...$("#dots").children].forEach((x, i) => x.classList.toggle("on", i === best)); }
}, { passive: true });
$("#deck").addEventListener("click", (e) => {
  const c = e.target.closest(".wcard");
  if (!c) return;
  if (c.dataset.locked) return unlock();
  state.idx = +c.dataset.i; openFull();
});
$("#list").addEventListener("click", (e) => {
  const li = e.target.closest(".li"); if (!li) return;
  state.idx = +li.dataset.i; renderWallet(); scrollToCard(state.idx);
});

// ---------- Full screen ----------
let wakeLock = null;
async function openFull() {
  const c = allCards()[state.idx]; if (!c) return;
  $("#fullTitle").textContent = c.title;
  $("#fullQr").innerHTML = qrSvg(c);
  $("#fullSub").textContent = subtitle(c);
  if (!$("#full").open) $("#full").showModal();
  try { wakeLock = await navigator.wakeLock?.request("screen"); } catch {}
}
function closeFull() { $("#full").close(); }
$("#full").addEventListener("close", () => { try { wakeLock?.release(); } catch {} wakeLock = null; });
$("#fullClose").onclick = closeFull;
let sx = null;
$("#fullIn").addEventListener("pointerdown", (e) => (sx = e.clientX));
$("#fullIn").addEventListener("pointerup", (e) => {
  if (sx === null) return;
  const dx = e.clientX - sx; sx = null;
  const n = allCards().length;
  if (Math.abs(dx) > 50) { state.idx = (state.idx + (dx < 0 ? 1 : -1) + n) % n; openFull(); renderWallet(); scrollToCard(state.idx, false); }
  else if (e.target.closest(".full-qr") === null && e.target.closest("button") === null) closeFull();
});
$("#showBtn").onclick = openFull;

// ---------- Share / export ----------
function pngBlob(card, scale = 16) {
  const qr = encodeText(buildPayload(card), "M"), b = 4, n = qr.size + b * 2;
  const cv = document.createElement("canvas"); cv.width = cv.height = n * scale;
  const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = "#000";
  for (let y = 0; y < qr.size; y++) for (let x = 0; x < qr.size; x++) if (qr.modules[y][x]) g.fillRect((x + b) * scale, (y + b) * scale, scale, scale);
  return new Promise((r) => cv.toBlob(r, "image/png"));
}
const fname = (c) => "qrpocket-" + c.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") ;
function download(blob, name) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
$("#shareBtn").onclick = async () => {
  const c = allCards()[state.idx]; if (!c) return;
  const blob = await pngBlob(c), file = new File([blob], fname(c) + ".png", { type: "image/png" });
  try {
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: c.title });
    else if (navigator.share) await navigator.share({ title: c.title, text: buildPayload(c) });
    else { download(blob, file.name); toast("Saved PNG"); }
  } catch {}
};
$("#moreBtn").onclick = () => $("#moreDlg").showModal();
$("#moreClose").onclick = () => $("#moreDlg").close();
$("#dlPng").onclick = async () => { const c = allCards()[state.idx]; download(await pngBlob(c), fname(c) + ".png"); $("#moreDlg").close(); };
$("#dlSvg").onclick = () => { const c = allCards()[state.idx]; download(new Blob([toSvg(encodeText(buildPayload(c), "M"))], { type: "image/svg+xml" }), fname(c) + ".svg"); $("#moreDlg").close(); };
$("#copyBtn").onclick = async () => { try { await navigator.clipboard.writeText(buildPayload(allCards()[state.idx])); toast("Copied"); } catch { toast("Clipboard blocked"); } $("#moreDlg").close(); };
$("#delBtn").onclick = async () => {
  const c = allCards()[state.idx]; if (!c || !confirm("Delete “" + c.title + "”?")) return;
  if (c.private) { state.priv = state.priv.filter((x) => x.id !== c.id); await saveVault(); } else { state.cards = state.cards.filter((x) => x.id !== c.id); saveCards(); }
  $("#moreDlg").close(); renderWallet(); toast("Deleted");
};
$("#editBtn").onclick = () => { $("#moreDlg").close(); startEdit(allCards()[state.idx]); };
$("#lockBtn").onclick = async () => {
  const c = allCards()[state.idx]; if (!c) return;
  $("#moreDlg").close();
  if (!(await ensurePin())) return;
  if (c.private) { state.priv = state.priv.filter((x) => x.id !== c.id); const { private: _, ...pub } = c; state.cards.push(pub); }
  else { state.cards = state.cards.filter((x) => x.id !== c.id); state.priv.push(c); }
  saveCards(); await saveVault(); renderWallet(); renderVault(); toast(c.private ? "Moved to public" : "Encrypted");
};

// ---------- PIN ----------
function askPin(title, hint) {
  return new Promise((resolve) => {
    $("#pinTitle").textContent = title; $("#pinHint").textContent = hint; $("#pinInput").value = "";
    const d = $("#pinDlg");
    d.onclose = () => resolve(d.returnValue === "ok" && $("#pinInput").value.length >= 4 ? $("#pinInput").value : null);
    d.returnValue = ""; d.showModal(); setTimeout(() => $("#pinInput").focus(), 50);
  });
}
async function ensurePin() {
  if (state.pin) return true;
  if (state.vaultBlob) return unlock();
  const p = await askPin("Create a PIN", "Private cards are encrypted on this device with AES-256. There is no recovery if you forget it.");
  if (!p) return false;
  state.pin = p; await saveVault(); return true;
}
async function unlock() {
  if (!state.vaultBlob) return ensurePin();
  const p = await askPin("Unlock vault", "Enter the PIN you created for private cards.");
  if (!p) return false;
  try { state.priv = await decryptJSON(state.vaultBlob, p); state.pin = p; renderWallet(); renderVault(); toast("Unlocked"); return true; }
  catch (e) { toast(e.message); return false; }
}
function lockNow() { state.pin = null; state.priv = []; renderWallet(); renderVault(); toast("Locked"); }
$("#unlockBtn").onclick = unlock; $("#lockNowBtn").onclick = lockNow;
document.addEventListener("visibilitychange", () => { if (document.hidden && state.pin) setTimeout(() => document.hidden && lockNow(), 60000); });

function renderVault() {
  const has = !!state.vaultBlob;
  $("#vaultStatus").textContent = !has && !state.pin ? "No PIN yet. Mark any card as Private to create one." : state.pin ? "Unlocked — " + state.priv.length + " private card(s) visible. Auto-locks 60 s after you leave." : "Locked. Private cards are encrypted at rest.";
  $("#unlockBtn").disabled = !!state.pin || !has; $("#lockNowBtn").disabled = !state.pin;
}

// ---------- Backup ----------
$("#exportBtn").onclick = async () => {
  if (state.vaultBlob && !state.pin && !(await unlock())) return;
  const p = await askPin("Backup password", "The backup file is encrypted with this password (can differ from your PIN).");
  if (!p) return;
  const blob = await encryptJSON({ app: "qrpocket", cards: state.cards, priv: state.priv, at: new Date().toISOString() }, p);
  download(new Blob([JSON.stringify(blob, null, 2)], { type: "application/json" }), "qrpocket-backup-" + new Date().toISOString().slice(0, 10) + ".json");
  toast("Encrypted backup saved");
};
$("#importFile").onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  try {
    const blob = JSON.parse(await f.text());
    const p = await askPin("Backup password", "Enter the password used when exporting.");
    if (!p) return;
    const data = await decryptJSON(blob, p);
    const ids = new Set(allCards().map((c) => c.id));
    state.cards.push(...data.cards.filter((c) => !ids.has(c.id)));
    if (data.priv?.length) { if (await ensurePin()) { state.priv.push(...data.priv.filter((c) => !ids.has(c.id))); await saveVault(); } }
    saveCards(); renderWallet(); renderVault(); toast("Imported " + (data.cards.length + (data.priv?.length || 0)) + " cards");
  } catch (err) { toast(err.message || "Import failed"); }
};
$("#demoBtn").onclick = () => { const ids = new Set(state.cards.map((c) => c.title)); state.cards.push(...structuredClone(DEMO).filter((c) => !ids.has(c.title))); saveCards(); renderWallet(); toast("Demo deck restored"); };
$("#wipeBtn").onclick = () => { if (!confirm("Erase all cards and the vault from this device?")) return; localStorage.removeItem(LS_VAULT); state.cards = []; state.priv = []; state.pin = null; state.vaultBlob = null; saveCards(); renderWallet(); renderVault(); toast("Erased"); };

// ---------- Add / edit ----------
function renderTypes() {
  $("#types").innerHTML = Object.entries(CARD_TYPES).map(([k, t]) => '<button type="button" data-t="' + k + '"' + (k === state.formType ? ' class="on"' : "") + "><span>" + icon(k, 16) + "</span>" + esc(t.label) + "</button>").join("");
  $("#swatches").innerHTML = COLORS.map(([a, b], i) => '<button type="button" data-c="' + i + '" style="background:linear-gradient(145deg,' + a + "," + b + ')"' + (i === state.formColor ? ' class="on"' : "") + "></button>").join("");
}
function renderFields(data = {}) {
  $("#fields").innerHTML = CARD_TYPES[state.formType].fields.map(([k, label, opt]) => {
    const v = data[k] ?? "";
    if (opt === "bool") return '<label class="row small" style="margin-top:12px;gap:8px"><input type="checkbox" data-k="' + k + '"' + (v === true || v === "true" ? " checked" : "") + "> " + esc(label) + "</label>";
    if (Array.isArray(opt)) return '<label class="f">' + esc(label) + '</label><select data-k="' + k + '">' + opt.map((o) => "<option" + (o === v ? " selected" : "") + ">" + o + "</option>").join("") + "</select>";
    return '<label class="f">' + esc(label) + '</label><input data-k="' + k + '" value="' + esc(v) + '" autocomplete="off">';
  }).join("");
  updatePreview();
}
function formCard() {
  const data = {};
  $("#fields").querySelectorAll("[data-k]").forEach((el) => (data[el.dataset.k] = el.type === "checkbox" ? el.checked : el.value));
  return { id: state.editing?.id || uid(), type: state.formType, title: $("#fTitle").value.trim() || CARD_TYPES[state.formType].label, color: state.formColor, data };
}
function updatePreview() {
  const c = formCard();
  try { const p = buildPayload(c); $("#preview").innerHTML = toSvg(encodeText(p, "M"), { border: 2 }); $("#payload").textContent = p; $("#saveCard").disabled = !p; }
  catch (e) { $("#preview").innerHTML = '<span class="dim small" style="color:#71717a">' + esc(e.message) + "</span>"; $("#payload").textContent = ""; $("#saveCard").disabled = true; }
}
$("#types").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; state.formType = b.dataset.t; renderTypes(); renderFields(); };
$("#swatches").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; state.formColor = +b.dataset.c; renderTypes(); };
$("#fields").addEventListener("input", updatePreview);
$("#fTitle").addEventListener("input", updatePreview);
function startEdit(c) {
  state.editing = c; state.formType = c.type; state.formColor = c.color;
  $("#fTitle").value = c.title; $("#fPrivate").checked = !!c.private;
  $("#formTitle").textContent = "Edit card"; $("#cancelEdit").hidden = false;
  renderTypes(); renderFields(c.data); go("add");
}
function resetForm() { state.editing = null; $("#fTitle").value = ""; $("#fPrivate").checked = false; $("#formTitle").textContent = "New card"; $("#cancelEdit").hidden = true; renderTypes(); renderFields(); }
$("#cancelEdit").onclick = () => { resetForm(); go("wallet"); };
$("#saveCard").onclick = async () => {
  const c = formCard(), priv = $("#fPrivate").checked;
  if (priv && !(await ensurePin())) return;
  state.cards = state.cards.filter((x) => x.id !== c.id); state.priv = state.priv.filter((x) => x.id !== c.id);
  (priv ? state.priv : state.cards).push(c);
  saveCards(); if (priv) await saveVault();
  const i = allCards().findIndex((x) => x.id === c.id);
  resetForm(); state.idx = i; go("wallet"); renderWallet(); scrollToCard(i, false); toast("Saved ✓");
};

// ---------- Tabs / PWA ----------
function go(tab) {
  document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("on", p.id === "p-" + tab));
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
  window.scrollTo({ top: 0 });
}
$("#tabs").onclick = (e) => { const b = e.target.closest("button"); if (b) go(b.dataset.tab); };
let deferred;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; $("#installBtn").hidden = false; });
$("#installBtn").onclick = async () => { deferred?.prompt(); deferred = null; $("#installBtn").hidden = true; };
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});

load(); renderTypes(); renderFields(DEMO[0].data); $("#fTitle").value = ""; renderWallet(); renderVault();
window.__qrpocket = { state, go };
