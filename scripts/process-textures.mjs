import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';

const w = 4096;
const h = 4096;
const base = await sharp('./tex-Color_f34232ac-f1df-4bf9-8e39-c8c83d865df1.jpg').raw().toBuffer();
const orm = await sharp('./tex-ORM_f34232ac-f1df-4bf9-8e39-c8c83d865df1.jpg').raw().toBuffer();

console.log('Retouching PBR maps at', w + 'x' + h + '…');
for (let i = 0; i < base.length; i += 3) {
  const r = base[i], g = base[i + 1], b = base[i + 2];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const v = max / 255;
  const s = max === 0 ? 0 : (max - min) / max;
  let hue = 0;
  if (max !== min) {
    if (max === r) hue = ((g - b) / (max - min)) % 6;
    else if (max === g) hue = (b - r) / (max - min) + 2;
    else hue = (r - g) / (max - min) + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }

  const blue = hue > 195 && hue < 245 && s > 0.28;
  const cream = v > 0.66 && s < 0.18;
  const gold = v > 0.6 && s > 0.34 && s < 0.7 && hue > 42 && hue < 65;
  const cookie = v > 0.18 && s > 0.24 && hue > 8 && hue < 48;

  if (blue) {
    orm[i + 2] = Math.min(orm[i + 2], 140);
    orm[i + 1] = Math.max(60, Math.min(110, orm[i + 1]));
  } else if (cream) {
    orm[i + 2] = 10;
    orm[i + 1] = 120;
    base[i] = Math.min(255, r * 1.025 + 5);
    base[i + 1] = Math.min(255, g * 1.005 + 3);
    base[i + 2] = Math.min(255, b * 0.955);
  } else if (gold) {
    orm[i + 2] = 250;
    orm[i + 1] = 70;
    base[i] = Math.min(255, r * 1.08);
    base[i + 2] = Math.min(255, b * 0.55);
  } else if (cookie) {
    base[i] = Math.min(255, r * 1.04);
    base[i + 1] = Math.min(255, g * 0.93);
    base[i + 2] = Math.min(255, b * 0.62);
    orm[i + 2] = Math.min(orm[i + 2], 10);
    orm[i + 1] = Math.max(orm[i + 1], 130);
  }
}

await sharp(base, { raw: { width: w, height: h, channels: 3 } })
  .resize(2048, 2048, { fit: 'fill', kernel: 'lanczos3' })
  .jpeg({ quality: 96, chromaSubsampling: '4:4:4' })
  .toFile('./tex-base-processed.jpg');
await sharp(orm, { raw: { width: w, height: h, channels: 3 } })
  .resize(2048, 2048, { fit: 'fill', kernel: 'lanczos3' })
  .jpeg({ quality: 96, chromaSubsampling: '4:4:4' })
  .toFile('./tex-orm-processed.jpg');
await sharp('./tex-NormalGL_f34232ac-f1df-4bf9-8e39-c8c83d865df1.png')
  .resize(2048, 2048, { fit: 'fill', kernel: 'lanczos3' })
  .png()
  .toFile('./tex-normal-processed.png');
console.log('Textures written.');
