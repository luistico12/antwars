-- v49: Daily Streak pro lokalem Kalendertag, altes Quest-/Spiel-Streak entfernt.

-- 1. Daily Streak: Server rechnet den Tag aus der Zeitzone des Spielers.
--    Rückgabe: {n, rubys, plus_days}. Tag 1–7: 20/30/45/60/80/110/200 Rubys,
--    jeder siebte Tag zusätzlich 3 Tage AntWars +.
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

-- 2. report_stats ohne das alte Spiel-Streak (stats.streak); Quests zählen weiter.
create or replace function public.report_stats(p jsonb) returns void
language plpgsql security definer set search_path=public as $$
declare me public.profiles; st jsonb; kind text; k text; key text; v numeric; cur numeric; b jsonb; nowk text;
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
  perform set_config('app.rpc','1',true);
  update public.profiles set stats = st,
    games = games + least(1, greatest(0, coalesce((p->>'games')::int,0))),
    wins  = wins  + least(1, greatest(0, coalesce((p->>'wins')::int,0)))
  where id = auth.uid();
end $$;

-- 3. News v49
insert into public.news (version, title, body)
select 'v49', 'Daily Streak: jeden Tag eine Flamme mehr',
  'Neu ist die Daily Streak mit eigenem Knopf im Hauptmenü: eine Flamme zeigt deine Serie, ein kleiner Punkt meldet sich, wenn die Belohnung für heute offen ist. Jeden Tag abholen – Tag 1 beginnt mit 20 Rubys, Tag 7 bringt 200 Rubys und 3 Tage AntWars +. Die Wochenleiste zeigt Mo bis So: erledigte Tage leuchten grün, heute pulsiert orange. Ein verpasster Tag setzt die Serie auf 1 zurück, bereits abgeholte Belohnungen bleiben. Die Serie zählt pro Kalendertag in deiner Zeitzone und wird pro Konto gespeichert. Die alte Serie bei den Quests ist komplett entfernt – sie lebt jetzt nur noch im Daily-Streak-Bereich.'
where not exists (select 1 from public.news where version = 'v49');
