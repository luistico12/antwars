-- ============================================================================
-- Deutschland und Costa Rica werden „ultimativ“ (nur mit AntWars +)   2026-11-29
-- Im Supabase SQL-Editor ausführen. Idempotent.
-- Wer die Flaggen früher gekauft hat, behält sie (owned bleibt unberührt).
-- ============================================================================

-- Einzige Liste der AntWars+-Stücke (redeem_code und admin_grant_plus nutzen sie schon)
create or replace function public.plus_item_ids() returns text[]
language sql immutable set search_path = public as $$
  select array['hat:pharaoh','hat:nebula','crown:omega','crown:aurora','pattern:plus','pattern:aurora','ship:leviathan','ship:nebula',
    'bskin:aurum','bskin:void','tskin:aurum','tskin:void','rskin:aurum','rskin:void','flag:p_plus','flag:p_aurum','flag:de','flag:cr']
$$;

-- buy_plus nutzt dieselbe Liste (vorher stand sie dort noch einmal fest im Code)
create or replace function public.buy_plus() returns timestamptz
language plpgsql security definer set search_path=public as $$
declare me public.profiles; nxt timestamptz;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet'; end if;
  select * into me from public.profiles where id = auth.uid() for update;
  if me.id is null then raise exception 'Profil fehlt'; end if;
  if me.rubys < 900 then raise exception 'Nicht genug Rubys'; end if;
  nxt := greatest(coalesce(me.plus_until, now()), now()) + interval '30 days';
  perform set_config('app.rpc','1',true);
  update public.profiles set rubys = rubys - 900, plus_until = nxt,
    owned = (select array_agg(distinct x) from unnest(owned || public.plus_item_ids()) x)
  where id = auth.uid();
  return nxt;
end $$;
revoke all on function public.buy_plus() from public, anon;
grant execute on function public.buy_plus() to authenticated;

-- LÖSCHT zwei Shop-Zeilen: Die Flaggen sind nicht mehr mit Rubys kaufbar (buy_item prüft shop_items)
delete from public.shop_items where id in ('flag:de','flag:cr');

-- Aktive Plus-Mitglieder (Laufzeit oder dauerhaft) bekommen die beiden Flaggen sofort
update public.profiles
   set owned = (select array_agg(distinct x) from unnest(owned || array['flag:de','flag:cr']) x)
 where plus_life or plus_until > now();
