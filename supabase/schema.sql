-- Bisbilhetinho: cole este arquivo inteiro no SQL Editor do Supabase e clique em Run.
-- Pode rodar de novo sem problema.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.letters (
  id            uuid primary key default gen_random_uuid(),
  owner         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  slug          text unique not null default encode(extensions.gen_random_bytes(12), 'hex'),
  content       jsonb not null default '{}'::jsonb check (octet_length(content::text) < 300000),
  password_hash text,
  hint          text check (char_length(hint) <= 200),
  views         int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- link personalizado: só letras minúsculas, números e hífen
alter table public.letters drop constraint if exists letters_slug_format;
alter table public.letters add constraint letters_slug_format check (slug ~ '^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$');

-- respostas de quem recebe: reação, recadinho ou foto na árvore
create table if not exists public.responses (
  id         uuid primary key default gen_random_uuid(),
  letter_id  uuid not null references public.letters(id) on delete cascade,
  kind       text not null check (kind in ('reaction','reply','photo')),
  slot       int  not null default 0 check (slot between 0 and 3),
  body       text not null,
  created_at timestamptz not null default now()
);
create unique index if not exists responses_photo_slot on public.responses (letter_id, slot) where kind = 'photo';
create unique index if not exists responses_one_reaction on public.responses (letter_id) where kind = 'reaction';

alter table public.letters   enable row level security;
alter table public.responses enable row level security;

drop policy if exists "dona le" on public.letters;
drop policy if exists "dona cria" on public.letters;
drop policy if exists "dona edita" on public.letters;
drop policy if exists "dona apaga" on public.letters;
create policy "dona le"    on public.letters for select to authenticated using (owner = auth.uid());
create policy "dona cria"  on public.letters for insert to authenticated with check (owner = auth.uid());
create policy "dona edita" on public.letters for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy "dona apaga" on public.letters for delete to authenticated using (owner = auth.uid());

drop policy if exists "dona le respostas" on public.responses;
create policy "dona le respostas" on public.responses for select to authenticated
  using (exists (select 1 from public.letters l where l.id = letter_id and l.owner = auth.uid()));

revoke all on public.letters, public.responses from anon;
grant select, insert, update, delete on public.letters to authenticated;
grant select on public.responses to authenticated;

-- define ou remove a senha (guardada com bcrypt, nunca em texto puro)
create or replace function public.set_letter_password(p_id uuid, p_password text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  update letters
     set password_hash = case when coalesce(p_password,'') = '' then null
                              else crypt(p_password, gen_salt('bf', 10)) end
   where id = p_id and owner = auth.uid();
  if not found then raise exception 'carta não encontrada'; end if;
end $$;

-- o que dá pra saber antes de digitar a senha: só se existe, se tem senha e a dica
create or replace function public.letter_meta(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('locked', password_hash is not null, 'hint', hint, 'tema', content->'tema')
    from letters where slug = p_slug;
$$;

create or replace function public.open_letter(p_slug text, p_password text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare l letters;
begin
  select * into l from letters where slug = p_slug;
  if not found then return jsonb_build_object('error','not_found'); end if;
  if l.password_hash is not null and l.password_hash <> crypt(coalesce(p_password,''), l.password_hash) then
    return jsonb_build_object('error','wrong_password');
  end if;
  if auth.uid() is distinct from l.owner then
    update letters set views = views + 1 where id = l.id;
  end if;
  return jsonb_build_object(
    'content', l.content,
    'responses', coalesce((select jsonb_agg(jsonb_build_object('kind',kind,'slot',slot,'body',body) order by created_at)
                             from responses where letter_id = l.id and kind <> 'reply'), '[]'::jsonb));
end $$;

create or replace function public.respond(p_slug text, p_password text, p_kind text, p_body text, p_slot int default 0)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare l letters;
begin
  select * into l from letters where slug = p_slug for update;
  if not found then return jsonb_build_object('error','not_found'); end if;
  if l.password_hash is not null and l.password_hash <> crypt(coalesce(p_password,''), l.password_hash) then
    return jsonb_build_object('error','wrong_password');
  end if;
  if p_kind = 'reaction' then
    if coalesce(p_body not in ('amei','chorei','abraco') and p_body !~ '^custom:[^|]{1,16}\|.{1,40}$', true) then return jsonb_build_object('error','invalid'); end if;
    insert into responses (letter_id, kind, body) values (l.id, 'reaction', p_body)
      on conflict (letter_id) where kind = 'reaction' do update set body = excluded.body, created_at = now();
  elsif p_kind = 'reply' then
    if char_length(btrim(coalesce(p_body,''))) not between 1 and 1000 then return jsonb_build_object('error','invalid'); end if;
    if (select count(*) from responses where letter_id = l.id and kind = 'reply') >= 50 then
      return jsonb_build_object('error','limit');
    end if;
    insert into responses (letter_id, kind, body) values (l.id, 'reply', btrim(p_body));
  elsif p_kind = 'photo' then
    if p_slot not between 0 and 3 then
      return jsonb_build_object('error','invalid');
    end if;
    if coalesce(p_body, '') = '' then
      delete from responses where letter_id = l.id and kind = 'photo' and slot = p_slot;
    else
      if p_body !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' or length(p_body) > 500000 then
        return jsonb_build_object('error','invalid');
      end if;
      insert into responses (letter_id, kind, slot, body) values (l.id, 'photo', p_slot, p_body)
        on conflict (letter_id, slot) where kind = 'photo' do update set body = excluded.body, created_at = now();
    end if;
  else
    return jsonb_build_object('error','invalid');
  end if;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.set_letter_password(uuid, text) from public, anon;
grant execute on function public.set_letter_password(uuid, text) to authenticated;
grant execute on function public.letter_meta(text) to anon, authenticated;
grant execute on function public.open_letter(text, text) to anon, authenticated;
grant execute on function public.respond(text, text, text, text, int) to anon, authenticated;

-- fotos das cartas: cada usuário só escreve e apaga dentro da própria pasta
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "fotos ver as minhas" on storage.objects;
drop policy if exists "fotos subir" on storage.objects;
drop policy if exists "fotos apagar" on storage.objects;
create policy "fotos ver as minhas" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "fotos subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "fotos apagar" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
