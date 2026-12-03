-- Ant Wars – Tages-Serie: Tag 7 belohnt jetzt 200 statt 150 Rubys (weiterhin + 3 Tage AntWars +).
-- Ersetzt nur die Belohnungstabelle; Serie, Schutz-Trigger und Spalten bleiben aus v44 unverändert.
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
grant execute on function public.claim_streak() to authenticated;
