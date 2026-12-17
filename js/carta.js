import { db } from './db.js';
import { $, $$, esc, safeImg, toast, compress, pickPhoto, youtubeId, envelopeSvg, aplicarTema, lerReacao, ARVORES } from './util.js';

let disposers = [];
export function cleanup() { disposers.forEach(f => f()); disposers = []; }
const wait = (ms) => new Promise(r => setTimeout(r, ms));

export async function gate(app, slug) {
  document.body.className = 'dark';
  app.innerHTML = '<div class="center"><p>espiando...</p></div>';
  const meta = await db.meta(slug);
  if (meta) aplicarTema(meta.tema);
  if (!meta) { app.innerHTML = `<div class="center"><h2>Cartinha não encontrada</h2><p>${db.demo ? 'O site está em modo demo: esse link só abre no navegador em que a carta foi criada.' : 'O link pode estar errado ou a carta foi apagada.'}</p><a class="btn" href="#/">Ir pro início</a></div>`; return; }
  app.innerHTML = `
  <div class="gate">
    <div class="env-wrap">${envelopeSvg}</div>
    <form class="card">
      <h2>${meta.locked ? 'Essa cartinha é segredo' : 'Chegou uma cartinha'}</h2>
      <p>${meta.locked ? 'digite a senha que eu fecho os olhos' : 'pode bisbilhotar'}</p>
      ${meta.locked && meta.hint ? `<p class="hint">dica: ${esc(meta.hint)}</p>` : ''}
      ${meta.locked ? '<input type="password" placeholder="senha" required autocomplete="off">' : ''}
      <button class="btn">Abrir</button>
      <p class="err"></p>
    </form>
  </div>`;
  const env = $('.env', app), input = $('input', app);
  if (input) input.oninput = () => env.classList.toggle('closed', !!input.value);
  $('form', app).onsubmit = async (e) => {
    e.preventDefault();
    const btn = $('button', e.target); btn.disabled = true;
    try {
      const pw = input ? input.value : null;
      const r = await db.open(slug, pw);
      if (r.error) {
        $('.err', app).textContent = r.error === 'wrong_password' ? 'Não é essa... tenta de novo' : 'Cartinha não encontrada';
        btn.disabled = false; return;
      }
      env.classList.remove('closed'); $('.gate', app).classList.add('opening');
      burst();
      await wait(1500);
      if (location.hash !== `#/c/${slug}`) return;
      renderCarta(app, r.content, r.responses, { mode: 'real', slug, pw });
    } catch (err) { $('.err', app).textContent = 'Não consegui abrir: ' + err.message; btn.disabled = false; }
  };
}

function burst() {
  for (let i = 0; i < 40; i++) {
    const s = document.createElement('span'); s.className = 'confetti';
    s.textContent = ['💛', '💜', '🧡', '✨'][i % 4];
    const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 260;
    s.style.setProperty('--x', Math.cos(a) * d + 'px'); s.style.setProperty('--y', Math.sin(a) * d + 'px');
    document.body.append(s); setTimeout(() => s.remove(), 1600);
  }
}

export function renderCarta(app, c, responses, ctx) {
  cleanup();
  document.body.className = 'dark';
  aplicarTema(c.tema);
  scrollTo(0, 0);
  const capa = safeImg(c.capa), yt = youtubeId(c.musica);
  const guest = {};
  for (const r of responses) if (r.kind === 'photo') guest[r.slot] = r.body;
  app.innerHTML = `
  <article class="carta">
    ${ctx.mode !== 'real' ? `<div class="banner">${ctx.mode === 'exemplo' ? 'Cartinha de exemplo' : 'Prévia: é assim que a pessoa vai ver'} <a href="${ctx.mode === 'exemplo' ? '#/' : '#/painel'}">voltar</a></div>` : ''}
    <header class="capa ${capa ? '' : 'sem'}" ${capa ? `style="--capa:url('${esc(capa).replace(/&#39;/g, '%27')}')"` : ''}>
      <p class="kicker">uma cartinha de ${esc(c.de)}</p><h1>${esc(c.titulo)}</h1>
    </header>
    <section class="texto reveal">${esc(c.texto)}</section>
    ${c.contador?.on && c.contador.data ? `<section class="tempo reveal">
      <p class="kicker data"></p><h2>${esc(c.contador.frase || 'o nosso tempo')}</h2>
      <div class="dial"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="90" class="ticks"/><circle cx="100" cy="10" r="7" class="dot"/></svg>
        <div><b class="num"></b><i class="unit"></i></div></div>
      <p class="resto"></p><p class="relogio"></p>
      <div class="stats"><div>🌅<b class="sois"></b><span>pores do sol</span></div><div>🌕<b class="luas"></b><span>luas cheias</span></div><div>⏳<b class="horas"></b><span>horas</span></div></div>
      <p class="falta"></p></section>` : ''}
    ${c.arvore?.on ? `<section class="arvore reveal">
      <p class="kicker">árvore de memórias</p><h2>${esc(c.arvore.titulo || (ARVORES[c.arvore.estilo] || ARVORES.natal).titulo)}</h2>
      <p>gire a árvore e toque nos quadros. os quadros com <b>+</b> esperam as fotos de quem recebeu a cartinha.</p>
      <button class="btn abrir-arvore">Abrir a árvore</button></section>` : ''}
    ${c.abra?.length ? `<section class="abra reveal">
      <p class="kicker">pra depois</p><h2>Abra quando...</h2><p>guarde e abra uma no momento certo</p>
      <div class="envs">${c.abra.map((a, i) => `<button class="mini" data-i="${i}"><small>abra quando</small><span>${esc(a.quando)}</span></button>`).join('')}</div>
    </section>` : ''}
    <section class="fim reveal">
      <h2>Como essa cartinha te fez sentir?</h2>
      <div class="reacoes"><button data-r="amei">❤️<span>Amei</span></button><button data-r="chorei">🥹<span>Chorei</span></button><button data-r="abraco">🤗<span>Queria te abraçar</span></button>
        <button class="do-meu-jeito" aria-expanded="false"><b>➕</b><span>Do meu jeito</span></button></div>
      <form class="custom" hidden>
        <p>escolha um emoji</p>
        <div class="emojis">${['🥰', '😭', '😂', '🫶', '💛', '🙏', '🌷', '✨', '😍', '🥳', '🫂', '🌻'].map(e => `<button type="button">${e}</button>`).join('')}</div>
        <label>ou digite outro<input name="emoji" maxlength="16" placeholder="🐝"></label>
        <label>e a legenda<input name="legenda" maxlength="40" placeholder="ganhei o dia" required></label>
        <button class="btn">Enviar reação</button>
      </form>
      <form class="recado"><textarea rows="3" maxlength="1000" placeholder="deixe um recadinho pra ${esc(c.de)}" required></textarea><button class="btn">Mandar recadinho</button></form>
      <a class="assina" href="#/">
        <b>Feito no Bisbilhetinho 👀</b>
        <span>Clique aqui e venha fazer sua cartinha também!</span>
      </a>
      ${ctx.mode === 'real' ? `<a class="denuncia" href="mailto:elisaacristo@gmail.com?subject=${encodeURIComponent('Denúncia de cartinha: ' + ctx.slug)}">Denunciar conteúdo impróprio</a>` : ''}
      </section>
  </article>`;

  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: .06 });
  $$('.reveal', app).forEach(s => io.observe(s));
  disposers.push(() => io.disconnect());

  if (c.chuva) {
    const rain = document.createElement('div'); rain.className = 'chuva';
    for (let i = 0; i < 16; i++) {
      const s = document.createElement('span'); s.textContent = c.chuva;
      s.style.cssText = `left:${Math.random() * 100}%;animation-duration:${7 + Math.random() * 9}s;animation-delay:${-Math.random() * 15}s;font-size:${14 + Math.random() * 14}px`;
      rain.append(s);
    }
    document.body.append(rain); disposers.push(() => rain.remove());
  }
  if (yt) player(yt);
  if (c.contador?.on && c.contador.data) contador(app, c.contador.data);

  const send = async (kind, body, slot) => {
    if (ctx.mode !== 'real') { toast(ctx.mode === 'previa' ? 'Isso é só a prévia' : 'Isso é só um exemplo'); return false; }
    try {
      const r = await db.respond(ctx.slug, ctx.pw, kind, body, slot);
      if (r.error) { toast(r.error === 'taken' ? 'Esse quadro já ganhou uma foto' : r.error === 'limit' ? 'Essa cartinha já recebeu muitos recadinhos' : 'Não deu pra enviar'); return false; }
      return true;
    } catch (e) { toast('Não deu pra enviar: ' + e.message); return false; }
  };
  const cf = $('.custom', app), meu = $('.do-meu-jeito', app);
  const marcar = (body) => {
    $$('[data-r]', app).forEach(x => x.classList.toggle('on', x.dataset.r === body));
    const custom = body?.startsWith('custom:') && lerReacao(body);
    meu.classList.toggle('on', !!custom);
    $('b', meu).textContent = custom ? custom[0] : '➕';
    $('span', meu).textContent = custom ? custom[1] : 'Do meu jeito';
  };
  marcar(responses.find(r => r.kind === 'reaction')?.body);
  const reagir = async (body) => {
    if (!await send('reaction', body)) return;
    marcar(body); cf.hidden = true; meu.setAttribute('aria-expanded', 'false'); toast('Reação enviada 💛');
  };
  $$('[data-r]', app).forEach(b => b.onclick = () => reagir(b.dataset.r));
  meu.onclick = () => { cf.hidden = !cf.hidden; meu.setAttribute('aria-expanded', String(!cf.hidden)); };
  $$('.emojis button', cf).forEach(b => b.onclick = () => {
    cf.emoji.value = b.textContent;
    $$('.emojis button', cf).forEach(x => x.classList.toggle('on', x === b));
  });
  cf.emoji.oninput = () => $$('.emojis button', cf).forEach(x => x.classList.remove('on'));
  cf.onsubmit = (e) => {
    e.preventDefault();
    const emoji = cf.emoji.value.trim(), legenda = cf.legenda.value.trim();
    if (!emoji || !/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(emoji) || emoji.includes('|')) return toast('Escolha um emoji');
    if (!legenda) return toast('Escreva uma legenda');
    reagir(`custom:${emoji}|${legenda}`);
  };
  $('.recado', app).onsubmit = async (e) => {
    e.preventDefault();
    const t = $('textarea', e.target);
    if (t.value.trim() && await send('reply', t.value.trim())) { t.value = ''; toast('Recadinho enviado 💌'); }
  };
  $$('.mini', app).forEach(b => b.onclick = () => raspadinha(c.abra[b.dataset.i], () => b.classList.add('lida')));

    const btn = $('.abrir-arvore', app);
  if (btn) btn.onclick = () => abrirArvore(
    c.arvore.estilo,
    c.arvore.fotos || [],
    guest,
    async (slot) => {
      if (ctx.mode !== 'real') { toast('Aqui quem recebe pendura uma foto'); return null; }
      const file = await pickPhoto();
      if (!file) return null;
      let data = await compress(file, 720, .72);
      if (data.length > 480000) data = await compress(file, 520, .6);
      if (!await send('photo', data, slot)) return null;
      guest[slot] = data;
      toast('Foto pendurada na árvore ✨');
      return data;
    },
    async (slot) => {
      if (ctx.mode !== 'real') { toast('Isso é só a prévia'); return false; }
      if (!await send('photo', '', slot)) return false;
      delete guest[slot];
      toast('Foto removida da árvore');
      return true;
    }
  );
}

function player(id) {
  const el = document.createElement('div'); el.className = 'player';
  el.innerHTML = `<iframe src="https://www.youtube.com/embed/${id}?enablejsapi=1&autoplay=1&playsinline=1&loop=1&playlist=${id}" allow="autoplay; encrypted-media" title="música"></iframe>
    <div><small>tocando agora</small><span>a música de vocês</span></div><button aria-label="tocar ou pausar">⏯</button>`;
  let playing = true;
  $('button', el).onclick = () => {
    playing = !playing;
    $('iframe', el).contentWindow.postMessage(JSON.stringify({ event: 'command', func: playing ? 'playVideo' : 'pauseVideo', args: [] }), '*');
  };
  document.body.append(el); disposers.push(() => el.remove());
}

function contador(app, iso) {
  const [y, m, d] = iso.split('-').map(Number), start = new Date(y, m - 1, d);
  const addY = (n) => new Date(y + n, m - 1, d);
  const fmt = (n) => Math.floor(n).toLocaleString('pt-BR');
  $('.data', app).textContent = 'desde ' + start.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  const tick = () => {
    const now = new Date(), ms = Math.max(0, now - start);
    let anos = now.getFullYear() - y; if (addY(anos) > now) anos--; anos = Math.max(0, anos);
    const base = addY(anos), dias = Math.floor(Math.max(0, now - base) / 864e5);
    const big = anos || Math.floor(ms / 864e5);
    $('.num', app).textContent = big;
    $('.unit', app).textContent = anos ? (anos === 1 ? 'ano' : 'anos') : (big === 1 ? 'dia' : 'dias');
    $('.resto', app).textContent = anos ? `e ${dias} ${dias === 1 ? 'dia' : 'dias'}` : '';
    $('.relogio', app).textContent = [now.getHours(), now.getMinutes(), now.getSeconds()].map(x => String(x).padStart(2, '0')).join(' : ');
    $('.sois', app).textContent = fmt(ms / 864e5);
    const syn = 29.530588853 * 864e5, full0 = Date.UTC(2000, 0, 21, 4, 41);
    $('.luas', app).textContent = fmt(Math.max(0, Math.floor((now - full0) / syn) - Math.floor((start - full0) / syn)));
    $('.horas', app).textContent = fmt(ms / 36e5);
    const falta = Math.ceil((addY(anos + 1) - now) / 864e5);
    $('.falta', app).textContent = `faltam ${falta} ${falta === 1 ? 'dia' : 'dias'} para completar ${anos + 1} ${anos ? 'anos' : 'ano'}`;
    $('.dot', app).style.transform = `rotate(${now.getSeconds() * 6}deg)`;
  };
  tick();
  const h = setInterval(tick, 1000); disposers.push(() => clearInterval(h));
}

function raspadinha(item, onDone) {
  const o = document.createElement('div'); o.className = 'overlay';
  o.innerHTML = `<div class="polaroid"><button class="x" aria-label="fechar">✕</button>
    <div class="area"><p>${esc(item.texto)}</p><canvas></canvas><span class="pill">✨ raspe pra revelar</span></div>
    <h3>abra quando ${esc(item.quando)}</h3><button class="link pular">revelar sem raspar</button></div>`;
  document.body.append(o);
  const close = () => o.remove();
  disposers.push(close);
  $('.x', o).onclick = close;
  o.onclick = (e) => { if (e.target === o) close(); };
  const cv = $('canvas', o), g = cv.getContext('2d'), W = cv.width = 600, H = cv.height = 600;
  const paint = () => {
    g.fillStyle = '#b9a7ff'; g.fillRect(0, 0, W, H);
    g.font = '200px serif'; g.textAlign = 'center'; g.fillText('👀', W / 2, H / 2 + 60);
  };
  paint();
  const src = safeImg(item.foto);
  if (src) {
    const img = new Image();
    img.onload = () => { if (touched) return; const k = Math.max(W / img.width, H / img.height);
      g.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k); };
    img.src = src;
  }
  let down = false, touched = false, last = null;
  const done = () => { cv.classList.add('gone'); $('.pular', o).hidden = true; onDone(); };
  const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  const grid = new Set();
  const scratch = (e) => {
    const p = at(e), q = last || p;
    g.globalCompositeOperation = 'destination-out';
    g.lineWidth = 110; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(...q); g.lineTo(p[0] + .1, p[1]); g.stroke();
    const n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 25) + 1;
    for (let s = 0; s <= n; s++) {
      const x = q[0] + (p[0] - q[0]) * s / n, yy = q[1] + (p[1] - q[1]) * s / n;
      for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++)
        if (Math.hypot(i * 60 + 30 - x, j * 60 + 30 - yy) < 60) grid.add(i * 10 + j);
    }
    last = p;
    if (grid.size > 55) done();
  };
  cv.onpointerdown = (e) => { down = touched = true; last = null; cv.setPointerCapture(e.pointerId); $('.pill', o).hidden = true; scratch(e); };
  cv.onpointermove = (e) => down && scratch(e);
  cv.onpointerup = cv.onpointercancel = () => { down = false; };
  $('.pular', o).onclick = () => { $('.pill', o).hidden = true; done(); };
}

async function abrirArvore(estilo, fotos, guest, addPhoto, removePhoto) {
  const o = document.createElement('div'); o.className = 'tree';
  o.dataset.estilo = ARVORES[estilo] ? estilo : 'natal';
  o.innerHTML = `<button class="x" aria-label="fechar">✕</button><p class="loading">montando a árvore...</p>
    <p class="dica">arraste pra girar · toque num quadro</p>`;
  document.body.append(o);
  let dispose = () => {};
  const close = () => { dispose(); o.remove(); };
  disposers.push(close);
  $('.x', o).onclick = close;
  try {
    const { montar } = await import('./arvore.js');
    if (!o.isConnected) return;
    dispose = montar(o, o.dataset.estilo, fotos, guest, addPhoto,removePhoto);
    $('.loading', o).remove();
  } catch (e) { console.error(e); $('.loading', o).textContent = 'seu navegador não conseguiu abrir a árvore 3D :('; }
}
