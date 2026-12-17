import * as THREE from '../vendor/three.js';
import { esc, safeImg } from './util.js';

const W = 256, H = 340;
function frameTexture(src, label) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const base = () => {
    g.fillStyle = '#e3b957'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff8ea'; g.fillRect(14, 14, W - 28, H - 28);
  };
  base();
  g.fillStyle = '#c79a35'; g.textAlign = 'center';
  g.font = '110px sans-serif'; g.fillText(label, W / 2, H / 2 + 35);
  if (safeImg(src)) {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => {
      base();
      const w = W - 28, h = H - 28, k = Math.max(w / img.width, h / img.height);
      g.drawImage(img, (img.width - w / k) / 2, (img.height - h / k) / 2, w / k, h / k, 14, 14, w, h);
      t.needsUpdate = true;
    };
    img.src = src;
  }
  return t;
}

const COPAS = {
  cerejeira: { folhas: [0xf7a8c4, 0xf28ab2, 0xffc4d8, 0xe9749f], enfeites: [0xffffff, 0xffe3ee], tronco: 0x6d4038, chao: 0x7fae72 },
  ipe:       { folhas: [0xffd21f, 0xf5b800, 0xffe45c, 0xeaa800], enfeites: [0xfff3a0, 0xff9f1c], tronco: 0x76533a, chao: 0x86ad5e },
  vida:      { folhas: [0x3f8f4a, 0x56a65a, 0x2f7a3d, 0x79b866], enfeites: [0xe63946, 0xff8c42], tronco: 0x6b4226, chao: 0xa3be7a },
};

export function montar(host, estilo, fotos, guest, addPhoto, removePhoto) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(38, 1, .1, 100);
  const tree = new THREE.Group(); scene.add(tree);
  scene.add(new THREE.HemisphereLight(0xfff1d0, 0x2a1840, 2.2));
  const sun = new THREE.DirectionalLight(0xffe2a8, 2.4); sun.position.set(3, 6, 5); scene.add(sun);
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, flatShading: true, ...extra });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); tree.add(o); return o; };

  const lights = [];
  let radiusAt;
  if (estilo === 'natal') {
  add(new THREE.CylinderGeometry(.22, .28, .8, 10), mat(0x6b4226), 0, .4, 0);
  const tiers = [[1.75, 1.7, .55], [1.45, 1.6, 1.35], [1.12, 1.5, 2.15], [.75, 1.35, 2.95]];
  tiers.forEach(([r, h, y], i) => add(new THREE.ConeGeometry(r, h, 14), mat([0x1d6b3c, 0x237a44, 0x2a894d, 0x319855][i]), 0, y + h / 2, 0));
  add(new THREE.CylinderGeometry(2.3, 2.3, .08, 48), mat(0xc8433a), 0, .04, 0);

  radiusAt = (y) => Math.max(...tiers.map(([r, h, b]) => y >= b && y <= b + h ? r * (1 - (y - b) / h) : 0));
  const balls = [0xff6b5e, 0xffd86b, 0xb9a7ff, 0xfff8ea];
  for (let i = 0; i < 46; i++) {
    const y = .75 + (i / 46) * 3.2, a = i * 2.4, r = radiusAt(y) + .04;
    add(new THREE.SphereGeometry(.085, 14, 10), mat(balls[i % 4], { flatShading: false, roughness: .25, metalness: .5 }), Math.cos(a) * r, y, Math.sin(a) * r);
  }
  for (let i = 0; i < 70; i++) {
    const y = .7 + (i / 70) * 3.3, a = i * 1.13, r = radiusAt(y) + .03;
    lights.push(add(new THREE.SphereGeometry(.035, 6, 4), new THREE.MeshBasicMaterial({ color: 0xfff0a8, transparent: true }), Math.cos(a) * r, y, Math.sin(a) * r));
  }
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .16 : .38;
    starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  add(new THREE.ExtrudeGeometry(starShape, { depth: .1, bevelEnabled: false }), mat(0xffd86b, { emissive: 0xffb800, emissiveIntensity: .9 }), 0, 4.58, -.05);
  [[1.9, .3, 0xb9a7ff], [1.85, 1.6, 0xffd86b], [1.95, 2.9, 0xff6b5e], [1.8, 4.3, 0xfff8ea], [1.95, 5.3, 0x2a894d]].forEach(([r, a, col]) => {
    const b = add(new THREE.BoxGeometry(.42, .38, .42), mat(col), Math.cos(a) * r, .27, Math.sin(a) * r);
    b.rotation.y = a;
  });

  } else {
    const p = COPAS[estilo];
    add(new THREE.CylinderGeometry(.22, .38, 2.4, 10), mat(p.tronco), 0, 1.2, 0);
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group(); g.position.y = 1.7 + i * .15; g.rotation.y = i * 1.6;
      const br = new THREE.Mesh(new THREE.CylinderGeometry(.07, .13, 1.4, 7), mat(p.tronco));
      br.rotation.z = -.75; br.position.set(.45, .5, 0); g.add(br); tree.add(g);
    }
    add(new THREE.CylinderGeometry(2.3, 2.3, .08, 48), mat(p.chao), 0, .04, 0);
    const cy = 3.1, rx = 1.65, ry = 1.45;
    add(new THREE.IcosahedronGeometry(1.25, 1), mat(p.folhas[0]), 0, cy, 0);
    const N = 34;
    for (let i = 0; i < N; i++) {
      const v = 1 - 2 * (i + .5) / N, s = Math.sqrt(1 - v * v), a = i * 2.399;
      add(new THREE.IcosahedronGeometry(.52 + (i % 3) * .08, 1), mat(p.folhas[i % 4]), Math.cos(a) * s * (rx - .4), cy + v * (ry - .35), Math.sin(a) * s * (rx - .4));
    }
    for (let i = 0; i < 55; i++) {
      const v = 1 - 2 * (i + .5) / 55, s = Math.sqrt(1 - v * v), a = i * 2.399 + 1;
      add(new THREE.SphereGeometry(.075, 10, 8), mat(p.enfeites[i % 2], { flatShading: false }), Math.cos(a) * s * (rx + .08), cy + v * (ry + .08), Math.sin(a) * s * (rx + .08));
    }
    for (let i = 0; i < 28; i++) {
      const a = i * 2.399, d = .55 + (i * .37) % 1.6;
      add(new THREE.SphereGeometry(.07, 6, 4), mat(i % 2 ? p.folhas[i % 4] : p.enfeites[0]), Math.cos(a) * d, .11, Math.sin(a) * d);
    }
    radiusAt = (y) => rx * Math.sqrt(Math.max(.2, 1 - ((y - cy) / (ry + .15)) ** 2)) + .08;
  }

  const frames = [];
  const posicao = [0, 2, 4, 6, 1, 3, 5, 7];
  for (let i = 0; i < 8; i++) {
    const mine = i < 4, slot = i - 4, k = posicao[i];
    const y = (estilo === 'natal' ? 1.05 : 2.05) + k * (estilo === 'natal' ? .34 : .29), a = k * 2.36, r = radiusAt(y) + .24;
    const f = mine ? fotos[i] : null;
    const src = mine ? f?.src : guest[slot];
    const m = add(new THREE.PlaneGeometry(.5, .66), new THREE.MeshBasicMaterial({ map: frameTexture(src, mine ? '♥' : '+'), side: THREE.DoubleSide }), Math.cos(a) * r, y, Math.sin(a) * r);
    m.rotation.y = Math.PI / 2 - a;
    m.userData = { mine, slot, src, legenda: f?.legenda || (mine ? '' : 'foto de quem recebeu') };
    frames.push(m);
  }

  renderer.domElement.setAttribute('aria-label', 'árvore de Natal em 3D');
  host.prepend(renderer.domElement);
  const size = () => {
    renderer.setSize(innerWidth, innerHeight);
    cam.aspect = innerWidth / innerHeight;
    cam.position.set(0, 2.9, Math.max(9.2, 6.6 / cam.aspect)); cam.lookAt(0, 2.4, 0);
    cam.updateProjectionMatrix();
  };
  size(); addEventListener('resize', size);

    function setFrame(hit, data) {
    const d = hit.userData;
    d.src = data || '';
    hit.material.map.dispose();
    hit.material.map = frameTexture(d.src, d.mine ? '♥' : '+');
    hit.material.needsUpdate = true;
  }

  function show(hit) {
    const d = hit.userData;
    const v = document.createElement('div'); v.className = 'overlay';
    v.innerHTML = `<div class="quadro-wrap">
      <figure class="quadro"><img src="${esc(d.src)}" alt=""><figcaption>${esc(d.legenda)}</figcaption><button class="x" aria-label="fechar">✕</button></figure>
      ${!d.mine ? `<div class="quadro-acts">
        <button type="button" class="btn sm" data-a="trocar">Trocar foto</button>
        <button type="button" class="btn sm ghost" data-a="tirar">Tirar foto</button>
      </div>` : ''}
    </div>`;
    v.onclick = (e) => { if (e.target === v || e.target.closest('.x')) v.remove(); };
    if (!d.mine) {
      const trocar = v.querySelector('[data-a=trocar]');
      const tirar = v.querySelector('[data-a=tirar]');
      trocar.onclick = async () => {
        if (busy) return;
        busy = true;
        try {
          const data = await addPhoto(d.slot);
          if (data) { setFrame(hit, data); v.querySelector('img').src = data; }
        } finally { busy = false; }
      };
      tirar.onclick = async () => {
        if (busy || !removePhoto) return;
        if (!tirar.dataset.sure) {
          tirar.dataset.sure = 1;
          tirar.textContent = 'Toque de novo pra tirar';
          setTimeout(() => { delete tirar.dataset.sure; tirar.textContent = 'Tirar foto'; }, 4000);
          return;
        }
        busy = true;
        try {
          if (await removePhoto(d.slot)) { setFrame(hit, ''); v.remove(); }
        } finally { busy = false; }
      };
    }
    v.style.pointerEvents = 'none';
    setTimeout(() => { v.style.pointerEvents = ''; }, 350);
    host.append(v);
  }
  let vel = .003, drag = null, moved = 0, busy = false;
  const el = renderer.domElement, ray = new THREE.Raycaster();
  el.onpointerdown = (e) => { drag = e.clientX; moved = 0; vel = 0; el.setPointerCapture(e.pointerId); };
  el.onpointermove = (e) => {
    if (drag === null) return;
    const dx = e.clientX - drag; drag = e.clientX; moved += Math.abs(dx);
    tree.rotation.y += dx * .008; vel = dx * .002;
  };
  el.onpointercancel = () => { drag = null; };
  el.onpointerup = async (e) => {
    drag = null;
    if (moved > 8 || busy) return;
    ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1), cam);
    const hit = ray.intersectObjects(tree.children)[0]?.object;
    if (!hit || !frames.includes(hit)) return;
    const d = hit.userData;
    if (d.src) return show(hit);
    if (d.mine) return;
    busy = true;
    try {
      const data = await addPhoto(d.slot);
      if (data) setFrame(hit, data);
    } finally { busy = false; }
  };

  let raf;
  const loop = (t) => {
    raf = requestAnimationFrame(loop);
    if (drag === null && !host.querySelector('.overlay')) { tree.rotation.y += vel; vel += (.003 - vel) * .03; }
    lights.forEach((l, i) => l.material.opacity = .55 + .45 * Math.sin(t / 500 + i * 1.7));
    renderer.render(scene, cam);
  };
  raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); renderer.dispose(); renderer.forceContextLoss(); };
}
