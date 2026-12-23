import * as THREE from 'three';
import type { ColorwayMaterialPalette } from '../types/footwear';
import type { LayerOffsets } from '../utils/scrollMath';
import type { SneakerTextureSet } from './textures';

export interface SneakerRig {
  root: THREE.Group;
  layers: {
    outsole: THREE.Group;
    plate: THREE.Group;
    midsole: THREE.Group;
    airPod: THREE.Group;
    insole: THREE.Group;
    upper: THREE.Group;
    mudguard: THREE.Group;
    cage: THREE.Group;
    heelCounter: THREE.Group;
    tongueLaces: THREE.Group;
  };
  applyColorway: (palette: ColorwayMaterialPalette) => void;
  applyLayerOffsets: (offsets: LayerOffsets) => void;
  dispose: () => void;
}

const HEEL_X = -1.52;
const TOE_X = 1.56;
const LENGTH = TOE_X - HEEL_X;

function xAt(u: number): number {
  return HEEL_X + u * LENGTH;
}

/** Parametric foot-last half-widths (Z+ lateral, Z- medial) */
function footWidths(u: number): { lat: number; med: number } {
  const t = Math.max(0, Math.min(1, u));
  // Base elliptical envelope sculpted into real heel -> arch -> ball -> toe box
  const endTaper = Math.sin(Math.pow(t, 0.72) * Math.PI);
  const heelRound = t < 0.14 ? Math.sqrt(Math.max(0.001, t / 0.14)) : 1;
  const toeRound = t > 0.78 ? Math.pow(Math.max(0, (1 - t) / 0.22), 0.56) : 1;
  const envelope = Math.max(0.015, Math.min(1, endTaper * 0.35 + heelRound * toeRound * 0.78));

  const ballFlare = Math.exp(-Math.pow((t - 0.66) / 0.21, 2)) * 0.125;
  const archCut = Math.exp(-Math.pow((t - 0.38) / 0.14, 2)) * 0.075;
  const heelBulb = Math.exp(-Math.pow((t - 0.13) / 0.11, 2)) * 0.055;

  const lat = Math.max(0.02, (0.39 + ballFlare + heelBulb - archCut * 0.45) * envelope);
  const med = Math.max(0.02, (0.36 + ballFlare * 0.78 + heelBulb * 0.9 - archCut * 1.15) * envelope);
  return { lat, med };
}

/** Bottom surface of outsole (rocker silhouette) */
function soleBottomY(u: number): number {
  const t = Math.max(0, Math.min(1, u));
  const heelBevel = t < 0.14 ? Math.pow((0.14 - t) / 0.14, 2) * 0.12 : 0;
  const toeRocker = t > 0.63 ? Math.pow((t - 0.63) / 0.37, 2.05) * 0.31 : 0;
  return heelBevel + toeRocker;
}

/** Top surface of midsole (wedge drop + sculptural arch rise) */
function midsoleTopY(u: number): number {
  const t = Math.max(0, Math.min(1, u));
  const baseDrop = 0.50 * (1 - t) + 0.22 * t;
  const heelFlare = t < 0.1 ? -Math.pow((0.1 - t) / 0.1, 2) * 0.08 : 0;
  const toeCapLift = t > 0.8 ? Math.pow((t - 0.8) / 0.2, 1.8) * 0.14 : 0;
  const archWave = Math.sin(t * Math.PI * 1.65) * 0.025;
  return Math.max(soleBottomY(t) + 0.09, baseDrop + heelFlare + toeCapLift + archWave);
}

/** Sidewall upper silhouette height from heel tab down to toe box */
function upperTopY(u: number): number {
  const t = Math.max(0, Math.min(1, u));
  if (t < 0.08) {
    // Curved rear heel counter tab rising to Achilles notch
    const k = t / 0.08;
    return 0.54 + Math.sin(k * Math.PI * 0.5) * 0.66;
  }
  if (t < 0.24) {
    // Ankle collar cutout dip
    const k = (t - 0.08) / 0.16;
    return 1.2 - Math.sin(k * Math.PI * 0.82) * 0.31;
  }
  if (t < 0.40) {
    // Rise into eyestay / instep crest
    const k = (t - 0.24) / 0.16;
    return 0.90 + Math.sin(k * Math.PI * 0.5) * 0.17;
  }
  if (t < 0.68) {
    // Graceful instep slope down toward forefoot vamp
    const k = (t - 0.40) / 0.28;
    const eased = 0.5 - 0.5 * Math.cos(k * Math.PI);
    return 1.07 - eased * 0.42;
  }
  // Low sleek sculpted toe box curve meeting sole rocker
  const k = (t - 0.68) / 0.32;
  return 0.65 - Math.pow(k, 1.15) * 0.29;
}

/** Creates a closed lofted slab (used for outsole, carbon plate, midsole, insole) */
function createLoftedSlab(
  uSegs: number,
  vSegs: number,
  topFn: (u: number) => number,
  bottomFn: (u: number) => number,
  widthScaleBottom: number,
  widthScaleTop: number,
  uStart = 0,
  uEnd = 1,
  sideBulge = 0.035,
  uvScaleX = 1.0,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const ringCount = vSegs * 2; // closed cross-section around perimeter

  for (let i = 0; i <= uSegs; i += 1) {
    const f = i / uSegs;
    const u = uStart + (uEnd - uStart) * f;
    const x = xAt(u);
    const { lat, med } = footWidths(u);
    const yBot = bottomFn(u);
    const yTop = topFn(u);
    const h = Math.max(0.015, yTop - yBot);

    for (let j = 0; j < ringCount; j += 1) {
      const ang = (j / ringCount) * Math.PI * 2;
      const cosA = Math.cos(ang); // +1 lateral, -1 medial
      const sinA = Math.sin(ang); // +1 top, -1 bottom

      const tY = sinA * 0.5 + 0.5;
      const wScale = widthScaleBottom + (widthScaleTop - widthScaleBottom) * tY;
      const bulge = (1 - Math.abs(sinA)) * sideBulge;

      const halfW = (cosA >= 0 ? lat : med) * wScale + bulge * Math.sign(cosA || 1) * (cosA >= 0 ? 1 : -1) * Math.sign(cosA);
      // Rounded rectangular squircle cross-section for sculpted midsole look
      const sqCos = Math.sign(cosA) * Math.pow(Math.abs(cosA), 0.72);
      const sqSin = Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.62);

      const z = sqCos * halfW;
      const y = yBot + (sqSin * 0.5 + 0.5) * h;

      positions.push(x, y, z);
      uvs.push(u * uvScaleX, j / ringCount);
    }
  }

  for (let i = 0; i < uSegs; i += 1) {
    for (let j = 0; j < ringCount; j += 1) {
      const nextJ = (j + 1) % ringCount;
      const a = i * ringCount + j;
      const b = (i + 1) * ringCount + j;
      const c = (i + 1) * ringCount + nextJ;
      const d = i * ringCount + nextJ;
      indices.push(a, b, c, a, c, d);
    }
  }

  // Cap heel and toe rings cleanly
  const startCenterIdx = positions.length / 3;
  const uS = uStart;
  positions.push(xAt(uS), (topFn(uS) + bottomFn(uS)) * 0.5, 0);
  uvs.push(0, 0.5);
  for (let j = 0; j < ringCount; j += 1) {
    const nextJ = (j + 1) % ringCount;
    indices.push(startCenterIdx, nextJ, j);
  }

  const endCenterIdx = positions.length / 3;
  const uE = uEnd;
  positions.push(xAt(uE), (topFn(uE) + bottomFn(uE)) * 0.5, 0);
  uvs.push(1, 0.5);
  const lastOffset = uSegs * ringCount;
  for (let j = 0; j < ringCount; j += 1) {
    const nextJ = (j + 1) % ringCount;
    indices.push(endCenterIdx, lastOffset + j, lastOffset + nextJ);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Creates the sculpted anatomical sneaker upper shell (with recessed open ankle collar!) */
function createUpperShellGeometry(uSegs = 44, vSegs = 22): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= uSegs; i += 1) {
    const u = i / uSegs;
    const x = xAt(u);
    const { lat, med } = footWidths(u);
    const yBase = midsoleTopY(u) - 0.04;
    const yPeak = upperTopY(u);
    const h = Math.max(0.03, yPeak - yBase);

    // Ankle collar opens between u=0.07 and u=0.41
    const inOpening = u > 0.07 && u < 0.41;
    const openingPhase = inOpening ? Math.sin(((u - 0.07) / 0.34) * Math.PI) : 0;

    for (let j = 0; j <= vSegs; j += 1) {
      // s goes from -1 (medial base) -> 0 (center top ridge) -> +1 (lateral base)
      const s = (j / vSegs) * 2 - 1;
      const absS = Math.abs(s);

      // Dome curve across the top of the foot
      const latMedW = s >= 0 ? lat : med;
      const wallWidth = latMedW * (0.94 - (1 - Math.sin(absS * Math.PI * 0.5)) * 0.14);

      // Slightly tuck the upper near the ankle opening for a realistic sleek fit
      const collarTuck = openingPhase * Math.pow(1 - absS, 1.5) * 0.09;
      const z = s * Math.max(0.015, wallWidth * Math.pow(absS, 0.45) - collarTuck);

      // Cross-sectional vertical arch profile
      let archH = Math.cos(absS * Math.PI * 0.5);
      archH = Math.pow(Math.max(0, archH), 0.72);

      // Dip the center opening into a real hollow collar pocket!
      let y = yBase + archH * h;
      if (inOpening && absS < 0.58) {
        const innerFactor = Math.cos((absS / 0.58) * Math.PI * 0.5);
        const depth = openingPhase * innerFactor * 0.36;
        y -= depth;
      }

      // Slight toe-box rounding volume at front
      if (u > 0.74) {
        const frontBias = (u - 0.74) / 0.26;
        y += Math.sin(frontBias * Math.PI) * (1 - absS) * 0.045;
      }

      // Sculpt slight heel Achilles lean backward
      const heelLean = u < 0.16 ? -Math.pow((0.16 - u) / 0.16, 1.5) * archH * 0.11 : 0;

      positions.push(x + heelLean, y, z);
      uvs.push(u * 2.2, j / vSegs);
    }
  }

  const stride = vSegs + 1;
  for (let i = 0; i < uSegs; i += 1) {
    for (let j = 0; j < vSegs; j += 1) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, c, b, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Creates a wrap-around mudguard/lower overlay band hugging the upper base and tapering cleanly at the toe */
function createMudguardBand(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const ringSteps = 56;
  for (let r = 0; r <= ringSteps; r += 1) {
    const isMedial = r > ringSteps / 2;
    const f = isMedial
      ? 1 - (r - ringSteps / 2) / (ringSteps / 2)
      : r / (ringSteps / 2);

    // Stay strictly within 0.04..0.94 so mudguard never juts past the rounded toe tip
    const u = 0.04 + f * 0.90;
    const side = isMedial ? -1 : 1;
    const { lat, med } = footWidths(u);
    const w = (isMedial ? med : lat) * 0.955;
    const x = xAt(u);
    const yBase = midsoleTopY(u) - 0.015;
    const availH = Math.max(0.02, upperTopY(u) - yBase);

    // Taper smoothly down at heel & front toe bumper — zero sticking-up fin
    const endFade = Math.sin(Math.max(0, Math.min(1, f)) * Math.PI);
    const bandH = Math.min(availH * 0.62, 0.14 * (0.45 + 0.55 * endFade));

    const zBase = side * (w + 0.014);
    const zTop = side * (w * 0.92 + 0.008);

    positions.push(x, yBase, zBase);
    positions.push(x, yBase + bandH, zTop);
    uvs.push((r / ringSteps) * 4, 0);
    uvs.push((r / ringSteps) * 4, 1);
  }

  for (let r = 0; r < ringSteps; r += 1) {
    const a = r * 2;
    const b = r * 2 + 1;
    const c = r * 2 + 2;
    const d = r * 2 + 3;
    indices.push(a, c, b, b, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Creates a sleek sculpted rounded external TPU heel counter cup */
function createHeelCounterGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const arcSteps = 28;
  const hSteps = 8;

  for (let j = 0; j <= hSteps; j += 1) {
    const vf = j / hSteps;
    for (let i = 0; i <= arcSteps; i += 1) {
      const af = i / arcSteps;
      const theta = -Math.PI * 0.54 + af * Math.PI * 1.08;
      const absNorm = Math.abs(theta) / (Math.PI * 0.54);
      const uReach = 0.025 + Math.pow(absNorm, 1.3) * 0.255;
      const x = xAt(uReach) - Math.cos(theta) * (0.04 - vf * 0.014);

      const { lat, med } = footWidths(uReach);
      const side = Math.sin(theta) >= 0 ? 1 : -1;
      const w = (side >= 0 ? lat : med) * (0.985 - vf * 0.075);
      const z = Math.sin(theta) * w;

      const yBot = midsoleTopY(uReach) - 0.012;
      // Rounded dome taper that eases flush to the midsole at both forward tips
      const wingTaper = Math.max(0.012, 0.34 * Math.pow(Math.max(0, 1 - absNorm * absNorm), 0.72));
      const y = yBot + vf * wingTaper;

      positions.push(x, y, z);
      uvs.push(af, vf);
    }
  }

  const stride = arcSteps + 1;
  for (let j = 0; j < hSteps; j += 1) {
    for (let i = 0; i < arcSteps; i += 1) {
      const a = j * stride + i;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Creates sleek surface-hugging side contour ribs anchored directly onto the upper last */
function createSideRibGeometry(side: 1 | -1, offsetY: number): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const samples = 16;
  for (let i = 0; i <= samples; i += 1) {
    const f = i / samples;
    const u = 0.20 + f * 0.38; // sweeps from rear heel clip toward lower forefoot eyestay
    const x = xAt(u);
    const yBot = midsoleTopY(u) + 0.05;
    const yTop = upperTopY(u) - 0.08;
    // Gentle forward sweeping arc
    const tHeight = 0.28 + Math.sin(f * Math.PI * 0.75) * 0.28 + offsetY;
    const y = yBot + (yTop - yBot) * Math.max(0.12, Math.min(0.85, tHeight));

    const { lat, med } = footWidths(u);
    const latMedW = side > 0 ? lat : med;
    const wallScale = 0.90 - tHeight * 0.22;
    const z = side * (latMedW * wallScale + 0.018);

    pts.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 24, 0.022, 8, false);
}

/** Creates a smooth plush ankle collar ring encircling the upper opening */
function createCollarRing(): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const count = 32;
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    // Smooth oval opening from heel tab (u=0.08) to tongue notch (u=0.39)
    const u = 0.235 - cosA * 0.155;
    const x = xAt(u) - (cosA > 0 ? Math.pow(cosA, 2) * 0.05 : 0);
    const { lat, med } = footWidths(u);
    const side = sinA >= 0 ? 1 : -1;
    const w = (side > 0 ? lat : med) * 0.56;
    const z = sinA * w;
    // Clean continuous U-dip curve: higher at Achilles back, smooth low sides, rising subtly at front
    const y = 0.94 + Math.max(0, cosA) * 0.20 + Math.max(0, -cosA) * 0.09 - Math.abs(sinA) * 0.06;
    pts.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  return new THREE.TubeGeometry(curve, 40, 0.046, 10, true);
}

/** Creates the curved padded tongue rising cleanly under the laces */
function createTongueGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const uSegs = 12;
  const vSegs = 10;

  for (let i = 0; i <= uSegs; i += 1) {
    const vf = i / uSegs; // 0 = vamp base, 1 = high tongue tip
    const u = 0.62 - vf * 0.29; // moves backward up the instep
    const x = xAt(u) + (vf > 0.78 ? (vf - 0.78) * 0.14 : 0);
    const y = upperTopY(u) + 0.015 + (vf > 0.7 ? (vf - 0.7) * 0.24 : 0);
    const width = 0.18 + Math.sin(vf * Math.PI * 0.7) * 0.08;

    for (let j = 0; j <= vSegs; j += 1) {
      const s = (j / vSegs) * 2 - 1;
      const arch = Math.cos(s * Math.PI * 0.5) * 0.06;
      const z = s * width;
      positions.push(x - arch * 0.4, y + arch, z);
      uvs.push(j / vSegs, vf);
    }
  }

  const stride = vSegs + 1;
  for (let i = 0; i < uSegs; i += 1) {
    for (let j = 0; j < vSegs; j += 1) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, c, b, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildSneaker(textures: SneakerTextureSet, initialPalette: ColorwayMaterialPalette, isSoftwareGl: boolean): SneakerRig {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  // --- Shared PBR Materials (distinct roughness & metalness contrast >= 0.25) ---
  const upperMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialPalette.upper),
      roughness: 0.92,
      metalness: 0.0,
      sheen: 0.35,
      sheenRoughness: 0.85,
      bumpMap: textures.knitBump,
      bumpScale: 0.062,
      roughnessMap: textures.knitRoughness,
      side: THREE.DoubleSide,
    }),
  );

  const mudguardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.mudguard),
      roughness: 0.86,
      metalness: 0.0,
      bumpMap: textures.leatherBump,
      bumpScale: 0.036,
      side: THREE.DoubleSide,
    }),
  );

  const cageMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialPalette.cage),
      roughness: 0.32,
      metalness: 0.22,
      clearcoat: 0.5,
      clearcoatRoughness: 0.24,
    }),
  );

  const heelCounterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialPalette.heelCounter),
      roughness: 0.36,
      metalness: 0.2,
      clearcoat: 0.38,
      side: THREE.DoubleSide,
    }),
  );

  const pullTabMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.pullTab),
      roughness: 0.68,
      metalness: 0.0,
    }),
  );

  const midsoleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.midsole),
      roughness: 0.78,
      metalness: 0.0,
      bumpMap: textures.foamBump,
      bumpScale: 0.032,
    }),
  );

  const outsoleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.outsole),
      roughness: 0.92,
      metalness: 0.0,
      bumpMap: textures.treadBump,
      bumpScale: 0.068,
    }),
  );

  const plateMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialPalette.plate),
      map: textures.carbonMap,
      bumpMap: textures.carbonBump,
      bumpScale: 0.015,
      roughness: 0.30,
      metalness: 0.32,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
    }),
  );

  const airPodMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialPalette.airPod),
      roughness: 0.08,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      ior: 1.48,
      transmission: isSoftwareGl ? 0 : 0.78,
      thickness: 0.45,
      transparent: true,
      opacity: isSoftwareGl ? 0.68 : 0.94,
    }),
  );

  const insoleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.insole),
      map: textures.insoleMap,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );

  const collarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.collar),
      roughness: 0.85,
      metalness: 0.0,
    }),
  );

  const lacesMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.laces),
      roughness: 0.88,
      metalness: 0.0,
    }),
  );

  const eyeletMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.eyelet),
      roughness: 0.22,
      metalness: 0.90,
    }),
  );

  const tonguePatchMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.tonguePatchMap,
      roughness: 0.65,
      metalness: 0.05,
    }),
  );

  // --- Layer Groups ---
  const outsoleGroup = new THREE.Group();
  const plateGroup = new THREE.Group();
  const midsoleGroup = new THREE.Group();
  const airPodGroup = new THREE.Group();
  const insoleGroup = new THREE.Group();
  const upperGroup = new THREE.Group();
  const mudguardGroup = new THREE.Group();
  const cageGroup = new THREE.Group();
  const heelCounterGroup = new THREE.Group();
  const tongueLacesGroup = new THREE.Group();

  // 1. Outsole rubber pad + instanced directional traction lugs
  const outsoleGeo = trackGeo(
    createLoftedSlab(
      36,
      10,
      (u) => soleBottomY(u) + 0.068,
      (u) => soleBottomY(u),
      0.95,
      0.98,
      0.01,
      0.99,
      0.012,
      1.8,
    ),
  );
  const outsoleMesh = new THREE.Mesh(outsoleGeo, outsoleMat);
  outsoleMesh.castShadow = !isSoftwareGl;
  outsoleMesh.receiveShadow = true;
  outsoleGroup.add(outsoleMesh);

  // Instanced outsole traction lugs along heel & forefoot
  const lugGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.032, 0.085));
  const lugPositions: Array<[number, number, number, number]> = [];
  for (let row = 0; row < 10; row += 1) {
    const u = 0.07 + row * 0.086;
    if (u > 0.36 && u < 0.50) continue; // arch cutout recess
    const { lat, med } = footWidths(u);
    const cols = 4;
    for (let c = 0; c < cols; c += 1) {
      const f = (c + 0.5) / cols * 2 - 1;
      const z = f * (f >= 0 ? lat : med) * 0.72;
      const y = soleBottomY(u) - 0.004;
      const x = xAt(u);
      const tilt = u > 0.63 ? 0.25 * ((u - 0.63) / 0.37) : u < 0.14 ? -0.18 : 0;
      lugPositions.push([x, y, z, tilt]);
    }
  }
  const lugInst = new THREE.InstancedMesh(lugGeo, outsoleMat, lugPositions.length);
  const dummy = new THREE.Object3D();
  lugPositions.forEach(([x, y, z, tilt], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, tilt);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lugInst.setMatrixAt(i, dummy.matrix);
  });
  lugInst.instanceMatrix.needsUpdate = true;
  lugInst.computeBoundingSphere();
  outsoleGroup.add(lugInst);

  // 2. Curved Carbon-Fiber Propulsion Plate
  const plateGeo = trackGeo(
    createLoftedSlab(
      32,
      8,
      (u) => soleBottomY(u) + 0.135,
      (u) => soleBottomY(u) + 0.092,
      0.72,
      0.76,
      0.10,
      0.90,
      0.006,
      2.5,
    ),
  );
  const plateMesh = new THREE.Mesh(plateGeo, plateMat);
  plateMesh.castShadow = !isSoftwareGl;
  plateGroup.add(plateMesh);

  // 3. Sculpted Dual-Density PEBA Midsole
  const midsoleGeo = trackGeo(
    createLoftedSlab(
      42,
      12,
      (u) => midsoleTopY(u),
      (u) => soleBottomY(u) + 0.064,
      1.02,
      0.96,
      0.0,
      1.0,
      0.055,
      1.5,
    ),
  );
  const midsoleMesh = new THREE.Mesh(midsoleGeo, midsoleMat);
  midsoleMesh.castShadow = !isSoftwareGl;
  midsoleMesh.receiveShadow = true;
  midsoleGroup.add(midsoleMesh);

  // Recessed side sculpting energy line along lateral & medial midsole
  for (const side of [1, -1] as const) {
    const groovePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i += 1) {
      const u = 0.05 + (i / 14) * 0.85;
      const { lat, med } = footWidths(u);
      const y = (midsoleTopY(u) + soleBottomY(u)) * 0.52 + 0.02;
      const z = side * ((side > 0 ? lat : med) * 1.035 + 0.032);
      groovePts.push(new THREE.Vector3(xAt(u), y, z));
    }
    const gCurve = new THREE.CatmullRomCurve3(groovePts);
    const gGeo = trackGeo(new THREE.TubeGeometry(gCurve, 28, 0.015, 6, false));
    midsoleGroup.add(new THREE.Mesh(gGeo, cageMat));
  }

  // 4. Visible Translucent Heel Air / Cushion Pod (nested prominently on both sides of heel midsole)
  const podGeo = trackGeo(new THREE.CapsuleGeometry(0.072, 0.42, 8, 16));
  podGeo.rotateZ(Math.PI * 0.5 + 0.06);
  podGeo.scale(1, 0.72, 0.48);
  for (const side of [1, -1] as const) {
    const pod = new THREE.Mesh(podGeo, airPodMat);
    pod.position.set(xAt(0.20), 0.24, side * 0.405);
    airPodGroup.add(pod);
  }

  // 5. Contoured Sockliner / Insole with SOLEN print
  const insoleGeo = trackGeo(
    createLoftedSlab(
      28,
      8,
      (u) => midsoleTopY(u) + 0.022,
      (u) => midsoleTopY(u) - 0.01,
      0.84,
      0.82,
      0.06,
      0.93,
      0.005,
      1.0,
    ),
  );
  const insoleMesh = new THREE.Mesh(insoleGeo, insoleMat);
  insoleGroup.add(insoleMesh);

  // 6. Engineered Mono-Knit Upper Shell + Plush Ankle Collar Rim
  const upperGeo = trackGeo(createUpperShellGeometry(44, 22));
  const upperMesh = new THREE.Mesh(upperGeo, upperMat);
  upperMesh.castShadow = !isSoftwareGl;
  upperMesh.receiveShadow = true;
  upperGroup.add(upperMesh);

  const collarGeo = trackGeo(createCollarRing());
  const collarMesh = new THREE.Mesh(collarGeo, collarMat);
  collarMesh.castShadow = !isSoftwareGl;
  upperGroup.add(collarMesh);

  // Dark inner sock cavity so looking down into the collar never exposes bright backfaces
  const cavityGeo = trackGeo(new THREE.CylinderGeometry(0.23, 0.19, 0.36, 16));
  cavityGeo.scale(1.55, 1, 0.88);
  const cavityMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#191a1c'),
      roughness: 0.95,
      metalness: 0.0,
    }),
  );
  const cavityMesh = new THREE.Mesh(cavityGeo, cavityMat);
  cavityMesh.position.set(xAt(0.23), 0.68, 0);
  upperGroup.add(cavityMesh);

  // 7. Wrap-Around Mudguard Overlay
  const mudguardGeo = trackGeo(createMudguardBand());
  const mudguardMesh = new THREE.Mesh(mudguardGeo, mudguardMat);
  mudguardMesh.castShadow = !isSoftwareGl;
  mudguardMesh.receiveShadow = true;
  mudguardGroup.add(mudguardMesh);

  // 8. Surface-Hugging Dual Side Quarter-Panel Contour Ribs
  for (const side of [1, -1] as const) {
    const ribMainGeo = trackGeo(createSideRibGeometry(side, 0.0));
    const ribSubGeo = trackGeo(createSideRibGeometry(side, -0.14));
    const ribMain = new THREE.Mesh(ribMainGeo, cageMat);
    const ribSub = new THREE.Mesh(ribSubGeo, cageMat);
    ribMain.castShadow = !isSoftwareGl;
    ribSub.castShadow = !isSoftwareGl;
    cageGroup.add(ribMain, ribSub);
  }

  // 9. Molded External TPU Heel Counter + Woven Pull Tab Loop
  const heelCounterGeo = trackGeo(createHeelCounterGeometry());
  const heelCounterMesh = new THREE.Mesh(heelCounterGeo, heelCounterMat);
  heelCounterMesh.castShadow = !isSoftwareGl;
  heelCounterGroup.add(heelCounterMesh);

  // Signature Vermilion/Amber Heel Pull Loop
  const tabCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(xAt(0.05) - 0.11, 0.95, 0),
    new THREE.Vector3(xAt(0.03) - 0.18, 1.15, 0),
    new THREE.Vector3(xAt(0.04) - 0.16, 1.32, 0),
    new THREE.Vector3(xAt(0.07) - 0.08, 1.24, 0),
    new THREE.Vector3(xAt(0.07) - 0.07, 1.05, 0),
  ]);
  const tabGeo = trackGeo(new THREE.TubeGeometry(tabCurve, 22, 0.028, 8, false));
  tabGeo.scale(1, 1, 1.65);
  const pullTabMesh = new THREE.Mesh(tabGeo, pullTabMat);
  heelCounterGroup.add(pullTabMesh);

  // 10. Padded Tongue + Woven Crest Patch + Metallic Eyelets + Braided Criss-Cross Laces
  const tongueGeo = trackGeo(createTongueGeometry());
  const tongueMesh = new THREE.Mesh(tongueGeo, upperMat);
  tongueMesh.castShadow = !isSoftwareGl;
  tongueLacesGroup.add(tongueMesh);

  // Small woven brand patch near the top of the tongue
  const patchGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.018, 0.18));
  const patchMesh = new THREE.Mesh(patchGeo, tonguePatchMat);
  patchMesh.position.set(xAt(0.365), 1.125, 0);
  patchMesh.rotation.z = -0.35;
  tongueLacesGroup.add(patchMesh);

  // 5 pairs of brushed metallic eyelets along the instep
  const eyeletPositions: Array<{ x: number; y: number; zLat: number; zMed: number }> = [];
  const eyeletGeo = trackGeo(new THREE.TorusGeometry(0.026, 0.008, 8, 14));
  const eyeletInst = new THREE.InstancedMesh(eyeletGeo, eyeletMat, 10);

  for (let i = 0; i < 5; i += 1) {
    const f = i / 4;
    const u = 0.39 + f * 0.24;
    const x = xAt(u);
    const { lat, med } = footWidths(u);
    const y = upperTopY(u) + 0.018;
    const zLat = lat * 0.42;
    const zMed = -med * 0.42;
    eyeletPositions.push({ x, y, zLat, zMed });

    // Lateral eyelet
    dummy.position.set(x, y, zLat);
    dummy.rotation.set(Math.PI * 0.5, 0, -0.32);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    eyeletInst.setMatrixAt(i * 2, dummy.matrix);

    // Medial eyelet
    dummy.position.set(x, y, zMed);
    dummy.rotation.set(Math.PI * 0.5, 0, -0.32);
    dummy.updateMatrix();
    eyeletInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  eyeletInst.instanceMatrix.needsUpdate = true;
  eyeletInst.computeBoundingSphere();
  tongueLacesGroup.add(eyeletInst);

  // Criss-crossed braided flat laces spanning eyelet pairs
  for (let i = 0; i < eyeletPositions.length - 1; i += 1) {
    const a = eyeletPositions[i];
    const b = eyeletPositions[i + 1];

    const c1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(a.x, a.y + 0.012, a.zLat),
      new THREE.Vector3((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 + 0.068, (a.zLat + b.zMed) * 0.5),
      new THREE.Vector3(b.x, b.y + 0.012, b.zMed),
    ]);
    const c2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(a.x, a.y + 0.012, a.zMed),
      new THREE.Vector3((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 + 0.082, (a.zMed + b.zLat) * 0.5),
      new THREE.Vector3(b.x, b.y + 0.012, b.zLat),
    ]);

    const t1 = trackGeo(new THREE.TubeGeometry(c1, 12, 0.018, 6, false));
    const t2 = trackGeo(new THREE.TubeGeometry(c2, 12, 0.018, 6, false));
    tongueLacesGroup.add(new THREE.Mesh(t1, lacesMat));
    tongueLacesGroup.add(new THREE.Mesh(t2, lacesMat));
  }

  // Tied top lace knot loops
  const topE = eyeletPositions[0];
  for (const side of [1, -1] as const) {
    const loopCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(topE.x, topE.y + 0.065, 0),
      new THREE.Vector3(topE.x - 0.05, topE.y + 0.145, side * 0.16),
      new THREE.Vector3(topE.x - 0.01, topE.y + 0.095, side * 0.24),
      new THREE.Vector3(topE.x + 0.015, topE.y + 0.06, 0),
    ]);
    const loopGeo = trackGeo(new THREE.TubeGeometry(loopCurve, 14, 0.016, 6, false));
    tongueLacesGroup.add(new THREE.Mesh(loopGeo, lacesMat));
  }

  // Assemble into root hierarchy
  root.add(
    outsoleGroup,
    plateGroup,
    midsoleGroup,
    airPodGroup,
    insoleGroup,
    upperGroup,
    mudguardGroup,
    cageGroup,
    heelCounterGroup,
    tongueLacesGroup,
  );

  // Subtle slight overall scale to frame hero crisply
  root.scale.setScalar(1.0);

  return {
    root,
    layers: {
      outsole: outsoleGroup,
      plate: plateGroup,
      midsole: midsoleGroup,
      airPod: airPodGroup,
      insole: insoleGroup,
      upper: upperGroup,
      mudguard: mudguardGroup,
      cage: cageGroup,
      heelCounter: heelCounterGroup,
      tongueLaces: tongueLacesGroup,
    },
    applyColorway: (palette) => {
      upperMat.color.set(palette.upper);
      mudguardMat.color.set(palette.mudguard);
      cageMat.color.set(palette.cage);
      heelCounterMat.color.set(palette.heelCounter);
      pullTabMat.color.set(palette.pullTab);
      midsoleMat.color.set(palette.midsole);
      outsoleMat.color.set(palette.outsole);
      airPodMat.color.set(palette.airPod);
      plateMat.color.set(palette.plate);
      lacesMat.color.set(palette.laces);
      insoleMat.color.set(palette.insole);
      collarMat.color.set(palette.collar);
      eyeletMat.color.set(palette.eyelet);
    },
    applyLayerOffsets: (offsets) => {
      outsoleGroup.position.y = offsets.outsoleY;
      plateGroup.position.y = offsets.plateY;
      midsoleGroup.position.y = offsets.midsoleY;
      airPodGroup.position.y = offsets.airPodY;
      insoleGroup.position.y = offsets.insoleY;
      upperGroup.position.y = offsets.upperY;
      mudguardGroup.position.y = offsets.mudguardY;
      cageGroup.position.y = offsets.cageY;
      heelCounterGroup.position.y = offsets.heelCounterY;
      tongueLacesGroup.position.y = offsets.tongueLacesY;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
