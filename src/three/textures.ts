import * as THREE from 'three';

export interface SneakerTextureSet {
  knitBump: THREE.CanvasTexture;
  knitRoughness: THREE.CanvasTexture;
  leatherBump: THREE.CanvasTexture;
  foamBump: THREE.CanvasTexture;
  treadBump: THREE.CanvasTexture;
  carbonMap: THREE.CanvasTexture;
  carbonBump: THREE.CanvasTexture;
  insoleMap: THREE.CanvasTexture;
  tonguePatchMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  anisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createKnitMaps(anisotropy: number): {
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 256;
  const [bCanvas, bCtx] = makeCanvas(size, size);
  const [rCanvas, rCtx] = makeCanvas(size, size);

  bCtx.fillStyle = '#5a5a5a';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e0e0e0';
  rCtx.fillRect(0, 0, size, size);

  // Interlocking engineered mono-knit ribs and ventilation pores
  const cols = 16;
  const rows = 24;
  const cw = size / cols;
  const ch = size / rows;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const cx = (c + (r % 2) * 0.5) * cw;
      const cy = r * ch;

      // V-stitch left strand
      bCtx.strokeStyle = '#d8d8d8';
      bCtx.lineWidth = 3.2;
      bCtx.lineCap = 'round';
      bCtx.beginPath();
      bCtx.moveTo(cx - cw * 0.34, cy + ch * 0.15);
      bCtx.lineTo(cx, cy + ch * 0.85);
      bCtx.stroke();

      // V-stitch right strand
      bCtx.strokeStyle = '#c4c4c4';
      bCtx.beginPath();
      bCtx.moveTo(cx + cw * 0.34, cy + ch * 0.15);
      bCtx.lineTo(cx, cy + ch * 0.85);
      bCtx.stroke();

      // Subtle micro-vent pore in alternating cells
      if ((r + c) % 3 === 0) {
        bCtx.fillStyle = '#181818';
        bCtx.beginPath();
        bCtx.ellipse(cx, cy + ch * 0.32, cw * 0.14, ch * 0.22, 0, 0, Math.PI * 2);
        bCtx.fill();

        rCtx.fillStyle = '#f8f8f8';
        rCtx.beginPath();
        rCtx.ellipse(cx, cy + ch * 0.32, cw * 0.16, ch * 0.24, 0, 0, Math.PI * 2);
        rCtx.fill();
      } else {
        rCtx.fillStyle = '#cacaca';
        rCtx.fillRect(cx - cw * 0.25, cy, cw * 0.5, ch * 0.6);
      }
    }
  }

  // Faint longitudinal weave bands
  for (let y = 0; y < size; y += 32) {
    bCtx.fillStyle = 'rgba(255,255,255,0.08)';
    bCtx.fillRect(0, y, size, 6);
  }

  return {
    bump: configureTexture(bCanvas, 5, 3, false, anisotropy),
    roughness: configureTexture(rCanvas, 5, 3, false, anisotropy),
  };
}

function createLeatherBump(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 900; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.5 + rand() * 3.8;
    const g = Math.floor(110 + rand() * 85);
    ctx.fillStyle = `rgb(${g},${g},${g})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.7 + rand() * 0.5), rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  return configureTexture(canvas, 4, 2, false, anisotropy);
}

function createFoamBump(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#a0a0a0';
  ctx.fillRect(0, 0, size, size);

  let seed = 9183;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Micro-molded PEBA cell grain
  for (let i = 0; i < 1600; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.8 + rand() * 2.2;
    const val = Math.floor(120 + rand() * 90);
    ctx.fillStyle = `rgba(${val},${val},${val},0.45)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle horizontal compression lines
  ctx.strokeStyle = 'rgba(70,70,70,0.22)';
  ctx.lineWidth = 1.5;
  for (let y = 12; y < size; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  return configureTexture(canvas, 3, 1.5, false, anisotropy);
}

function createTreadBump(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#2a2a2a';
  ctx.fillRect(0, 0, size, size);

  const step = 32;
  ctx.fillStyle = '#efefef';
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + 4, y + step * 0.55);
      ctx.lineTo(x + step * 0.5, y + 4);
      ctx.lineTo(x + step - 4, y + step * 0.55);
      ctx.lineTo(x + step * 0.5, y + step * 0.85);
      ctx.closePath();
      ctx.fill();
    }
  }

  return configureTexture(canvas, 4, 2, false, anisotropy);
}

function createCarbonMaps(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 128;
  const [cCanvas, cCtx] = makeCanvas(size, size);
  const [bCanvas, bCtx] = makeCanvas(size, size);

  cCtx.fillStyle = '#24262a';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, size, size);

  const cell = 16;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const alt = ((x / cell + y / cell) % 2) === 0;
      cCtx.fillStyle = alt ? '#3c4048' : '#181a1d';
      cCtx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      bCtx.fillStyle = alt ? '#d5d5d5' : '#656565';
      bCtx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    }
  }

  return {
    map: configureTexture(cCanvas, 6, 3, true, anisotropy),
    bump: configureTexture(bCanvas, 6, 3, false, anisotropy),
  };
}

function createInsoleMap(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#26272a';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle ribbed grip lines
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  for (let x = 16; x < 512; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(244,244,241,0.82)';
  ctx.font = '600 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SOLEN', 145, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createTonguePatchMap(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#1d1e20';
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = 'rgba(244,244,241,0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, 236, 108);

  ctx.fillStyle = '#f4f4f1';
  ctx.font = '700 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SOLEN', 128, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowMap(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(size / 2, size / 2, 16, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(20, 20, 19, 0.58)');
  grad.addColorStop(0.45, 'rgba(20, 20, 19, 0.24)');
  grad.addColorStop(0.75, 'rgba(20, 20, 19, 0.06)');
  grad.addColorStop(1, 'rgba(20, 20, 19, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSneakerTextures(maxAnisotropy: number): SneakerTextureSet {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));
  const knit = createKnitMaps(aniso);
  const leatherBump = createLeatherBump(aniso);
  const foamBump = createFoamBump(aniso);
  const treadBump = createTreadBump(aniso);
  const carbon = createCarbonMaps(aniso);
  const insoleMap = createInsoleMap(aniso);
  const tonguePatchMap = createTonguePatchMap(aniso);
  const contactShadowMap = createContactShadowMap();

  const all = [
    knit.bump,
    knit.roughness,
    leatherBump,
    foamBump,
    treadBump,
    carbon.map,
    carbon.bump,
    insoleMap,
    tonguePatchMap,
    contactShadowMap,
  ];

  return {
    knitBump: knit.bump,
    knitRoughness: knit.roughness,
    leatherBump,
    foamBump,
    treadBump,
    carbonMap: carbon.map,
    carbonBump: carbon.bump,
    insoleMap,
    tonguePatchMap,
    contactShadowMap,
    dispose: () => {
      all.forEach((tex) => tex.dispose());
    },
  };
}
