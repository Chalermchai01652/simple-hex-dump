import { test } from "node:test";
import assert from "node:assert/strict";

import { formatHexDump, defaultBytesPerLine } from "../src/index.js";

// Helper: build a Uint8Array from a list of byte values.
function bytes(...values) {
  return Uint8Array.from(values);
}

// Helper: build a Uint8Array of the ASCII codes of a string.
function ascii(text) {
  return Uint8Array.from([...text].map((ch) => ch.charCodeAt(0)));
}

test("defaultBytesPerLine is 16", () => {
  assert.equal(defaultBytesPerLine, 16);
});

test("empty input produces an empty string", () => {
  assert.equal(formatHexDump(new Uint8Array(0)), "");
});

test("a single short line is padded so the ASCII column aligns", () => {
  const got = formatHexDump(ascii("Hi"), { bytesPerLine: 4 });
  // hexWidth for 4 bytes is 11; "48 69" padded to 11 chars is "48 69      ".
  assert.equal(got, "00000000  48 69        |Hi|\n");
});

test("a full line has no trailing padding in the hex column", () => {
  const got = formatHexDump(ascii("ABCD"), { bytesPerLine: 4 });
  assert.equal(got, "00000000  41 42 43 44  |ABCD|\n");
});

test("non-printable bytes become dots in the ASCII column", () => {
  const got = formatHexDump(bytes(0x00, 0x1f, 0x7f, 0x80, 0xff), {
    bytesPerLine: 5,
  });
  assert.equal(got, "00000000  00 1F 7F 80 FF  |.....|\n");
});

test("the boundary bytes 0x20 and 0x7e are printable", () => {
  const got = formatHexDump(bytes(0x20, 0x7e), { bytesPerLine: 2 });
  assert.equal(got, "00000000  20 7E  | ~|\n");
});

test("multiple lines advance the offset by bytesPerLine", () => {
  const got = formatHexDump(ascii("abcdef"), { bytesPerLine: 4 });
  assert.equal(
    got,
    "00000000  61 62 63 64  |abcd|\n" +
      "00000004  65 66        |ef|\n"
  );
});

test("the default line width is 16 bytes", () => {
  const input = new Uint8Array(16).fill(0x41);
  const got = formatHexDump(input);
  assert.equal(
    got,
    "00000000  41 41 41 41 41 41 41 41 41 41 41 41 41 41 41 41  |AAAAAAAAAAAAAAAA|\n"
  );
});

test("offsets are padded to at least 8 hex digits", () => {
  // 0x100 bytes at 16 per line means the last line starts at 0x100.
  const input = new Uint8Array(0x101).fill(0x00);
  const lines = formatHexDump(input).split("\n");
  assert.equal(lines[0].slice(0, 8), "00000000");
  assert.equal(lines[16].slice(0, 8), "00000100");
});

test("an ArrayBuffer is accepted", () => {
  const buffer = new ArrayBuffer(2);
  const view = new Uint8Array(buffer);
  view[0] = 0xde;
  view[1] = 0xad;
  assert.equal(formatHexDump(buffer, { bytesPerLine: 2 }), "00000000  DE AD  |..|\n");
});

test("a plain array of byte values is accepted", () => {
  assert.equal(
    formatHexDump([0x41, 0x42], { bytesPerLine: 2 }),
    "00000000  41 42  |AB|\n"
  );
});

test("a plain array with an out-of-range value throws RangeError", () => {
  assert.throws(() => formatHexDump([256]), RangeError);
  assert.throws(() => formatHexDump([-1]), RangeError);
  assert.throws(() => formatHexDump([1.5]), RangeError);
});

test("a non-byte-like input throws TypeError", () => {
  assert.throws(() => formatHexDump("hello"), TypeError);
  assert.throws(() => formatHexDump(null), TypeError);
  assert.throws(() => formatHexDump(undefined), TypeError);
});

test("a non-positive or non-integer bytesPerLine throws RangeError", () => {
  assert.throws(() => formatHexDump(bytes(1), { bytesPerLine: 0 }), RangeError);
  assert.throws(() => formatHexDump(bytes(1), { bytesPerLine: -1 }), RangeError);
  assert.throws(() => formatHexDump(bytes(1), { bytesPerLine: 2.5 }), RangeError);
});

test("bytesPerLine of 1 puts one byte per line", () => {
  const got = formatHexDump(ascii("AB"), { bytesPerLine: 1 });
  assert.equal(got, "00000000  41  |A|\n00000001  42  |B|\n");
});

test("output always ends with exactly one newline", () => {
  const got = formatHexDump(ascii("x"), { bytesPerLine: 4 });
  assert.ok(got.endsWith("\n"));
  assert.ok(!got.endsWith("\n\n"));
});
