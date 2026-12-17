import { db } from './db.js';
import { $, $$, esc, safeImg, toast, compress, pickPhoto, youtubeId, envelopeSvg, uuid, TEMAS, ARVORES, coresDe, contraste, lerReacao, limparTema } from './util.js';
import { renderCarta, gate, cleanup } from './carta.js';
import { exemplo } from './exemplo.js';

const app = $('#app');
const linkFor = (slug) => `${location.origin}${location.pathname}#/c/${slug}`;
const SUGESTOES = ['estiver com saudade', 'duvidar do quanto eu te amo', 'estiver com raiva de mim', 'não conseguir dormir', 'precisar rir', 'precisar de coragem', 'for um dia qualquer', 'estiver triste'];
const CHUVAS = ['', '💛', '🩵', '❤️', '🩷', '🧡', '💙', '💜', '🖤', '🤍', '❣️', '💋', '🌷', '🌹', '🌻', '🍀', '🌺', '🎂', '🍰', '🧁', '✨', '⭐', '🌟', '🎉', '🎊', '🎆', '🎇', '🎀', '🎄'];
const EMAIL = 'elisaacristo@gmail.com';

addEventListener('pointermove', (e) => {
  $$('.env .pupils').forEach(p => {
    const r = p.closest('svg').getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * .28), d = Math.hypot(dx, dy) || 1;
    p.style.transform = `translate(${dx / d * 9}px, ${dy / d * 8}px)`;
  });
});

async function route() {
  cleanup();
  document.body.className = '';
  limparTema();
  scrollTo(0, 0);
  const [page, arg] = location.hash.replace(/^#\/?/, '').split('/');
  try {
    if (page === 'c' && arg) return await gate(app, arg);
    if (page === 'exemplo') return renderCarta(app, exemplo(), [], { mode: 'exemplo' });
    if (page === 'termos') return legal('termos');
    if (page === 'privacidade') return legal('privacidade');
    if (page === 'entrar' && db.demo) return auth();
    const user = await db.user();
    if (!user) return page === 'entrar' ? auth() : home(false);
    if (page === 'painel' || page === 'entrar') return await dashboard(user);
    if (page === 'nova') return editor(null);
    if (page === 'editar') return editor(await db.get(arg));
    if (page === 'previa') {
      const l = await db.get(arg);
      if (l) return renderCarta(app, l.content, l.responses || [], { mode: 'previa' });
    }
    home(true);
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="center"><h2>Ops, deu ruim</h2><p>${esc(e.message)}</p><a class="btn" href="#/">Voltar</a></div>`;
  }
}
addEventListener('hashchange', route);
route();

function home(logged) {
  app.innerHTML = `
  <div class="home">
    <div class="hero-env">${envelopeSvg}</div>
    <p class="kicker">bilhetinhos pra quem você ama</p>
    <h1>Bisbilhetinho</h1>
    <p class="lead">Escreva uma carta com fotos, música, o tempo de vocês e surpresinhas. Mande o link e deixe a pessoa bisbilhotar.</p>
    <div class="row center-row">
      <a class="btn" href="${logged ? '#/painel' : '#/entrar'}">${logged ? 'Minhas cartinhas' : 'Criar minha cartinha'}</a>
      <a class="btn ghost" href="#/exemplo">Ver um exemplo</a>
    </div>
    <div class="home-links">
      ${!logged || db.demo ? '<a class="link" href="#/entrar">Entrar ou criar conta</a>' : ''}
      <button class="link" data-contato>Fale conosco</button>
      <a class="link" href="#/termos">Termos de Uso</a>
      <a class="link" href="#/privacidade">Privacidade</a>
    </div>
  </div>`;
  $('[data-contato]', app).onclick = contato;
  let toques = 0;
  $('.hero-env', app).onclick = () => {
    if (++toques < 3) return;
    toques = 0;
    folha(`<h2>Achou o segredo 👀</h2><p>Obrigada, marquin, meu amor. 🩵</p>`);
  };
}

async function copiar(texto, msg) {
  try { await navigator.clipboard.writeText(texto); toast(msg); }
  catch { toast('Não consegui copiar. Segure o texto pra selecionar e copiar.'); }
}
function folha(html) {
  const o = document.createElement('div'); o.className = 'overlay folha';
  o.innerHTML = `<div class="card" role="dialog" aria-modal="true">${html}<button class="link" data-fechar>Fechar</button></div>`;
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  const close = () => {
    o.remove();
    removeEventListener('hashchange', close);
    removeEventListener('keydown', onKey);
  };
  o.onclick = (e) => { if (e.target === o || e.target.closest('[data-fechar]')) close(); };
  addEventListener('hashchange', close);
  addEventListener('keydown', onKey);
  document.body.append(o);
  return o;
}
function contato() {
  const o = folha(`<h2>Fale conosco</h2><p>Dúvida, sugestão ou algum problema? Manda pra gente.</p>
    <p class="selecionavel">${EMAIL}</p>
    <a class="btn" href="mailto:${EMAIL}?subject=Bisbilhetinho" target="_blank" rel="noopener">Abrir meu e-mail</a>
    <button class="btn ghost" data-copiar>Copiar e-mail</button>`);
  $('[data-copiar]', o).onclick = () => copiar(EMAIL, 'E-mail copiado!');
}
function legal(tipo) {
  const isTermos = tipo === 'termos';
  const html = isTermos ? `
    <h2>Termos de Uso</h2>
    <p class="hint">Última atualização: dezembro de 2026</p>
    <p>O <b>Bisbilhetinho</b> é um projeto gratuito para criação e compartilhamento de cartas digitais pessoais.</p>
    <h3>1. Responsabilidade pelo conteúdo</h3>
    <p>Você é inteiramente responsável pelos textos, fotos, links e recadinhos enviados na plataforma. É proibido publicar conteúdo ilegal, ofensivo, difamatório, pornográfico, que viole direitos autorais ou a privacidade de terceiros.</p>
    <h3>2. Disponibilidade do serviço</h3>
    <p>Por ser uma ferramenta gratuita, o Bisbilhetinho é oferecido "como está", sem garantia de disponibilidade contínua ou armazenamento permanente. Recomendamos guardar cópias das suas fotos e textos importantes.</p>
    <h3>3. Remoção de conteúdo e contas</h3>
    <p>Podemos remover cartinhas ou suspender contas que violem estes Termos ou mediante denúncia fundamentada enviada para <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>
  ` : `
    <h2>Política de Privacidade</h2>
    <p class="hint">Última atualização: dezembro de 2026</p>
    <p>Esta política explica como o <b>Bisbilhetinho</b> trata seus dados pessoais em conformidade com a LGPD (Lei nº 13.709/2018).</p>
    <h3>1. Quais dados coletamos</h3>
    <p>Coletamos apenas o mínimo necessário para o funcionamento do site: seu e-mail e senha (armazenada em formato criptografado) para autenticação, além dos textos, fotos, reações e recadinhos que você ou quem recebe a carta decidem salvar.</p>
    <h3>2. Onde os dados ficam armazenados</h3>
    <p>O site é hospedado na Vercel e o banco de dados, autenticação e imagens ficam hospedados no Supabase. Não vendemos nem compartilhamos seus dados com terceiros para fins comerciais ou publicitários.</p>
    <h3>3. Cookies e armazenamento local</h3>
    <p>Não utilizamos cookies de rastreamento, anúncios ou analytics de terceiros. Usamos apenas armazenamento local essencial do navegador para manter sua sessão de login ativa.</p>
    <h3>4. Seus direitos e exclusão de dados</h3>
    <p>Você pode editar ou apagar suas cartinhas a qualquer momento pelo painel. Para solicitar acesso, correção ou a exclusão completa da sua conta e de todas as imagens associadas, envie um e-mail para <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>
  `;
  app.innerHTML = `
  <div class="card legal">
    <a class="inicio" href="#/"><- Início</a>
    ${html}
  </div>`;
}
function compartilhar(l) {
  const url = linkFor(l.slug), texto = 'Fiz uma cartinha pra você 💌';
  const o = folha(`<h2>Compartilhar</h2>
    ${db.demo ? '<p class="note">Você está no modo demo, então esse link ainda não abre pra outras pessoas.</p>' : ''}
    ${l.locked ? '<p class="hint">Essa cartinha tem senha. Lembre de contar a senha pra pessoa.</p>' : ''}
    <p class="selecionavel url">${esc(url)}</p>
    <a class="btn" href="https://api.whatsapp.com/send?text=${encodeURIComponent(texto + '\n' + url)}" target="_blank" rel="noopener">WhatsApp</a>
    <a class="btn" data-insta href="https://www.instagram.com/direct/inbox/" target="_blank" rel="noopener">Instagram</a>
    <p class="hint">O Instagram não recebe o link direto: a gente copia e você cola na conversa.</p>
    <button class="btn" data-copiar>Copiar link</button>
    ${navigator.share ? '<button class="btn ghost" data-mais>Mais opções</button>' : ''}`);
  $('[data-copiar]', o).onclick = () => copiar(url, 'Link copiado!');
  $('[data-insta]', o).onclick = () => copiar(url, 'Link copiado, é só colar na conversa');
  const mais = $('[data-mais]', o);
  if (mais) mais.onclick = async () => {
    try { await navigator.share({ text: texto, url }); }
    catch (e) { if (e.name !== 'AbortError') toast('Esse navegador não abriu as opções. Use o Copiar link.'); }
  };
}

function auth() {
  let signup = false;
  const draw = () => {
    app.innerHTML = `
    <div class="card auth">
      <a class="inicio" href="#/"><- Início</a>
      <h2>${signup ? 'Criar conta' : 'Entrar'}</h2>
      ${db.demo ? '<p class="note">Isso é uma prévia. O login começa a funcionar quando o Supabase estiver ligado. Por enquanto, não digite sua senha de verdade.</p><a class="btn" href="#/painel">Continuar no modo demo</a>' : ''}
      <form ${db.demo ? 'hidden' : ''}>
        <label>E-mail<input type="email" name="email" required autocomplete="email"></label>
        <label>Senha<input type="password" name="pw" required minlength="6" autocomplete="${signup ? 'new-password' : 'current-password'}"></label>
        ${signup ? `
          <label class="inline aceite">
            <input type="checkbox" name="aceite" required>
            <span>Li e concordo com os <a href="#/termos" target="_blank" rel="noopener">Termos de Uso</a> e a <a href="#/privacidade" target="_blank" rel="noopener">Política de Privacidade</a>.</span>
          </label>` : ''}
        <p class="err"></p>
        <button class="btn">${signup ? 'Cadastrar' : 'Entrar'}</button>
      </form>
      ${db.demo ? '' : `<button class="link troca">${signup ? 'Já tenho conta' : 'Ainda não tenho conta'}</button>`}
    </div>`;
    if (db.demo) return;
    $('.troca', app).onclick = () => { signup = !signup; draw(); };
    $('form', app).onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target; f.querySelector('button').disabled = true;
      try {
        if (signup && !await db.signUp(f.email.value, f.pw.value)) {
          $('.err', f).textContent = 'Quase lá! Confirme pelo link que mandamos no seu e-mail.'; return;
        }
        if (!signup) await db.signIn(f.email.value, f.pw.value);
        location.hash = '#/painel'; route();
      } catch (err) { $('.err', f).textContent = err.message; f.querySelector('button').disabled = false; }
    };
  };
  draw();
}

async function dashboard(user) {
  const list = await db.list();
  app.innerHTML = `
  <div class="dash">
    <a class="inicio" href="#/"><- Início</a>
    <header><div><p class="kicker">${esc(user.email)}</p><h2>Minhas cartinhas</h2></div>
      <a class="btn" href="#/nova">+ Nova</a></header>
    ${db.demo ? '<p class="note">Modo demo: as cartas ficam só neste navegador e o link só abre aqui. Ligue o Supabase pra mandar de verdade (passo a passo no README).</p>' : ''}
    ${list.length ? '<ul class="letters"></ul>' : `<div class="empty">${envelopeSvg}<p>Nenhuma cartinha ainda.<br>Pra quem vai ser a primeira?</p></div>`}
    ${db.demo ? '' : '<button class="link out">Sair da conta</button>'}
  </div>`;
  const ul = $('.letters', app);
  for (const l of list) {
    const c = l.content, rs = l.responses || [];
    const reaction = rs.find(r => r.kind === 'reaction'), replies = rs.filter(r => r.kind === 'reply');
    const li = document.createElement('li');
    li.innerHTML = `
      <div class="thumb">${safeImg(c.capa) ? `<img src="${esc(c.capa)}" alt="Capa da cartinha ${esc(c.titulo)}">` : '💌'}</div>
      <div class="info">
        <small>para ${esc(c.para)}</small><h3>${esc(c.titulo)}</h3>
        <p class="stats">👀 ${l.views} ${l.views == 1 ? 'abertura' : 'aberturas'} ${l.locked ? ' · 🔒 com senha' : ''} ${lerReacao(reaction?.body) ? ' · ' + esc(lerReacao(reaction.body).join(' ')) : ''}</p>
        ${replies.length ? `<details><summary>💬 ${replies.length} recadinho${replies.length > 1 ? 's' : ''}</summary>${replies.map(r => `<blockquote>${esc(r.body)}</blockquote>`).join('')}</details>` : ''}
        <div class="acts">
          <a href="#/c/${esc(l.slug)}">Abrir como quem recebe</a><a href="#/previa/${esc(l.id)}">Ver</a>
          <a href="#/editar/${esc(l.id)}">Editar</a><button data-a="share">Compartilhar</button><button data-a="del">Apagar</button>
        </div>
      </div>`;
    $('[data-a=share]', li).onclick = () => compartilhar(l);
    $('[data-a=del]', li).onclick = async (e) => {
      const b = e.currentTarget;
      if (!b.dataset.sure) {
        b.dataset.sure = 1; b.textContent = 'Toque de novo pra apagar';
        setTimeout(() => { delete b.dataset.sure; b.textContent = 'Apagar'; }, 4000);
        return;
      }
      try { await db.remove(l.id); toast('Cartinha apagada'); route(); } catch (e) { toast(e.message); }
    };
    ul.append(li);
  }
  const out = $('.out', app);
  if (out) out.onclick = async () => { await db.signOut(); location.hash = '#/'; route(); };
}

function editor(letter) {
  const isNew = !letter, id = letter?.id ?? uuid();
  const c = structuredClone(letter?.content ?? {});
  c.contador ??= { on: false, data: '', frase: '' };
  c.arvore ??= { on: false, estilo: 'natal', titulo: 'Nossa árvore de Natal', fotos: [] };
  c.arvore.estilo ??= 'natal';
  c.tema ??= { id: 'bisbilhote' };
  c.abra ??= [];
  app.innerHTML = `
  <form class="editor">
    <header><a class="inicio" href="#/painel"><- Voltar</a><h2>${isNew ? 'Nova cartinha' : 'Editar cartinha'}</h2></header>
    <fieldset><legend>1. A carta</legend>
      <label>De<input name="de" required maxlength="80" value="${esc(c.de)}" placeholder="seu nome"></label>
      <label>Para<input name="para" required maxlength="80" value="${esc(c.para)}" placeholder="nome de quem recebe"></label>
      <label>Título<input name="titulo" required maxlength="120" value="${esc(c.titulo)}" placeholder="pra pessoa mais especial"></label>
      <label>Foto de capa<span class="photo" data-k="capa"></span></label>
      <label>Sua mensagem<textarea name="texto" required rows="8" maxlength="20000" placeholder="oi, eu queria te dizer que...">${esc(c.texto)}</textarea></label>
      <label>Chuvinha de emoji<select name="chuva">${CHUVAS.map(e => `<option value="${e}" ${e === (c.chuva || '') ? 'selected' : ''}>${e || 'nenhuma'}</option>`).join('')}</select></label>
    </fieldset>
    <fieldset><legend>2. Música</legend>
      <label>Link do YouTube (opcional)<input name="musica" value="${esc(c.musica)}" placeholder="https://youtube.com/watch?v=..."></label>
    </fieldset>
    <fieldset><legend><input type="checkbox" name="contadorOn" ${c.contador.on ? 'checked' : ''}> 3. O tempo de vocês</legend>
      <div class="sec" data-s="contador">
      <label>Desde quando<input type="date" name="data" value="${esc(c.contador.data)}"></label>
      <label>Frase<input name="frase" maxlength="160" value="${esc(c.contador.frase)}" placeholder="desde que você entrou na minha vida"></label></div>
    </fieldset>
    <fieldset><legend><input type="checkbox" name="arvoreOn" ${c.arvore.on ? 'checked' : ''}> 4. Árvore de memórias</legend>
      <div class="sec" data-s="arvore">
      <label>Que árvore?<select name="estilo">${Object.entries(ARVORES).map(([k, a]) => `<option value="${k}" ${k === c.arvore.estilo ? 'selected' : ''}>${a.nome}</option>`).join('')}</select></label>
      <label>Título<input name="arvoreTitulo" maxlength="100" value="${esc(c.arvore.titulo)}"></label>
      <p class="hint">Até 4 fotos suas. Outros 4 quadros ficam em branco pra quem recebe pendurar as fotos dessa pessoa.</p>
      <div class="list" data-l="fotos"></div><button type="button" class="btn ghost sm" data-add="fotos">+ foto</button></div>
    </fieldset>
    <fieldset><legend>5. Abra quando...</legend>
      <p class="hint">Envelopes com raspadinha: a pessoa raspa a foto e aparece a mensagem.</p>
      <div class="list" data-l="abra"></div><button type="button" class="btn ghost sm" data-add="abra">+ envelope</button>
    </fieldset>
    <fieldset><legend>6. Tema</legend>
      <div class="temas">${[...Object.entries(TEMAS), ['personalizado', { nome: 'Personalizado', desc: 'suas cores' }]].map(([k, t]) => `
        <label class="tema"><input type="radio" name="tema" value="${k}" ${k === c.tema.id ? 'checked' : ''}>
          <span class="amostra" style="${t.fundo ? `background:${t.fundo}` : 'background:conic-gradient(#ff6b5e,#ffd86b,#8fd18a,#7cb8ff,#b9a7ff,#ff6b5e)'}"><i style="background:${t.destaque || '#fff'}"></i></span>
          <b>${t.nome}</b><small>${t.desc}</small></label>`).join('')}</div>
      <div class="cores">${['fundo', 'texto', 'destaque'].map(k => `<label>${k[0].toUpperCase() + k.slice(1)}<input type="color" name="cor_${k}" value="${esc(coresDe(c.tema)[k])}"></label>`).join('')}</div>
      <div class="amostra-carta"><b>Pré-visualização</b><span>Assim ficam o fundo e o texto da sua cartinha.</span><i></i></div>
      <p class="hint aviso" hidden>O texto está difícil de ler nesse fundo. Tente uma cor mais clara ou mais escura.</p>
    </fieldset>
    <fieldset><legend>7. Senha (opcional)</legend>
      ${letter?.locked ? `<p class="hint">Esta carta já tem senha. Deixe em branco pra manter.</p><label class="inline"><input type="checkbox" name="semSenha"> remover a senha</label>` : ''}
      <label>Senha<input name="senha" maxlength="60" autocomplete="off"></label>
      <label>Dica<input name="dica" maxlength="200" value="${esc(letter?.hint)}" placeholder="o nome do nosso cachorro"></label>
    </fieldset>
    <fieldset><legend>8. Link personalizado (opcional)</legend>
      <label>O final do link<span class="slug"><span>#/c/</span><input name="slug" maxlength="60" autocapitalize="none" autocomplete="off" spellcheck="false" value="${esc(letter?.slug)}" placeholder="pra-minha-mae"></span></label>
      <p class="hint">${isNew ? 'Se deixar em branco, a gente cria um link automático.' : 'Se você mudar, o link antigo para de funcionar.'} Um link fácil também é fácil de adivinhar, então vale colocar uma senha.</p>
    </fieldset>
    <p class="err"></p>
    <button class="btn big">Salvar cartinha</button>
  </form>`;
  const f = $('form', app);
  const photoField = (el, obj, key, onClear) => {
    const draw = () => {
      el.innerHTML = safeImg(obj[key])
        ? `<img src="${esc(obj[key])}" alt="Pré-visualização da foto"><button type="button" data-x>tirar foto</button>`
        : `<button type="button" data-p>escolher foto</button>`;
      const p = $('[data-p]', el), x = $('[data-x]', el);
      if (p) p.onclick = async () => {
        const file = await pickPhoto();
        if (!file) return;
        try { obj[key] = await compress(file); draw(); } catch { toast('Não consegui ler essa imagem, tente JPG ou PNG'); }
      };
      if (x) x.onclick = () => {
        if (onClear) return onClear();
        obj[key] = ''; draw();
      };
    };
    draw();
  };
  photoField($('[data-k=capa]', f), c, 'capa');
  const drawLists = () => {
    for (const kind of ['fotos', 'abra']) {
      const arr = kind === 'fotos' ? c.arvore.fotos : c.abra, box = $(`[data-l=${kind}]`, f);
      box.innerHTML = '';
      arr.forEach((it, i) => {
        const d = document.createElement('div'); d.className = 'item';
        d.innerHTML = `<span class="photo"></span>` + (kind === 'fotos'
          ? `<input data-f="legenda" maxlength="80" placeholder="legenda" value="${esc(it.legenda)}">`
          : `<input data-f="quando" maxlength="100" list="sug" placeholder="abra quando..." value="${esc(it.quando)}"><textarea data-f="texto" rows="3" maxlength="1500" placeholder="a mensagem escondida">${esc(it.texto)}</textarea>`)
          + `<button type="button" class="link">remover</button>`;
        const remove = () => { arr.splice(i, 1); drawLists(); };
        photoField($('.photo', d), it, kind === 'fotos' ? 'src' : 'foto', kind === 'fotos' ? remove : null);
        $$('[data-f]', d).forEach(inp => inp.oninput = () => it[inp.dataset.f] = inp.value);
        $('.link', d).onclick = remove;
        box.append(d);
      });
      $(`[data-add=${kind}]`, f).hidden = arr.length >= (kind === 'fotos' ? 4 : 12);
    }
  };
  f.insertAdjacentHTML('beforeend', `<datalist id="sug">${SUGESTOES.map(s => `<option value="${s}">`).join('')}</datalist>`);
  $('[data-add=fotos]', f).onclick = () => { c.arvore.fotos.push({ src: '', legenda: '' }); drawLists(); };
  $('[data-add=abra]', f).onclick = () => { c.abra.push({ quando: SUGESTOES[c.abra.length] || '', foto: '', texto: '' }); drawLists(); };
  drawLists();
  const sync = () => {
    $('[data-s=contador]', f).hidden = !f.contadorOn.checked;
    $('[data-s=arvore]', f).hidden = !f.arvoreOn.checked;
  };
  f.addEventListener('change', sync); sync();
  const temaAtual = () => f.tema.value === 'personalizado'
    ? { id: 'personalizado', fundo: f.cor_fundo.value, texto: f.cor_texto.value, destaque: f.cor_destaque.value }
    : { id: f.tema.value };
  const syncTema = () => {
    const t = temaAtual(), k = coresDe(t), box = $('.amostra-carta', f);
    $('.cores', f).hidden = t.id !== 'personalizado';
    box.style.background = k.fundo; box.style.color = k.texto; $('i', box).style.background = k.destaque;
    $('.aviso', f).hidden = contraste(k.fundo, k.texto) >= 4.5;
  };
  f.addEventListener('input', syncTema); f.addEventListener('change', syncTema); syncTema();
  f.estilo.onchange = () => {
    const t = f.arvoreTitulo;
    if (!t.value.trim() || Object.values(ARVORES).some(a => a.titulo === t.value)) t.value = ARVORES[f.estilo.value].titulo;
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const err = $('.err', f), btn = $('.big', f); err.textContent = '';
    if (f.musica.value && !youtubeId(f.musica.value)) return err.textContent = 'Esse link de música não parece ser do YouTube.';
    if (f.contadorOn.checked && !f.data.value) return err.textContent = 'Escolha a data do contador (ou desmarque a seção).';
    if (c.abra.some(a => !a.quando?.trim() || !a.texto?.trim())) return err.textContent = 'Todo envelope precisa de um "abra quando" e de uma mensagem.';
    const slug = f.slug.value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s_]+/g, '-');
    if (slug && !/^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/.test(slug)) return err.textContent = 'O link precisa ter pelo menos 3 caracteres: letras, números e hífen (sem começar ou terminar com hífen).';
    btn.disabled = true; btn.textContent = 'Salvando...';
    try {
      c.tema = temaAtual();
      Object.assign(c, { de: f.de.value.trim(), para: f.para.value.trim(), titulo: f.titulo.value.trim(), texto: f.texto.value, chuva: f.chuva.value, musica: f.musica.value.trim() });
      c.contador = { on: f.contadorOn.checked, data: f.data.value, frase: f.frase.value.trim() };
      c.arvore.on = f.arvoreOn.checked; c.arvore.estilo = f.estilo.value; c.arvore.titulo = f.arvoreTitulo.value.trim();
      c.arvore.fotos = c.arvore.fotos.filter(x => x.src);
      const up = async (obj, k) => { if (obj[k]?.startsWith('data:')) obj[k] = await db.upload(id, obj[k]); };
      await up(c, 'capa');
      for (const x of c.arvore.fotos) await up(x, 'src');
      for (const x of c.abra) await up(x, 'foto');
      const password = f.semSenha?.checked ? '' : (f.senha.value || (isNew ? '' : undefined));
      await db.save(id, c, { password, hint: f.dica.value.trim(), slug }, isNew);
      toast('Cartinha salva!'); location.hash = '#/painel';
    } catch (ex) { err.textContent = 'Não deu pra salvar: ' + ex.message; btn.disabled = false; btn.textContent = 'Salvar cartinha'; }
  };
}
