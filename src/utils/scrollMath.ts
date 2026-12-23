export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface LayerOffsets {
  outsoleY: number;
  plateY: number;
  midsoleY: number;
  airPodY: number;
  insoleY: number;
  upperY: number;
  mudguardY: number;
  cageY: number;
  heelCounterY: number;
  tongueLacesY: number;
}

export interface ScrollChoreography {
  chapterIndex: number;
  chapterId: 'hero' | 'profile' | 'anatomy' | 'materials' | 'configure';
  cameraPos: Vec3Tuple;
  cameraTarget: Vec3Tuple;
  shoePos: Vec3Tuple;
  shoeRot: Vec3Tuple;
  explodeFactor: number;
  layers: LayerOffsets;
  shadowOpacity: number;
  shadowScale: number;
}

interface Keyframe {
  at: number;
  chapterId: ScrollChoreography['chapterId'];
  cameraPos: Vec3Tuple;
  cameraTarget: Vec3Tuple;
  shoePos: Vec3Tuple;
  shoeRot: Vec3Tuple;
  explodeFactor: number;
  shadowOpacity: number;
  shadowScale: number;
}

const KEYFRAMES: Keyframe[] = [
  {
    at: 0.0,
    chapterId: 'hero',
    cameraPos: { x: 0.25, y: 0.92, z: 6.35 },
    cameraTarget: { x: 0.05, y: 0.36, z: 0 },
    shoePos: { x: 0.86, y: -0.02, z: 0 },
    shoeRot: { x: 0.1, y: -0.44, z: 0.06 },
    explodeFactor: 0.0,
    shadowOpacity: 0.42,
    shadowScale: 1.0,
  },
  {
    at: 0.24,
    chapterId: 'profile',
    cameraPos: { x: 0.05, y: 0.48, z: 6.0 },
    cameraTarget: { x: 0.0, y: 0.32, z: 0 },
    shoePos: { x: 0.8, y: -0.04, z: 0 },
    shoeRot: { x: 0.02, y: -0.08, z: 0.01 },
    explodeFactor: 0.0,
    shadowOpacity: 0.46,
    shadowScale: 1.04,
  },
  {
    at: 0.50,
    chapterId: 'anatomy',
    cameraPos: { x: -0.25, y: 1.48, z: 7.85 },
    cameraTarget: { x: 0.08, y: 0.38, z: 0 },
    shoePos: { x: 0.86, y: 0.04, z: 0 },
    shoeRot: { x: 0.16, y: -0.56, z: 0.03 },
    explodeFactor: 1.0,
    shadowOpacity: 0.22,
    shadowScale: 1.24,
  },
  {
    at: 0.76,
    chapterId: 'materials',
    cameraPos: { x: -0.1, y: -0.28, z: 6.2 },
    cameraTarget: { x: 0.04, y: 0.34, z: 0 },
    shoePos: { x: 0.86, y: 0.12, z: 0 },
    shoeRot: { x: -0.46, y: -1.08, z: 0.1 },
    explodeFactor: 0.12,
    shadowOpacity: 0.28,
    shadowScale: 1.12,
  },
  {
    at: 1.0,
    chapterId: 'configure',
    cameraPos: { x: 0.3, y: 0.82, z: 6.2 },
    cameraTarget: { x: 0.08, y: 0.34, z: 0 },
    shoePos: { x: 0.9, y: -0.02, z: 0 },
    shoeRot: { x: 0.1, y: -2.62, z: -0.04 },
    explodeFactor: 0.0,
    shadowOpacity: 0.42,
    shadowScale: 1.02,
  },
];

export const CHAPTER_RANGES: Array<{
  id: ScrollChoreography['chapterId'];
  label: string;
  scrollTarget: number;
  start: number;
  end: number;
}> = [
  { id: 'hero', label: 'Overview', scrollTarget: 0.0, start: 0.0, end: 0.16 },
  { id: 'profile', label: 'Profile', scrollTarget: 0.24, start: 0.16, end: 0.38 },
  { id: 'anatomy', label: 'Anatomy', scrollTarget: 0.50, start: 0.38, end: 0.65 },
  { id: 'materials', label: 'Outsole', scrollTarget: 0.76, start: 0.65, end: 0.87 },
  { id: 'configure', label: 'Configure', scrollTarget: 1.0, start: 0.87, end: 1.01 },
];

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpVec3(a: Vec3Tuple, b: Vec3Tuple, t: number): Vec3Tuple {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
  };
}

export function dampValue(current: number, target: number, lambda: number, dt: number): number {
  if (dt <= 0) return current;
  const factor = 1 - Math.exp(-lambda * dt);
  return current + (target - current) * factor;
}

export function getChapterIndex(progress: number): number {
  const p = clamp01(progress);
  for (let i = 0; i < CHAPTER_RANGES.length; i += 1) {
    if (p >= CHAPTER_RANGES[i].start && p < CHAPTER_RANGES[i].end) {
      return i;
    }
  }
  return CHAPTER_RANGES.length - 1;
}

export function computeLayerOffsets(explodeFactor: number): LayerOffsets {
  const e = clamp01(explodeFactor);
  const nz = (v: number) => (v === 0 ? 0 : v);
  return {
    outsoleY: nz(-0.74 * e),
    plateY: nz(-0.46 * e),
    midsoleY: nz(-0.18 * e),
    airPodY: nz(-0.12 * e),
    insoleY: nz(0.14 * e),
    upperY: nz(0.36 * e),
    mudguardY: nz(0.28 * e),
    cageY: nz(0.42 * e),
    heelCounterY: nz(0.4 * e),
    tongueLacesY: nz(0.62 * e),
  };
}

export function getScrollChoreography(
  rawProgress: number,
  extraExplodeOffset = 0,
  isNarrowViewport = false,
): ScrollChoreography {
  const p = clamp01(rawProgress);
  const chapterIndex = getChapterIndex(p);
  const chapterId = CHAPTER_RANGES[chapterIndex].id;

  let prev = KEYFRAMES[0];
  let next = KEYFRAMES[KEYFRAMES.length - 1];

  for (let i = 0; i < KEYFRAMES.length - 1; i += 1) {
    if (p >= KEYFRAMES[i].at && p <= KEYFRAMES[i + 1].at) {
      prev = KEYFRAMES[i];
      next = KEYFRAMES[i + 1];
      break;
    }
  }

  const span = next.at - prev.at;
  const localT = span > 0 ? easeInOutCubic((p - prev.at) / span) : 0;

  const baseExplode = lerp(prev.explodeFactor, next.explodeFactor, localT);
  const explodeFactor = clamp01(Math.max(baseExplode, extraExplodeOffset));

  const shoePos = lerpVec3(prev.shoePos, next.shoePos, localT);
  const interpCamPos = lerpVec3(prev.cameraPos, next.cameraPos, localT);
  const interpCamTarget = lerpVec3(prev.cameraTarget, next.cameraTarget, localT);

  // Center sneaker nicely in upper portion on mobile / narrow screens
  if (isNarrowViewport) {
    shoePos.x = 0;
    shoePos.y = shoePos.y + 1.05;
    interpCamTarget.x = 0;
    interpCamTarget.y = 0.25;
    interpCamPos.x = interpCamPos.x * 0.25;
    interpCamPos.z = interpCamPos.z + 2.5;
  }

  return {
    chapterIndex,
    chapterId,
    cameraPos: interpCamPos,
    cameraTarget: interpCamTarget,
    shoePos,
    shoeRot: lerpVec3(prev.shoeRot, next.shoeRot, localT),
    explodeFactor,
    layers: computeLayerOffsets(explodeFactor),
    shadowOpacity: lerp(prev.shadowOpacity, next.shadowOpacity, localT),
    shadowScale: lerp(prev.shadowScale, next.shadowScale, localT),
  };
}
