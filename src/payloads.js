// payloads.js — standards-compliant QR payload builders (Wi-Fi, vCard 3.0, links, ICE)

export const escWifi = (s) => String(s ?? "").replace(/([\\;,:"])/g, "\\$1");
export const escVcard = (s) => String(s ?? "").replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** Wi-Fi join payload understood by iOS & Android cameras. security: WPA | WEP | nopass (WPA covers WPA2/WPA3). */
export function wifi({ ssid, password = "", security = "WPA", hidden = false }) {
  if (!ssid) throw new Error("SSID is required");
  const t = security === "nopass" || !password ? "nopass" : security;
  return "WIFI:T:" + t + ";S:" + escWifi(ssid) + ";" + (t !== "nopass" ? "P:" + escWifi(password) + ";" : "") + (hidden ? "H:true;" : "") + ";";
}

/** vCard 3.0 contact card (scans straight into Contacts). */
export function vcard({ first = "", last = "", org = "", title = "", phone = "", email = "", url = "", note = "", address = "" }) {
  const fn = (first + " " + last).trim() || org || "Contact";
  const L = ["BEGIN:VCARD", "VERSION:3.0", "N:" + escVcard(last) + ";" + escVcard(first) + ";;;", "FN:" + escVcard(fn)];
  if (org) L.push("ORG:" + escVcard(org));
  if (title) L.push("TITLE:" + escVcard(title));
  if (phone) L.push("TEL;TYPE=CELL:" + phone.replace(/[^\d+]/g, ""));
  if (email) L.push("EMAIL:" + escVcard(email));
  if (url) L.push("URL:" + normalizeUrl(url));
  if (address) L.push("ADR;TYPE=HOME:;;" + escVcard(address) + ";;;;");
  if (note) L.push("NOTE:" + escVcard(note));
  L.push("END:VCARD");
  return L.join("\r\n");
}

export function normalizeUrl(u) {
  u = String(u ?? "").trim();
  if (!u) return "";
  return /^[a-z][a-z0-9+.-]*:/i.test(u) ? u : "https://" + u;
}
const handle = (h) => String(h ?? "").trim().replace(/^@/, "").replace(/^https?:\/\/[^/]+\//, "");
export const telegram = (h) => "https://t.me/" + handle(h);
export const instagram = (h) => "https://instagram.com/" + handle(h);
export const xProfile = (h) => "https://x.com/" + handle(h);
export const whatsapp = (phone, text = "") => "https://wa.me/" + String(phone).replace(/\D/g, "") + (text ? "?text=" + encodeURIComponent(text) : "");
export const phoneCall = (p) => "tel:" + String(p).replace(/[^\d+]/g, "");
export const sms = (p, body = "") => "SMSTO:" + String(p).replace(/[^\d+]/g, "") + ":" + body;
export function email(to, subject = "", body = "") {
  const q = [];
  if (subject) q.push("subject=" + encodeURIComponent(subject));
  if (body) q.push("body=" + encodeURIComponent(body));
  return "mailto:" + to + (q.length ? "?" + q.join("&") : "");
}
export const geo = (lat, lon) => "geo:" + Number(lat) + "," + Number(lon);

/** Emergency (ICE) card: a vCard any phone camera can read, even when your phone is locked/dead. */
export function ice({ name = "", blood = "", allergies = "", meds = "", contactName = "", contactPhone = "", notes = "" }) {
  const parts = [];
  if (blood) parts.push("Blood: " + blood);
  if (allergies) parts.push("Allergies: " + allergies);
  if (meds) parts.push("Meds: " + meds);
  if (contactName || contactPhone) parts.push("ICE: " + [contactName, contactPhone].filter(Boolean).join(" "));
  if (notes) parts.push(notes);
  const [first, ...rest] = String(name).split(" ");
  return vcard({ first, last: rest.join(" "), title: "EMERGENCY / ICE", phone: contactPhone, note: parts.join("\n") });
}

export const CARD_TYPES = {
  wifi: { label: "Wi-Fi", emoji: "📶", fields: [["ssid", "Network name (SSID)"], ["password", "Password"], ["security", "Security", ["WPA", "WEP", "nopass"]], ["hidden", "Hidden network", "bool"]] },
  contact: { label: "Contact", emoji: "👤", fields: [["first", "First name"], ["last", "Last name"], ["phone", "Phone"], ["email", "Email"], ["org", "Company"], ["title", "Job title"], ["url", "Website"]] },
  telegram: { label: "Telegram", emoji: "✈️", fields: [["handle", "Username"]] },
  instagram: { label: "Instagram", emoji: "📸", fields: [["handle", "Username"]] },
  x: { label: "X", emoji: "𝕏", fields: [["handle", "Username"]] },
  whatsapp: { label: "WhatsApp", emoji: "💬", fields: [["phone", "Phone (intl.)"], ["text", "Prefilled message"]] },
  url: { label: "Link", emoji: "🔗", fields: [["url", "URL"]] },
  email: { label: "Email", emoji: "✉️", fields: [["to", "To"], ["subject", "Subject"], ["body", "Body"]] },
  phone: { label: "Call", emoji: "📞", fields: [["phone", "Phone"]] },
  ice: { label: "Emergency", emoji: "🚑", fields: [["name", "Full name"], ["blood", "Blood type"], ["allergies", "Allergies"], ["meds", "Medications"], ["contactName", "ICE contact"], ["contactPhone", "ICE phone"]] },
  crypto: { label: "Crypto", emoji: "₿", fields: [["scheme", "Coin", ["bitcoin", "ethereum", "litecoin", "solana"]], ["address", "Wallet address"], ["amount", "Amount (optional)"]] },
  text: { label: "Text", emoji: "📝", fields: [["text", "Any text"]] },
};

/** Build the QR payload string for a stored card {type, data}. */
export function buildPayload(card) {
  const d = card.data || {};
  switch (card.type) {
    case "wifi": return wifi({ ...d, hidden: d.hidden === true || d.hidden === "true" });
    case "contact": return vcard(d);
    case "telegram": return telegram(d.handle);
    case "instagram": return instagram(d.handle);
    case "x": return xProfile(d.handle);
    case "whatsapp": return whatsapp(d.phone, d.text);
    case "url": return normalizeUrl(d.url);
    case "email": return email(d.to, d.subject, d.body);
    case "phone": return phoneCall(d.phone);
    case "ice": return ice(d);
    case "crypto": return (d.scheme || "bitcoin") + ":" + String(d.address || "").trim() + (d.amount ? "?amount=" + Number(d.amount) : "");
    case "text": return String(d.text ?? "");
    default: throw new Error("Unknown card type " + card.type);
  }
}
