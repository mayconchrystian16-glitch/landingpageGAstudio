// Cinturão de asteroides em volta da Medusa.
// Adaptado de "Asteroid Belt Planet", de @kedhareswer (21st.dev): pedras, órbita e poeira
// são do componente; a Medusa ocupa o lugar do planeta.
import * as THREE from './vendor/three.module.min.js';

const art = document.querySelector('.u-art');
const img = art && art.querySelector('img');
if (img) {
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    // sem WebGL ou sem a imagem, a Medusa continua como antes
    const go = () => { try { start(); } catch (err) { art.querySelector('canvas')?.remove(); console.warn(err); } };
    img.complete ? go() : img.addEventListener('load', go, { once: true });
  }, { rootMargin: '400px' });
  near.observe(art);
}

const INNER = 1.12, OUTER = 1.78, THICK = .09, FOV = 28;

function rng(seed) {
  let a = Math.floor(seed * 9973 + 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function density(r) {
  const t = (r - INNER) / (OUTER - INNER);
  if (t < 0 || t > 1) return 0;
  const ss = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  return ss(0, .12, t) * (1 - ss(.72, 1, t)) * (1 - .45 * Math.exp(-(((t - .38) / .035) ** 2)));
}

// muitas pedras pequenas, poucas grandes
const rockSize = (u, min = .008, max = .12, slope = 1.55) =>
  min * Math.pow(1 - u * (1 - Math.pow(max / min, -slope)), -1 / slope);

// pedra irregular: icosaedro deformado por ruído e lascado por planos
function rockGeometry(detail, seed) {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const pos = geo.getAttribute('position');
  const rand = rng(seed * 7.31 + 3);
  const hash = (x, y, z) => {
    let n = (x * 374761393 + y * 668265263 + z * 1274126177 + seed * 69069) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const mix = THREE.MathUtils.lerp;
  const noise = (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
    const [u, v, w] = [x - X, y - Y, z - Z].map((t) => t * t * (3 - 2 * t));
    const face = (k) => mix(mix(hash(X, Y, k), hash(X + 1, Y, k), u), mix(hash(X, Y + 1, k), hash(X + 1, Y + 1, k), u), v);
    return mix(face(Z), face(Z + 1), w);
  };
  const planes = Array.from({ length: 4 + Math.floor(rand() * 4) }, () => {
    const n = new THREE.Vector3(rand() - .5, rand() - .5, rand() - .5).normalize();
    return { n, off: .62 + rand() * .28 };
  });
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).normalize();
    const f = (k, o) => noise(p.x * k + o, p.y * k + o * 1.7, p.z * k - o) - .5;
    p.multiplyScalar(1 + .42 * f(1.1, 3) + .2 * f(2.6, 9) + .08 * f(6, 21));
    for (const { n, off } of planes) {
      const s = p.dot(n);
      if (s > off) p.addScaledVector(n, -(s - off) * .92);
    }
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  return geo;
}

// esconde o que passa atrás da Medusa e imprime em pontilhado monocromático
const FRAG_COMMON = /* glsl */`
uniform sampler2D uMask;
uniform vec4 uRect;
uniform float uCell;
varying vec3 vWorld;
void print(float lum) {
  vec2 uv = (gl_FragCoord.xy - uRect.xy) / uRect.zw;
  if (vWorld.z < 0.0 && uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0 && texture2D(uMask, uv).a > 0.6) discard;
  vec2 cell = floor(gl_FragCoord.xy / uCell);
  float thr = fract(52.9829189 * fract(dot(cell, vec2(0.06711056, 0.00583715))));
  float v = clamp(floor(pow(1.0 - exp(-lum * 2.6), 1.2) * 3.0 + thr) / 3.0, 0.0, 1.0);
  gl_FragColor = vec4(mix(vec3(0.03), vec3(0.949, 0.941, 0.918), v), 1.0);
}
`;

const ORBIT = /* glsl */`
attribute vec4 aOrbit;
uniform float uTime;
vec3 orbit() {
  float ang = aOrbit.y + uTime * 0.24 * pow(aOrbit.x, -1.5);
  return vec3(cos(ang) * aOrbit.x, aOrbit.z, -sin(ang) * aOrbit.x);
}
`;

const ROCK_VERT = ORBIT + /* glsl */`
attribute vec4 aSpin;
attribute vec4 aShape;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vTone;
mat3 axisAngle(vec3 a, float t) {
  float c = cos(t), s = sin(t), k = 1.0 - c;
  return mat3(
    c + a.x * a.x * k, a.y * a.x * k + a.z * s, a.z * a.x * k - a.y * s,
    a.x * a.y * k - a.z * s, c + a.y * a.y * k, a.z * a.y * k + a.x * s,
    a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, c + a.z * a.z * k);
}
void main() {
  mat3 R = axisAngle(normalize(aSpin.xyz), aSpin.w * uTime + aOrbit.y * 7.0);
  vec4 world = modelMatrix * vec4(orbit() + R * (position * aShape.xyz) * aOrbit.w, 1.0);
  vWorld = world.xyz;
  vNormal = mat3(modelMatrix) * (R * (normal / aShape.xyz));
  vTone = aShape.w;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const ROCK_FRAG = FRAG_COMMON + /* glsl */`
varying vec3 vNormal;
varying float vTone;
void main() {
  float lit = max(dot(normalize(vNormal), normalize(vec3(-0.65, 0.6, 0.45))), 0.0);
  print(vTone * (1.5 * lit + 0.04));
}
`;

const DUST_VERT = ORBIT + /* glsl */`
uniform float uPx;
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(orbit(), 1.0);
  vWorld = world.xyz;
  vec4 mv = viewMatrix * world;
  gl_PointSize = max(aOrbit.w * uPx / -mv.z, 1.0);
  gl_Position = projectionMatrix * mv;
}
`;

const DUST_FRAG = FRAG_COMMON + /* glsl */`
void main() {
  if (length(gl_PointCoord - 0.5) > 0.5) discard;
  print(0.22);
}
`;

function start() {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  art.appendChild(canvas);

  const small = matchMedia('(max-width:767px)').matches;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const mask = new THREE.Texture(img);
  mask.minFilter = THREE.LinearFilter;
  mask.generateMipmaps = false;
  mask.needsUpdate = true;

  const uniforms = {
    uTime: { value: 18 }, uPx: { value: 1 }, uCell: { value: 1 },
    uMask: { value: mask }, uRect: { value: new THREE.Vector4() },
  };
  const material = (vertexShader, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader });

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, .1, 100);
  const belt = new THREE.Group();
  scene.add(belt);

  const rand = rng(7);
  const gauss = () => Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-6))) * Math.cos(2 * Math.PI * rand());
  const radius = () => {
    let r;
    do r = INNER + rand() * (OUTER - INNER); while (rand() > density(r));
    return r;
  };

  // pedras: 6 formas, instanciadas
  const rocks = small ? 700 : 1600, SHAPES = 6, per = Math.round(rocks / SHAPES);
  const rockMat = material(ROCK_VERT, ROCK_FRAG);
  for (let shape = 0; shape < SHAPES; shape++) {
    const base = rockGeometry(2, 70 + shape);
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', base.getAttribute('position'));
    geo.setAttribute('normal', base.getAttribute('normal'));
    const orbit = new Float32Array(per * 4), spin = new Float32Array(per * 4), form = new Float32Array(per * 4);
    for (let i = 0; i < per; i++) {
      const s = rockSize(rand());
      orbit.set([radius(), rand() * Math.PI * 2, gauss() * THICK * (s > .05 ? .5 : 1), s], i * 4);
      spin.set([rand() - .5, rand() - .5, rand() - .5, (.15 + rand() * .9) * (rand() < .5 ? -1 : 1)], i * 4);
      form.set([1 + rand() * .6, .55 + rand() * .45, .75 + rand() * .35, .5 + rand() * .5], i * 4);
    }
    geo.setAttribute('aOrbit', new THREE.InstancedBufferAttribute(orbit, 4));
    geo.setAttribute('aSpin', new THREE.InstancedBufferAttribute(spin, 4));
    geo.setAttribute('aShape', new THREE.InstancedBufferAttribute(form, 4));
    geo.instanceCount = per;
    const mesh = new THREE.Mesh(geo, rockMat);
    mesh.frustumCulled = false;
    belt.add(mesh);
  }

  // poeira
  const grains = small ? 3000 : 8000, dust = new Float32Array(grains * 4);
  for (let i = 0; i < grains; i++) dust.set([radius(), rand() * Math.PI * 2, gauss() * THICK * 1.4, .004 + rand() * rand() * .01], i * 4);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(grains * 3), 3));
  dustGeo.setAttribute('aOrbit', new THREE.BufferAttribute(dust, 4));
  const points = new THREE.Points(dustGeo, material(DUST_VERT, DUST_FRAG));
  points.frustumCulled = false;
  belt.add(points);

  let px = 0, py = 0, tx = 0, ty = 0;
  if (!still) addEventListener('pointermove', (e) => {
    tx = e.clientX / innerWidth * 2 - 1;
    ty = e.clientY / innerHeight * 2 - 1;
  }, { passive: true });

  const draw = () => {
    const box = canvas.getBoundingClientRect(), pic = img.getBoundingClientRect();
    if (!box.width || !pic.width) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
    // 1 unidade da cena = 36% da largura da Medusa
    const unit = pic.width * .36 * dpr;
    const dist = h / 2 / (Math.tan(FOV * Math.PI / 360) * unit);
    camera.position.set(0, 0, dist);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    belt.position.set(
      (pic.left + pic.width * .48 - box.left - box.width / 2) * dpr / unit,
      -(pic.top + pic.height * .6 - box.top - box.height / 2) * dpr / unit, 0);
    belt.rotation.set((20 + py * 5) * Math.PI / 180, px * .1, 18 * Math.PI / 180, 'ZXY');
    uniforms.uRect.value.set((pic.left - box.left) * dpr, (box.bottom - pic.bottom) * dpr, pic.width * dpr, pic.height * dpr);
    uniforms.uPx.value = h / (2 * Math.tan(FOV * Math.PI / 360));
    uniforms.uCell.value = Math.max(1, Math.round(dpr));
    renderer.render(scene, camera);
  };

  // só gasta placa de vídeo com a seção na tela
  let raf = 0, visible = false, last = 0;
  const frame = (now) => {
    const dt = Math.min((now - last) / 1000, .05);
    last = now;
    uniforms.uTime.value += dt;
    px += (tx - px) * dt * 2;
    py += (ty - py) * dt * 2;
    draw();
    raf = visible ? requestAnimationFrame(frame) : 0;
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (still) draw();
    else if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }).observe(art);
  if (still) {
    new ResizeObserver(draw).observe(art);
    img.parentElement.addEventListener('transitionend', draw);
  }
}
