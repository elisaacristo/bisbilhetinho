export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
export const safeImg = (s) => typeof s === 'string' && /^(https:\/\/|data:image\/)/.test(s) ? s : '';
export function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2800);
}
export async function compress(file, max = 1200, q = .8) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', q);
}
export function pickPhoto() {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    let done = false;
    const finish = (file) => {
      if (done) return;
      done = true;
      removeEventListener('focus', onFocus);
      resolve(file || null);
    };
    const onFocus = () => setTimeout(() => finish(inp.files?.[0]), 500);
    inp.onchange = () => finish(inp.files?.[0]);
    inp.oncancel = () => finish(null);
    addEventListener('focus', onFocus, { once: true });
    inp.click();
  });
}
export function youtubeId(url) {
  return (String(url || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || [])[1] || null;
}
export const envelopeSvg = `
<svg class="env" viewBox="0 0 240 210" aria-hidden="true">
  <g class="peeker">
    <rect x="48" y="8" width="144" height="130" rx="62" fill="#b9a7ff"/>
    <g class="eyes">
      <circle cx="96" cy="57" r="24" fill="#fff"/><circle cx="144" cy="57" r="24" fill="#fff"/>
      <g class="pupils"><circle cx="96" cy="60" r="11" fill="#1d1633"/><circle cx="144" cy="60" r="11" fill="#1d1633"/>
      <circle cx="100" cy="55" r="4" fill="#fff"/><circle cx="148" cy="55" r="4" fill="#fff"/></g>
    </g>
    <g class="shut" fill="none" stroke="#1d1633" stroke-width="5" stroke-linecap="round">
      <path d="M76 58q20 20 40 0"/><path d="M124 58q20 20 40 0"/></g>
  </g>
  <rect x="14" y="88" width="212" height="116" rx="14" fill="#fff8ea"/>
  <path d="M18 196 100 135M222 196 140 135" stroke="#e8dcc0" stroke-width="3" stroke-linecap="round"/>
  <path d="M15 98l95 66q10 7 20 0l95-66" fill="none" stroke="#e8dcc0" stroke-width="3"/>
  <circle cx="120" cy="165" r="25" fill="#ff6b5e"/>
  <path d="M120 179c-26-17-12-37 0-21 12-16 26 4 0 21z" fill="#fff8ea"/>
</svg>`;
// crypto.randomUUID só existe em https/localhost; isto funciona também pelo IP na rede local
export const uuid = () => '10000000-1000-4000-8000-100000000000'.replace(/[018]/g,
  c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));

export const TEMAS = {
  bisbilhote: { nome: 'Bisbilhote', desc: 'roxo e amarelinho', fundo: '#1d1633', texto: '#fff8ea', destaque: '#ffd86b' },
  classico:   { nome: 'Clássico', desc: 'branco e rosa suave', fundo: '#fff5f6', texto: '#3f2a30', destaque: '#c94f6d' },
  coracao:    { nome: 'Coração', desc: 'vermelho intenso', fundo: '#4d0d16', texto: '#fff0ee', destaque: '#ff8d8d' },
  noite:      { nome: 'Noite', desc: 'escuro e elegante', fundo: '#0f1626', texto: '#eef2ff', destaque: '#f4627d' },
  pordosol:   { nome: 'Pôr do sol', desc: 'quente e aconchegante', fundo: '#fff4e5', texto: '#4a2b18', destaque: '#c75b12' },
  jardim:     { nome: 'Jardim', desc: 'verde e tranquilo', fundo: '#eef5eb', texto: '#22351f', destaque: '#3f7d3a' },
  minimal:    { nome: 'Minimalista', desc: 'limpo e moderno', fundo: '#f8fafc', texto: '#1f2937', destaque: '#4b5563' },
};
const hex = (s, fallback) => /^#[0-9a-f]{6}$/i.test(s || '') ? s : fallback;
export function coresDe(tema) {
  if (tema?.id === 'personalizado') {
    const d = TEMAS.classico;
    return { fundo: hex(tema.fundo, d.fundo), texto: hex(tema.texto, d.texto), destaque: hex(tema.destaque, d.destaque) };
  }
  return TEMAS[tema?.id] || TEMAS.bisbilhote;
}
const lum = (h) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
};

export const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
export function aplicarTema(tema) {
  const c = coresDe(tema), s = document.body.style;
  s.setProperty('--fundo', c.fundo); s.setProperty('--texto', c.texto); s.setProperty('--destaque', c.destaque);
  s.setProperty('--sobre', contraste(c.destaque, '#ffffff') > contraste(c.destaque, '#1d1633') ? '#ffffff' : '#1d1633');
}
export function limparTema() {
  ['--fundo', '--texto', '--destaque', '--sobre'].forEach(p => document.body.style.removeProperty(p));
}
const REACOES = { amei: ['❤️', 'Amei'], chorei: ['🥹', 'Chorei'], abraco: ['🤗', 'Queria te abraçar'] };
export function lerReacao(body) {
  if (REACOES[body]) return REACOES[body];
  const m = /^custom:([^|]{1,16})\|(.{1,40})$/u.exec(body || '');
  return m ? [m[1], m[2]] : null;
}
export const ARVORES = {
  natal:     { nome: '🎄 Natal', titulo: 'Nossa árvore de Natal' },
  cerejeira: { nome: '🌸 Cerejeira', titulo: 'Nossa cerejeira' },
  ipe:       { nome: '🌼 Ipê amarelo', titulo: 'Nosso ipê' },
  vida:      { nome: '🌳 Árvore da vida', titulo: 'Nossa árvore da vida' },
};
