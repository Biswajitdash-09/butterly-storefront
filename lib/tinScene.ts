import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";

type Pose = {
  x: number;
  y: number;
  h: number;
  roll: number;
  pitch: number;
};

const DESKTOP_POSES: Pose[] = [
  { x: 0.5, y: 0.47, h: 0.5, roll: 7, pitch: 16 },
  { x: 0.73, y: 0.6, h: 0.74, roll: 12, pitch: 10 },
  { x: 0.27, y: 0.5, h: 0.56, roll: -5, pitch: -4 },
  { x: 0.7, y: 0.55, h: 0.66, roll: 20, pitch: -14 },
];

const SMALL_POSES: Pose[] = [
  { x: 0.6, y: 0.33, h: 0.27, roll: 7, pitch: 16 },
  { x: 0.55, y: 0.74, h: 0.34, roll: 12, pitch: 10 },
  { x: 0.45, y: 0.72, h: 0.31, roll: -5, pitch: -4 },
  { x: 0.55, y: 0.75, h: 0.34, roll: 20, pitch: -14 },
];

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const rad = (deg: number) => (deg * Math.PI) / 180;

type Callbacks = {
  onReady: (thumbnail: string | null) => void;
  onError?: (error: unknown) => void;
};

export class TinScene {
  private canvas: HTMLCanvasElement;
  private callbacks: Callbacks;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  private place = new THREE.Group();
  private spin = new THREE.Group();
  private model: THREE.Object3D | null = null;
  private mesh: THREE.Mesh | null = null;
  private modelH = 1;
  private disposed = false;

  private spinSpeed = 0;
  private dragging = false;
  private spinAngle = -1.5;
  private spinNudge = 0;
  private spinNudgeTarget = 0;
  private introStart: number | null = null;
  private reduced = false;
  private small = false;

  private current: Pose = { ...DESKTOP_POSES[0] };
  private readonly targetSpin = (Math.PI * 2) / 4;

  constructor(canvas: HTMLCanvasElement, callbacks: Callbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setClearColor(0x000000, 0);

    this.camera.position.set(0, 0, 10);
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();

    this.place.add(this.spin);
    this.scene.add(this.place);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const key = new THREE.DirectionalLight(0xffffff, 1.2);
    key.position.set(2, 3, 4);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x9ec0ff, 0.9);
    rim.position.set(-3, 1.5, -2);
    this.scene.add(rim);

    this.reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.small = this.isSmallViewport();
    this.resize();
  }

  async init() {
    try {
      
      
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const gltf = await loader.loadAsync("/assets/butterly-tin.glb");
      
      
      if (this.disposed) return;

      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      this.modelH = Math.max(0.0001, size.y);

      model.position.sub(center);
      model.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          this.mesh = this.mesh ?? mesh;
          const material = mesh.material as THREE.MeshStandardMaterial;
          if (material) {
            material.envMapIntensity = 1.25;
            material.metalness = 1;
            material.roughness = 1;
            material.needsUpdate = true;
          }
        }
      });

      this.model = model;
      this.spin.add(model);
      this.spinAngle = -1.5;
      this.spin.rotation.y = this.spinAngle;

      
      
      if (this.mesh) await this.buildLabel(this.mesh);
      
      
      if (this.disposed) return;

      this.callbacks.onReady(this.makeThumbnail());
      
      
    } catch (error) {
      
      console.error("Butterly tin failed to load", error);
      this.callbacks.onError?.(error);
    }
  }

  startIntro() {
    if (this.reduced || this.introStart !== null) return;
    this.introStart = performance.now();
  }

  setReduced(reduced: boolean) {
    this.reduced = reduced;
    if (reduced) {
      this.spinAngle = -1.5;
      this.spinSpeed = 0;
      this.spinNudge = 0;
      this.spinNudgeTarget = 0;
      this.spin.rotation.y = -1.5;
    }
  }

  nudge(angle: number) {
    if (this.reduced) return;
    this.spinNudgeTarget += angle;
  }

  dragBy(dx: number) {
    if (this.reduced) return;
    this.dragging = true;
    this.spinAngle += dx * 0.012;
    this.spinSpeed = dx * 0.012 * 60;
    this.spin.rotation.y = this.spinAngle + this.spinNudge;
  }

  endDrag() {
    this.dragging = false;
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.small = this.isSmallViewport();
  }

  update(dt: number, scrollY: number, tops: number[]) {
    if (this.disposed) return;

    const now = performance.now();
    const step = Math.min(dt, 0.05);

    if (!this.reduced) {
      if (!this.dragging) {
        this.spinSpeed += (this.targetSpin - this.spinSpeed) * (1 - Math.exp(-step * 2.2));
        this.spinAngle += this.spinSpeed * step;
      }
      this.spinNudge += (this.spinNudgeTarget - this.spinNudge) * (1 - Math.exp(-step * 6));
      this.spin.rotation.y = this.spinAngle + this.spinNudge;
    } else {
      this.spin.rotation.y = -1.5;
    }

    const anchors = this.small ? SMALL_POSES : DESKTOP_POSES;
    let index = 0;
    for (let i = 0; i < tops.length - 1; i += 1) {
      if (scrollY >= tops[i] && scrollY < tops[i + 1]) {
        index = i;
        break;
      }
      if (scrollY >= tops[i]) index = i;
    }
    index = Math.min(index, anchors.length - 1);

    let t = 0;
    if (index < tops.length - 1 && tops[index + 1] > tops[index]) {
      t = clamp((scrollY - tops[index]) / (tops[index + 1] - tops[index]), 0, 1);
    }

    const k = easeInOutCubic(clamp((t - 0.04) / 0.68, 0, 1));
    const a = anchors[index];
    const b = anchors[Math.min(index + 1, anchors.length - 1)];

    let tx = lerp(a.x, b.x, k);
    let ty = lerp(a.y, b.y, k);
    const th = lerp(a.h, b.h, k);
    const troll = lerp(a.roll, b.roll, k);
    const tpitch = lerp(a.pitch, b.pitch, k);

    if (tops.length >= 4 && scrollY > tops[3]) {
      ty -= (scrollY - tops[3]) / window.innerHeight;
    }

    if (!this.reduced && this.introStart !== null) {
      const introT = (now - this.introStart) / 1000;
      const rise = easeOutCubic(clamp((introT - 0.3) / 0.75, 0, 1));
      ty += (1 - rise) * 0.95;
    }

    const damp = 1 - Math.exp(-step * 7.5);
    this.current.x += (tx - this.current.x) * damp;
    this.current.y += (ty - this.current.y) * damp;
    this.current.h += (th - this.current.h) * damp;
    this.current.roll += (troll - this.current.roll) * damp;
    this.current.pitch += (tpitch - this.current.pitch) * damp;

    const vh = 2 * Math.tan(rad(this.camera.fov) / 2) * 10;
    const vw = vh * this.camera.aspect;

    this.place.position.set(
      (this.current.x - 0.5) * vw,
      -(this.current.y - 0.5) * vh,
      0,
    );
    this.place.scale.setScalar((this.current.h * vh) / this.modelH);
    this.place.rotation.set(
      rad(this.current.pitch),
      0,
      rad(this.current.roll),
    );

    this.renderer.render(this.scene, this.camera);
  }

  private isSmallViewport() {
    return window.matchMedia("(max-width: 819px), (max-aspect-ratio: 4/5)").matches;
  }

  private async buildLabel(mesh: THREE.Mesh) {
    await document.fonts.load('170px "Kaushan Script"');
    await document.fonts.ready;
    if (this.disposed || !this.model) return;

    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 400;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, "#F3EDE0");
    gradient.addColorStop(1, "#E9E1D0");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1024, 400);

    ctx.save();
    ctx.translate(512, 186);
    ctx.rotate(-0.06);
    ctx.font = '170px "Kaushan Script"';
    ctx.fillStyle = "#1A3FA8";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Butterly", 0, 0);
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(250, 300);
    ctx.bezierCurveTo(420, 262, 640, 256, 800, 262);
    ctx.bezierCurveTo(640, 266, 430, 276, 262, 316);
    ctx.closePath();
    ctx.fillStyle = "#1A3FA8";
    ctx.fill();

    const image = ctx.getImageData(0, 0, 1024, 400);
    for (let y = 0; y < 400; y += 1) {
      for (let x = 0; x < 1024; x += 1) {
        const edge = Math.min(
          1,
          x / 50,
          (1023 - x) / 50,
          y / 34,
          (399 - y) / 34,
        );
        const i = (y * 1024 + x) * 4 + 3;
        image.data[i] = Math.round(image.data[i] * Math.max(0, edge));
      }
    }
    ctx.putImageData(image, 0, 0);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();

    const savedSpin = this.spin.rotation.clone();
    const savedPlace = {
      position: this.place.position.clone(),
      rotation: this.place.rotation.clone(),
      scale: this.place.scale.clone(),
    };
    const savedModelPosition = this.model.position.clone();
    const savedModelRotation = this.model.rotation.clone();
    const savedModelScale = this.model.scale.clone();

    this.spin.rotation.set(0, 0, 0);
    this.place.position.set(0, 0, 0);
    this.place.rotation.set(0, 0, 0);
    this.place.scale.set(1, 1, 1);
    this.model.position.set(0, 0, 0);
    this.model.rotation.set(0, 0, 0);
    this.model.scale.set(1, 1, 1);
    this.scene.updateMatrixWorld(true);

    const normal = new THREE.Vector3(0.975, 0.12, 0.16).normalize();
    const approx = new THREE.Vector3(0.43985, 0.31945, 0.08265);
    const raycaster = new THREE.Raycaster();
    raycaster.set(approx.clone().addScaledVector(normal, 2), normal.clone().negate());
    let hit = raycaster.intersectObject(mesh, false)[0];
    if (!hit) {
      raycaster.set(new THREE.Vector3(2, 0.16, 0), new THREE.Vector3(-1, 0, 0));
      hit = raycaster.intersectObject(mesh, false)[0];
    }
    const point = (hit?.point ?? approx).clone();
    const surfaceNormal = hit?.face?.normal
      ? hit.face.normal.clone().normalize()
      : normal.clone();

    const z = surfaceNormal;
    const up = new THREE.Vector3(-0.19, 0.98, 0).normalize();
    const x = new THREE.Vector3().crossVectors(up, z).normalize();
    const y = new THREE.Vector3().crossVectors(z, x).normalize();
    const basis = new THREE.Matrix4().makeBasis(x, y, z);
    const orientation = new THREE.Euler().setFromRotationMatrix(basis);

    const worldScale = mesh.getWorldScale(new THREE.Vector3()).x || 1;
    const decalSize = new THREE.Vector3(1.0, 0.42, 0.24).multiplyScalar(worldScale);
    const rawGeometry = new DecalGeometry(
      mesh,
      point.clone().addScaledVector(z, 0.005),
      orientation,
      decalSize,
    );

    const srcPos = rawGeometry.getAttribute("position");
    const srcNorm = rawGeometry.getAttribute("normal");
    const srcUv = rawGeometry.getAttribute("uv");
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const halfWidth = Math.max(0.0001, decalSize.x * 0.5);

    for (let i = 0; i < srcPos.count; i += 3) {
      const n0 = new THREE.Vector3().fromBufferAttribute(srcNorm, i);
      const n1 = new THREE.Vector3().fromBufferAttribute(srcNorm, i + 1);
      const n2 = new THREE.Vector3().fromBufferAttribute(srcNorm, i + 2);
      const sum = n0.clone().add(n1).add(n2);
      if (sum.dot(z) <= 0.9) continue;

      for (let j = 0; j < 3; j += 1) {
        const index = i + j;
        const p = new THREE.Vector3().fromBufferAttribute(srcPos, index);
        const lateral = (p.clone().sub(point).dot(x)) / halfWidth;
        const n = z.clone().addScaledVector(x, lateral * 1.6).normalize();
        positions.push(p.x, p.y, p.z);
        normals.push(n.x, n.y, n.z);
        uvs.push(srcUv.getX(index), srcUv.getY(index));
      }
    }
    rawGeometry.dispose();

    this.spin.rotation.copy(savedSpin);
    this.place.position.copy(savedPlace.position);
    this.place.rotation.copy(savedPlace.rotation);
    this.place.scale.copy(savedPlace.scale);
    this.model.position.copy(savedModelPosition);
    this.model.rotation.copy(savedModelRotation);
    this.model.scale.copy(savedModelScale);
    this.scene.updateMatrixWorld(true);

    if (positions.length === 0) {
      texture.dispose();
      return;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));

    const material = new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      roughness: 0.42,
      metalness: 0,
      envMapIntensity: 1.1,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const decal = new THREE.Mesh(geometry, material);
    decal.renderOrder = 2;
    this.model.add(decal);
  }

  private makeThumbnail(): string | null {
    if (!this.model) return null;

    const canvas = document.createElement("canvas");
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(1);
    renderer.setSize(160, 160, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0xede6d6, 1);

    const scene = new THREE.Scene();
    scene.environment = this.scene.environment;
    const key = new THREE.DirectionalLight(0xffffff, 1.2);
    key.position.set(2, 3, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x9ec0ff, 0.9);
    rim.position.set(-3, 1.5, -2);
    scene.add(rim);

    const wrapper = new THREE.Group();
    const clone = this.model.clone(true);
    wrapper.add(clone);
    wrapper.rotation.set(0.1, -1.5, 0);
    scene.add(wrapper);
    wrapper.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(wrapper);
    const height = Math.max(0.0001, box.getSize(new THREE.Vector3()).y);
    wrapper.scale.setScalar(1.55 / height);
    wrapper.updateMatrixWorld(true);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 1.1, 4.2);
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
    const url = canvas.toDataURL("image/png");
    renderer.dispose();
    return url;
  }

  dispose() {
    this.disposed = true;
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.geometry?.dispose();
        const material = mesh.material;
        if (Array.isArray(material)) material.forEach((m) => m.dispose());
        else material?.dispose();
      }
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}




