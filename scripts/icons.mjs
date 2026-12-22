// Draws the app icon (black square, flat bars then a jump up) as PNG with no dependencies.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (~c) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
function png(size, file) {
  const bg = [17, 17, 17], hi = [255, 255, 255], dim = [120, 120, 120], SS = 4;
  const raw = Buffer.alloc(size * (size * 3 + 1));
  // rounded bars in a 0..1 box: [x0, x1, top, colour]
  const bars = [[0.22, 0.32, 0.58, dim], [0.374, 0.474, 0.58, dim], [0.528, 0.628, 0.58, dim], [0.682, 0.782, 0.25, hi]], bottom = 0.75, r = 0.05;
  const at = (u, v) => {
    for (const [a, b, top, col] of bars) {
      if (u < a || u > b || v < top || v > bottom) continue;
      const cy = Math.min(Math.max(v, top + r), bottom - r);
      if ((u - (a + b) / 2) ** 2 + (v - cy) ** 2 <= r * r || v === cy) return col;
    }
    return bg;
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const sum = [0, 0, 0];
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) at((x + (i + 0.5) / SS) / size, (y + (j + 0.5) / SS) / size).forEach((c, k) => { sum[k] += c; });
    raw.set(sum.map(c => Math.round(c / SS / SS)), y * (size * 3 + 1) + 1 + x * 3);
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
png(192, 'icon-192.png'); png(512, 'icon-512.png'); png(180, 'apple-touch-icon.png');
