# Butterly

**Not just butter cookies.** An interactive 3D product showcase for Butterly, built with Next.js, React, Three.js, and Lenis.

## Features

- **Interactive 3D Tin Scene** (`lib/tinScene.ts`): Real-time Three.js WebGL scene loading an optimized Meshopt-compressed GLB model (`/assets/butterly-tin.glb`) with `RoomEnvironment` lighting, decal geometry, drag-to-spin interaction, and scroll-driven camera/pose transitions.
- **Smooth Scroll Experience** (`components/ButterlyExperience.tsx`): Scroll-choreographed sections powered by Lenis, reduced-motion support, animated SVG ribbon text, and interactive product configuration (pack size & quantity).
- **3D Asset Pipeline** (`scripts/`): Node.js scripts using `@gltf-transform/cli` and `sharp` to extract, process, and optimize the GLB model and its textures.

## Tech Stack

- **Framework:** Next.js 16 (`16.4.6`) with React 19 (`19.2.0`) & TypeScript 5
- **3D Rendering:** Three.js (`0.160.0`) with `GLTFLoader` & `MeshoptDecoder`
- **Smooth Scrolling:** Lenis (`1.1.13`)
- **Asset Optimization:** `@gltf-transform/cli`, `sharp`
- **Linting:** ESLint 9 (`eslint-config-next`)

## Getting Started

### Prerequisites

- Node.js (LTS recommended) and npm

### Installation

```bash
npm install
```

### Development

Run the local development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint across the project |
| `npm run optimize-model` | Extract textures, process them, and output the optimized GLB model |

> **Note:** `npm run optimize-model` expects the raw source model at `$TEMP/butterly-tin-raw.glb` and outputs the compressed model to `public/assets/butterly-tin.glb`.

## Project Structure

```text
├── app/
│   ├── globals.css          # Global styles and font declarations
│   ├── icon.svg             # App icon
│   ├── layout.tsx           # Root layout, metadata, font & GLB preloads
│   └── page.tsx             # Entry page
├── assets/
│   └── butterly-tin.glb     # 3D tin asset
├── components/
│   └── ButterlyExperience.tsx  # Main scroll-driven UI and 3D canvas wrapper
├── lib/
│   └── tinScene.ts          # Three.js scene, lighting, poses, and interaction
├── public/
│   └── assets/
│       ├── butterly-tin.glb # Served 3D model
│       ├── cookie-sprite.webp
│       └── fonts/           # Local WOFF2 fonts (DMSans, KaushanScript, SourGummy)
├── scripts/
│   ├── extract-textures.mjs # Extract textures from raw GLB
│   ├── process-textures.mjs # Process extracted textures with sharp
│   └── optimize-model.mjs   # Simplify, compress, and write public GLB
├── next.config.ts
├── package.json
└── tsconfig.json
```
