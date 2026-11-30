// Ноутбук на первом экране: three.js, алюминий со студийными отражениями, крышка открывается прокруткой.
// Когда крышка открыта, поверх экрана точно по его углам ставится живой HTML-экран (#screen) — иконки и сайты.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const stage = document.querySelector('.stage');
const screenEl = document.getElementById('screen');
const canvas = document.createElement('canvas');
canvas.className = 'gl';
canvas.setAttribute('aria-hidden', 'true');
stage.insertBefore(canvas, stage.querySelector('.corner'));

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch { stage.classList.add('nogl'); throw new Error('WebGL недоступен'); }
// На телефоне облегчённый режим: меньше пикселей, без лака на металле
const LITE = matchMedia('(pointer: coarse)').matches || innerWidth < 800;
renderer.setPixelRatio(Math.min(devicePixelRatio, LITE ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = .95;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
// Тёмная студия с софтбоксами: на алюминии получаются мягкие полосы света, стекло остаётся чёрным
function studio() {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(100, 60, 100), new THREE.MeshBasicMaterial({ color: 0x17181c, side: THREE.BackSide }));
  s.add(room);
  // мягкий край у софтбокса: яркий центр, к краям темнее — на металле получается градиент, а не плоская заливка
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const r = g.createRadialGradient(128, 128, 10, 128, 128, 128); r.addColorStop(0, '#fff'); r.addColorStop(.55, '#bbb'); r.addColorStop(1, '#000');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
  const box = (w, h, x, y, z, ry, rx, k, col = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: soft, color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m);
  };
  box(40, 22, -22, 28, 8, .5, Math.PI / 2.4, 9);          // большой сверху слева — ключ
  box(90, 70, 10, 29.5, -18, 0, Math.PI / 2, 1.5);         // потолочный — свет на крышке и корпусе, с мягким краем
  box(8, 50, 46, 6, 0, -Math.PI / 2, 0, 3.2);             // узкая полоса справа
  box(70, 14, 0, 8, 48, Math.PI, 0, 2.4);                  // низкая полоса спереди — блик на кромке
  box(30, 12, 10, 10, -48, 0, 0, .6, 0xb8c3ff);           // холодный сзади, слабый
  return s;
}
scene.environment = pmrem.fromScene(studio(), .02).texture;

const camera = new THREE.PerspectiveCamera(26, 1, .1, 400);

// Размеры в сантиметрах, как у 14-дюймового ноутбука
const W = 31.3, D = 22.1, BH = 1.05, LT = .55, R = .55;
const alu = LITE ? new THREE.MeshStandardMaterial({ color: 0xcfd2d7, metalness: 1, roughness: .27 })
  : new THREE.MeshPhysicalMaterial({ color: 0xcfd2d7, metalness: 1, roughness: .27, clearcoat: .3, clearcoatRoughness: .3 });
const aluDark = new THREE.MeshPhysicalMaterial({ color: 0x9a9da3, metalness: 1, roughness: .45 });
const keyMat = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: .55, metalness: 0, envMapIntensity: .35 });
const glass = LITE ? new THREE.MeshStandardMaterial({ color: 0x020203, roughness: .08, metalness: 0, envMapIntensity: .3 })
  : new THREE.MeshPhysicalMaterial({ color: 0x020203, roughness: .1, metalness: 0, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: .25 });

const laptop = new THREE.Group();
scene.add(laptop);

// Корпус
const base = new THREE.Mesh(new RoundedBoxGeometry(W, BH, D, 6, R), alu);
base.position.y = BH / 2;
laptop.add(base);

// Вырез под клавиатуру — тёмная подложка, клавиши поверх
const top = BH + .001;
const well = new THREE.Mesh(new RoundedBoxGeometry(26.2, .04, 10.4, 2, .3), new THREE.MeshStandardMaterial({ color: 0x1a1b1e, roughness: .8 }));
well.position.set(0, top - .01, -D / 2 + 1.6 + 5.2);
laptop.add(well);
const keyGeo = new RoundedBoxGeometry(1.55, .16, 1.5, 2, .18);
const rows = [[14, 1.0], [14, 1.0], [14, 1.0], [13, 1.0], [12, 1.0], [11, 1.0]];
const keyCount = rows.reduce((s, r) => s + r[0], 0);
const keys = new THREE.InstancedMesh(keyGeo, keyMat, keyCount);
let ki = 0; const m4 = new THREE.Matrix4();
rows.forEach(([n], r) => {
  const pitch = 1.84, z = -D / 2 + 1.6 + .95 + r * 1.72;
  const h = r === 0 ? .55 : 1;                 // верхний ряд — низкие функциональные клавиши
  const total = (n - 1) * pitch, wide = r >= 3 ? (14 - n) * pitch / 2 : 0;
  for (let i = 0; i < n; i++) {
    let x = -total / 2 + i * pitch, sx = 1;
    if (wide && (i === 0 || i === n - 1)) { sx = 1 + wide / 1.55; x += (i === 0 ? -1 : 1) * wide / 2; }
    if (r === 5 && i === Math.floor(n / 2)) sx = 3.2; // пробел
    m4.makeScale(sx, 1, h).setPosition(x, top - .05, z - (r === 0 ? .32 : 0));
    keys.setMatrixAt(ki++, m4);
  }
});
keys.count = ki;
laptop.add(keys);

// Тачпад
const pad = new THREE.Mesh(new RoundedBoxGeometry(13.4, .02, 8.3, 2, .5), new THREE.MeshPhysicalMaterial({ color: 0xc9ccd1, metalness: .9, roughness: .22 }));
pad.position.set(0, top, D / 2 - 1.1 - 4.15);
laptop.add(pad);
// Крышка: шарнир на заднем краю корпуса
const hinge = new THREE.Group();
hinge.position.set(0, BH + .06, -D / 2 + .25);
laptop.add(hinge);
const lid = new THREE.Mesh(new RoundedBoxGeometry(W, LT, D - .2, 6, .27), alu);
lid.position.set(0, LT / 2 + .02, (D - .2) / 2 - .25);

hinge.add(lid);
const hingeBar = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 24, 24), aluDark);
hingeBar.rotation.z = Math.PI / 2; hingeBar.position.set(0, .1, -.1);
hinge.add(hingeBar);

// Стекло экрана с рамкой и чёлкой; само изображение — текстура рабочего стола
const SW = 29.6, SH = SW / 1.6;               // видимая область 16:10
const inner = new THREE.Mesh(new THREE.PlaneGeometry(W - .22, D - .5), glass);
inner.rotation.x = Math.PI / 2; inner.position.set(0, .015, lid.position.z);
hinge.add(inner);
const deskTex = new THREE.CanvasTexture(document.createElement('canvas'));
deskTex.colorSpace = THREE.SRGBColorSpace;
const display = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: deskTex, toneMapped: false }));
display.rotation.x = Math.PI / 2; display.rotation.z = Math.PI;
const dispZ = lid.position.z + .1;
display.position.set(0, .01, dispZ);
hinge.add(display);
const notch = new THREE.Mesh(new RoundedBoxGeometry(3.2, .02, .62, 2, .2), glass);
notch.position.set(0, .0, dispZ + SH / 2 - .2);
hinge.add(notch);

// Тень — заранее нарисованное мягкое пятно (тени в реальном времени на телефоне тормозят)
const blob = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(0,0,0,.85)'); r.addColorStop(.55, 'rgba(0,0,0,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.45, D * 1.6), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.set(1.5, .01, .4);
scene.add(shadow);
// Текстура рабочего стола: тот же вид, что у живого HTML-экрана, чтобы подмена не была заметна
function paintDesk() {
  const c = deskTex.image, w = 1600, h = 1000; c.width = w; c.height = h; const g = c.getContext('2d');
  const gr = g.createRadialGradient(w * .25, 0, 0, w * .25, 0, w * 1.2);
  gr.addColorStop(0, '#2437b8'); gr.addColorStop(.45, '#121a5c'); gr.addColorStop(1, '#070a22');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const apps = [...screenEl.querySelectorAll('.app')];
  const n = apps.length, gw = w * .82, gap = gw * .04, size = (gw - gap * (n - 1)) / n, x0 = (w - gw) / 2, y0 = h / 2 - size / 2;
  g.fillStyle = '#c9d0ff'; g.font = `500 ${Math.round(w * .0105 * 1.6)}px Onest, sans-serif`; g.textAlign = 'center';
  g.fillText('Наши сайты — выберите любой', w / 2, y0 - size * .32);
  apps.forEach((a, i) => {
    const img = a.querySelector('img'), x = x0 + i * (size + gap);
    g.save(); g.beginPath(); g.roundRect(x, y0, size, size, size * .22); g.clip();
    if (img.complete && img.naturalWidth) g.drawImage(img, x, y0, size, size);
    g.restore();
    g.fillStyle = '#eef0ff'; g.font = `500 ${Math.round(size * .1)}px Onest, sans-serif`;
    g.fillText(a.querySelector('span').textContent, x + size / 2, y0 + size * 1.2);
  });
  deskTex.needsUpdate = true; dirty = true;
}

// Состояние: open 0…1 задаётся прокруткой
let open = window.__open || 0, dirty = true, vw = 0, vh = 0;
const qs = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const lerp = (a, b, k) => a + (b - a) * k;

function resize() {
  vw = stage.clientWidth; vh = stage.clientHeight;
  renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix(); dirty = true;
}

function pose() {
  const k = open, mob = vw < 700;
  hinge.rotation.x = -lerp(0, 1.86, k);           // 0 — закрыта, ~107° — открыта
  // Камера: сначала сверху, потом спереди; дистанция так, чтобы ноутбук занимал нужную долю ширины
  const frac = mob ? lerp(.62, .9, k) : lerp(.34, .41, k);
  const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dist = W / (frac * 2 * tanH * camera.aspect);
  const dir = new THREE.Vector3(0, lerp(.92, .26, k), lerp(.4, .97, k)).normalize();
  const target = new THREE.Vector3(0, lerp(1, 8.2, k), lerp(0, -5.5, k));
  camera.position.copy(target).addScaledVector(dir, dist);
  camera.lookAt(target);
  // Ноутбук ниже знака: сдвигаем кадр вверх, чтобы модель опустилась
  const shift = (mob ? lerp(.02, -.06, k) : lerp(-.17, -.085, k)) * vh;
  camera.setViewOffset(vw, vh, 0, shift, vw, vh);
  camera.updateProjectionMatrix();
}

// Перспективное преобразование прямоугольника w×h в четыре точки экрана (matrix3d)
function homography(w, h, p) {
  const adj = (m) => [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4], m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5], m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]];
  const mul = (a, b) => { const c = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += a[3 * i + k] * b[3 * k + j]; c[3 * i + j] = s; } return c; };
  const mv = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  const basis = (q) => { const m = [q[0], q[2], q[4], q[1], q[3], q[5], 1, 1, 1]; const v = mv(adj(m), [q[6], q[7], 1]); return mul(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]); };
  const t = mul(basis(p), adj(basis([0, 0, w, 0, 0, h, w, h])));
  for (let i = 0; i < 9; i++) t[i] /= t[8];
  return `matrix3d(${t[0]},${t[3]},0,${t[6]},${t[1]},${t[4]},0,${t[7]},0,0,1,0,${t[2]},${t[5]},0,${t[8]})`;
}

function placeScreen() {
  const live = open > .985;
  screenEl.classList.toggle('on', live);
  if (!live) return;
  laptop.updateMatrixWorld(true);
  // углы видимой области: верх-лево, верх-право, низ-лево, низ-право (как видит зритель)
  const c = [[SW / 2, SH / 2], [-SW / 2, SH / 2], [SW / 2, -SH / 2], [-SW / 2, -SH / 2]];
  const P = c.map(([x, y], i) => { qs[i].set(x, y, 0); display.localToWorld(qs[i]); qs[i].project(camera); return [(qs[i].x + 1) / 2 * vw, (1 - qs[i].y) / 2 * vh]; });
  P.sort((a, b) => a[1] - b[1]);
  const [t1, t2] = P.slice(0, 2).sort((a, b) => a[0] - b[0]), [b1, b2] = P.slice(2).sort((a, b) => a[0] - b[0]);
  const pts = [...t1, ...t2, ...b1, ...b2];
  const w = screenEl.offsetWidth, h = screenEl.offsetHeight;
  screenEl.style.transform = homography(w, h, pts);
}

function render() {
  if (!dirty) return;
  dirty = false; pose(); renderer.render(scene, camera); placeScreen();
}

const loop = () => { render(); requestAnimationFrame(loop); };
addEventListener('resize', resize);
resize();
document.fonts.ready.then(paintDesk);
screenEl.querySelectorAll('.app img').forEach((i) => i.complete || i.addEventListener('load', paintDesk));
paintDesk();
stage.classList.add('gl-on');
requestAnimationFrame(loop);

window.__three = { scene, laptop, hinge, keys, pad, render: () => { dirty = true; } };
window.Laptop = { set(k) { if (Math.abs(k - open) > 1e-4) { open = k; dirty = true; } } };
