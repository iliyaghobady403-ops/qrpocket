import { test } from "node:test";
import assert from "node:assert/strict";
import * as P from "../src/payloads.js";
import { encryptJSON, decryptJSON, toB64, fromB64 } from "../src/vault.js";

test("Wi-Fi payload escapes special characters", () => {
  assert.equal(P.wifi({ ssid: "Cafe;Net", password: 'p:a"ss\\1', security: "WPA" }), 'WIFI:T:WPA;S:Cafe\\;Net;P:p\\:a\\"ss\\\\1;;');
  assert.equal(P.wifi({ ssid: "Open" }), "WIFI:T:nopass;S:Open;;");
  assert.equal(P.wifi({ ssid: "Hidden", password: "x", hidden: true }), "WIFI:T:WPA;S:Hidden;P:x;H:true;;");
  assert.throws(() => P.wifi({ ssid: "" }));
});

test("vCard 3.0 is valid and escaped", () => {
  const v = P.vcard({ first: "Ilya", last: "Q", org: "Voyluna, Inc", phone: "+98 912-000-0000", email: "a@b.co", url: "t.me/qyyur", note: "line1\nline2" });
  const lines = v.split("\r\n");
  assert.equal(lines[0], "BEGIN:VCARD");
  assert.equal(lines.at(-1), "END:VCARD");
  assert.ok(lines.includes("ORG:Voyluna\\, Inc"));
  assert.ok(lines.includes("TEL;TYPE=CELL:+989120000000"));
  assert.ok(lines.includes("URL:https://t.me/qyyur"));
  assert.ok(lines.includes("NOTE:line1\\nline2"));
});

test("social + deep links", () => {
  assert.equal(P.telegram("@qyyur"), "https://t.me/qyyur");
  assert.equal(P.instagram("https://instagram.com/someone"), "https://instagram.com/someone");
  assert.equal(P.whatsapp("+1 (555) 010-2000", "hi there"), "https://wa.me/15550102000?text=hi%20there");
  assert.equal(P.email("a@b.co", "Hi", "Body text"), "mailto:a@b.co?subject=Hi&body=Body%20text");
  assert.equal(P.sms("+1 555", "yo"), "SMSTO:+1555:yo");
  assert.equal(P.normalizeUrl("example.com"), "https://example.com");
  assert.equal(P.normalizeUrl("mailto:x@y.z"), "mailto:x@y.z");
});

test("ICE emergency card carries medical info", () => {
  const v = P.ice({ name: "Sara Ahmadi", blood: "O+", allergies: "Penicillin", contactName: "Ali", contactPhone: "+98 912 111 2233" });
  assert.match(v, /TITLE:EMERGENCY \/ ICE/);
  assert.match(v, /NOTE:Blood: O\+\\nAllergies: Penicillin\\nICE: Ali \+98 912 111 2233/);
});

test("buildPayload covers every card type", () => {
  const samples = { wifi: { ssid: "a", password: "b" }, contact: { first: "a" }, telegram: { handle: "a" }, instagram: { handle: "a" }, x: { handle: "a" }, whatsapp: { phone: "1" }, url: { url: "a.b" }, email: { to: "a@b" }, phone: { phone: "1" }, ice: { name: "a" }, crypto: { address: "bc1q", amount: "0.01" }, text: { text: "t" } };
  for (const type of Object.keys(P.CARD_TYPES)) assert.ok(P.buildPayload({ type, data: samples[type] }).length > 0, type);
  assert.equal(P.buildPayload({ type: "crypto", data: samples.crypto }), "bitcoin:bc1q?amount=0.01");
  assert.throws(() => P.buildPayload({ type: "nope", data: {} }));
});

test("vault round-trips with the right PIN and rejects a wrong one", async () => {
  const data = { cards: [{ type: "wifi", data: { ssid: "Home", password: "secret" } }] };
  const blob = await encryptJSON(data, "1234", 1000);
  assert.equal(blob.alg, "AES-256-GCM");
  assert.ok(!JSON.stringify(blob).includes("secret"));
  assert.deepEqual(await decryptJSON(blob, "1234"), data);
  await assert.rejects(decryptJSON(blob, "0000"), /Wrong PIN/);
});

test("base64 helpers are binary-safe", () => {
  const u8 = new Uint8Array(70000).map((_, i) => i * 7);
  assert.deepEqual(fromB64(toB64(u8)), u8);
});
