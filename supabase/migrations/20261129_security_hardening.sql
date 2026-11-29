-- ============================================================================
-- Sicherheits-Härtung 2026-11-29  (NICHT automatisch eingespielt)
-- Im Supabase SQL-Editor ausführen, NACHDEM der neue Client (v29) online ist
-- (der Client versteht die neue Rückgabe von redeem_code, siehe Abschnitt 7).
-- Idempotent: darf mehrfach laufen. Basis: Live-Datenbank vom 2026-11-29 (per Advisor/Abfragen geprüft).
-- ============================================================================

-- 1) KRITISCH: Ranglisten-Views nur lesbar --------------------------------------------------
-- leaderboard_players ist ein einfacher View (security_invoker=false, Besitzer postgres) und damit
-- automatisch beschreibbar (INSERT/UPDATE/DELETE). anon UND authenticated haben dort Schreibrechte.
-- Über den View würden Schreibzugriffe mit Besitzer-Rechten laufen, also an RLS vorbei (und für anon
-- auch am Trigger protect_profile, weil auth.uid() dort null ist). Schreibrechte entziehen:
revoke insert, update, delete, truncate, references, trigger
  on public.leaderboard_players, public.leaderboard_clans, public.player_of_day from anon, authenticated;
grant select on public.leaderboard_players, public.leaderboard_clans, public.player_of_day to anon, authenticated;

-- 2) Tabellenrechte nach dem Minimalprinzip -------------------------------------------------
-- Supabase vergibt standardmäßig ALLE Rechte an anon/authenticated; RLS hält das nur zusammen.
-- anon braucht nirgends Schreibrechte (lesen: nur news + die drei Views). authenticated braucht kein
-- TRUNCATE/REFERENCES/TRIGGER.
revoke insert, update, delete, truncate, references, trigger on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;
alter default privileges in schema public revoke insert, update, delete, truncate, references, trigger on tables from anon;
alter default privileges in schema public revoke truncate, references, trigger on tables from authenticated;

-- 3) Funktionen: nur eingeloggt, Hilfs-/Trigger-Funktionen gar nicht über die API --------------
revoke all on function public.buy_plus(), public.set_username(text) from public, anon;
grant execute on function public.buy_plus(), public.set_username(text) to authenticated;
revoke all on function public.new_tag(text), public.handle_new_user(), public.protect_profile() from public, anon, authenticated;
-- (is_admin() bleibt ausführbar: die RLS-Policies rufen sie auf; für anon liefert sie nur false.)
alter function public.plus_item_ids() set search_path = public;

-- 4) Eingaben auf Datenbankebene begrenzen ----------------------------------------------------
do $$ begin
  alter table public.lobbies add constraint lobbies_name_len check (char_length(name) <= 40) not valid;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.lobbies add constraint lobbies_host_name_len check (char_length(host_name) <= 40) not valid;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.lobbies add constraint lobbies_diff_chk check (diff in ('easy','normal','hard')) not valid;
exception when duplicate_object then null; end $$;
-- Spitze Klammern in Spielernamen nie zulassen (Schutz gegen HTML-Einschleusung, falls ein Client vergisst zu escapen)
do $$ begin
  alter table public.profiles add constraint profiles_username_nohtml check (username !~ '[<>]') not valid;
exception when duplicate_object then null; end $$;
-- Namen aus OAuth/Registrierung und set_username entfernen < und > automatisch (sonst würde die Registrierung scheitern)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path=public as $$
declare nm text;
begin
  nm := left(trim(regexp_replace(regexp_replace(coalesce(nullif(trim(new.raw_user_meta_data->>'username'),''), nullif(trim(new.raw_user_meta_data->>'full_name'),''), 'Spieler'), '[<>]', '', 'g'), '[#\s]+', ' ', 'g')),20);
  if char_length(nm) < 2 then nm := 'Spieler'; end if;
  insert into public.profiles(id, username, tag) values (new.id, nm, public.new_tag(nm))
  on conflict do nothing;
  return new;
end $$;
create or replace function public.set_username(n text) returns text
language plpgsql security definer set search_path=public as $$
declare nm text; me public.profiles; tg text;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet'; end if;
  nm := left(trim(regexp_replace(regexp_replace(coalesce(n,''), '[<>]', '', 'g'), '[#\s]+', ' ', 'g')),20);
  if char_length(nm) < 2 then raise exception 'Name zu kurz'; end if;
  select * into me from public.profiles where id = auth.uid() for update;
  perform set_config('app.rpc','1',true);
  if lower(me.username) = lower(nm) then
    update public.profiles set username = nm where id = auth.uid();
    return me.tag;
  end if;
  tg := public.new_tag(nm);
  update public.profiles set username = nm, tag = tg where id = auth.uid();
  return tg;
end $$;
revoke all on function public.handle_new_user(), public.set_username(text) from public, anon;
revoke all on function public.handle_new_user() from authenticated;
grant execute on function public.set_username(text) to authenticated;

-- 5) Ratenbegrenzung pro Konto (Spam/Missbrauch) ------------------------------------------------
-- Zählt erfolgreiche Aktionen je Konto. Gegen massenhaft neu angelegte anonyme Konten hilft das nicht:
-- dafür Supabase Auth → Rate Limits und CAPTCHA (Turnstile) im Dashboard einstellen.
create table if not exists public.rate_hits(
  uid uuid not null, k text not null, at timestamptz not null default now());
create index if not exists rate_hits_idx on public.rate_hits(uid, k, at desc);
alter table public.rate_hits enable row level security;           -- keine Policies: nur die Funktion unten greift zu
revoke all on public.rate_hits from anon, authenticated;

create or replace function public.rate_check(kind text, max_n int, win interval) returns void
language plpgsql security definer set search_path=public as $$
declare n int; u uuid := auth.uid();
begin
  if u is null then return; end if;                                 -- Dashboard/SQL-Editor
  if random() < 0.02 then delete from public.rate_hits where at < now() - interval '1 day'; end if;
  select count(*) into n from public.rate_hits where uid = u and k = kind and at > now() - win;
  if n >= max_n then raise exception 'Zu viele Anfragen – bitte kurz warten'; end if;
  insert into public.rate_hits(uid, k) values (u, kind);
end $$;
revoke all on function public.rate_check(text,int,interval) from public, anon, authenticated;

create or replace function public.rl_forum_thread() returns trigger language plpgsql security definer set search_path=public as $$
begin perform public.rate_check('forum_thread', 5, interval '1 hour'); return new; end $$;
create or replace function public.rl_forum_post() returns trigger language plpgsql security definer set search_path=public as $$
begin perform public.rate_check('forum_post', 20, interval '10 minutes'); return new; end $$;
create or replace function public.rl_clan_msg() returns trigger language plpgsql security definer set search_path=public as $$
begin perform public.rate_check('clan_msg', 20, interval '1 minute'); return new; end $$;
create or replace function public.rl_friend() returns trigger language plpgsql security definer set search_path=public as $$
begin perform public.rate_check('friend', 20, interval '1 hour'); return new; end $$;
create or replace function public.rl_clan_invite() returns trigger language plpgsql security definer set search_path=public as $$
begin perform public.rate_check('clan_invite', 20, interval '1 hour'); return new; end $$;
create or replace function public.rl_clan_create() returns trigger language plpgsql security definer set search_path=public as $$
begin perform public.rate_check('clan_create', 3, interval '1 day'); return new; end $$;
create or replace function public.rl_lobby() returns trigger language plpgsql security definer set search_path=public as $$
begin perform public.rate_check('lobby', 10, interval '1 hour'); return new; end $$;
revoke all on function public.rl_forum_thread(), public.rl_forum_post(), public.rl_clan_msg(), public.rl_friend(),
  public.rl_clan_invite(), public.rl_clan_create(), public.rl_lobby() from public, anon, authenticated;

drop trigger if exists rl_forum_thread on public.forum_threads;
create trigger rl_forum_thread before insert on public.forum_threads for each row execute function public.rl_forum_thread();
drop trigger if exists rl_forum_post on public.forum_posts;
create trigger rl_forum_post before insert on public.forum_posts for each row execute function public.rl_forum_post();
drop trigger if exists rl_clan_msg on public.clan_messages;
create trigger rl_clan_msg before insert on public.clan_messages for each row execute function public.rl_clan_msg();
drop trigger if exists rl_friend on public.friendships;
create trigger rl_friend before insert on public.friendships for each row execute function public.rl_friend();
drop trigger if exists rl_clan_invite on public.clan_invites;
create trigger rl_clan_invite before insert on public.clan_invites for each row execute function public.rl_clan_invite();
drop trigger if exists rl_clan_create on public.clans;
create trigger rl_clan_create before insert on public.clans for each row execute function public.rl_clan_create();
drop trigger if exists rl_lobby on public.lobbies;
create trigger rl_lobby before insert on public.lobbies for each row execute function public.rl_lobby();

-- 6) (reserviert)

-- 7) Einlöse-Codes: Brute-Force bremsen ----------------------------------------------------------
-- Basis ist die LIVE-Definition (sie nutzt plus_item_ids(); schema.sql im Repo war älter).
-- Fehlversuche werden gezählt und als Rückgabewert 'err:…' gemeldet (ein raise exception würde den
-- Zähler wieder zurückrollen). Nach 5 Fehlversuchen in 10 Minuten: Sperre. Der Client (v29) wirft bei 'err:…' einen Fehler.
create table if not exists public.redeem_fail(uid uuid not null, at timestamptz not null default now());
create index if not exists redeem_fail_idx on public.redeem_fail(uid, at desc);
alter table public.redeem_fail enable row level security;          -- keine Policies
revoke all on public.redeem_fail from anon, authenticated;

create or replace function public.redeem_code(c text) returns text
language plpgsql security definer set search_path=public as $$
declare rc public.redeem_codes; msg text;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet'; end if;
  if random() < 0.05 then delete from public.redeem_fail where at < now() - interval '1 day'; end if;
  if (select count(*) from public.redeem_fail where uid = auth.uid() and at > now() - interval '10 minutes') >= 5 then
    raise exception 'Zu viele Fehlversuche – bitte in ein paar Minuten erneut versuchen';
  end if;
  select * into rc from public.redeem_codes where lower(code) = lower(trim(c)) for update;
  msg := case
    when rc.code is null or not rc.active then 'Code ungültig'
    when exists(select 1 from public.redeem_log where code = rc.code and user_id = auth.uid()) then 'Code schon eingelöst'
    when rc.uses >= rc.max_uses then 'Code ist aufgebraucht'
    else null end;
  if msg is not null then
    insert into public.redeem_fail(uid) values (auth.uid());
    return 'err:' || msg;
  end if;
  perform set_config('app.rpc','1',true);
  if rc.kind = 'rubys' then
    update public.profiles set rubys = rubys + greatest(0, rc.amount) where id = auth.uid();
  elsif rc.kind = 'plus' then
    if rc.days is null then
      update public.profiles set plus_life = true,
        owned = (select array_agg(distinct x) from unnest(owned || public.plus_item_ids()) x) where id = auth.uid();
    else
      update public.profiles set plus_until = greatest(coalesce(plus_until, now()), now()) + make_interval(days => greatest(1, rc.days)),
        owned = (select array_agg(distinct x) from unnest(owned || public.plus_item_ids()) x) where id = auth.uid();
    end if;
  elsif rc.kind = 'item' then
    if rc.item is null or not exists(select 1 from public.shop_items where id = rc.item) then raise exception 'Artikel unbekannt'; end if;
    update public.profiles set owned = case when rc.item = any(owned) then owned else owned || rc.item end where id = auth.uid();
  end if;
  insert into public.redeem_log(code,user_id) values(rc.code, auth.uid());
  update public.redeem_codes set uses = uses + 1 where code = rc.code;
  return rc.kind;
end $$;
revoke all on function public.redeem_code(text) from public, anon;
grant execute on function public.redeem_code(text) to authenticated;

-- Danach im Dashboard (nicht per SQL möglich): Authentication → Passwörter → „Leaked password protection“ einschalten,
-- Authentication → Rate Limits prüfen, CAPTCHA (Turnstile) aktivieren. Dann Advisor erneut laufen lassen.
