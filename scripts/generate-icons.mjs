import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../extension/icons');

// CRC32 table for valid PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([lenBuf, combined, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter None
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
}

/**
 * Renders an anti-aliased Telegram-blue rounded badge with a crisp white globe + translate glyph.
 */
function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const half = size / 2;
  const radius = size * 0.24;
  const stroke = Math.max(1.1, size * 0.068);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const nx = (x + 0.5) / size; // 0..1
      const ny = (y + 0.5) / size; // 0..1

      // Rounded-square SDF
      const qx = Math.abs(x + 0.5 - half) - (half - radius - 0.5);
      const qy = Math.abs(y + 0.5 - half) - (half - radius - 0.5);
      const outsideDist = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
      const bgAlpha = Math.max(0, Math.min(1, 0.5 - outsideDist));

      if (bgAlpha <= 0) continue;

      // Gradient from Telegram Sky Blue (#2AABEE) to Deep Blue (#229ED9 -> #1D72B8)
      const gradT = nx * 0.35 + ny * 0.65;
      let r = Math.round(42 * (1 - gradT) + 29 * gradT);
      let g = Math.round(171 * (1 - gradT) + 114 * gradT);
      let b = Math.round(238 * (1 - gradT) + 184 * gradT);

      // Draw crisp white globe + translate "A" motif in normalized coordinates
      const gx = x + 0.5;
      const gy = y + 0.5;
      const cx = size * 0.5;
      const cy = size * 0.5;
      const gr = size * 0.31;

      // Outer globe circle
      const dCircle = Math.abs(Math.hypot(gx - cx, gy - cy) - gr);
      // Equator line inside circle
      const inCircle = Math.hypot(gx - cx, gy - cy) <= gr + stroke * 0.35;
      const dEquator = inCircle ? Math.abs(gy - cy) : 999;
      // Vertical meridian
      const dMeridian = inCircle ? Math.abs(gx - cx) : 999;
      // Elliptical meridian (x scaled by 2.0)
      const dEllipse = Math.abs(Math.hypot((gx - cx) * 1.95, gy - cy) - gr) / 1.45;
      // Upper/lower latitude arcs
      const dLatTop = inCircle ? Math.abs(gy - (cy - gr * 0.48)) : 999;
      const dLatBot = inCircle ? Math.abs(gy - (cy + gr * 0.48)) : 999;

      // Small corner paper-plane accent arrow (top-right)
      const dArrow1 = distToSegment(gx, gy, size * 0.72, size * 0.2, size * 0.84, size * 0.2);
      const dArrow2 = distToSegment(gx, gy, size * 0.84, size * 0.2, size * 0.84, size * 0.32);

      const minDist = Math.min(dCircle, dEquator, dMeridian, dEllipse, dLatTop, dLatBot, dArrow1, dArrow2);
      const fgAlpha = Math.max(0, Math.min(1, (stroke * 0.58 - minDist) + 0.5));

      r = Math.round(r * (1 - fgAlpha) + 255 * fgAlpha);
      g = Math.round(g * (1 - fgAlpha) + 255 * fgAlpha);
      b = Math.round(b * (1 - fgAlpha) + 255 * fgAlpha);

      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = Math.round(bgAlpha * 255);
    }
  }

  return encodePng(size, size, rgba);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
for (const size of [16, 32, 48, 128]) {
  const png = renderIcon(size);
  const target = path.join(OUT_DIR, `icon${size}.png`);
  fs.writeFileSync(target, png);
  console.log(`Generated ${target} (${png.length} bytes)`);
}
