// Core hex dump formatting logic.
//
// A canonical hex dump is a fixed-width table with three columns:
//   - a hex offset of the first byte on the line
//   - the bytes of the line rendered as two-digit uppercase hex
//   - the same bytes rendered as printable ASCII, with non-printables as '.'
//
// We render uppercase hex because that is what `xxd`, `hexdump -C` and most
// debuggers emit, and mixing cases in dumps makes them harder to scan.

/** Default number of bytes shown per line. */
export const defaultBytesPerLine = 16;

const HEX_DIGITS = "0123456789ABCDEF";

/**
 * Render two uppercase hex digits for a byte value.
 *
 * @param {number} byte integer in [0, 255]
 * @returns {string} two-character hex string
 */
function byteToHex(byte) {
  return HEX_DIGITS[(byte >> 4) & 0x0f] + HEX_DIGITS[byte & 0x0f];
}

/**
 * Render a byte as a single ASCII character, or '.' when it is not printable.
 *
 * Printable here means the ASCII range 0x20..0x7E. Bytes outside it are
 * replaced rather than escaped so that every byte occupies exactly one column
 * and the ASCII column stays aligned with the hex column.
 *
 * @param {number} byte integer in [0, 255]
 * @returns {string} one-character string
 */
function byteToAscii(byte) {
  if (byte >= 0x20 && byte <= 0x7e) {
    return String.fromCharCode(byte);
  }
  return ".";
}

/**
 * Convert the many things callers pass in into a Uint8Array.
 *
 * We accept Uint8Array (the natural type), ArrayBuffer, and plain arrays of
 * numbers. Anything else is a programming error and we say so loudly instead
 * of producing a confusing dump.
 *
 * @param {Uint8Array|ArrayBuffer|number[]} data
 * @returns {Uint8Array}
 */
function toBytes(data) {
  if (data instanceof Uint8Array) {
    return data;
  }
  if (data instanceof ArrayBuffer) {
    return new Uint8Array(data);
  }
  if (Array.isArray(data)) {
    const out = new Uint8Array(data.length);
    for (let i = 0; i < data.length; i++) {
      const value = data[i];
      if (!Number.isInteger(value) || value < 0 || value > 255) {
        throw new RangeError(
          `byte at index ${i} is not an integer in [0, 255]: ${value}`
        );
      }
      out[i] = value;
    }
    return out;
  }
  throw new TypeError(
    "data must be a Uint8Array, ArrayBuffer, or array of byte values"
  );
}

/**
 * Format binary data as a canonical hex dump.
 *
 * The offset column is zero-padded to 8 hex digits, which covers the first
 * 4 GiB of input. Inputs beyond that keep growing the column rather than
 * wrapping, so offsets stay unambiguous.
 *
 * @param {Uint8Array|ArrayBuffer|number[]} data bytes to format
 * @param {object} [options]
 * @param {number} [options.bytesPerLine=16] bytes rendered per line, >= 1
 * @returns {string} the dump, with a trailing newline after the last line
 */
export function formatHexDump(data, options = {}) {
  const bytes = toBytes(data);
  const bytesPerLine = options.bytesPerLine ?? defaultBytesPerLine;

  if (!Number.isInteger(bytesPerLine) || bytesPerLine < 1) {
    throw new RangeError(
      `bytesPerLine must be a positive integer, got ${bytesPerLine}`
    );
  }

  // The hex column is sized from the widest line we will actually emit, so
  // the ASCII column lines up regardless of bytesPerLine.
  const hexWidth = bytesPerLine * 3 - 1;
  const lines = [];

  for (let offset = 0; offset < bytes.length; offset += bytesPerLine) {
    const end = Math.min(offset + bytesPerLine, bytes.length);
    let hex = "";
    let ascii = "";

    for (let i = offset; i < end; i++) {
      if (i > offset) {
        hex += " ";
      }
      hex += byteToHex(bytes[i]);
      ascii += byteToAscii(bytes[i]);
    }

    const offsetText = offset.toString(16).toUpperCase().padStart(8, "0");
    lines.push(
      `${offsetText}  ${hex.padEnd(hexWidth, " ")}  |${ascii}|`
    );
  }

  if (lines.length === 0) {
    return "";
  }
  return lines.join("\n") + "\n";
}
