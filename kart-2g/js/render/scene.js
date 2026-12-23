// Рендерер, свет, небо, земля вокруг участка, resize.
import * as THREE from 'three';
import { canvasTexture, cylinder, merge, part, random } from './geometry.js';
import { GROUND_Y } from './trackMesh.js';

const HAZE = '#cfe3ee';
const MAX_PIXEL_RATIO = 2;

function sky() {
  const g = new THREE.SphereGeometry(520, 24, 12);
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const low = new THREE.Color(HAZE);
  const high = new THREE.Color('#3f8fd2');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const h = Math.max(0, pos.getY(i) / 520);
    c.lerpColors(low, high, Math.min(1, Math.pow(h * 1.7, 0.7))).toArray(colors, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  mesh.renderOrder = -1;
  return mesh;
}

function clouds() {
  const rnd = random(11);
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#9db4c4', emissiveIntensity: 0.85, flatShading: true, fog: false }), 54);
  const m = new THREE.Matrix4();
  let i = 0;
  for (let c = 0; c < 18; c++) {
    const a = (c / 18) * Math.PI * 2 + rnd() * 0.3;
    const d = 300 + rnd() * 130;
    const y = 75 + rnd() * 75;
    for (let k = 0; k < 3; k++) {
      const s = 11 + rnd() * 12;
      const along = (k - 1) * 17;
      m.makeScale(s * 1.4, s * 0.42, s);
      m.setPosition(Math.cos(a) * d - Math.sin(a) * along, y + rnd() * 3, Math.sin(a) * d + Math.cos(a) * along);
      mesh.setMatrixAt(i++, m);
    }
  }
  return mesh;
}

/** Открытое поле: луг участка и спокойные поля вокруг под дымкой. */
function fields(track) {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CircleGeometry(600, 40), new THREE.MeshLambertMaterial({ color: '#8aa35c' }));
  base.rotation.x = -Math.PI / 2;
  base.position.y = -0.7;
  group.add(base);

  const rnd = random(5);
  const palette = ['#a9a56e', '#7f9a50', '#94a863', '#b5aa78', '#728f49'];
  const parts = [];
  let k = 0;
  for (let gx = -3; gx <= 3; gx++) {
    for (let gz = -3; gz <= 3; gz++) {
      if (gx === 0 && gz === 0) continue;
      const g = new THREE.PlaneGeometry(118 + rnd() * 14, 118 + rnd() * 14);
      const push = 48; // обочина вокруг участка
      parts.push(part(g, palette[(k++ * 2 + (gx + 3)) % palette.length], {
        at: [gx * 138 + Math.sign(gx) * push, -0.45, gz * 138 + Math.sign(gz) * push], rot: [-Math.PI / 2, 0, 0],
      }));
    }
  }
  group.add(new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));

  if (track.site) {
    // Лёгкая неоднородность травы, чтобы на открытом газоне чувствовалась скорость
    const grass = canvasTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#ececec';
      ctx.fillRect(0, 0, w, h);
      const spot = random(17);
      for (let i = 0; i < 2600; i++) {
        const v = 200 + Math.floor(spot() * 55);
        ctx.fillStyle = `rgba(${v},${v},${v},.7)`;
        const s = 2 + spot() * 7;
        ctx.fillRect(spot() * w, spot() * h, s, s * 0.6);
      }
    });
    grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
    grass.repeat.set(1 / 16, 1 / 16);
    grass.anisotropy = 4;
    const shape = new THREE.Shape(track.site.map((p) => new THREE.Vector2(p.x, -p.z)));
    const g = new THREE.ShapeGeometry(shape); // uv — метры
    g.rotateX(-Math.PI / 2);
    const low = Math.min(0, ...track.samples.map((c) => c.y));
    const site = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#7dab52', map: grass }));
    site.position.y = low + GROUND_Y;
    group.add(site);
  }
  return group;
}

/** Редкая линия деревьев далеко за забором; на самом участке деревьев нет. */
function trees() {
  const rnd = random(23);
  const spots = [];
  for (let a = 0; a < Math.PI * 2; a += 0.05 + rnd() * 0.09) {
    const d = 205 + rnd() * 75;
    spots.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, poplar: rnd() < 0.35 });
  }
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const poplar = merge([
    part(cylinder(0.22, 2, 5), '#6b5238', { at: [0, 1, 0] }),
    part(new THREE.IcosahedronGeometry(1, 1), '#4d8038', { at: [0, 6.2, 0], scale: [1.35, 5, 1.35] }),
  ]);
  const round = merge([
    part(cylinder(0.2, 1.8, 5), '#6b5238', { at: [0, 0.9, 0] }),
    part(new THREE.IcosahedronGeometry(1, 1), '#5b9140', { at: [0, 3.2, 0], scale: [1.9, 1.8, 1.9] }),
    part(new THREE.IcosahedronGeometry(1, 0), '#6a9f49', { at: [0.8, 4.3, 0.4], scale: [1.2, 1.1, 1.2] }),
  ]);
  const group = new THREE.Group();
  const color = new THREE.Color();
  for (const [geo, list] of [[poplar, spots.filter((s) => s.poplar)], [round, spots.filter((s) => !s.poplar)]]) {
    const mesh = new THREE.InstancedMesh(geo, material, list.length);
    const m = new THREE.Matrix4();
    list.forEach((s, i) => {
      const k = 1.1 + rnd() * 0.7;
      m.makeRotationY(rnd() * 6.28).scale(new THREE.Vector3(k, k, k)).setPosition(s.x, -0.5, s.z);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, color.setHSL(0.25, 0.1, 0.82 + rnd() * 0.18));
    });
    group.add(mesh);
  }
  return group;
}

export function createScene(canvas, track) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(HAZE);
  scene.fog = new THREE.Fog(HAZE, 130, 480);
  scene.add(new THREE.HemisphereLight('#dcefff', '#7c8f55', 1.9));
  const sun = new THREE.DirectionalLight('#fff3d6', 2.6);
  sun.position.set(-60, 90, 50);
  scene.add(sun, sky(), clouds(), fields(track), trees());

  const camera = new THREE.PerspectiveCamera(60, 1, 0.2, 900);
  let ratio = Math.min(globalThis.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  let width = 0;
  let height = 0;

  function resize() {
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    if (w === width && h === height) return;
    width = w;
    height = h;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();

  // Если устройство не держит частоту, снижаем разрешение, а не плавность.
  let frames = 0;
  let spent = 0;
  function adapt(dt) {
    if (dt > 0.2) return;
    frames++;
    spent += dt;
    if (frames < 90) return;
    if (spent / frames > 1 / 45 && ratio > 1) {
      ratio = Math.max(1, ratio - 0.35);
      width = 0;
    }
    frames = 0;
    spent = 0;
  }

  return {
    scene,
    camera,
    get size() { return { width, height }; },
    render(dt) {
      adapt(dt);
      resize();
      renderer.render(scene, camera);
    },
    /** Вид строго сверху, север вверху — для сверки геометрии с картой. */
    renderTop({ x0, x1, y0, y1, scale }) {
      const top = new THREE.OrthographicCamera((x0 - x1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (y0 - y1) / 2, 1, 400);
      top.up.set(0, 0, -1);
      top.position.set((x0 + x1) / 2, 60, -(y0 + y1) / 2);
      top.lookAt(top.position.x, 0, top.position.z);
      const { fog } = scene;
      scene.fog = null;
      width = 0; // обычный кадр восстановит свой размер
      renderer.setPixelRatio(1);
      renderer.setSize((x1 - x0) * scale, (y1 - y0) * scale, false);
      renderer.render(scene, top);
      scene.fog = fog;
    },
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ratio }),
  };
}

