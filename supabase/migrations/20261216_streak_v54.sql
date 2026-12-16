-- v54: Daily Streak – neues Design, Schutz als Hauptaktion, Meilenstein-Moment.
-- Nur ein News-Eintrag; Schema, Funktionen und Belohnungen bleiben wie in v52.
-- Am 16.12.2026 im Projekt hkrnduhssueuijveffof eingespielt.

insert into public.news (version, title, body)
select 'v54', 'Daily Streak: neues Design und klarerer Schutz',
  'Die Daily Streak hat eine eigene Optik im Spielrot: eine große Tageszahl, ein Wochenband mit Haken und eine Meilenstein-Leiste, auf der die Marken 7, 14, 30 und 100 im echten Tagesabstand sitzen. Fehlt genau ein Tag und dein Streak-Schutz ist noch frei, ist „Verpassten Tag wiederherstellen“ jetzt der große Knopf – „Neu starten“ steht klein darunter. Nach dem Abholen siehst du, welche Belohnung morgen wartet. An Meilensteintagen heißt der Knopf „Meilenstein abholen“, und es gibt einen längeren Dreiklang und mehr Splitter.'
where not exists (select 1 from public.news where version = 'v54');
