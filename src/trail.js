import * as T from '../vendor/three.module.min.js';
import { randomSeed, makeMaterials, Batch } from './materials.js';
import { V, tau, group, part, ring, pipe } from './model.js';
import { createSky, makeRipples } from './atmosphere.js';
import { buildBoat, flags, glowMap, haloes } from './vista.js';
import { flowerTexture } from './garden.js';
import { sanctuary } from './sanctuary.js';

export const sunDirection = V(0.697, 0.118, -1).normalize();
export const wrap = (d, L) => ((d % L) + L) % L;
const up = V(0, 1, 0);
export function lakePath() {
  const knots = [
    [0, 1.93, 0],
    [1.09, 1.75, -11],
    [4.2, 1.5, -29],
    [0.36, 1.47, -49],
    [-8, 2.25, -73],
    [-3, 2.8, -100],
    [21, 2.55, -121],
    [57, 1.39, -116],
    [93, 1.4, -125],
    [127, 2.34, -109],
    [151, 4.71, -79],
    [147, 5.55, -47],
    [167, 4, -17],
    [165, 1.69, 21],
    [128, 1.79, 42],
    [113, 3, 70],
    [80, 2, 84],
    [48, 1.2, 72],
    [31, 1.33, 49],
    [-3, 2.29, 30],
  ];
  const curve = new T.CatmullRomCurve3(
    knots.map((p) => V(...p)),
    true
  );
  curve.arcLengthDivisions = 3000;
  const length = curve.getLength();
  // A uniformly spaced lookup keeps real speed independent of spline control spacing.
  const count = Math.ceil(length * 6),
    points = curve.getSpacedPoints(count);
  function at(d) {
    const k = (wrap(d, length) * count) / length,
      i = Math.floor(k);
    return points[i].clone().lerp(points[i + 1], k - i);
  }
  function frame(d) {
    const p = at(d),
      f = at(d + 0.58)
        .sub(at(d - 0.58))
        .normalize(),
      right = f.clone().cross(up).normalize();
    const yaw = Math.atan2(-f.x, -f.z);
    return {
      p,
      f,
      right,
      yaw,
      slope: Math.asin(f.y),
      offset: (x, y = 0) => p.clone().addScaledVector(right, x).addScaledVector(up, y),
    };
  }
  return { at, frame, length };
}

function paintTrail(rand, grass) {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 1536;
  const a = c.getContext('2d');
  a.fillStyle = grass ? '#52542d' : '#ba8e69';
  a.fillRect(0, 0, c.width, c.height);
  for (let k = 6; k < 1000; k *= 2) {
    const tmp = document.createElement('canvas');
    tmp.width = k;
    tmp.height = 2 * k;
    const q = tmp.getContext('2d'),
      pixels = q.createImageData(k, k * 2);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const v = rand() * 255;
      pixels.data.set([v, v, v, 255], i);
    }
    q.putImageData(pixels, 0, 0);
    a.globalCompositeOperation = 'overlay';
    a.globalAlpha = k < 32 ? 0.088 : 0.133;
    a.drawImage(tmp, 0, 0, 768, 1536);
  }
  a.globalCompositeOperation = 'source-over';
  a.globalAlpha = 1;
  if (!grass) {
    const strip = a.createLinearGradient(0, 0, 768, 0);
    for (const [p, v] of [
      [0, 0.84],
      [0.05, 0.52],
      [0.15, 0.06],
      [0.32, 0.01],
      [0.49, 0.19],
      [0.63, 0.03],
      [0.84, 0.01],
      [0.94, 0.48],
      [1, 0.83],
    ])
      strip.addColorStop(p, 'rgba(68,48,21,' + v + ')');
    a.fillStyle = strip;
    a.fillRect(0, 0, 768, 1536);
    for (let i = 0; i < 55; i++) {
      const x = rand() * 768;
      a.strokeStyle = rand() > 0.5 ? '#45251a12' : '#ffe6af1a';
      a.lineWidth = rand() * 6;
      a.beginPath();
      a.moveTo(x, 0);
      a.bezierCurveTo(x + 18, 320, x - 21, 1190, x, 1536);
      a.stroke();
    }
  }
  for (let i = 0; i < 36000; i++) {
    const x = rand() * 768,
      y = rand() * 1536;
    const l = 0.4 + rand() ** 4 * 3.9 * (0.24 + Math.abs(x - 384) * 0.0028);
    a.fillStyle = grass ? '#323b1990' : '#40231795';
    a.fillRect(x, y, l, l * 0.61);
    a.fillStyle = grass ? '#b9b45882' : '#ffedc594';
    a.fillRect(x, y - 1, l, 0.64 + l * 0.31);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapT = map.wrapS = T.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}
function land(scene, route, rand, mats) {
  const path = paintTrail(rand, false),
    turf = paintTrail(rand, true);
  const ground = new T.MeshStandardMaterial({
    map: path,
    bumpMap: path,
    bumpScale: 0.024,
    roughness: 0.96,
    vertexColors: true,
  });
  const grass = new T.MeshStandardMaterial({
    map: turf,
    vertexColors: true,
    roughness: 1,
    side: T.DoubleSide,
  });
  const bank = mats.get(0x765944);
  // Accentuate indirect occlusion under the rider, preserving the penumbra from the shadow map.
  ground.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <shadowmap_pars_fragment>',
        '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>'
      )
      .replace(
        '#include <opaque_fragment>',
        'outgoingLight *= mix(vec3(.56,.61,.73),vec3(1.),getShadowMask());\n#include <opaque_fragment>'
      );
  };
  const count = Math.ceil(route.length / 0.58);
  function strip(widths, mat) {
    const pos = [],
      uv = [],
      colors = [],
      idx = [];
    for (let i = 0; i <= count; i++) {
      const d = (i * route.length) / count,
        F = route.frame(d);
      for (let j = 0; j < widths.length; j++) {
        let x = widths[j],
          h = 0,
          light = 1;
        if (mat === ground) {
          x *= 1 + 0.013 * Math.sin(d * 2.4) + 0.022 * Math.cos(d * 0.77) + 0.014 * (rand() - 0.5);
          h = (1 - (x / 2.45) ** 2) * 0.034;
          light = 0.92 + 0.06 * Math.sin(d * 0.62) + 0.032 * rand();
        } else if (x > 0) {
          h = x < 2.9 ? -0.075 : x < 3.5 ? -0.15 : x < 4.25 ? -F.p.y * 0.58 : -F.p.y - 0.52;
        } else {
          h =
            -0.082 +
            Math.max(0, -x - 2.58) *
              (0.19 + 0.087 * Math.sin(0.19 * d) + 0.091 * Math.cos(0.23 * d)) *
              (1 + 0.33 * Math.sin(x + rand()));
          light = 0.6 + rand() * 0.4;
        }
        pos.push(...F.offset(x, h).toArray());
        uv.push(
          mat === ground ? j / (widths.length - 1) : x * 0.22,
          (i / count) * Math.round(route.length / 9.8)
        );
        colors.push(light, light, light);
        const b = i * widths.length + j;
        if (j && i)
          idx.push(b - widths.length - 1, b - widths.length, b, b - widths.length - 1, b, b - 1);
      }
    }
    const geo = new T.BufferGeometry();
    for (const [key, a, n] of [
      ['position', pos, 3],
      ['color', colors, 3],
      ['uv', uv, 2],
    ])
      geo.setAttribute(key, new T.Float32BufferAttribute(a, n));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = part(scene, geo, mat);
    mesh.castShadow = false;
  }
  strip([-2.45, -1.225, 0, 1.225, 2.45], ground);
  strip([-29, -21, -16, -11, -8, -6, -4.7, -3.4, -2.66, -2.18], grass);
  strip([2.18, 2.83, 3.43], grass);
  strip([3.43, 4.1, 5.34], bank);
}

export function lake(renderer, scene, rand, light = sunDirection, river = false, region = 0) {
  const skyWidth = Math.min(2560, renderer.capabilities.maxTextureSize);
  const rt = new T.WebGLRenderTarget(skyWidth, skyWidth / 2, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    depthBuffer: false,
  });
  const sky = createSky(true, river, region);
  sky.material.uniforms.sun.value = light;
  const cam = new T.PerspectiveCamera();
  renderer.setRenderTarget(rt);
  renderer.render(sky, cam);
  renderer.setRenderTarget(null);
  sky.geometry.dispose();
  sky.material.dispose();
  const phase = { value: new T.Vector3() };
  scene.userData.skyCycle = phase;
  const dome = part(
    scene,
    new T.SphereGeometry(362, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { pano: { value: rt.texture }, phase, solar: { value: light } },
      vertexShader: `varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 ray;uniform sampler2D pano;uniform vec3 solar, phase;
    void main(){vec3 d=normalize(ray);
      vec2 uv=vec2(atan(d.x,-d.z)/6.283185,asin(d.y)/3.14159)+.5;
      gl_FragColor=texture2D(pano,uv);gl_FragColor.rgb=mix(vec3(.75,.4,.22),gl_FragColor.rgb,smoothstep(${river ? '-.04,.015' : '-.057,.144'},d.y));
      ${
        river
          ? `
      vec3 sky=gl_FragColor.rgb;
      float a=phase.x, b=phase.y;
      float y=max(0.,d.y);
      float s=distance(d,solar);
      vec3 high=mix(vec3(.61,.88,1.29),vec3(.058,.209,.52),smoothstep(.0,.52,y));
      float haze=clamp(dot(sky,vec3(.21,.47,.32)),0.,1.5);
      sky=mix(sky,high*(.57+.71*haze)+.34*max(.0,haze-.73),a*.93);
      vec3 midnight=mix(vec3(.037,.055,.121),vec3(.004,.009,.039),smoothstep(.0,.35,y));
      sky=mix(sky,midnight*(.64+.59*haze),b);
      float z=atan(d.y-solar.y,d.x-solar.x);
      float beam=.66+.12*sin(z*19.)+.067*sin(z*51.+1.6);
      vec3 light=mix(vec3(1.,.415,.147),vec3(1.,.94,.87),a);
      sky+=light*(1.-b)*smoothstep(-.21,.02,solar.y)*(.93*exp(-s*7.)*beam+2.4*exp(-s*23.)+.128/(.033+163.*s*s)+30.*(1.-smoothstep(.012,.014,s)));
      float moon=distance(d,normalize(vec3(.36,.292,-1.)));
      sky+=b*vec3(.68,.833,1.)*(.26*exp(-moon*10.)+3.3*(1.-smoothstep(.019,.0207,moon)));
      vec2 cell=uv*vec2(720.,360.);
      float hash=fract(sin(dot(floor(cell),vec2(72.37,81.17)))*443.76);
      sky+=vec3(smoothstep(.973,.999,hash)*(1.-smoothstep(.0,.21,length(fract(cell)-.5)))*b*smoothstep(.075,.26,y));
      gl_FragColor=vec4(sky,1.);`
          : ''
      }
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    })
  );
  dome.renderOrder = 1;
  dome.castShadow = false;
  dome.layers.enable(1);
  const mirror = new T.WebGLRenderTarget(544, 320, { type: rt.texture.type });
  const uniforms = {
    phase,
    noiseMap: { value: makeRipples(rand) },
    sun: { value: light },
    reflection: { value: mirror.texture },
    clock: { value: 0 },
    projector: { value: new T.Matrix4() },
  };
  const plane = part(
    scene,
    new T.PlaneGeometry(river ? 810 : 530, river ? 810 : 530),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 world;varying vec4 vMirror;uniform mat4 projector;
   void main(){ vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;vMirror=projector*p;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec3 world;varying vec4 vMirror;
   uniform float clock;
   uniform sampler2D reflection,noiseMap;uniform vec3 sun,phase;
   float noise(vec2 p){return texture2D(noiseMap,p).r-.5;}
   void main(){
     vec3 D=normalize(world-cameraPosition);
     vec2 p=world.xz*vec2(.016,.043);
     vec2 v=vec2(.009,.017)*clock;
     float a=noise(p+v),b=noise(p*2.57-v),c=noise(p*6.+v*1.8);
     vec2 N=vec2((a-b)*.034,(a+b*.65+c*.33)*.143);
     vec2 uv=vMirror.xy/vMirror.w*.5+.5;
     vec3 col=texture2D(reflection,clamp(uv+N*.53,vec2(.002),vec2(.998))).rgb;
     vec3 spec=normalize(vec3(D.x+N.x,-D.y+N.y,D.z));
     float diff=distance(spec,sun);
     col=mix(vec3(.018,.089,.118),col*vec3(.72,.83,.94),.18+.74*pow(1.+D.y,2.8));
     col+=vec3(1.,.57,.16)*(4.+75.*max(.0,b+c))*exp(-diff*32.);
     col+=vec3(.56,.16,.043)*exp(-diff*3.);
     ${
       river
         ? `col+=vec3(1.,.53,.16)*max(0.,b+c+.1)*3.2*exp(-diff*9.);
     ${
       region === 0 || region === 1
         ? `// Break up the sky reflection with short crosswaves and a cool, deeper channel.
     float chop=noise(p*vec2(5.3,18.7)-v*1.35);
     float skyWeight=smoothstep(.08,.53,D.y+0.52);
     col=mix(col,vec3(.019,.122,.156),.25+.17*chop);
     col*=(.8+.46*chop+.16*b);
     col+=vec3(2.1,1.39,.67)*smoothstep(.12,.4,chop+.31*b)*exp(-diff*6.4)*skyWeight;`
         : ''
     }
     col=mix(col,vec3(1.05,.54,.29),smoothstep(93.,316.,distance(world,cameraPosition))*.91);`
         : ''
     }
     gl_FragColor=vec4(col,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
    }),
    64,
    0,
    -25
  );
  plane.rotation.x = -Math.PI / 2;
  plane.castShadow = false;
  scene.userData.cleanWater = () => {
    rt.dispose();
    mirror.dispose();
    uniforms.noiseMap.value.dispose();
  };
  if (region === 2 || region === 5) plane.visible = false;
  if (region === 4 || region === 3) {
    plane.material.fragmentShader = plane.material.fragmentShader
      .replace('vec3(.018,.089,.118)', region === 4 ? 'vec3(.005,.42,.425)' : 'vec3(.01,.016,.071)')
      .replace('vec3(1.05,.54,.29)', region === 4 ? 'vec3(.36,.374,.37)' : 'vec3(.25,.147,.22)')
      .replace('.18+.74*pow', region === 4 ? '.15+.41*pow' : '.25+.74*pow');
    if (region === 4)
      plane.material.fragmentShader = plane.material.fragmentShader.replace(
        'gl_FragColor=vec4(col,1.);',
        'col=mix(col,vec3(.01,.416,.415),.47*(1.-smoothstep(32.,105.,distance(world,cameraPosition))));gl_FragColor=vec4(col,1.);'
      );
  }
  if (river)
    plane.material.fragmentShader = plane.material.fragmentShader.replace(
      'gl_FragColor=vec4(col,1.);',
      'col=mix(col,col*vec3(.58,.89,1.)+vec3(.0,.062,.09),phase.x);col=mix(col,col*vec3(.056,.101,.245)+texture2D(reflection,uv+N*.38).rgb*.39,phase.y);gl_FragColor=vec4(col,1.);'
    );
  cam.layers.set(1);
  let last = -1,
    quality = -1;
  const angles = new T.Euler(0, 0, 0, 'YXZ');
  return (view, time, level, force, rideTime) => {
    uniforms.clock.value = time;
    dome.position.copy(view.position);
    if (!plane.visible) return;
    if (river) plane.position.set(view.position.x, 0, view.position.z);
    if (level !== quality) {
      quality = level;
      const width = river ? [256, 384, 576, 768][level] : [300, 448, 576, 768][level];
      mirror.setSize(width, Math.ceil(width * 0.725));
      force = true;
    }
    const interval = river ? [0.19, 0.15, 0.085, 0.054][level] : [0.15, 0.12, 0.085, 0.054][level];
    if (!force && rideTime >= last && rideTime - last < interval) return;
    last = rideTime;
    cam.position.copy(view.position);
    cam.position.y *= -1;
    angles.setFromQuaternion(view.quaternion);
    cam.rotation.set(-angles.x, angles.y, -angles.z, 'YXZ');
    cam.fov = Math.min(134, view.fov * 1.6);
    cam.aspect = view.aspect;
    cam.far = 430;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    uniforms.projector.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    renderer.setRenderTarget(mirror);
    renderer.render(scene, cam);
    renderer.setRenderTarget(null);
  };
}

function meadowTile(rand, flowers) {
  const c = document.createElement('canvas');
  c.width = c.height = 384;
  const ctx = c.getContext('2d');
  for (let j = 0; j < 420; j++) {
    const x = rand() * 384,
      h = 36 + rand() * 151,
      y = 389 - h,
      dx = rand() * 85 - 42;
    const green = ctx.createLinearGradient(0, 384, 0, y);
    green.addColorStop(0, '#222712');
    green.addColorStop(1, ['#ddc762', '#798f36', '#a9ab44', '#98a055', '#4c6b2c'][j % 5]);
    ctx.fillStyle = green;
    ctx.beginPath();
    ctx.moveTo(x - 4, 384);
    ctx.quadraticCurveTo(x, y + 40, x + dx, y);
    ctx.quadraticCurveTo(x + 5, y + 42, x + 4, 384);
    ctx.fill();
  }
  for (let j = 0; j < (flowers ? 23 : 27); j++) {
    const x = rand() * 348 + 18,
      y = (flowers ? 55 : 164) + rand() * 166,
      dx = (rand() - 0.5) * 64;
    ctx.strokeStyle = '#475721';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + dx, 384);
    ctx.lineTo(x, y);
    ctx.stroke();
    for (let k = 1; k < 9; k++) {
      const t = k / 10;
      ctx.save();
      ctx.translate(x + dx * t, y + (384 - y) * t);
      ctx.rotate(k % 2 ? 0.64 : -0.61);
      ctx.fillStyle = ['#859132', '#5f762b', '#415921', '#79923f'][k % 4];
      ctx.beginPath();
      ctx.ellipse(0, -16, 6, 26, 0, 0, tau);
      ctx.fill();
      ctx.restore();
    }
    if (flowers) {
      const r = 12 + rand() * 13;
      ctx.drawImage(flowers[j % flowers.length], x - r, y - r, r * 2, r * 1.95);
    }
  }
  // Taper the edges and break up straight blades where two clumps overlap.
  const grain = randomSeed(flowers ? 345 : 672);
  const pixels = ctx.getImageData(0, 0, 384, 384);
  for (let x = 0; x < 384; x++) {
    const edge = Math.min(1, x / 59, (383 - x) / 59);
    const top = 303 * (1 - edge * 0.97) - grain() * 21;
    for (let y = 0; y < 384; y++) {
      const k = 4 * (y * 384 + x);
      const v = 0.69 + grain() * 0.48;
      if (y < top || edge < grain() * 0.47 || y > 367 + 17 * grain()) pixels.data[k + 3] = 0;
      for (let n = 0; n < 3; n++) pixels.data[k + n] *= v;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}
function roadside(scene, route, materials, rand, map) {
  const flowers = [flowerTexture(245, false).map.image, flowerTexture(121, true).map.image];
  const tick = { value: 0 };
  function foliage(tex) {
    const mat = new T.MeshBasicMaterial({ map: tex, alphaTest: 0.42, side: T.DoubleSide });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.wave = tick;
      shader.vertexShader =
        'uniform float wave;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
       vec3 transformed=position;
       transformed.x+=uv.y*uv.y*.046*sin(wave*1.3+instanceMatrix[3].x+instanceMatrix[3].z*.61);
     `
        );
    };
    return mat;
  }
  const meadow = foliage(meadowTile(rand, flowers)),
    grass = foliage(meadowTile(rand, null)),
    crown = foliage(materials.foliage[0].map);
  const blocks = [],
    n = Math.ceil(route.length / 23);
  const wood = materials.get(0x703817, 'wood'),
    bronze = materials.get(0xca8e42, 'gold');
  const sandstone = materials.get(0xffc48a),
    brick = materials.get(0xd59969),
    base = materials.get(0x88462d),
    stone = materials.get(0x8c6645);
  const petal = materials.get(0xfd8d06),
    leaf = materials.get(0x787333);
  const flame = materials.get(new T.Color(7, 2.2, 0.34), 'lit');
  const lights = [];
  // Retain a low-cost wooded line across the water when the near detail is culled.
  const far = new Batch(scene, materials),
    farRandom = randomSeed(1627);
  for (let d = 0; d < route.length; d += 2.68) {
    const F = route.frame(d),
      h = 7 + 8 * farRandom();
    const p = F.offset(-18 - 5 * farRandom(), h * 0.46);
    const shade = 0.095 + farRandom() * 0.16;
    far.put(
      far.plane,
      crown,
      p.x,
      p.y,
      p.z,
      h * 1.15,
      h,
      1,
      F.yaw + 1.57,
      0,
      0,
      new T.Color(shade, shade, 0.81 * shade)
    );
    const q = F.offset(4.78, -F.p.y + 0.02);
    far.put(far.stone, stone, q.x, q.y, q.z, 1.21, 1.1, 2.7, F.yaw);
  }
  far.finish(false);
  for (const obj of scene.children) if (obj.isInstancedMesh) obj.layers.enable(1);
  // Strips of foliage are culled as the camera moves along the loop.
  for (let k = 0; k < n; k++) {
    const root = group(scene),
      mid = (route.length * (k + 0.5)) / n;
    const b = new Batch(root, materials),
      low = group(root),
      g = new Batch(low, materials);
    b.orb = new T.SphereGeometry(1, 8, 5);
    const L = route.length / n;
    const wall = k % 5 < 2 || k === n - 1,
      forest = k % 7 >= 4;
    for (let j = 0; j < 11; j++) {
      const d = mid - L / 2 + ((j + 0.5) * L) / 11,
        F = route.frame(d);
      const A = F.offset(2.75);
      if (wall) {
        b.frame(A.x, A.y, A.z, F.yaw, () => {
          b.box(0, 0.097, 0, 0.38, 0.431, L / 11 + 0.14, j % 2 ? brick : sandstone);
          b.box(0, 0.332, 0, 0.44, 0.081, L / 11 + 0.16, sandstone);
          if (j % 3 === 0) {
            b.box(0, 0.356, 0, 0.45, 0.416, 0.386, brick);
            b.box(0, 0.581, 0, 0.498, 0.08, 0.437, sandstone);
            b.round(0, 0.66, 0, 0.117, 0.08, 1.42, bronze, 10);
            b.ball(0, 0.757, 0, 0.032, 0.066, 0.032, flame);
            lights.push([A.x, A.y + 0.777, A.z, 0.54]);
          }
        });
      } else if (k % 3 === 2) {
        b.round(A.x, A.y + 0.335, A.z, 0.062, 0.84, 0.86, wood, 7);
        const P = route.frame(d + L / 11).offset(2.75, 0.546);
        if (j < 10) b.beam([A.x, A.y + 0.546, A.z], P.toArray(), 0.037, wood);
      }
      if (j === 4 && k % 2 === 0) {
        // Place posts behind the side camera, which can move 3.75 m from the centre.
        const P = F.offset(-4.29);
        b.frame(P.x, P.y, P.z, F.yaw, () => {
          b.round(0, 1.21, 0, 0.069, 2.49, 0.68, wood, 10);
          b.round(0, 0.248, 0, 0.131, 0.51, 0.65, bronze, 10);
          b.round(0, 2.45, 0, 0.19, 0.103, 0.75, bronze, 8);
          b.round(0, 2.7, 0, 0.128, 0.42, 1.15, flame, 6);
          b.round(0, 3, 0, 0.252, 0.223, 0.25, bronze, 8);
          b.ball(0, 3.16, 0, 0.052, 0.105, 0.052, bronze);
          for (const s of [-1, 1])
            for (const e of [-1, 1]) b.box(0.098 * s, 2.71, 0.1 * e, 0.024, 0.46, 0.024, wood);
        });
        lights.push([P.x, P.y + 2.7, P.z, 1.3]);
      }
    }
    const rockRand = randomSeed(k + 777);
    for (let j = 0; j < 55; j++) {
      const F = route.frame(mid + (rockRand() - 0.5) * L),
        size = 0.29 + rockRand() * 0.59;
      const edge = rockRand(),
        pos = F.offset(3.74 + 1.4 * edge, -0.82 - F.p.y * edge);
      b.put(
        b.stone,
        stone,
        pos.x,
        pos.y,
        pos.z,
        size * 0.93,
        size * 0.86,
        size * 1.44,
        F.yaw,
        rockRand() - 0.5,
        rockRand(),
        new T.Color(0.42 + 0.58 * rockRand(), 0.78, 0.69)
      );
    }
    for (let j = 0; j < 14; j++) {
      let d = mid + (rand() - 0.5) * L,
        F = route.frame(d);
      const side = forest && j === 2 ? 1 : -1;
      const x = side === 1 ? 3.14 : -4.74 - rand() * 14;
      const p = F.offset(x, -0.49 + Math.max(0, -x - 4) * 0.115),
        h = (j % 3 === 0 ? 8 : 4) + rand() * 5.1;
      const thick = h * 0.036;
      const trunk = p.clone().add(V(0.21, h * 0.57, 0.1));
      b.beam(p.toArray(), trunk.toArray(), thick, wood, 0.54);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.399 + 3 * k,
          r = i === 0 ? 0.024 : 0.14 + rand() * 0.24;
        const tip = p
          .clone()
          .add(V(Math.sin(a) * h * r, h * (0.95 - r * 0.89 + rand() * 0.17), Math.cos(a) * h * r));
        const branch = p.clone().lerp(trunk, 0.49 + rand() * 0.44),
          midway = branch.clone().lerp(tip, 0.56);
        midway.y -= h * 0.06;
        b.beam(branch.toArray(), midway.toArray(), thick * 0.42, wood, 0.49);
        b.beam(midway.toArray(), tip.toArray(), thick * 0.24, wood, 0.24);
        const v = (0.086 + rand() * 0.29) * (1.09 - r);
        for (let l = 0; l < 2; l++) {
          const size = h * (0.343 + 0.298 * rand());
          b.put(
            b.plane,
            crown,
            tip.x,
            tip.y,
            tip.z,
            size,
            size * 0.89,
            1,
            a + l * 1.57,
            rand() * 0.68 - 0.31,
            rand() * 0.65 - 0.35,
            new T.Color(v * 1.39, v, v * 0.71)
          );
        }
      }
    }
    for (let j = 0; j < 440; j++) {
      const d = mid + (rand() - 0.5) * L,
        F = route.frame(d);
      const left = j % 3 !== 0,
        bloom = left ? rand() > 0.32 || k % 5 === 0 : rand() > 0.72;
      const x = left ? -2.36 - rand() ** 1.64 * 4.37 : 2.38 + rand() * (wall ? 0.31 : 1.08);
      const p = F.offset(
        x,
        -0.127 + Math.max(0, -x - 3) * (0.132 + 0.078 * Math.sin(0.19 * d) + 0.079 * Math.cos(0.23 * d))
      );
      const sz = (0.53 + 0.72 * rand()) * (left ? 1 : 0.63) * (Math.abs(x) < 2.6 ? 0.57 : 1);
      const v = (0.42 + 0.66 * rand()) * (left ? 0.84 : 1);
      g.put(
        g.plane,
        bloom ? meadow : grass,
        p.x,
        p.y + 0.44 * sz,
        p.z,
        sz * 0.907,
        sz,
        1,
        F.yaw + rand() * 3,
        0.18 * rand() - 0.09,
        0,
        new T.Color(1.1 * v, v, 0.82 * v)
      );
    }
    for (let j = 0; j < 140; j++) {
      const d = mid + (rand() - 0.5) * L;
      const x = (rand() < 0.5 ? -1 : 1) * (2.54 - rand() ** 3 * 2.38);
      const p = route.frame(d).offset(x, 0.039 - 0.005 * x * x);
      const r = rand() * 0.034 + 0.015;
      g.put(
        g.stone,
        j % 4 === 0 ? stone : j % 3 === 0 ? base : brick,
        p.x,
        p.y,
        p.z,
        r,
        0.34 * r,
        r * 0.64,
        rand() * 6
      );
    }
    const stray = randomSeed(56 * k + 12);
    for (let j = 0; j < 116; j++) {
      const d = mid + (stray() - 0.5) * L,
        x = (j % 6 === 0 ? 1 : -1) * (2.48 - stray() ** 4 * 2.7);
      const p = route.frame(d).offset(x, 0.038 - 0.005 * x * x);
      const r = 0.009 + stray() * 0.032;
      g.put(
        g.stone,
        j % 3 ? petal : leaf,
        p.x,
        p.y,
        p.z,
        r,
        r * 0.109,
        r * 0.48,
        j * 2.399,
        0.08,
        0,
        new T.Color(0.82 + stray() * 0.41, 0.6 + stray() * 0.66, 0.73)
      );
    }
    b.finish(false);
    g.finish(false);
    for (const o of root.children) if (o.isMesh && o.material !== crown) o.receiveShadow = true;
    blocks.push({ root, mid, low });
  }
  const fire = haloes(scene, lights, map);
  return (d, t, level) => {
    tick.value = t;
    fire.material.opacity = 0.82 + 0.128 * Math.sin(4 * t);
    for (const { mid, root, low } of blocks) {
      let delta = Math.abs(d - mid);
      delta = Math.min(delta, route.length - delta);
      root.visible = delta < [73, 97, 136, 158][level];
      low.visible = delta < [28, 38, 57, 74][level];
    }
  };
}

export function createTrail(renderer, route, m) {
  const scene = new T.Scene(),
    rand = randomSeed(12733);
  const mats = makeMaterials(),
    glow = glowMap();
  const water = lake(renderer, scene, rand);
  scene.fog = new T.FogExp2(0xe3af84, 0.0073);
  const hemi = new T.HemisphereLight(0xfff3e6, 0xd19772, 1.14);
  const sun = new T.DirectionalLight(0xffd49c, 3.87);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -3.65,
    right: 3.65,
    top: 3.65,
    bottom: -3.65,
    near: 1,
    far: 42,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00024;
  sun.shadow.normalBias = 0.004;
  const warm = new T.DirectionalLight(0xffe1b9, 1.24);
  warm.position.set(-2, 3, 2);
  scene.add(hemi, sun, sun.target, warm);
  hemi.layers.enable(1);
  warm.layers.enable(1);
  land(scene, route, rand, mats);
  const shore = roadside(scene, route, mats, rand, glow);
  const island = group(scene);
  const features = sanctuary(island, mats, true);
  const flagsTick = flags(island, features.flags);
  haloes(island, features.lights, glow);
  island.traverse((o) => {
    if (o.isMesh && !o.material.transparent) o.layers.enable(1);
  });
  const boat = buildBoat(mats, glow);
  boat.traverse((o) => {
    if (o.isMesh) o.layers.enable(1);
  });
  const boats = [];
  for (const [x, z, yaw] of [
    [10, -14, 0.96],
    [21, -30, -0.8],
    [11, -85, -1.38],
    [66, -89, -0.29],
    [126, -31, 0.46],
    [136, 12, 0.23],
    [63, 50, -0.88],
    [17, 15, 1.23],
  ]) {
    const v = boat.clone();
    v.position.set(x, 0, z);
    v.rotation.y = yaw;
    scene.add(v);
    boats.push(v);
  }
  // Road shadows are baked into soft cutout masks. The wheels and rider also
  // cast a short-range shadow map which follows the crank along the path.
  const shade = new Batch(scene, mats);
  const shadeMat = new T.MeshBasicMaterial({
    map: mats.foliage[0].map,
    color: 0x452a20,
    transparent: true,
    opacity: 0.29,
    depthWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  for (let i = 0; i < route.length; i += 4.3) {
    const F = route.frame(i),
      p = F.offset(-1.98 + rand() * 1.93, 0.072);
    shade.put(
      shade.plane,
      shadeMat,
      p.x,
      p.y,
      p.z,
      3 + rand() * 5,
      3 + rand() * 4,
      1,
      F.yaw,
      rand() * 5,
      -Math.PI / 2 + F.slope
    );
  }
  shade.finish(false);
  // Tiny airborne petals catch the low sun. Positions wrap independently around the camera.
  const drifting = new T.InstancedMesh(
    new T.PlaneGeometry(0.035, 0.018),
    new T.MeshBasicMaterial({ color: 0xffb024, side: T.DoubleSide }),
    74
  );
  const petals = Array.from({ length: drifting.count }, () => [
    rand() * 29,
    rand() * 6,
    rand() * 29,
    rand() * tau,
  ]);
  drifting.frustumCulled = false;
  scene.add(drifting);
  const pivot = new T.Object3D();
  const birds = group(scene);
  const wings = [];
  for (let i = 0; i < 15; i++) {
    const b = group(birds);
    b.position.set(3 + rand() * 41, 11 + rand() * 7, -58 + rand() * 28);
    const size = 0.17 + rand() * 0.29;
    for (const s of [-1, 1]) {
      const wing = group(b);
      pipe(
        wing,
        m.dark,
        [
          [0, 0, 0],
          [size * 0.46 * s, 0.14, -0.035],
          [size * s, 0.06, 0],
        ],
        0.019,
        7,
        4
      );
      wings.push({ wing, s, i });
    }
  }
  const collecting = [];
  const marigold = flowerTexture(925, false);
  const emblem = group(scene);
  for (let i = 0; i < Math.floor(route.length / 28); i++) {
    const d = (i * route.length) / Math.floor(route.length / 28) + 12;
    const x = i % 3 === 1 ? 1.12 : i % 3 === 2 ? -1.1 : 0;
    const p = route.frame(d).offset(x);
    const g = group(emblem, p.x, p.y + 0.83, p.z);
    const mat = new T.SpriteMaterial({
      map: marigold.map,
      depthWrite: false,
      color: new T.Color(2, 1.5, 0.65),
    });
    const flower = new T.Sprite(mat);
    flower.scale.setScalar(0.36);
    g.add(flower);
    const halo = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: 0xffaa15,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      })
    );
    halo.scale.setScalar(1.06);
    g.add(halo);
    const rim = ring(g, m.brass, 0, 0, 0, 0.22, 0.007, 36);
    rim.rotation.y = 0;
    rim.castShadow = false;
    collecting.push({ d, x, g, flower, used: false });
  }
  let prev = -1;
  function render(view, d, t, level, dt, rideTime) {
    const F = route.frame(d);
    if (prev !== level) {
      if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
      }
      sun.shadow.mapSize.setScalar([512, 768, 1024, 1536][level]);
      prev = level;
    }
    sun.target.position.copy(F.p);
    sun.position.copy(F.p).add(V(9, 10, -13));
    flagsTick(t);
    shore(d, t, level);
    petals.forEach(([x, y, z, a], i) => {
      pivot.position.set(
        F.p.x + wrap(x - F.p.x - 0.63 * t, 29) - 14.5,
        F.p.y + wrap(y - 0.37 * t, 6),
        F.p.z + wrap(z - F.p.z + Math.sin(t + a), 29) - 14.5
      );
      pivot.rotation.set(a + t * 1.92, t + a, t * 1.7);
      pivot.updateMatrix();
      drifting.setMatrixAt(i, pivot.matrix);
    });
    drifting.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < boats.length; i++) {
      const b = boats[i];
      b.visible = b.position.distanceToSquared(F.p) < 10500;
      b.position.y = 0.035 * Math.sin(i + t * 1.6);
      b.rotation.x = Math.sin(t * 0.96 + i) * 0.035;
      b.rotation.z = Math.cos(t * 0.81 + i) * 0.034;
    }
    for (const { s, i, wing } of wings) wing.rotation.z = s * 0.4 * Math.sin(t * 4 + i * 1.6);
    birds.position.set(9 * Math.sin(t * 0.19), Math.sin(t), 3 * Math.sin(0.25 * t));
    for (const { d: spot, g, flower, used } of collecting) {
      g.visible = !used && wrap(spot - d + 6, route.length) < 52;
      if (g.visible) {
        g.position.y = route.at(spot).y + 0.884 + 0.104 * Math.sin(t * 2.8 + spot);
        g.quaternion.copy(view.quaternion);
        flower.material.rotation = t * 0.4;
      }
    }
    water(view, t, level, dt === 0, rideTime);
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, view);
  }
  return { scene, render, collecting };
}
