import { uuid } from './util.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const fail = (error) => { if (error) throw new Error(error.message || error); };

function supabaseDb() {
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { flowType: 'pkce' } });
  const rpc = async (fn, args) => { const { data, error } = await sb.rpc(fn, args); fail(error); return data; };
  const uid = async () => (await sb.auth.getSession()).data.session?.user.id;
  return {
    demo: false,
    async user() { return (await sb.auth.getSession()).data.session?.user ?? null; },
    async signUp(email, password) {
      const { data, error } = await sb.auth.signUp({ email, password,
        options: { emailRedirectTo: location.origin + location.pathname } });
      fail(error); return !!data.session;
    },
    async signIn(email, password) { fail((await sb.auth.signInWithPassword({ email, password })).error); },
    async signOut() { await sb.auth.signOut(); },
    async list() {
      const { data, error } = await sb.from('letters')
        .select('*, responses(kind, slot, body, created_at)')
        .eq('owner', await uid()).order('updated_at', { ascending: false });
      fail(error);
      return data.map(l => ({ ...l, locked: !!l.password_hash }));
    },
    async get(id) { return (await this.list()).find(l => l.id === id) ?? null; },
    async save(id, content, { password, hint, slug }, isNew) {
      const row = { content, hint: hint || null, updated_at: new Date().toISOString() };
      if (slug) row.slug = slug;
      const check = (error) => {
        if (error?.code === '23505') throw new Error('esse link já está em uso, escolha outro');
        fail(error);
      };
      if (isNew) {
        check((await sb.from('letters').insert({ id, ...row })).error);
        if (password) {
          try { await rpc('set_letter_password', { p_id: id, p_password: password }); }
          catch (e) { await sb.from('letters').delete().eq('id', id); throw e; }
        }
      } else {
        check((await sb.from('letters').update(row).eq('id', id)).error);
        if (password !== undefined) await rpc('set_letter_password', { p_id: id, p_password: password });
      }
    },
    async remove(id) {
      const dir = `${await uid()}/${id}`;
      const { data } = await sb.storage.from('fotos').list(dir);
      if (data?.length) fail((await sb.storage.from('fotos').remove(data.map(f => `${dir}/${f.name}`))).error);
      fail((await sb.from('letters').delete().eq('id', id)).error);
    },
    async upload(letterId, dataUrl) {
      const path = `${await uid()}/${letterId}/${uuid()}.jpg`;
      const blob = await (await fetch(dataUrl)).blob();
      fail((await sb.storage.from('fotos').upload(path, blob, { contentType: 'image/jpeg' })).error);
      return sb.storage.from('fotos').getPublicUrl(path).data.publicUrl;
    },
    meta: (slug) => rpc('letter_meta', { p_slug: slug }),
    open: (slug, pw) => rpc('open_letter', { p_slug: slug, p_password: pw }),
    respond: (slug, pw, kind, body, slot = 0) =>
      rpc('respond', { p_slug: slug, p_password: pw, p_kind: kind, p_body: body, p_slot: slot }),
  };
}

function demoDb() {
  const idb = () => new Promise((ok, no) => {
    const r = indexedDB.open('bisbilhetinho', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  const read = async () => { const db = await idb(); return new Promise((ok, no) => {
    const r = db.transaction('kv').objectStore('kv').get('letters');
    r.onsuccess = () => ok(r.result ?? []); r.onerror = () => no(r.error); }); };
  const write = async (v) => { const db = await idb(); return new Promise((ok, no) => {
    const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, 'letters');
    t.oncomplete = () => ok(); t.onerror = () => no(t.error); }); };
  const find = async (slug, pw) => {
    const all = await read(); const l = all.find(x => x.slug === slug);
    if (!l) return { error: 'not_found' };
    if (l.password && l.password !== pw) return { error: 'wrong_password' };
    return { all, l };
  };
  return {
    demo: true,
    async user() { return { email: 'modo demo' }; },
    async signOut() {},
    async list() { return (await read()).map(l => ({ ...l, locked: !!l.password })); },
    async get(id) { return (await this.list()).find(l => l.id === id) ?? null; },
    async save(id, content, { password, hint, slug }, isNew) {
      const all = await read();
      if (slug && all.some(x => x.slug === slug && x.id !== id)) throw new Error('esse link já está em uso, escolha outro');
      let l = all.find(x => x.id === id);
      if (!l) all.unshift(l = { id, slug: id.replace(/-/g, '').slice(0, 24), views: 0, responses: [], password: '' });
      Object.assign(l, { content, hint });
      if (slug) l.slug = slug;
      if (password !== undefined) l.password = password;
      await write(all);
    },
    async remove(id) { await write((await read()).filter(l => l.id !== id)); },
    async upload(_, dataUrl) { return dataUrl; },
    async meta(slug) { const l = (await read()).find(x => x.slug === slug); return l ? { locked: !!l.password, hint: l.hint, tema: l.content.tema } : null; },
    async open(slug, pw) {
      const r = await find(slug, pw); if (r.error) return r;
      r.l.views++; await write(r.all);
      return { content: r.l.content, responses: r.l.responses.filter(x => x.kind !== 'reply') };
    },
    async respond(slug, pw, kind, body, slot = 0) {
      const r = await find(slug, pw); if (r.error) return r;
      if (kind === 'reaction') r.l.responses = r.l.responses.filter(x => x.kind !== 'reaction');
      if (kind === 'photo') {
        r.l.responses = r.l.responses.filter(x => !(x.kind === 'photo' && x.slot === slot));
        if (!body) { await write(r.all); return { ok: true }; }
      }
      r.l.responses.push({ kind, body, slot }); await write(r.all);
      return { ok: true };
    },
  };
}

export const db = SUPABASE_URL && SUPABASE_ANON_KEY ? supabaseDb() : demoDb();
