-- ============================================================================
-- Deutschland und Costa Rica: ultimativ, aber mit Rubys kaufbar (v42)  2026-12-01
-- Im Supabase SQL-Editor ausführen. Idempotent.
-- Die Flaggen bleiben Stufe „Ultimativ“, hängen aber nicht mehr an AntWars +.
-- Wer sie schon besitzt, behält sie (owned bleibt unberührt).
-- ============================================================================

-- Beide Flaggen stehen wieder im Shop (buy_item liest den Preis aus shop_items).
insert into public.shop_items(id,price) values ('flag:de',600),('flag:cr',600)
on conflict (id) do update set price = excluded.price;

-- AntWars + enthält die beiden Flaggen nicht mehr (buy_plus und redeem_code nutzen diese Liste).
create or replace function public.plus_item_ids() returns text[]
language sql immutable set search_path = public as $$
  select array['hat:pharaoh','hat:nebula','crown:omega','crown:aurora','pattern:plus','pattern:aurora','ship:leviathan','ship:nebula',
    'bskin:aurum','bskin:void','tskin:aurum','tskin:void','rskin:aurum','rskin:void','flag:p_plus','flag:p_aurum']
$$;

-- News v42
insert into public.news (version, title, body)
select 'v42', 'Rubys fliegen zur Anzeige, Löschen nur mit Halten', 'Belohnungen aus Quests sind jetzt sichtbar: Beim Abholen poppt der Knopf mit einem goldenen Ring, und die Rubys gleiten von dort zu deiner Rubys-Anzeige – im Shop genauso beim Kauf. Löschen passiert nicht mehr aus Versehen: „Clan verlassen“, „Entfernen“ bei Mitgliedern und „Profilbild entfernen“ musst du kurz gedrückt halten, bis sich der Knopf rot füllt; beim Profilbild kannst du es danach noch rückgängig machen. Deutschland und Costa Rica bleiben ultimativ, sind aber wieder mit Rubys kaufbar und gehören nicht mehr zu AntWars +.'
where not exists (select 1 from public.news where version = 'v42');
