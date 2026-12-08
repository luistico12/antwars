-- v51: Daily Streak nur nach einer Partie am selben (lokalen) Tag.
-- 1. Spalte für den Tag der letzten Partie
alter table public.profiles add column if not exists played_day date;

-- 2. Spieler darf played_day nicht selbst setzen
create or replace function public.protect_profile() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null or coalesce(current_setting('app.rpc', true),'') = '1' or public.is_admin() then return new; end if;
  new.rubys := old.rubys; new.wins := old.wins; new.games := old.games; new.owned := old.owned;
  new.username := old.username; new.tag := old.tag; new.quests := old.quests; new.stats := old.stats; new.is_admin := old.is_admin; new.id := old.id; new.created_at := old.created_at;
  new.clan_tag := old.clan_tag; new.clan_id := old.clan_id;
  new.plus_until := old.plus_until; new.plus_life := old.plus_life;
  new.streak_n := old.streak_n; new.streak_day := old.streak_day; new.played_day := old.played_day;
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

-- 3. report_stats setzt played_day aus der Zeitzone des Spielers
create or replace function public.report_stats(p jsonb) returns void
language plpgsql security definer set search_path=public as $$
declare me public.profiles; st jsonb; kind text; k text; key text; v numeric; cur numeric; b jsonb; nowk text; pd date;
        keys text[] := array['games','wins','found','allied','terr','score','built','conq','sunk','mins'];
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet'; end if;
  select * into me from public.profiles where id = auth.uid() for update;
  st := me.stats;
  foreach kind in array array['daily','weekly','career'] loop
    nowk := case kind when 'daily' then to_char(now() at time zone 'utc','YYYY-MM-DD')
                      when 'weekly' then to_char(now() at time zone 'utc','IYYY-"W"IW') else 'c' end;
    b := st->kind;
    if b is null or b->>'k' is distinct from nowk then b := jsonb_build_object('k',nowk,'v','{}'::jsonb); end if;
    foreach key in array keys loop
      if p ? key then
        v := greatest(0, least(500, coalesce((p->>key)::numeric,0)));
        cur := coalesce((b->'v'->>key)::numeric,0);
        if key in ('terr','score') then cur := greatest(cur, v); else cur := cur + least(v,50); end if;
        b := jsonb_set(b, array['v',key], to_jsonb(cur));
      end if;
    end loop;
    if coalesce((p->>'games')::int,0) > 0 and coalesce(b->'v'->>'dl','') <> to_char(now() at time zone 'utc','YYYY-MM-DD') then
      b := jsonb_set(b, array['v','dl'], to_jsonb(to_char(now() at time zone 'utc','YYYY-MM-DD')));
      b := jsonb_set(b, array['v','days'], to_jsonb(coalesce((b->'v'->>'days')::numeric,0) + 1));
    end if;
    st := jsonb_set(coalesce(st,'{}'::jsonb), array[kind], b);
  end loop;
  if coalesce((p->>'games')::int,0) > 0 then
    begin
      pd := (now() at time zone coalesce(nullif(btrim(p->>'tz'),''),'UTC'))::date;
    exception when others then
      pd := (now() at time zone 'UTC')::date;
    end;
  end if;
  perform set_config('app.rpc','1',true);
  update public.profiles set stats = st, played_day = coalesce(pd, played_day),
    games = games + least(1, greatest(0, coalesce((p->>'games')::int,0))),
    wins  = wins  + least(1, greatest(0, coalesce((p->>'wins')::int,0)))
  where id = auth.uid();
end $$;

-- 4. Abholen nur, wenn heute eine Partie gespielt wurde
drop function if exists public.claim_streak();
create or replace function public.claim_streak(p_tz text default 'UTC') returns jsonb
language plpgsql security definer set search_path=public as $$
declare me public.profiles; tz date;
        n int; rw int; pdays int;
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
  rw := case ((n-1) % 7) when 0 then 20 when 1 then 30 when 2 then 45 when 3 then 60 when 4 then 80 when 5 then 110 else 200 end;
  pdays := case when (n-1) % 7 = 6 then 3 else 0 end;
  perform set_config('app.rpc','1',true);
  update public.profiles set
    streak_n = n, streak_day = tz, rubys = rubys + rw,
    plus_until = case when pdays > 0 then greatest(coalesce(plus_until, now()), now()) + make_interval(days => pdays) else plus_until end,
    owned = case when pdays > 0 then (select array_agg(distinct x) from unnest(owned || public.plus_item_ids()) x) else owned end
  where id = auth.uid();
  return jsonb_build_object('n', n, 'rubys', rw, 'plus_days', pdays);
end $$;
grant execute on function public.claim_streak(text) to authenticated;

-- 5. News v51
insert into public.news (version, title, body)
select 'v51', 'Daily Streak: erst spielen, dann abholen',
  'Die Daily Streak zählt jetzt nur noch, wenn du an dem Tag wirklich eine Partie gespielt hast: Erst nach einem Spiel lässt sich die Tagesbelohnung abholen, und ohne Partie bleibt die Flamme stehen. Der Bildschirm ist neu gestaltet – große Flamme, Tageszahl, Wochenleiste mit Haken und die sieben Belohnungen. Das Hauptmenü ist neu sortiert: Daily Streak, Shop, Inventar, Erfolge, Freunde, Clan, Ranking.'
where not exists (select 1 from public.news where version = 'v51');
