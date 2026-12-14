// Stroke icons for card types (24x24 grid, currentColor). Hand-drawn paths, no icon font, no emoji.
const P = {
  wifi: '<path d="M2.5 9a14 14 0 0 1 19 0"/><path d="M5.5 12.2a9.5 9.5 0 0 1 13 0"/><path d="M8.6 15.4a5 5 0 0 1 6.8 0"/><circle cx="12" cy="18.6" r="1.1" fill="currentColor" stroke="none"/>',
  contact: '<circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 20c.8-3.6 3.6-5.6 7.2-5.6s6.4 2 7.2 5.6"/>',
  telegram: '<path d="M21 4.2 2.9 11.1c-.9.4-.9 1.2 0 1.5l4.5 1.4 1.7 5.3c.2.6.6.7 1.1.3l2.5-2.1 4.7 3.5c.6.4 1.1.2 1.3-.6L21.8 5.2c.2-.9-.3-1.3-.8-1z"/><path d="m7.4 14 9.8-6.3"/>',
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".9" fill="currentColor" stroke="none"/>',
  x: '<path d="M4 4l16 16M20 4 4 20"/>',
  whatsapp: '<path d="M4 20l1.3-4A8 8 0 1 1 8.3 19z"/><path d="M9.2 8.6c.2-.5.6-.5.9-.5h.5c.2 0 .4.1.5.4l.6 1.5c.1.3 0 .5-.2.7l-.5.6c.6 1.2 1.6 2.1 2.8 2.7l.6-.6c.2-.2.4-.2.7-.1l1.5.7c.3.1.3.3.3.5v.5c0 .4-.2.8-.6 1-.7.4-1.8.4-3.4-.4a9 9 0 0 1-3.9-3.9c-.6-1.4-.4-2.5.2-3.1z"/>',
  url: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  email: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m3.8 7 8.2 6 8.2-6"/>',
  phone: '<path d="M6.6 3.5h2.6l1.4 4-2 1.3a11 11 0 0 0 6.6 6.6l1.3-2 4 1.4v2.6a2 2 0 0 1-2.1 2A16.5 16.5 0 0 1 4.6 5.6a2 2 0 0 1 2-2.1z"/>',
  ice: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>',
  crypto: '<path d="M8.5 5v14M11 5v2M11 17v2M8 7h6a2.5 2.5 0 0 1 0 5H8m0 0h6.8a2.5 2.5 0 0 1 0 5H8"/>',
  text: '<path d="M6 3.5h8l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20z"/><path d="M14 3.5V8h4M9 12h6M9 15.5h6"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
};
export function icon(name, size = 20) {
  const body = P[name] || P.text;
  return '<svg class="ico" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + "</svg>";
}
export const ICON_NAMES = Object.keys(P);
