// Прокатный карт из примитивов. Нос смотрит вдоль +X, право — +Z, начало координат на земле под центром масс.
import * as THREE from 'three';
import { box, canvasTexture, cylinder, merge, part, tube } from './geometry.js';

const YELLOW = '#ffd21f';
const BLUE = '#1c5fb8';
const DARK = '#23272c';
const STEEL = '#9aa3ab';

/** Обтекатель: профиль в плоскости (x, y), выдавленный вдоль z. */
function fairing(points, width, color, at = [0, 0, 0]) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), {
    depth: width - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1,
  });
  g.translate(0, 0, -(width - 0.06) / 2);
  return part(g, color, { at });
}

function chassis() {
  const p = [
    part(box(1.35, 0.03, 0.62), '#4a5057', { at: [0.05, 0.075, 0] }),
    // рама по периметру — как у прокатных картов
    tube([-0.78, 0.13, -0.62], [-0.78, 0.13, 0.62], 0.035, DARK),
    tube([-0.78, 0.25, -0.5], [-0.78, 0.25, 0.5], 0.03, DARK),
    tube([0.98, 0.12, -0.42], [0.98, 0.12, 0.42], 0.035, DARK),
  ];
  for (const z of [-1, 1]) {
    p.push(
      tube([-0.78, 0.13, z * 0.62], [-0.7, 0.13, z * 0.72], 0.035, DARK),
      fairing([[-0.2, 0.06], [0.42, 0.06], [0.36, 0.24], [-0.2, 0.3]], 0.2, BLUE, [0, 0, z * 0.58]),
      part(box(0.5, 0.05, 0.215), YELLOW, { at: [0.08, 0.2, z * 0.58], rot: [0, 0, -0.1] }),
      tube([0.62, 0.13, z * 0.2], [0.62, 0.13, z * 0.5], 0.022, STEEL),
    );
  }
  p.push(
    // передний обтекатель и щиток с номером
    fairing([[0.7, 0.05], [1.02, 0.05], [1.0, 0.16], [0.86, 0.26], [0.7, 0.26]], 0.98, BLUE),
    fairing([[0.62, 0.24], [0.8, 0.24], [0.56, 0.6], [0.5, 0.6]], 0.3, YELLOW),
    // ось, мотор, бак, сиденье
    tube([-0.45, 0.14, -0.5], [-0.45, 0.14, 0.5], 0.022, STEEL),
    part(box(0.34, 0.26, 0.28), '#c9ced2', { at: [-0.32, 0.27, 0.4] }),
    part(box(0.26, 0.1, 0.24), '#c63323', { at: [-0.32, 0.45, 0.4] }),
    tube([-0.44, 0.3, 0.34], [-0.72, 0.36, 0.2], 0.045, STEEL),
    part(box(0.2, 0.18, 0.2), '#e8e6de', { at: [0.3, 0.2, 0] }),
    fairing([[-0.34, 0.09], [0.06, 0.09], [0.1, 0.16], [-0.2, 0.2], [-0.38, 0.62], [-0.46, 0.6]], 0.42, DARK),
  );
  return p;
}

function driver() {
  const suit = '#e4e6e6';
  return [
    part(box(0.27, 0.52, 0.4), suit, { at: [-0.2, 0.47, 0], rot: [0, 0, 0.28] }),
    part(box(0.28, 0.09, 0.41), BLUE, { at: [-0.22, 0.56, 0], rot: [0, 0, 0.28] }),
    part(new THREE.IcosahedronGeometry(0.165, 2), YELLOW, { at: [-0.25, 0.88, 0], scale: [1.12, 1.08, 1] }),
    part(box(0.12, 0.09, 0.25), '#15181b', { at: [-0.12, 0.89, 0] }),
    part(box(0.37, 0.05, 0.06), '#d5301f', { at: [-0.25, 1.03, 0] }),
  ];
}

function limbs() {
  const p = [];
  for (const z of [-1, 1]) {
    p.push(
      tube([-0.24, 0.62, z * 0.21], [0.0, 0.42, z * 0.27], 0.055, '#e4e6e6'),
      tube([0.0, 0.42, z * 0.27], [0.24, 0.5, z * 0.14], 0.045, '#e4e6e6'),
      tube([-0.08, 0.2, z * 0.12], [0.34, 0.37, z * 0.19], 0.075, '#d4d7d8'),
      tube([0.34, 0.37, z * 0.19], [0.66, 0.16, z * 0.2], 0.058, '#d4d7d8'),
      part(box(0.14, 0.08, 0.09), DARK, { at: [0.7, 0.17, z * 0.2] }),
    );
  }
  return p;
}

function steeringWheel() {
  return [
    part(new THREE.TorusGeometry(0.14, 0.018, 6, 16), '#1b1e21'),
    part(box(0.26, 0.03, 0.02), STEEL),
    part(box(0.03, 0.14, 0.02), STEEL, { at: [0, -0.07, 0] }),
    part(box(0.06, 0.07, 0.07), DARK, { at: [-0.135, 0.01, 0] }),
    part(box(0.06, 0.07, 0.07), DARK, { at: [0.135, 0.01, 0] }),
  ];
}

function wheel(r, width) {
  const rot = [Math.PI / 2, 0, 0];
  return [
    part(cylinder(r, width, 14), '#22252a', { rot }),
    part(cylinder(r * 0.52, width + 0.012, 8), '#d8dcde', { rot }),
    part(box(r * 1.5, 0.02, width + 0.02), '#4a5057'),
  ];
}

export function createKartMesh({ ghost = false } = {}) {
  const material = ghost
    ? new THREE.MeshLambertMaterial({ color: '#bfe6ff', emissive: '#4aa8e0', emissiveIntensity: 0.5, transparent: true, opacity: 0.38, flatShading: true })
    : new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const group = new THREE.Group();
  const body = new THREE.Group(); // крен кузова отдельно от колёс
  group.add(body);

  const add = (parts, parent, at) => {
    const m = new THREE.Mesh(merge(parts), material);
    if (at) m.position.set(...at);
    parent.add(m);
    return m;
  };
  add([...chassis(), ...limbs()], body);
  const pilot = add(driver(), body);
  const column = new THREE.Group();
  column.position.set(0.27, 0.52, 0);
  column.rotation.set(0, -Math.PI / 2, 0);
  const tilt = new THREE.Group();
  tilt.rotation.x = -0.75;
  column.add(tilt);
  body.add(column);
  const helm = add(steeringWheel(), tilt);

  const front = [-1, 1].map((z) => {
    const pivot = new THREE.Group();
    pivot.position.set(0.61, 0.13, z * 0.56);
    group.add(pivot);
    return { pivot, spin: add(wheel(0.13, 0.13), pivot) };
  });
  const rear = [-1, 1].map((z) => add(wheel(0.14, 0.19), group, [-0.45, 0.14, z * 0.57]));

  if (!ghost) {
    const number = canvasTexture(64, 64, (ctx) => {
      ctx.fillStyle = YELLOW;
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = '#16181b';
      ctx.font = '800 50px "Arial Narrow", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('2', 32, 35);
    });
    const bib = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.26), new THREE.MeshLambertMaterial({ map: number }));
    bib.position.set(0.715, 0.43, 0);
    bib.rotation.set(0, Math.PI / 2, 0);
    bib.rotateX(-0.588);
    body.add(bib);

    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.1), new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
      map: canvasTexture(128, 128, (ctx) => {
        const g = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
        g.addColorStop(0, 'rgba(10,14,20,.62)');
        g.addColorStop(0.55, 'rgba(10,14,20,.42)');
        g.addColorStop(1, 'rgba(10,14,20,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);
      }),
    }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    group.add(shadow);
  }

  let rollFront = 0;
  let rollRear = 0;
  let lean = 0;
  let pitch = 0;
  return {
    group,
    setPilotVisible(v) { pilot.visible = v; },
    /** Призрак тает рядом с камерой, чтобы не закрывать свой карт и дорогу. */
    fadeNear(camera) {
      const k = Math.max(0, Math.min(1, (camera.position.distanceTo(group.position) - 4.8) / 3));
      material.opacity = 0.38 * k;
      group.visible = k > 0.02;
    },
    /** pose: { x, y, z, heading, steer?, speed?, wheelSpeed?, ax?, ay?, bump? } — ax, ay в осях карта, м/с² */
    update(pose, dt) {
      group.position.set(pose.x, pose.y, pose.z);
      group.rotation.y = -pose.heading;
      rollFront -= ((pose.speed ?? 0) / 0.13) * dt;
      rollRear -= ((pose.wheelSpeed ?? pose.speed ?? 0) / 0.14) * dt; // при блокировке ось стоит
      for (const w of rear) w.rotation.z = rollRear;
      for (const f of front) {
        f.pivot.rotation.y = -(pose.steer ?? 0);
        f.spin.rotation.z = rollFront;
      }
      helm.rotation.z = -(pose.steer ?? 0) * 2.2;
      // Подвески нет: на перегрузку отвечают рама и шины — крен наружу, клевок на тормозе
      const tilt = (a, k, max) => Math.max(-max, Math.min(max, (a ?? 0) * k));
      const settle = 1 - Math.exp(-9 * dt);
      lean += (tilt(pose.ay, 0.0042, 0.06) - lean) * settle;
      pitch += (tilt(pose.ax, 0.005, 0.035) - pitch) * settle;
      body.rotation.set(-lean, 0, pitch);
      body.position.y = pose.bump ?? 0;
    },
  };
}
