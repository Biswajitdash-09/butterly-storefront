import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import {
  dedup,
  weld,
  simplify,
  prune,
  textureCompress,
  meshopt,
  quantize,
  join,
} from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { readFile, writeFile } from 'node:fs/promises';

const RAW = process.env.TEMP + '/butterly-tin-raw.glb';
const OUT = './public/assets/butterly-tin.glb';

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });

console.log('Reading source…');
const doc = await io.read(RAW);
const root = doc.getRoot();
const material = root.listMaterials()[0];
material.getBaseColorTexture().setImage(new Uint8Array(await readFile('./tex-base-processed.jpg')));
material.getMetallicRoughnessTexture().setImage(new Uint8Array(await readFile('./tex-orm-processed.jpg')));
material.getNormalTexture().setImage(new Uint8Array(await readFile('./tex-normal-processed.png')));
material
  .setMetallicFactor(1)
  .setRoughnessFactor(1)
  .setBaseColorFactor([1, 1, 1, 1])
  .setNormalScale(1.0);

console.log('Welding and simplifying…');
await doc.transform(
  dedup(),
  weld({ tolerance: 0.00001 }),
  join(),
  simplify({ simplifier: MeshoptSimplifier, ratio: 0.025, error: 0.00024, lockBorder: false }),
  prune(),
  quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }),
);

const mesh = root.listMeshes()[0];
let tris = 0;
for (const prim of mesh.listPrimitives()) tris += (prim.getIndices()?.getCount() ?? 0) / 3;
console.log('Final triangles:', Math.round(tris));

console.log('Encoding 2048px WebP textures…');
await doc.transform(
  textureCompress({ targetFormat: 'webp', resize: [2048, 2048], quality: 0.9 }),
  meshopt({ encoder: MeshoptEncoder, level: 'high' }),
);

const glb = await io.writeBinary(doc);
await writeFile(OUT, glb);
console.log('Wrote', OUT, (glb.byteLength / 1024 / 1024).toFixed(2), 'MB');








