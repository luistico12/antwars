-- v52: Daily Streak mit steigenden Belohnungen, Meilensteinen und Monats-Schutz.
-- Am 11.12.2026 im Projekt hkrnduhssueuijveffof eingespielt.

-- 1. Tag, an dem der Schutz zuletzt genutzt wurde (Monatsvergleich in der Zeitzone des Spielers)
alter table public.profiles add column if not exists streak_repair_day date;

-- 2. Spieler darf den Schutz-Tag nicht selbst setzen
create or replace function public.protect_profile() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null or coalesce(current_setting('app.rpc', true),'') = '1' or public.is_admin() then return new; end if;
  new.rubys := old.rubys; new.wins := old.wins; new.games := old.games; new.owned := old.owned;
  new.username := old.username; new.tag := old.tag; new.quests := old.quests; new.stats := old.stats; new.is_admin := old.is_admin; new.id := old.id; new.created_at := old.created_at;
  new.clan_tag := old.clan_tag; new.clan_id := old.clan_id;
  new.plus_until := old.plus_until; new.plus_life := old.plus_life;
  new.streak_n := old.streak_n; new.streak_day := old.streak_day; new.played_day := old.played_day;
  new.streak_repair_day := old.streak_repair_day;
  if new.hat is not null and not ('hat:'||new.hat) = any(old.owned) then new.hat := old.hat; end if;
  if new.flag is not null and not ('flag:'||new.flag) = any(old.owned) then new.flag := old.flag; end if;
  if new.crown is not null and not ('crown:'||new.crown) = any(old.owned) then new.crown := old.crown; end if;
  if new.pattern is not null and not ('pattern:'||new.pattern) = any(old.owned) then new.pattern := old.pattern; end if;
  if new.ship is not null and not ('ship:'||new.ship) = any(old.owned) then new.ship := old.ship; end if;
  if new.wship is not null and not ('ship:'||new.wship) = any(old.owned) then new.wship := old.wship; end if;
  if new.tship is not null and not ('ship:'||new.tship) = any(old.owned) then new.tship := old.tship; end if;
  if new.bskin is not null and not ('bskin:'||new.bskin) = any(old.owned) then new.bskin := old.bskin; end if;
  if new.tskin is not null and not ('tskin:'||new.tskin) = any(old.owned) then new.tskin := old.tskin; end if;
  if new.rskin is not null and not ('rskin:'||new.rskin) = any(old.owned) then new.rskin := old.rskin; end if;
  return new;
end $$;

-- 3. Belohnung aus der Tageszahl: 20 + 8 je weiterem Tag, höchstens 250 Rubys.
--    Meilensteine Tag 7/14/30/100 geben deutlich mehr und AntWars +.
--    Dieselben Zahlen stehen in js/backend.js (streakReward) – beide Stellen gemeinsam ändern.
create or replace function public.streak_reward(p_n int) returns jsonb
language sql immutable set search_path=public as $$
  select case p_n
    when 7 then jsonb_build_object('rubys', 400, 'plus_days', 3)
    when 14 then jsonb_build_object('rubys', 800, 'plus_days', 5)
    when 30 then jsonb_build_object('rubys', 2000, 'plus_days', 10)
    when 100 then jsonb_build_object('rubys', 8000, 'plus_days', 30)
    else jsonb_build_object('rubys', least(250, 20 + 8 * (greatest(p_n, 1) - 1)), 'plus_days', 0)
  end
$$;
revoke all on function public.streak_reward(int) from public;

-- 4. Abholen: Row-Lock verhindert doppelte Belohnung in zwei Tabs.
drop function if exists public.claim_streak();
create or replace function public.claim_streak(p_tz text default 'UTC') returns jsonb
language plpgsql security definer set search_path=public as $$
declare me public.profiles; tz date; n int; rw jsonb;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet'; end if;
  begin
    tz := (now() at time zone coalesce(nullif(btrim(p_tz),''),'UTC'))::date;
  exception when others then
    tz := (now() at time zone 'UTC')::date;
  end;
  select * into me from public.profiles where id = auth.uid() for update;
  if me.id is null then raise exception 'Profil fehlt'; end if;
  if me.played_day is distinct from tz then raise exception 'Spiele zuerst eine Partie'; end if;
  if me.streak_day = tz then raise exception 'Für heute schon abgeholt'; end if;
  n := case when me.streak_day = tz - 1 then coalesce(me.streak_n,0) + 1 else 1 end;
  rw := public.streak_reward(n);
  perform set_config('app.rpc','1',true);
  update public.profiles set
    streak_n = n, streak_day = tz,
    rubys = rubys + (rw->>'rubys')::int,
    plus_until = case when (rw->>'plus_days')::int > 0
      then greatest(coalesce(plus_until, now()), now()) + make_interval(days => (rw->>'plus_days')::int)
      else plus_until end,
    owned = case when (rw->>'plus_days')::int > 0
      then (select array_agg(distinct x) from unnest(owned || public.plus_item_ids()) x)
      else owned end
  where id = auth.uid();
  return jsonb_build_object('n', n, 'rubys', (rw->>'rubys')::int,
    'plus_days', (rw->>'plus_days')::int, 'milestone', n in (7,14,30,100));
end $$;
grant execute on function public.claim_streak(text) to authenticated;

-- 5. Streak-Schutz: genau einen verpassten Tag wiederherstellen, einmal pro Monat.
--    Der reparierte Tag zählt zur Serie, gibt aber keine Belohnung.
create or replace function public.repair_streak(p_tz text default 'UTC') returns jsonb
language plpgsql security definer set search_path=public as $$
declare me public.profiles; tz date;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet'; end if;
  begin
    tz := (now() at time zone coalesce(nullif(btrim(p_tz),''),'UTC'))::date;
  exception when others then
    tz := (now() at time zone 'UTC')::date;
  end;
  select * into me from public.profiles where id = auth.uid() for update;
  if me.id is null then raise exception 'Profil fehlt'; end if;
  if me.streak_day is null then raise exception 'Keine Serie zum Wiederherstellen'; end if;
  if me.streak_day <> tz - 2 then raise exception 'Kein einzelner verpasster Tag'; end if;
  if me.streak_repair_day is not null
     and date_trunc('month', me.streak_repair_day) = date_trunc('month', tz::timestamp) then
    raise exception 'Schutz diesen Monat schon genutzt';
  end if;
  perform set_config('app.rpc','1',true);
  update public.profiles set streak_day = tz - 1, streak_repair_day = tz where id = auth.uid();
  return jsonb_build_object('repaired', true, 'n', coalesce(me.streak_n,0));
end $$;
grant execute on function public.repair_streak(text) to authenticated;

-- 6. News v52
insert into public.news (version, title, body)
select 'v52', 'Daily Streak: größere Belohnungen und ein Schutz pro Monat',
  'Die Daily Streak belohnt längere Serien jetzt deutlich mehr: Die Rubys steigen mit jedem Tag, und die Meilensteine Tag 7, 14, 30 und 100 geben große Belohnungen mit AntWars +. Neu ist die Fortschrittsleiste zum nächsten Meilenstein mit den restlichen Tagen. Ein Wochenband zeigt die ganze Woche: vergangene Tage mit Haken, heute hervorgehoben, kommende Tage blass. Einmal pro Monat kannst du einen einzelnen verpassten Tag wiederherstellen – der Knopf steht sichtbar im Streak-Fenster. Beim Abholen zählt die Belohnung sichtbar hoch, ein kurzer Ton spielt, erst danach kommt der nächste Tag. Wer schon abgeholt hat, sieht einen Countdown bis zum nächsten Tag. Alles passt ohne Scrollen aufs Handy, und doppeltes Abholen in zwei Tabs verhindert der Server.'
where not exists (select 1 from public.news where version = 'v52');
