import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeText, rsRemainder, rsDivisor, getNumDataCodewords, ECC, toSvg, penaltyScore } from "../src/qr.js";

const fmtValid = (qr) => {
  // read the 15 format bits around the top-left finder and check BCH validity
  const m = qr.modules, s = qr.size;
  let bits = 0;
  const seq = [];
  for (let i = 0; i <= 5; i++) seq.push(m[i][8]);
  seq.push(m[7][8], m[8][8], m[8][7]);
  for (let i = 9; i < 15; i++) seq.push(m[8][14 - i]);
  seq.forEach((b, i) => { if (b) bits |= 1 << i; });
  const raw = bits ^ 0x5412;
  let rem = raw >>> 10;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  // second copy must match
  let bits2 = 0;
  for (let i = 0; i < 8; i++) if (m[8][s - 1 - i]) bits2 |= 1 << i;
  for (let i = 8; i < 15; i++) if (m[s - 15 + i][8]) bits2 |= 1 << i;
  return { ok: (rem & 0x3ff) === (raw & 0x3ff) && bits === bits2, mask: (raw >>> 10) & 7, ecl: (raw >>> 13) & 3 };
};

test("Reed-Solomon matches the ISO 18004 annex worked example (version 1-M '01234567')", () => {
  const data = [0x10, 0x20, 0x0c, 0x56, 0x61, 0x80, 0xec, 0x11, 0xec, 0x11, 0xec, 0x11, 0xec, 0x11, 0xec, 0x11];
  assert.deepEqual(rsRemainder(data, rsDivisor(10)), [0xa5, 0x24, 0xd4, 0xc1, 0xed, 0x36, 0xc7, 0x87, 0x2c, 0x55]);
});

test("data capacity table matches the standard", () => {
  assert.equal(getNumDataCodewords(1, ECC.L), 19);
  assert.equal(getNumDataCodewords(1, ECC.H), 9);
  assert.equal(getNumDataCodewords(10, ECC.M), 216);
  assert.equal(getNumDataCodewords(40, ECC.L), 2956);
  assert.equal(getNumDataCodewords(40, ECC.H), 1276);
});

test("picks the smallest version and boosts ECC when free", () => {
  const q = encodeText("HELLO", "L");
  assert.equal(q.version, 1);
  assert.equal(q.size, 21);
  assert.equal(q.ecl, "H"); // 5 bytes fit in 1-H, so ECC is boosted
  const q2 = encodeText("HELLO", "L", { boostEcl: false });
  assert.equal(q2.ecl, "L");
});

test("finder patterns, timing and format bits are valid for many sizes", () => {
  for (const len of [1, 20, 80, 150, 400, 1000, 2000]) {
    const q = encodeText("x".repeat(len), "M");
    assert.equal(q.size, q.version * 4 + 17);
    for (const [ox, oy] of [[0, 0], [q.size - 7, 0], [0, q.size - 7]]) {
      assert.equal(q.modules[oy][ox], true);
      assert.equal(q.modules[oy + 3][ox + 3], true);
      assert.equal(q.modules[oy + 1][ox + 1], false);
    }
    for (let i = 8; i < q.size - 8; i++) assert.equal(q.modules[6][i], i % 2 === 0);
    const f = fmtValid(q);
    assert.ok(f.ok, "format bits valid for length " + len);
    assert.equal(f.mask, q.mask);
  }
});

test("UTF-8 (Persian / emoji) payloads encode", () => {
  const q = encodeText("سلام ✈️ @qyyur", "Q");
  assert.ok(q.version >= 2);
});

test("auto mask chooses the lowest penalty", () => {
  const t = "https://t.me/qyyur";
  const auto = encodeText(t, "M");
  const scores = [...Array(8).keys()].map((m) => penaltyScore(encodeText(t, "M", { mask: m }).modules, auto.size));
  assert.equal(Math.min(...scores), scores[auto.mask]);
});

test("too-long data throws", () => {
  assert.throws(() => encodeText("x".repeat(3000), "H"), /too long/);
});

test("SVG output is well-formed", () => {
  const svg = toSvg(encodeText("hi"));
  assert.match(svg, /^<svg[^>]+viewBox="0 0 29 29"/);
  assert.ok(svg.includes("h1v1h-1z"));
});
