// Public entry point for simple-hex-dump.
// Re-exporting from core keeps the import surface stable even if the
// implementation is reorganised later.

export { formatHexDump, defaultBytesPerLine } from "./core.js";
