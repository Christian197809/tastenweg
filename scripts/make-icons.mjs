// Erzeugt die App-Icons (PNG + SVG) ohne Zusatzpakete.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const LIME = [217, 249, 157];
const DARK = [17, 26, 5];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
// Drei weiße Tasten (dunkle Umrisse) mit zwei schwarzen Tasten, zentriert.
function pixel(x, y, s) {
  const u = (v) => v * s;
  const left = u(0.22), right = u(0.78), top = u(0.24), bottom = u(0.76);
  const line = Math.max(2, Math.round(s * 0.035));
  if (x < left || x >= right || y < top || y >= bottom) return LIME;
  const w = (right - left) / 3;
  // Rahmen
  if (x < left + line || x >= right - line || y < top + line || y >= bottom - line) return DARK;
  // Trennlinien
  for (let i = 1; i < 3; i++) if (Math.abs(x - (left + i * w)) < line / 2) return DARK;
  // Schwarze Tasten
  for (let i = 1; i < 3; i++) {
    const cx = left + i * w;
    if (Math.abs(x - cx) < w * 0.28 && y < top + (bottom - top) * 0.58) return DARK;
  }
  return LIME;
}
function png(size, file) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const p = pixel(x, y, size);
      raw.set(p, y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const out = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
  writeFileSync(file, out);
}
png(192, 'public/icon-192.png');
png(512, 'public/icon-512.png');
png(180, 'public/apple-touch-icon.png');
writeFileSync('public/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<rect width="100" height="100" rx="22" fill="#d9f99d"/>
<g fill="none" stroke="#111a05" stroke-width="3.5"><rect x="22" y="24" width="56" height="52" rx="2"/><path d="M40.7 24v52M59.3 24v52"/></g>
<g fill="#111a05"><rect x="35.5" y="24" width="10.4" height="30"/><rect x="54.1" y="24" width="10.4" height="30"/></g>
</svg>
`);
console.log('Icons erstellt.');
