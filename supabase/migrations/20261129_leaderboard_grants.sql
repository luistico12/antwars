-- Shippable-Scan: die Ranglisten-Views waren über den anon-Schlüssel ohne Sitzung lesbar.
-- Das Spiel verlangt immer eine Sitzung (Gäste sind anonyme Sessions, also Rolle authenticated),
-- deshalb reicht SELECT für authenticated.
revoke select on public.leaderboard_clans from anon;
revoke select on public.leaderboard_players from anon;
revoke select on public.player_of_day from anon;
grant select on public.leaderboard_clans to authenticated;
grant select on public.leaderboard_players to authenticated;
grant select on public.player_of_day to authenticated;
