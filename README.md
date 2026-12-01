# simple-hex-dump

Formats binary data into a canonical hex dump with an offset column, a hex byte
column, and an ASCII column.

```js
import { formatHexDump } from "./src/index.js";

const data = new Uint8Array([0x48, 0x65, 0x6c, 0x6c, 0x6f, 0x00, 0xff]);
process.stdout.write(formatHexDump(data));
// 00000000  48 65 6C 6C 6F 00 FF                             |Hello..|
```

`formatHexDump(data, options)` returns the dump as a string, ending in a
single newline. Empty input returns the empty string. `data` may be a
`Uint8Array`, an `ArrayBuffer`, or a plain array of integers in `[0, 255]`.
The optional `options.bytesPerLine` (default `16`) sets how many bytes appear
on each line.

The module also exports `defaultBytesPerLine`, the numeric default of `16`.

## Why this exists

The problem is small but the details are not: a hex dump is only readable when
the three columns line up, and alignment depends on the line width, which the
caller chooses. Rather than pad the ASCII column to a fixed guess, this library
computes the hex column width from `bytesPerLine` so the ASCII column always
starts at the same place for a given configuration. The trade-off is that a
dump produced with a non-default `bytesPerLine` will not line up with one
produced at the default; there is no single width that works for all choices,
so we size to the actual configuration instead.

We render uppercase hex because that matches `xxd` and `hexdump -C`, and we
replace every non-printable byte with `.` so each byte occupies exactly one
column in the ASCII view.

## The awkward edge

Offsets are zero-padded to eight hex digits, which covers the first 4 GiB of
input. Past that the offset column simply grows wider instead of wrapping, so
lines beyond 4 GiB are still unambiguous but no longer align with earlier
lines in the same dump. We chose growing offsets over wrapping because a wrong
offset is worse than a ragged column.
