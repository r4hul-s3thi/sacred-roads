import * as T from '../vendor/three.module.min.js';
import { createSky, createLake, makeRipples } from './atmosphere.js';
import { makeMaterials, randomSeed } from './materials.js';
import { sanctuary } from './sanctuary.js';
import { addLife } from './vista.js';

export const presets = [
  { label: 'Low', dpr: 1, pixels: 740000, shadow: 1024, mirror: 0.42, samples: 0, detail: 0.25 },
  { label: 'Medium', dpr: 1.2, pixels: 1420000, shadow: 1536, mirror: 0.6, samples: 0, detail: 0.65 },
  { label: 'High', dpr: 1.5, pixels: 2380000, shadow: 2048, mirror: 0.72, samples: 2, detail: 1 },
  { label: 'Ultra', dpr: 2, pixels: 3900000, shadow: 3072, mirror: 0.93, samples: 2, detail: 1 },
];

export function detectQuality(renderer) {
  const gl = renderer.getContext(),
    info = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
  const threads = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 6;
  if (
    /swiftshader|llvmpipe|software/i.test(gpu) ||
    renderer.capabilities.maxTextureSize < 4096 ||
    memory <= 2
  )
    return 0;
  if (matchMedia('(pointer:coarse)').matches || memory <= 4 || threads < 6 || /UHD|HD Graphics/.test(gpu))
    return 1;
  return /RTX|RX [6-9]\d{3}/i.test(gpu) && threads >= 8 ? 3 : 2;
}

function lightScene(scene) {
  scene.add(new T.HemisphereLight(0xffedf5, 0xdd9c89, 1.61));
  const sun = new T.DirectionalLight(0xffc47c, 6.9);
  sun.target.position.set(27, 4, -72);
  sun.position.set(-31, 24, -78);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 34, bottom: -21, near: 1, far: 144 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00023;
  sun.shadow.normalBias = 0.027;
  const rim = new T.DirectionalLight(0xffbb63, 3.7);
  rim.position.set(-2, 1, -3);
  scene.add(sun, sun.target, rim);
  return sun;
}

const eye = 3.55;
function project(cam, rect, y) {
  const [w, h, x, b] = rect.toArray();
  cam.position.set(0, y, 0);
  cam.projectionMatrix.makePerspective(x * 0.1, (x + w) * 0.1, (b + h) * 0.1, b * 0.1, 0.1, 900);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  cam.updateMatrixWorld();
}

export function buildWorld(renderer) {
  const stillScene = new T.Scene(),
    live = new T.Scene();
  const stillCam = new T.PerspectiveCamera(),
    cam = new T.PerspectiveCamera();
  const materials = makeMaterials();
  const sky = createSky();
  stillScene.add(sky);
  const sun = lightScene(stillScene);
  stillScene.fog = new T.Fog(0xc98970, 48, 257);
  const features = sanctuary(stillScene, materials);
  const hdr = renderer.extensions.has('EXT_color_buffer_float');
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
  const still = new T.WebGLRenderTarget(1, 1, {
    type,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  });
  const mirror = new T.WebGLRenderTarget(1, 1, { type });
  const lake = createLake(still, mirror, makeRipples(randomSeed(3755)));
  const u = lake.material.uniforms;
  live.add(lake);
  const reflectedBoat = new T.Scene(),
    boatCam = new T.PerspectiveCamera();
  const boatTexture = new T.WebGLRenderTarget(448, 164, { type });
  const boatView = new T.Vector4(0.51, 0.194, 0.044, 0.15);
  project(boatCam, boatView, -eye);
  u.boatView.value.copy(boatView);
  u.boat.value = boatTexture.texture;
  const animate = addLife(live, materials, features, reflectedBoat);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = T.SRGBColorSpace;
  let cacheKey = '';
  let w = 0,
    h = 0,
    cx = 0,
    cy = 0,
    ratio = 0;
  let lastLevel = -1,
    zoom = 1,
    panX = 0,
    panY = 0;
  function renderStatic(target, view, y) {
    project(stillCam, view, y);
    sky.material.uniforms.view.value.copy(view);
    renderer.setRenderTarget(target);
    renderer.render(stillScene, stillCam);
  }
  function resize(level, scale = 1) {
    const config = presets[level];
    const width = window.innerWidth,
      height = window.innerHeight;
    const key = [width, height, devicePixelRatio, level, scale].join('/');
    if (cacheKey === key) return;
    cacheKey = key;
    ratio = width / height;
    const dpi =
      Math.min(config.dpr, devicePixelRatio, Math.sqrt(config.pixels / (width * height))) * scale;
    renderer.setPixelRatio(dpi);
    renderer.setSize(width, height, false);
    w = T.MathUtils.clamp(1.5 * Math.pow(ratio / 1.778, 0.31), 0.91, 1.98);
    h = Math.max(w / ratio, 0.77);
    w = h * ratio;
    cx = Math.max(0, Math.min(0.224, (1.19 - ratio) * 0.53));
    cy = ratio < 0.8 ? h * 0.042 : Math.max(0.369 - h * 0.5, -h * 0.015);
    const overscan = 1.24;
    const W = Math.ceil(width * dpi * overscan),
      H = Math.ceil(height * dpi * overscan);
    if (level !== lastLevel) {
      if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
      }
      sun.shadow.mapSize.setScalar(config.shadow);
      renderer.shadowMap.needsUpdate = true;
      still.samples = hdr ? config.samples : 0;
      still.dispose();
      lastLevel = level;
    }
    const cache = u.cache.value.set(w * overscan, h * overscan, cx - w * 0.62, cy - h * 0.62);
    const reflection = u.reflection.value.set(w * 1.38, h * 0.97, cx - w * 0.69, -0.13);
    const boost = Math.min([1.08, 1.3, 1.53, 1.76][level], Math.sqrt(4700000 / (W * H)));
    const aaLimit = renderer.capabilities.maxSamples;
    still.samples = Math.min(still.samples, aaLimit);
    still.setSize(Math.ceil(W * boost), Math.ceil(H * boost));
    mirror.setSize(Math.ceil(W * config.mirror), Math.ceil(H * config.mirror * 0.83));
    u.detail.value = config.detail;
    renderStatic(still, cache, eye);
    renderStatic(mirror, reflection, -eye);
    renderer.setRenderTarget(null);
  }
  function draw(time, settings, look, dt) {
    const k = settings.motion ? 1 - Math.pow(0.001, dt) : 1;
    panX += (look.x - panX) * k;
    panY += (look.y - panY) * k;
    zoom += (look.zoom - zoom) * k;
    const x = cx + w * (panX * (0.112 + 0.5 * (1 - 1 / zoom)) - 0.5 / zoom);
    const y = cy + h * (panY * (0.112 + 0.5 * (1 - 1 / zoom)) - 0.5 / zoom);
    const rect = u.view.value.set(w / zoom, h / zoom, x, y);
    project(cam, rect, eye);
    u.tick.value = time;
    renderer.toneMappingExposure = settings.brightness / 100;
    animate(time, cam, presets[lastLevel]);
    renderer.setRenderTarget(boatTexture);
    renderer.setClearColor(0x000000, 0);
    renderer.render(reflectedBoat, boatCam);
    renderer.setRenderTarget(null);
    renderer.render(live, cam);
  }
  return { resize, draw };
}
