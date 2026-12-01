-- v44: AntWars + mit 20 % Rabatt im Shop, Tages-Serie mit Belohnungen
-- Am 1.12.2026 im Projekt hkrnduhssueuijveffof eingespielt.

-- ============ 1. Plus-Rabatt ============
-- AntWars + macht normale Kosmetik 20 % günstiger. Plus-Stücke selbst bleiben preisgleich.
create or replace function public.buy_item(item text) returns void
language plpgsql security definer set search_path=public as $$
declare p int; me public.profiles; act boolean;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet'; end if;
  select price into p from public.shop_items where id = item;
  if p is null then raise exception 'Unbekannter Artikel'; end if;
  select * into me from public.profiles where id = auth.uid() for update;
  if item = any(me.owned) then raise exception 'Schon gekauft'; end if;
  act := coalesce(me.plus_life,false) or (me.plus_until is not null and me.plus_until > now());
  if act and not (item = any(public.plus_item_ids())) then
    p := greatest(1, round(p * 0.8)::int);
  end if;
  if me.rubys < p then raise exception 'Nicht genug Rubys'; end if;
  perform set_config('app.rpc','1',true);
  update public.profiles set rubys = rubys - p, owned = owned || item where id = auth.uid();
end $$;
grant execute on function public.buy_item(text) to authenticated;

-- ============ 2. Tages-Serie ============
alter table public.profiles add column if not exists streak_n int not null default 0;
alter table public.profiles add column if not exists streak_day date;

-- Serie und letzter Abholtag dürfen nur über claim_streak gesetzt werden.
create or replace function public.protect_profile() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null or coalesce(current_setting('app.rpc', true),'') = '1' or public.is_admin() then return new; end if;
  new.rubys := old.rubys; new.wins := old.wins; new.games := old.games; new.owned := old.owned;
  new.username := old.username; new.tag := old.tag; new.quests := old.quests; new.stats := old.stats; new.is_admin := old.is_admin; new.id := old.id; new.created_at := old.created_at;
  new.clan_tag := old.clan_tag; new.clan_id := old.clan_id;
  new.plus_until := old.plus_until; new.plus_life := old.plus_life;
  new.streak_n := old.streak_n; new.streak_day := old.streak_day;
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

-- Einmal pro Tag (UTC) abholen. Tag 1–7 der Serie: 20/30/45/60/80/110/150 Rubys,
-- jeder siebte Tag zusätzlich 3 Tage AntWars + (höchste Belohnung).
create or replace function public.claim_streak() returns jsonb
language plpgsql security definer set search_path=public as $$
declare me public.profiles; tz date := (now() at time zone 'utc')::date;
        n int; rw int; pdays int;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet'; end if;
  select * into me from public.profiles where id = auth.uid() for update;
  if me.id is null then raise exception 'Profil fehlt'; end if;
  if me.streak_day = tz then raise exception 'Für heute schon abgeholt'; end if;
  n := case when me.streak_day = tz - 1 then coalesce(me.streak_n,0) + 1 else 1 end;
  rw := case ((n-1) % 7) when 0 then 20 when 1 then 30 when 2 then 45 when 3 then 60 when 4 then 80 when 5 then 110 else 150 end;
  pdays := case when (n-1) % 7 = 6 then 3 else 0 end;
  perform set_config('app.rpc','1',true);
  update public.profiles set
    streak_n = n, streak_day = tz, rubys = rubys + rw,
    plus_until = case when pdays > 0 then greatest(coalesce(plus_until, now()), now()) + make_interval(days => pdays) else plus_until end,
    owned = case when pdays > 0 then (select array_agg(distinct x) from unnest(owned || public.plus_item_ids()) x) else owned end
  where id = auth.uid();
  return jsonb_build_object('n', n, 'rubys', rw, 'plus_days', pdays);
end $$;
grant execute on function public.claim_streak() to authenticated;

-- News v44
insert into public.news (version, title, body)
select 'v44', 'Kolonie neu, Tages-Serie, Plus-Rabatt und ein leichteres Spiel',
  'Die Kolonie ist neu gestaltet: sechs zusätzliche Räume (Pilzgarten, Brutkammer, Wächterhalle, Werkstatt, Tiefkammer) mit eigener Pixelgrafik, acht Upgrades mit je fünf Stufen – auch für Pilzzucht, Bauzeit und Marschtempo. Die Ressourcensymbole für Blätter, Pilze, Erde und Wasser sind neu gezeichnet. Wasserträgerinnen sind jetzt eine eigene Gruppe wie die Pilzzüchterinnen: zwei je Lehmgrube, mit Plus und Minus einstellbar, und sie stehen vor den Soldaten. Die Fahndungsstufe zeigt jede Stufe sofort an und sinkt deutlich langsamer. Auf der Weltkarte halten Gebäude Abstand zueinander, Kriegsschiffe hängen am Gebiet statt am Hafen, Gebäude sind kleiner, und mit dem Land verbundene eigene Gebiete teilen sich ihre Truppen wie ein einziges Reich. AntWars + gibt 20 % Rabatt auf alle normalen Kosmetikstücke. Neu ist die Tages-Serie: jeden Tag abholen, der siebte Tag schenkt 3 Tage AntWars +. Dazu läuft das Spiel viel leichter.'
where not exists (select 1 from public.news where version = 'v44');
