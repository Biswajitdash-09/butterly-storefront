import { NodeIO } from '@gltf-transform/core';
import { writeFile } from 'node:fs/promises';
const io = new NodeIO();
const doc = await io.read(process.env.TEMP + '/butterly-tin-raw.glb');
const textures = doc.getRoot().listTextures();
for (const t of textures) {
  console.log(t.getName(), t.getMimeType(), t.getSize());
  const ext = t.getMimeType() === 'image/png' ? 'png' : 'jpg';
  await writeFile(`./tex-${t.getName()}.${ext}`, t.getImage());
}
