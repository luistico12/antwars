-- ============ v46: Kolonie aufgeräumt, neue Grafik für Kammern und Ameisen ============
-- Nur News; die Änderungen selbst stecken in js/game-colony.js, js/game-ui.js und css/ui.css.
-- Am 5.12.2026 im Projekt hkrnduhssueuijveffof eingespielt.

insert into public.news (version, title, body)
select 'v46', 'Kolonie aufgeräumt: schönere Kammern und Ameisen',
  'Die Kolonie ist gründlich überarbeitet. Pilzgarten, Brutkammer und Wächterhalle sind weg – ihre Werte stecken jetzt in Kaserne, Eierkammer und Pilzfarm, und das Dock zeigt nur noch die Räume, die du wirklich baust. Die Tiefkammer kostet jetzt 36 Erde und 104 Blätter. Alle Kammern sind neu gezeichnet: warmes Deckenlicht, Erdsaum und echte Einrichtung – Pilzbeet, Blatthaufen, Vorratsregal, Schlafnest, Eiernest, Waffenständer, Lehmgrube mit Wasserbecken, Thron der Königin, Werkbank mit Amboss und Steinkammer mit Eisentür. Die Ameisen haben neue Körper mit glänzendem Panzer, sechs zweigliedrigen Beinen, tastenden Fühlern und Zangen; sie sind heller und dadurch auf dem dunklen Kammerboden deutlich besser zu erkennen. Boden und Gänge wirken mit Erdklümpchen, Lichtkanten, Adern und Kieseln lebendiger, und die Karten im Dock zeigen die echte Kammergrafik statt einer eigenen Mini-Zeichnung. Auf der Weltkarte aktualisieren sich Material, Blätter, Truppen und die Senden-Leiste jetzt laufend.'
where not exists (select 1 from public.news where version = 'v46');
