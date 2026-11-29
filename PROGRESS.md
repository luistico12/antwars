# Fortschritt (Arbeitsprotokoll)

Damit eine neue Sitzung nicht von vorn beginnt: erst diese Datei lesen, dann weitermachen.

## Erledigt
1. Logo freigestellt (`img/logo.png`, `img/icon.png`).
2. Design-System `css/ui.css` (Glas, Akzent #ff5757, weiße Linien-Icons, Werbespalte rechts/unten wird nie überlagert).
3. Module: `js/util.js`, `icons.js`, `flags.js`, `cosmetics.js` (Hüte/Flaggen im Spiel), `backend.js` (Supabase + Gastmodus), `i18n*.js`, `ui-core.js` (Header, Screen-Manager, Login, Cookie-Banner), `ui-screens.js` (Profil, Erfolge, Shop, Clan, Leaderboard, News, Sprache, Lobby, Admin, Tutorial), `ui-boot.js` (Hauptmenü, Hooks, Start), `touch.js` (Langdrücken = Rechtsklick, Pinch, Wischen).
4. Spielcode in `js/game-*.js` (Hügel mit Seitenausgängen, Hut auf Ameisen, Flagge auf Hügel).
5. `supabase/schema.sql` (RLS, RPCs, Ranglisten), `scripts/gen-config.sh`, `.github/workflows/pages.yml`, `.env.example`, `README.md`.
6. Headless-Tests (Playwright): Menüs, Screens, Spielstart, Touch-Langdrücken, Mobil-Layout ohne Fehler.

7. Gepusht nach `luistico12/antwars` (main); Pause- und Einstellungsdialog geprüft.

8. `config.js` (öffentlicher URL + publishable Key, RLS schützt) eingecheckt im `AW_CONFIG`-Format; Workflow überschreibt sie nur, wenn Secrets gesetzt sind.

9. Kein Anmeldezwang mehr: anonyme Supabase-Konten (`signInAnonymously`), Name#Tag (4 Ziffern, Paar einmalig), Namensdialog beim ersten Start, „Konto sichern“ per E-Mail/OAuth. Ohne Server oder bei Fehler: lokales Konto.
10. Freundesliste (`friendships`, RPCs `friend_request/respond/remove`, `my_friends`), Screen „Freunde“ (Anfrage per `Name#1234`).
11. Mehrspieler nach Host-Prinzip (`js/net.js`): Host simuliert die Welt, sendet 2×/s Schnappschüsse über den Lobby-Kanal; Gäste spielen ihre Kolonie lokal und senden Befehle (Angriff, Soldaten aus der Kolonie). Host-Austritt beendet die Partie; verschwundene Gäste werden zu Bots.
12. Tests in `tests/` (`node tests/<name>.spec.js`): solo, accounts, friends, multiplayer. SQL-Logik wurde gegen ein lokales Postgres geprüft (Tags, RLS, Freunde).

13. Update „Tunnel und Weltkarte“ (alles erledigt, getestet mit `node tests/worldupdate.spec.js`):
    - Tunnelansicht: Taste T (oder Raum „Tunnel“), grün = gegraben, rot = unbebaubar. Linksklick markiert, Klick halten und ziehen malt mehrere Abschnitte (`tunnelMark`/`paintAt` in `game-colony.js`). Tunnel brauchen 2 statt 5 Arbeit (2,5× schneller). Rechtsklick/T beendet.
    - Weltkarte: eigene Gebiete verschmelzen (keine Grenze zwischen Gebieten desselben Volks, Marionettenstaaten ausgenommen, `mergedTerr` in `game-core.js`). Alle Städte sichtbar, Hauptstadt wächst mit der Fläche des Reichs (`computeRegions`/`nestSize`). Kolonie nur noch für die Hauptstadt. „Behalten“ gibt Erde und Blätter (6/4 je Eroberungsstufe), Marionettenstaat nichts.
    - Kreismenü auf eigenem Gebiet (`ownRing` in `game-radial.js`): Info, Bauen, Schließen. Mitte = frei platzierbarer Verteidigungswall (max. 3 je Gebiet, +50% Grenzverteidigung im Umkreis). Bauen: Außenposten, Verteidigungslinie, Hafen, Floß, Weg.
    - Neues Modul `js/game-sea.js`: Wälle, Häfen (Küstengebiet, 3 Flöße), Wege (Linksklick halten malen, auch als Floßweg im Wasser), Wegnetze (Handel +Material/Blätter, Soldaten 2,2× schneller zwischen verbundenen Städten), Floß-Angriff und Floß-Transport zu Verbündeten (Zielkreuz an der Küste wählen). Floß kehrt nach dem Kampf zurück. Bots bauen auch Wälle, greifen aber nicht per Floß an.
14. Anpassungen: Bauen-Tab im Seitenpanel entfernt (Bauen nur noch im Kreismenü). Marionettenstaat gibt 40% der Beute (Erde, Blätter) plus Soldaten in die Hauptstadt. Wasserwege (Handel, doppelter Ertrag) brauchen Flöße: 1 Floß je 8 Wasserabschnitte.
15. Update v13 (alles erledigt, Tests: solo, radial, worldupdate, ui2, multiplayer, accounts, friends):
    - Tasten (Q/R, 1/2/3, Tab), Floß nur über Wasser, Spielzeit im Kopf, Rechtsklick halten baut mehrere, Weiterspielen nach Sieg.
    - Modi FFA (7 Gegner) und Unlimited (3,5× Karte, 5 Gegner, kein Ende), Flüsse (`carveRivers`), 15-Sekunden-Startwahl direkt auf der Karte.
    - Einstellungen (`game-settings.js`): Steuerung, Grafik (VSync via `nextFrame`, FPS-Limit, Qualität Niedrig/Mittel/Hoch/Ultra), Spiel (Standard-Truppenanteil, Kosmetik anderer ausblenden, Interface-Größe).
    - Roter Angriffsrahmen (`flashHit`), Quest-Pille und Erfolgs-Toasts im Spiel (`qLive` in ui-boot), Inventar (`S.inventory`, Menüknopf), Spieler des Tages (`#potd`, `AW.potd`, View `player_of_day` in schema.sql).
    - News v12 und v13 in `DEFAULT_NEWS` und schema.sql. Regel in CLAUDE.md: nach jedem Update einen News-Release.
16. Update v14 (Weltkarten-HUD, getestet mit `node tests/hud.spec.js`):
    - Neues `js/game-hud.js`: Bestenliste, Bauleiste (Tasten 1–6, vormerken + Klick aufs Gebiet), Material/Blätter, Truppenanteil-Leiste, Spenden-Leisten (`donT`/`donM`, vom Kreismenü genutzt), Ereignisse/Team unten rechts (alle `toast`-Meldungen, im Mehrspieler Gruppen-Chat). Seitenpanel `#side` ist im Spiel ausgeblendet (DOM bleibt für den Spielcode).
    - Flüsse neu (`carveRivers`): Mündung mit langem freiem Landweg, weiche Windungen, 2 Zellen breit. Ruby-Icon/Farbe = Akzent.
17. Update v15 (Kosmetik, `node tests/cosmetics.spec.js`):
    - Neue Arten `crown`, `pattern`, `ship` (backend.js `CROWNS/PATTERNS/SHIPS`, Profilfelder `crown/pattern/ship`, Supabase-Spalten + `protect_profile` + shop_items sind live eingespielt). Pixel-Entwürfe und Zeichenfunktionen in `cosmetics.js`.
    - Krone: Standard goldene Krone für den Gebietsführer (`leaderFid`), über dem Namen seiner Hauptstadt (game-world) und in der Bestenliste; Muster: `drawPatternCell` in `renderOwners` (nur eigene Gebiete); Schiff: `drawShip` in `drawSeaMarch` (nur eigene Flöße). Shop/Inventar mit Reitern (`COS_TABS`).
    - Rubys-Icon jetzt Pixel-Kristall.
18. Update v17 (Profilbild, `node tests/avatar.spec.js`): Upload im Profil (PNG/JPG/WebP, mittig auf 96×96 zugeschnitten, als Data-URL ≤30 kB in `profiles.avatar`), `safeAvatar()` validiert (kein SVG), Anzeige im Profil und Header, Entfernen-Knopf; Spalte + Check-Constraint live in Supabase, News v17. Avatare anderer Spieler werden noch nicht angezeigt.

19. Update v18 (Flaggen im Mehrspieler): `cosmPack/cosmClean` tragen `flag`, Weltkarte zeichnet die Flagge jeder Hauptstadt über `cosmOf(owner)`. Hüte bleiben nur in der eigenen Kolonie (fremde Kolonien sind nicht sichtbar). Tests `worldupdate`/`radial` nutzen jetzt feste Zufallsfolge (`SEED=n`), vorher wegen Zufallskarten gelegentlich rot.

31. Update v21.10 – mehr Platz für den neuesten Release (getestet: Playwright im Gastmodus, Desktop + Handy):
    - `.nitem.latest`: Innenabstand 26/30 px, Titel `clamp(27px,3.8vw,42px)`, Fließtext 17,5 px mit `line-height:1.95`, Initiale 3em, mehr Abstand unten (`css/ui.css`); Handy-Werte angepasst.
    - News v21.10 in `DEFAULT_NEWS` und `schema.sql`.

30. Update v21.9 – News vollständig aufgeklappt (getestet: `node --check`, Playwright im Gastmodus):
    - Ursache: `.sb` (Inhaltsbereich der Screens) ist ein Flex-Container mit `overflow:auto`; die Kinder schrumpften per Default (`flex-shrink:1`) auf die Bildschirmhöhe, `.nitem{overflow:hidden}` schnitt den Rest ab – ohne Scrollen.
    - Fix in `css/ui.css`: `.sb>*{flex:0 0 auto}` (volle Höhe, Container scrollt) und `.nitem.latest{overflow:visible}`.
    - News v21.9 in `DEFAULT_NEWS` und `schema.sql`.

29. Update v21.8 – Schwierigkeits-Regler, weniger Quests, große News (getestet: `node --check`, Playwright im Gastmodus, SQL live eingespielt):
    - Hauptmenü: der Schieberegler regelt jetzt die Schwierigkeit (Leicht/Normal/Schwer, `#hDiff` mit Skalenbeschriftung `#hDiffV`); die Gegnerzahl ist nicht mehr einstellbar, `MODES[modeKey].bots` gilt fest (`botCount` und `#hBots` entfernt, `js/game-world.js` nutzt wieder den Modus).
    - Modi-Auswahl: Karten zeigen nur noch Name und Tempo, die Beschreibungszeile und die Feldüberschrift „Modus“ sind weg (`js/ui-boot.js`, `css/ui.css`).
    - Erfolge: der Abhol-Bereich der Karriere-Karte ist immer groß – ohne fertige Stufe als gesperrte Fläche mit „ABHOLEN“ und Belohnung (`.cc-lock` in `js/ui-quests.js`/`css/ui.css`).
    - Quests: täglich fünf (Partien, Sieg, Eroberungen, Gebäude, Minuten) und wöchentlich vier (Partien, Eroberungen, Gebäude, Minuten); Bonusziele auf 5 bzw. 4 gesetzt (`js/backend.js`).
    - News: neuester Release als großer, standardmäßig aufgeklappter Hero mit Serifenschrift, größerem Fließtext und Initiale; die älteren Einträge bleiben als Liste (`S.news` in `js/ui-screens.js`, `css/ui.css`).
    - Shop: langer Erklärtext unter den Reitern entfernt (`js/ui-screens.js`).
    - News v21.8 in `DEFAULT_NEWS` und `schema.sql`, live eingespielt.

28. Update v21.7 – großer Abholen-Knopf, Clan-Logos, Menü-Regler (getestet: `node --check`, Playwright im Gastmodus, SQL live eingespielt):
    - Erfolge: der Abholen-Knopf füllt jetzt die ganze Karriere-Karte (orange, groß, mit Glanz und Aufleuchten wie in der Vorlage); die Belohnungszeile zeigt vorher nur noch den Wert (`js/ui-quests.js` `careerCard`, `css/ui.css`).
    - Clan-Logo: Upload in Gründung und „Clan bearbeiten“ (nur PNG/JPG/WebP, max. 4 MB, quadratisch auf 128 px zugeschnitten, als Data-URL ≤30 kB). `cropAvatar(f,out,mb)` ist jetzt größenparametrisiert. Anzeige als Wappen in Clan-Karte, Chat, Statistik, Suche und Einladungen (`clCrest(tag,color,cls,logo)`). `js/backend.js` (`clan_create`/`clan_update` mit `l`), Gastmodus speichert `logo`; `supabase/schema.sql` und Live-DB: Spalte `clans.logo`, Check-Constraint, neue Signaturen `clan_create(...,logo)`, `clan_update(...,logo)`, `clan_find` und `clan_invites` mit `logo`.
    - Hauptmenü: Schieberegler „Anzahl“ für 1–12 Gegner (`botCount`, `game-world.js` nutzt ihn beim Aufbau), Modi als Karten mit Name, Tempo und Beschreibung statt kleiner Pillen.
    - Werbefläche: Hintergrund als dunkler Farbverlauf statt Fläche, Plakat mit Glasrahmen und weicher Randblende; Menüblock steht auf PC/Tablet etwas höher (näher zur Mitte, nicht zentriert).
    - News v21.7 in `DEFAULT_NEWS` und `schema.sql`, englische Texte ergänzt.

27. Update v21.6 – Clans, Erfolge-Karten, Forum-Knopf, Sprachwahl, Handy (getestet: Playwright im Gastmodus, `node --check` aller geänderten Dateien, SQL live eingespielt):
    - Navigation: Forum-Knopf aus der Seitenleiste entfernt und als `#hdrForum` neben die News in die Kopfzeile (`js/ui-core.js`); Sprachwahl-Knopf `#hdrLang` entfernt, Sprache ist jetzt ein Reiter „Sprache“ im Einstellungsdialog (`js/game-settings.js`, `data-st="lang"`).
    - Forum: das Formular sieht jetzt jeder, auch Admins (`js/ui-screens.js`); Antwortfeld neutral „Antwort schreiben …“.
    - Quests: Karriere als Kartenraster im Stil der Vorlage – Kategorien links (`.qx-career .qx-cats`), Karten mit Symbolkachel, Stufenleiste, „FORTSCHRITT x/y“, Balken und Belohnungsleiste (`careerCard` in `js/ui-quests.js`); `css/ui.css` ergänzt. Abholen leuchtet: `.qx-claim` pulsiert, beim Klick `.pop` mit Ring (`bindClaims`), auch für Quest-Pillen im Spiel.
    - Clans (`js/ui-clan.js`, neu; `js/backend.js`): eigener Screen mit Reitern. Im Clan: Mitglieder (Liste mit Rolle, Siegen, zuletzt online; Aktionen für Besitzer/Admins: stumm, Admin/Mitglied, Besitzer, entfernen), Chat (Verlauf und Beitritte von heute, Poll alle 6 s), Statistik (Rang, Siege/Woche, Spiele, Siegquote, Mitglieder, beste Spieler Woche/Gesamt), Suche (Rangliste mit Beitreten/Anfragen/Voll/n Siege nötig). Ohne Clan: Übersicht mit „Clan gründen“ (600 Rubys) und „Clan finden“, Suche, Einladungen (an mich / meine Anfragen). Gründungsformular: Name, Tag (2–5, fest), Tagfarbe aus fester Palette, Beschreibung mit Markdown und klickbaren Discord-Links, offen/auf Anfrage, Mindest-Siege.
    - Clan-Tags sind nicht mehr frei wählbar: `clan_tag` wird nur noch von `clan_create`/`clan_join` gesetzt, das Feld im Profil ist entfernt (`js/ui-quests.js`).
    - `supabase/schema.sql`: Tabellen `clans`, `clan_members`, `clan_invites`, `clan_messages`, `profiles.clan_id`, RLS und 16 RPCs (`clan_my`, `clan_find`, `clan_create`, `clan_update`, `clan_members`, `clan_chat`, `clan_say`, `clan_join`, `clan_apply`, `clan_invite`, `clan_invites`, `clan_invite_respond`, `clan_member_act`, `clan_leave`, `clan_stats`, `clan_touch`); live eingespielt (16 Funktionen, 6 Policies, News v21.6).
    - Handy: nur ≤600 px – größere Tasten (Dock, Tempo, Weltkarten-Leiste), Dock mit Snap, Quest-Pille größer, Safe-Area für die Werbeleiste, Reiter der Kopfzeile umbrechen statt die Seite zu verbreitern. PC und Tablet unverändert.
    - News v21.6 in `DEFAULT_NEWS` und `schema.sql`, englische Texte ergänzt.

26. Update v21.5 – Forum für Bugs, Vorschläge und Spieler-Reports (getestet: `node .t.js` mit Playwright im Gastmodus, `node --check` aller geänderten Dateien):
    - Menüknopf „Forum“ in der Seitenleiste (`js/ui-boot.js`), Screen `S.forum` (`js/ui-screens.js`): links Formular für neue Meldungen (Art Bug / Vorschlag / Spieler-Report, Titel, Text) und die Liste, rechts der Verlauf mit Antworten. Admins sehen alle Meldungen mit Filter-Chips und können schließen, wieder öffnen, löschen und Rückfragen stellen; Spieler sehen nur ihre eigenen Meldungen und die Antworten darauf.
    - `js/backend.js`: `forumThreads/forumOpen/forumSend/forumReply/forumClose/forumDel` für Supabase (RPCs) und für den Gastmodus (localStorage, maximal 8 Meldungen pro Tag).
    - `supabase/schema.sql`: Tabellen `forum_threads`/`forum_posts`, RLS (Verfasser oder Admin), RPCs `forum_list`, `forum_open`, `forum_send`, `forum_reply`, `forum_close`, `forum_remove`; News v21.5.
    - Englische Texte in `js/i18n-en.js`.

25. Update v21.4 – Wege-Bug behoben: `buildLink` in `js/game-trade.js` hat die Route mit Gewichten 1-2-1 geglättet, aber durch 3 geteilt. Dadurch wurde jeder Weg pro Glättungsschritt um 4/3 gestreckt und zog sich in riesigen Bögen über die Karte (gemessen: 1292 px statt 233 px für 19 Zellen). Jetzt wird durch 4 geteilt; Wege folgen wieder dem kürzesten Weg (alle `tests/*.spec.js` außer multiplayer grün).
    - News v21.4 in `js/backend.js` und `supabase/schema.sql`, live in Supabase eingetragen.

24. Update v21.3 – viel mehr Karriere-Quests: 37 Quests mit je 4–5 Stufen (getestet: alle `tests/*.spec.js` außer multiplayer):
    - `CAREER` in `js/backend.js` von 20 auf 37 Linien erweitert (150 Stufen). Pro Statistik jetzt mehrere Quests mit steigenden Zielen: Partien (Veteran, Vielspieler, Spielmarathon), Tage (Stammgast, Gewohnheit), Zeit (Dienstzeit, Ausdauer), Siege (Sieger, Feldherr, Champion, Unbesiegbar), Gebiete (Eroberer, Belagerer, Feldzug, Imperium), Gebäude (Baumeister, Architekt, Stadtplaner, Metropole), Schiffe (Seewolf, Korsar, Admiral, Flottenherr), Bündnisse (Diplomat, Unterhändler, Botschafter, Friedensstifter), Funde (Schatzsucher, Ausgräber, Sammler, Archäologe), gleichzeitige Gebiete (Reichsgründer, Herrscher, Kontinent), Punkte (Punktejäger, Legende, Mythos).
    - Tages- (12) und Wochenquests (17) unverändert; Karriere-UI unverändert (Kategorie-Chips zeigen die neuen Zähler: Matches 7, Meisterleistungen 6, sonst 4).
    - `supabase/schema.sql` und Live-DB: `quests` 181 Zeilen (150 Karriere, 13 täglich inkl. Bonus, 18 wöchentlich inkl. Bonus), News v21.3; englische Namen der neuen Quests in `js/i18n-en.js`.

23. Update v21.2 – Karriere in 20 Quests mit je 4–5 Stufen, Quest-UI neu (getestet: alle `tests/*.spec.js` außer multiplayer):
    - GitHub Pages: der Actions-Workflow `.github/workflows/pages.yml` ist entfernt. Die Seite wird über „Deploy from a branch“ veröffentlicht (der Lauf „pages build and deployment“ ist bei jedem Push grün, die Seiteninhalte kommen direkt aus `main`). Der Actions-Workflow scheiterte dagegen immer in `deploy-pages@v4`, weil die Pages-Quelle kein Actions-Deploy erlaubt – bei erfolgreichem Push stand nur ein rotes X.
    - `CAREER` in `js/backend.js`: 20 Linien mit je 4–5 Stufen (82 Stufen). Neue Linien: Vielspieler, Feldherr, Belagerer, Architekt, Korsar, Unterhändler, Ausgräber, Herrscher, Legende. Tages- (12) und Wochenquests (17) unverändert.
    - Karriere-UI (`js/ui-quests.js`, `css/ui.css`): Kopf mit Stufen-/Quest-Zähler und Prozent-Ring, Kategorien als Chips statt Seitenleiste, Karten mit nummerierten Stufen-Punkten (erledigt/aktuell/offen), Prozent-Badge, Balken und Abholen-Knopf unten rechts.
    - CSS-Dopplung der v21-Sektion entfernt: die alten Karriere-Regeln kamen nach den neuen und machten aus den Kategorie-Chips eine gestapelte Liste.
    - Supabase live: `quests` 113 Zeilen (82 Karriere, 13 täglich inkl. Bonus, 18 wöchentlich inkl. Bonus), News v21.2.

22. Update v21.1 – Korrektur: Karriere zurück auf 44 Stufen, dafür mehr einzelne Quests (getestet: quests, cosmetics, solo, ui2, hud):
    - `CAREER` in `js/backend.js` wieder auf dem alten Stand (5/4/4/5/4/4/4/3/4/4/3 = 44 Stufen); Prozentwert und Balken bleiben korrekt.
    - Statt mehr Stufen jetzt mehr einzelne Quests: 12 Tagesquests (vorher 6) und 17 Wochenquests (vorher 10). Neue IDs: d_conq2, d_build2, d_found, d_sunk, d_allied, d_score, w_conq2, w_build2, w_sunk2, w_terr2, w_found2, w_allied2, w_score; der Bonus zählt automatisch alle Quests der Art.
    - Quest-Liste aufgeräumt: Symbol, Aufgabe und Belohnung in einer Zeile, Balken mit „x / y“ direkt darunter statt eigener Spalte „FORTSCHRITT“; Kopf als schmale Leiste mit Zurücksetzen-, Erledigt- und Serien-Pille plus Prozent-Ring; Karriere-Karten gleich hoch, „Stufe 2 / 5“ statt Strich-Punkten, Abholen-Knopf unten rechts.
    - `supabase/schema.sql` (Quest-Liste, News v21.1) und die Live-DB nachgezogen: 75 Zeilen (44 Karriere, 13 täglich inkl. Bonus, 18 wöchentlich inkl. Bonus). News v21 nennt jetzt 12/17 Quests und 44 Stufen.
    - Englische Titel der neuen Quests in `js/i18n-en.js`.

21. Update v21 – Liquid Glass, SVG-Skins, mehr Quests (getestet: quests, cosmetics, solo, ui2, hud, worldupdate, radial):
    - Liquid Glass in css/ui.css: Kopfzeile, Screens, Hauptmenü (rail, hhero, hact), Glas-Karten mit Lichtkante und tiefer Unschärfe; die Anzeige „Spieler des Tages“ ist jetzt eine Glas-Pille im FrontWars-Stil.
    - Alle Kosmetik als eigene SVG-Dateien: img/skins/hats (18), img/skins/crowns (13 inkl. Standardkrone), img/skins/ships (10), erzeugt von scripts/gen-skins.js. cosmetics.js lädt sie einmal je Datei und zeichnet sie per drawSkin (Hut auf Ameisen, Krone über der Hauptstadt und in der Bestenliste, Schiff auf Flößen). Muster sind neu (12, u. a. Waben, Schuppen, Pfeile).
    - Katalog und Preise angepasst (backend.js, svgart.js): neue Hüte, Kronen, Schiffe, Muster sowie Gebäude-, Händler- und Wege-Skins (Obsidian, Korallen, Neon, Schatten, Jade, Eis, Lava). Die Preise steigen mit der neuen Qualität.
    - Quests: 66 Karrierestufen (statt 44), 6 Tages- und 10 Wochenquests (je plus Bonus). UI neu: Kachel in Questfarbe, farbiger Fortschrittsbalken, großer orangener Abholen-Knopf mit Glanz, grüne „Abgeholt“-Markierung, Stufen-Punkte und ein Prozentwert, der abgeholte Stufen plus die laufende Stufe zählt (vorher zählten nur abgeholte Stufen).
    - Behoben: js/ui-screens.js war durch einen auskommentierten „Öffentliche Spiele“-Block syntaktisch kaputt (needLogin und mehrere Screens fehlten im Browser); der tote Block ist entfernt, der News-Screen ist wieder aktiv und der tote Knopf „Öffentliche Spiele“ im Hauptmenü ist weg.
    - Supabase live aktualisiert: shop_items (123 Artikel, neue Preise), quests (84 Zeilen, Tabelle neu aufgebaut) und News v21. Dasselbe SQL steht am Ende von supabase/schema.sql.
    - News v21 in DEFAULT_NEWS (js/backend.js) und am Ende von supabase/schema.sql.

44. Update v24 – Profile anderer Spieler, Handelsschiffe, Kriegs-/Handelsschiff-Kosmetik (geprüft: `node --check` aller geänderten Dateien, eigener Playwright-Smoketest im Gastmodus: Profil-Statistik, Shop-Reiter/Karten/Vorschauen, Schiff-Kauf schaltet wship/tship frei, Ausrüsten, Handelsschiffe liefern Erde, Bestenlisten-Klick öffnet Profil, potd zentriert, FPS-Farbe, 40 Ansichtswechsel ohne Fehler; `node tests/quests.spec.js` grün):
    - Profile anderer Spieler: `S.player` (`js/ui-screens.js`) mit Avatar, AntWars+-, Clan- und Kosmetik-Angaben, Siegen/Spielen/Quote und der Karriere-Statistik; Zeilen der Bestenliste sind klickbar (`data-pid/-pn/-pt`). Backend `AW.player(id,n,tg)` → RPC `player_public` (nur öffentliche Felder) bzw. Gastmodus. `leaderboard_players` liefert jetzt `id`.
    - Spieler des Tages (`#potd`) steht absolut mittig in der Kopfzeile (CSS).
    - Einfrieren bei häufigem Wechsel Kolonie↔Weltkarte: `fitStage` schreibt die Canvas-Größe nur noch bei echter Änderung, `fitStages` merkt sich die letzte Flächengröße (kein Layout pro Bild), `drawStageBg` läuft nur jedes 3. Bild und nie für ausgeblendete Flächen, die Kolonie-Leiste wird höchstens 1×/s neu gebaut, der Himmel nur noch in 24 statt 64 Tagesstufen vorgerendert.
    - Kosmetik-Vorschauen: 2×-Szenen (`pvCanvas`, `pvWater/pvLand/pvSky` in `cosmetics.js`) – Schiffe auf Wasser, Muster auf Land, Hüte/Kronen am Abendhimmel; `svPreview` 2×, `image-rendering:auto` statt `pixelated` (die Unschärfe kam vom Skalieren kleiner Canvasse).
    - Kriegs- und Handelsschiff-Kosmetik: neue Arten `wship`/`tship` mit denselben Schlüsseln wie `ship`; `ownsItem()` behandelt sie als enthalten, sobald das Schiff (`ship:<key>`) gekauft ist (Shop-Karte „Im Schiff enthalten“, Ausrüsten im Inventar). SVGs `img/skins/wships|tships` aus `scripts/gen-skins.js` (Kanonen bzw. Kisten/Münzen über dem Basisschiff). Ausgerüstet: `COSM.wship` auf Kriegsschiffen (`drawWarShip`), `COSM.tship` auf Handelsschiffen.
    - AntWars +: Clan-Tag aus den Vorteilen des Plus-Banners entfernt (Clan-Tags vergibt der Clan). Die goldenen Plus-Stücke sind eigenständig: `aurum`-Skins für Gebäude, Händler und Wege in Elfenbein/Violett statt Gold, Flagge `p_aurum` in Weiß/Rosé-Gold mit Regenbogenring.
    - Handelsschiffe (`js/game-trade.js`): fahren zwischen eigenen Häfen über Wasserwege, warten kurz und bringen je Ankunft 2,6 Erde und 1,6 Blätter (max. 4 Schiffe, mind. 2 Häfen), gezeichnet mit dem Handelsschiff-Skin.
    - Gebäude auf der Weltkarte 25 % kleiner (`BSC=0.75`, Stadt/Nest, Außenposten, Wall, Hafen), damit mehr aufs Bild passt.
    - FPS-Anzeige (`#wmFps`) in der Akzentfarbe.
    - Profil (`js/ui-quests.js` `profStats`): neuer Block „Spielzeit & Serie“ – Gesamtzeit, Spieltage, Tagesserie, Bestpunkte, gezählte Partien und Siege.
    - `supabase/schema.sql`: v24-Block (Spalten `profiles.wship/tship`, `protect_profile` prüft sie gegen `ship:*`, RPC `player_public`, `leaderboard_players` mit `id`, News v24) – **im Supabase-Projekt `hkrnduhssueuijveffof` ausgeführt** (Spalten, Funktionen, View mit `id`, Rechte: `player_public` nur für `authenticated`, View für `anon`/`authenticated`; News v24 liegt oben).

45. Update v25 – Schiffs-Kosmetik für alle drei Schiffe, neue Preise, Einlöse-Codes (geprüft: `node --check`, Playwright live gegen Supabase und im Gastmodus: Gaststart bekommt Session, Einzelpartie startet, Lobby wird erstellt, Shop ohne wship/tship-Reiter, Schiff 60 Rubys, Varianten-Modal mit 2×-Szene, Ausrüsten setzt ship/wship/tship, Code für Rubys/Kosmetik einlösbar und nicht doppelt, alle 36 Schiff-Skins laden und zeichnen, fremdes Profil im eigenen Layout ohne Konto-Einstellungen, Siegzahl 34 px; keine pageerror):
    - **Gaststart repariert:** Ursache war nicht der Code, sondern die Supabase-Einstellung `security_captcha_enabled` (hCaptcha). Anonyme Anmeldung und Registrierung brauchten ein Captcha-Token, das der Client nicht hat → 400, keine Session, „Spielen“ und Lobby blockiert. CAPTCHA ist jetzt aus (`security_captcha_enabled=false`); wer es zurück will, braucht ein Site-Key im Client.
    - **Eine Schiffs-Kosmetik für alle:** Reiter „Kriegsschiffe“ und „Handelsschiffe“ samt eigener Shop-Artikel entfernt. Ein Schiffskauf deckt Boot, Kriegs- und Handelsschiff ab; `AW.update({ship})` setzt serverseitig wie lokal auch `wship`/`tship`. Im Detail steht „Alles inklusive“ mit Umschalter Boot/Kriegsschiff/Handelsschiff (jeweils 2×-Szene).
    - **Schiffe neu gezeichnet** (`scripts/gen-skins.js`): Rumpf, Aufbau und Textur je Klasse eigenständig – Kriegsschiff groß und breit mit Rammbug, Heckkastell, zwei Masten, drei Kanonenpforten und Kriegswimpel; Boot mittel mit einem Segel (bestehende 12 Stile bleiben); Handelsschiff klein und gedrungem mit kurzem Mast, Kisten, Fass und Frachtkran. Pro Stil eigene Farbwelt und ein eigenes Segelzeichen (Blatt, Kranichfeder/Papier, Ente, Schildkröte, Wikingerschilde, Eis, Dampf, Totenkopf, Geist, Krone, Leviathan, Sterne) statt zufälliger Pixel. Im Spiel: Krieg 36×27, Boot 28×21, Handel 21×15,75.
    - **Preise** an die Gebäude angelehnt (Server `shop_items` + Katalog): Hüte 20–170, Kronen 40–240, Muster 25–72, Schiffe 60–230, Ameisenflaggen 30–60.
    - **Einlöse-Codes:** Tabelle `redeem_codes`/`redeem_log`, RPC `redeem_code` (je Konto einmal, Gesamtzahl über `max_uses` gedeckelt; Rubys, AntWars+ für Tage/dauerhaft, Kosmetikstück), Feld im Shop. Admin: Reiter „Codes“ zum Anlegen/Abschalten plus „+30T“/„+∞“ bei jedem Spielerprofil (`admin_code_make`, `admin_codes`, `admin_code_off`, `admin_grant_plus`). `profiles.plus_life` neu; `plusActive` und `protect_profile` berücksichtigen es, `plus_until` ist jetzt ebenfalls geschützt.
    - **Fremdes Profil** (`S.player`) nutzt dieselbe `pf`-Ansicht wie das eigene (Karten links, `profStats` rechts), ohne Name/Bild/Sicherheit/Abmelden und ohne gerätebezogene Historie; `player_public` liefert zusätzlich `plus_life`.
    - Siegzahl im Profil größer (`.pf-wins`, 34 px).

## Offen (neu)
- Mehrspieler-Kosmetik (v16): Kronen/Muster/Schiffe werden beim Start gemeldet (`ready` → Host → `init`, `cosmPack/cosmClean/cosmOf`), „Kosmetik anderer ausblenden“ wirkt jetzt. Hüte/Flaggen anderer Spieler werden noch nicht synchronisiert; Bots tragen nur die Standardkrone.
- Bots nutzen die Bauleiste/Spenden nicht, Gebietsbeschriftung auf der Karte noch im alten Stil.
- Unlimited: Kolonie doppelt so breit/tief (`setColonyDims(2)` in startGame, 80×56 Zellen). Noch größer wäre möglich, Hintergrund-Rendering wird dann teurer.
- „Kosmetik anderer ausblenden“ wirkt erst, wenn Kosmetik anderer Spieler gerendert/synchronisiert wird (`cosmVisible`).
- schema.sql erneut im Supabase-SQL-Editor ausführen (View `player_of_day`, News v12/v13).
- Mehrspieler synchronisiert Wälle, Häfen, Wege und Flöße noch nicht (nur Host-Welt, Gäste sehen sie nicht).
- Bots nutzen keine Häfen/Flöße/Wege.

## Offen
- Im Supabase-Dashboard: Authentication → Sign In / Providers → „Allow anonymous sign-ins“ aktivieren (sonst Fallback auf lokales Konto ohne Sync).
- Mehrspieler: Gäste können noch keine Bündnisse, Spenden oder Befehlsposten/Verteidigungslinien; Host-Niederlage beendet die Partie für alle; nur lokal (BroadcastChannel) getestet, nicht über echtes Supabase Realtime.
- `supabase/schema.sql` im Supabase-SQL-Editor ausführen (nötig für Server).
- Supabase live testen (nur mit echten Zugangsdaten möglich).
- Lobby-Beitritt/-Erstellen zeigen jetzt die echte Ursache („Server noch nicht aktualisiert“), Code wird kleingeschrieben gesucht. Freunde/Lobbys gehen nur, wenn `supabase/schema.sql` komplett im Supabase-SQL-Editor ausgeführt wurde.
- Login: Google entfernt, GitHub-Anmeldung statt dessen (Discord bleibt). Offen: GitHub-Provider in Supabase einrichten (OAuth App, Callback-URL aus Supabase eintragen).
- Auth-Callback: kein await auf Supabase im onAuthStateChange (SDK-Deadlock); unerwartetes SIGNED_OUT zeigt Toast 'Abgemeldet (Sitzung ungültig)'. Ursache für sofortige Abmeldung nach Login noch nicht bestätigt.

16. Update v19 (getestet: alle `tests/*.spec.js`, neu `quests.spec.js`):
    - Modi fest: Klassisch 2x, Schnell 3x, Chaos (Zufallsstart, 3x), Unlimited 3x; keine Tempo-Regler, Echtzeit-Timer (`rtime()`), keine Marionettenstaaten.
    - Automatische Wege/Händler/Kriegsschiffe in `js/game-trade.js`; SVG-Grafik und Skins in `js/svgart.js`; manuelles Wegemalen entfernt.
    - VSync-Fehler behoben (`nextFrame` in game-settings.js, Cap 1024 FPS); Eingabe-Fokus nach Reglern (`typing(e)`).
    - Quests neu (`QUESTS`/`CAREER` in backend.js, SQL-Migration am Ende von schema.sql); UI in `js/ui-quests.js` (Erfolge, Profil, Spielverlauf `Hist` lokal `aw_hist`, Bild-Zuschnitt `cropAvatar`).
    - Offen: SQL "Update v19" im Supabase-SQL-Editor ausführen; Events-Tab ist leer (Rahmen); Spielverlauf nur lokal, ohne Replay; neue Texte nur teils ins Englische übersetzt.

20. Update v20 – Öffentliche Spiele auf eigenem Server (getestet: `cd server && npm test`, `node tests/public-match.spec.js`, solo, multiplayer, worldupdate, radial, ui2):
    - Neu `server/`: Welt aus denselben Dateien (`game-core`, `game-world`, `game-sea`) in einem `vm`-Kontext je Match, Fraktion 0 als toter Platzhalter, Menschen 1…n. `room.js` (Countdown ab 2, 30 s Schonfrist, Bot-Übernahme), `protocol.js` (Schema, 4 KiB), `auth.js` (Supabase-JWKS, kein Geheimnis), `limits.js`, `index.js` (nur 127.0.0.1, Origin-Liste, 1 Verbindung je Konto, Sperrliste, `/healthz`, `/matches`). Lasttest `node server/test/load.js`: 10 Räume, 77 MB RSS, 0,8 % eines Kerns.
    - `startGame` geteilt in `initWorld({hostStart,humans})` + Kolonieteil; Host-Prinzip unverändert.
    - Client: `js/net-ws.js`, `NET.server`/`NET.roomId`, Karte kommt mit dem Raum-Seed, Bildschirm „Öffentliche Spiele“ (Liste alle 5 s, Beitritt, „Weiterspielen“ nach Neuladen) und Menüknopf.
    - `deploy/`: `harden.sh`, `check.sh`, `antwars-server.service` (MemoryMax 1G), `cloudflared-config.yml`, deutsche `ANLEITUNG-SERVER.md`.
    - News v20 in `DEFAULT_NEWS` und `supabase/schema.sql`.
    - Nachbesserung für die Einrichtung: `harden.sh` legt `/opt/antwars/server` nicht mehr vorab an (sonst verweigert `git clone` das Ziel); der Pages-Workflow reicht das Secret `SERVER_URL` an `gen-config.sh` durch, sonst bliebe die Serveradresse im Build leer. `harden.sh --root /mnt/storage/antwars` erlaubt einen anderen Projektpfad (`/opt/antwars` wird Symlink, `check.sh` folgt ihm).
    - Offen: `SERVER_URL` in `config.js`/Secrets setzen; Cloudflare-Tunnel und Domain beim Nutzer einrichten; SQL v20 im Supabase-SQL-Editor ausführen; kompletter Lauf gegen echtes Supabase steht aus.
    - Domain: öffentliche Serveradresse ist `https://antwars.123lumc.de` (gesetzt in `config.js`, `deploy/cloudflared-config.yml`, `deploy/ANLEITUNG-SERVER.md`; der Pages-Workflow fällt ohne Secret `SERVER_URL` darauf zurück). Über den Cloudflare-Connector ließ sich kein DNS-Eintrag anlegen: der Token darf keine Zonen lesen (Fehler 9109) und im Konto existiert noch kein Tunnel – Tunnel und Public Hostname `antwars.123lumc.de` → `HTTP 127.0.0.1:8787` entstehen im Dashboard und legen den CNAME selbst an.

- Lobby-Liste im Dialog „Lobby beitreten“ heißt jetzt „Offene Lobbys“ (vorher „Öffentliche Spiele“); öffentliche Spiele laufen nur noch über Lobbys.

32. Update v21.11 – 404-Seite, Ladeanimation, Handy-Menü, Fortschrittsbalken (getestet: `node --check` aller geänderten Dateien, Playwright im Gastmodus auf Desktop und 390 px Breite):
    - `404.html` (GitHub Pages): eigenständige Seite mit Ameisen-Laufanimation, Logo und Weg zurück ins Spiel; lädt keine Spielskripte.
    - Ladeanimation `#loader` in `index.html`/`css/ui.css`: Logo-Puls und zwei laufende Ameisen auf einer Spur; `loadShow()/loadHide()` in `js/ui-core.js`, verwendet beim Start und beim Aufbau einer Kolonie (`js/ui-boot.js` startGame-Wrapper).
    - Cookie-Banner kompakt: eine kurze Zeile, Akzeptieren / Nur nötige / Einstellungen; „Cookie-Einstellungen“ öffnet ihn jederzeit aus den Einstellungen (Reiter Spiel) neu.
    - Handy: `#hdrNav` klappt die Hauptmenü-Leiste als Schublade mit Beschriftungen auf (`body.navopen`); neue Steuerleiste `#mctl` (Ansicht wechseln, Tunnelansicht, Zoom) in `js/game-ui.js`, nur bis 760 px sichtbar.
    - Scroll-Fortschrittsbalken `#pbar` oben, misst Fenster-Scroll und den Inhaltsbereich der Screens (`pbarUpdate()` in `js/ui-core.js`).
    - Passwort-Auge im Anmeldeformular (`#lgPv`, schaltet zwischen password/text).
    - News v21.11 in `DEFAULT_NEWS` und `supabase/schema.sql`.

33. Update v21.12 – Karriere-Karten ohne Stufenzahlen, Rubys fliegen zur Anzeige (getestet: `node --check`, Playwright im Gastmodus):
    - `js/ui-quests.js` `careerCard`: nummerierte Stufenleiste `.cc-steps` entfernt (CSS-Block in `css/ui.css` mit); „Stufe X von Y“, Prozent, Fortschrittsbalken und Abholen-Bereich bleiben.
    - `js/ui-screens.js`: `rubyDisplay()`/`flyBits(rect,html,n,size)` – Symbol fliegt mit der Web Animations API vom Startpunkt (vor dem Neuzeichnen gemessen) zur Rubys-Anzeige des Screens bzw. der Kopfzeile, Ziel poppt auf. Genutzt von `bindClaims` (Rubys aus dem Abholen-Knopf, Anzahl nach Belohnung) und vom Shop-Kauf (`[data-buy]`, fliegendes Vorschau-Symbol). Bei `prefers-reduced-motion` keine Animation.
    - CSS `.flygem`/`@keyframes rubyhit`; News v21.12 in `DEFAULT_NEWS` und `supabase/schema.sql`.
    - News v21.11 und v21.12 sind live in Supabase (`public.news`, über den Supabase-Connector eingespielt; damit sind auch die älteren offenen SQL-Schritte erledigt). Schemastand geprüft: alle Tabellen (clans, clan_*, forum_*, friendships, lobbies, news, profiles, quests, shop_items, Views) und RPCs (buy_item, claim_quest, report_stats, find_lobby, clan_*, forum_*, friend_*) vorhanden, profiles inkl. crown/pattern/ship/bskin/tskin/rskin/clan_id.

34. Update v21.13 (Vollbild, Kolonie-Optik, freies Bauen, Quests ohne Abholen, Clan-Logos) – Playwright geprüft (Vollbild, HUD, Außenposten 3/3, Kreismenü ohne Linien, keine JS-Fehler), `node tests/hud.spec.js`, `tests/solo.spec.js`, `tests/radial.spec.js` grün:
    - Vollbild: `body.ingame` (CSS-Variablen 0, `#top`/`#adrail` aus, Canvas per `fitStage()` seitenverhältnistreu), Kolonie-Dock schwebt als Glasleiste, Werbefläche schwebt als Glasplatte über dem Menühintergrund (`#home{right:0}`), FPS unten links (`#wmFps`), Schutzzeit-Pille `#wmProt`, Bestenliste oben links (`#wmTopLeft`).
    - Bauen: Außenposten bis 3 je Gebiet, frei per Klick (`t.outs`, `startOutpost/placeOutpost`), Hafen an gewählter Küste (`startPort/placePortAt`), Verteidigungslinien komplett entfernt (`renderStructures`, Ringmenü, Bauleiste, Infotexte). Bauen ohne vorherige Gebietsauswahl.
    - Quests: `autoClaim()` + `achieveAnim()`, kein Abholen-Knopf mehr. Clan-Logos: RPC-Parameter `logo` statt `l` (Serverfehler-Toast weg).
    - Kolonie: Himmel mit Dithering/Wolken/Waldkette, Erdrillen und Kiesel am Hügel, neue Kartenbilder (`roleIcon` 108x72), Ameisen kleiner (0.6/0.72) und Blickrichtung folgt jedem Wegpunkt (`faceNext`), Artenwahl als Karten mit Pixelvorschau und Werten, Menühintergrund ohne Grenzlinien.

35. Update v21.14 (Artwahl als Umschalter, Vollbild-Startauswahl, gemeinsame Spiel-Leiste, Erfolge 5 s) – `node --check`, `tests/solo.spec.js`, `tests/hud.spec.js`, `tests/radial.spec.js` grün, zusätzlich per Playwright geprüft (Segmentleisten ohne Bilder, Vollbild-Auswahl 1500×850, `#gTop` in der Kolonie, Erfolgsmeldung per Klick und nach 5 s weg, keine Seitefehler):
    - Artwahl: `spSeg()`/`pickSpecies()` in `js/game-ui.js` (Setup-Panel `#spcList`) und `#hSp` im Hauptmenü – nur noch die drei Namen in einer Segmentleiste, Pixelvorschau entfernt (`drawAntIcon` gelöscht).
    - Startgebiet-Auswahl im Vollbild: `pickStart()` setzt `body.picking`, `frame()` hält `body.ingame` auch während der Auswahl, `fitStages()` läuft ohne laufende Partie; Messung: Canvas 1360×850 bei 1500×850.
    - Spiel-Leiste `#gTop`: Kolonie/Weltkarte als Segmentwahl oben in der Mitte, rechts Uhrzeit, Schutzzeit, Einstellungen und Verlassen – auch im Kolonie-Tab. `#wmTop` aus dem Karten-HUD entfernt, IDs `#wmTime/#wmProt/#wmPing/#wmSet/#wmExit` bleiben; der Bestenlisten-Knopf trägt jetzt das Symbol der Bestenliste selbst.
    - Erfolge: `#qLive`-Knopf im Spiel entfernt (nur noch Auto-Claim); `achieveAnim()` zeigt die Meldung 5 s und lässt sie per Klick sofort schließen.
    - Hüte sitzen auf dem Kopf und drehen sich mit der Laufrichtung der Ameisen (`drawColony`).
    - `tests/hud.spec.js`: Tippfehler `$(` auf `$$(` bei der Bauleisten-Prüfung korrigiert (prüfte vorher nur ein einzelnes Element).
    - News v21.14 in `DEFAULT_NEWS`, `supabase/schema.sql` und live in Supabase eingespielt.

36. Update v21.15 – Hauptmenü mit Kartenbild, Artwahl beim Start, weniger Gegner (geprüft mit Playwright im Gastmodus: Desktop 1400×820 und Handy 390×844, keine Seitenfehler, `node --check` aller geänderten Dateien):
    - Hauptmenü: Das Menü (`#rail`) sitzt jetzt als schmale Glasleiste in der rechten oberen Ecke (ab 900 px absolut positioniert, nur Symbole), der doppelte Profil-Knopf darin ist entfernt – Profil bleibt oben rechts in der Kopfzeile. Unter 900 px bleibt die Leiste links.
    - Hero (`.hhero`) ist kompakt: oben das unverwaschene Kartenbild (`#hMap`, ~156 px hoch, `homePreview()`), darunter Name, Tags, Schwierigkeitsregler und „Neue Karte“. Der Hintergrund (`#homeBg`) wird nur noch einmal gezeichnet (`homeBgDrawn`) und bleibt statisch.
    - Modi (`#hMode`) sind Karten in der Größe der vier Aktionsknöpfe (`.modes` 4 Spalten, `min-height` 96 px = `.hact`), Hero, Modis und Knopfreihe sind alle 760 px breit.
    - Ameisenart-Auswahl (`#hSp`) aus dem Hauptmenü entfernt; `spSeg()`/`pickSpecies()` sitzen jetzt in der Leiste „Wähle dein Startgebiet“ (`#pickSp` in `#pickBar`, `pickTitle()` in `js/ui-boot.js`).
    - Selected-Farbe der Artwahl (`.spseg button.on`) in der Akzentfarbe; Hover für `.btn`, `.ibtn`, `.hact`, `.mode-card`, `#rail button`, `.chip` und `.tab` mit Akzentumrandung und Schein.
    - Gegner starten mit nur einem Gebiet und `PLAYER_START*BOT_START[diffKey]` Truppen (`js/game-world.js`): Leicht 2, Normal 3, Schwer 4 (0,75 / 1 / 1,35 der 3 Starttruppen des Spielers).
    - Angriffs-Leiste der Weltkarte (`.wmsend`) trägt statt Schild ein Schwert (`RIC.sword` in `js/game-radial.js`).
    - `index.html` Versionsparameter auf `v=21.15`; News v21.15 in `DEFAULT_NEWS`, `supabase/schema.sql` und live in Supabase eingespielt.

37. Update v21.16 – Profil/News/Forum in der rechten oberen Ecke (geprüft mit Playwright im Gastmodus: 1400×800, 1100×800, 1920×1080, 1400×650 und 390×760; Knopfleiste jeweils 12 px vom Fensterrand, Werbung beginnt unter der Kopfzeile, Hauptmenü unverändert, keine Seitenfehler):
    - Ab 900 px reicht die Kopfzeile (`#top`) bis zum rechten Fensterrand (`right:0`), dadurch sitzen News, Forum und Profil (`#hdrR`) wirklich in der Ecke statt 176 px davor neben der Werbespalte.
    - Die Werbefläche (`#adrail`) bekommt oben den Platz der Kopfzeile (`padding-top:calc(var(--hh) + 10px)`, `max-height` entsprechend), damit keine Anzeige unter den Knöpfen liegt.
    - Das Hauptmenü (Hero, Modi, vier Aktionen, Menüleiste `#rail`) bleibt unverändert.
    - `index.html` Versionsparameter auf `v=21.16`; News v21.16 in `DEFAULT_NEWS` und `supabase/schema.sql`.

38. Update v21.17 – Menüleiste wieder links (geprüft mit Playwright im Gastmodus: 1400×800 und 390×760, Menü links über die volle Höhe mit Beschriftungen, Hauptmenü wieder mittig, Kopfzeilen-Ecke unverändert):
    - Die v21.15-Umschaltung der Menüleiste nach oben rechts ist zurückgenommen: `#home{flex-direction:row}`, `.hmain{order:1}`, `#rail{order:2}` und der `position:absolute`-Block (≥ 900 px) samt `.hmain{padding-right:calc(var(--adw) + 96px)}` sind entfernt. `#rail` ist wieder die linke Spalte (78 px, Symbole + Beschriftung, Einstellungen unten).
    - Oben rechts in der Ecke bleiben weiterhin News, Forum und Profil (v21.16).
    - `index.html` Versionsparameter auf `v=21.17`; News v21.17 in `DEFAULT_NEWS` und `supabase/schema.sql`.

39. Update v21.18 – ganze Karte in der Vorschau, Chaos 4x, Unlimited 3,5x (geprüft mit Playwright im Gastmodus: 1400×800 in allen vier Modi, 390×760, keine Seitenfehler; `node --check` der geänderten Dateien):
    - `homePreview()` in `js/ui-boot.js`: Puffer in Bildschirmgröße (max. 2× DPR) statt fester 900×300, Hintergrund = dieselbe Karte unscharf gefüllt und abgedunkelt, darüber die ganze Karte mit `Math.min` (contain) zentriert – kein Beschnitt mehr. Neuzeichnen bei Fenstergröße (`resize`).
    - `.hmap` von `clamp(116px,19vh,168px)` auf `clamp(190px,32vh,290px)` erhöht, `#hMap` mit `object-fit:fill` (Puffer passt jetzt zum Rahmen, keine Verzerrung).
    - `MODES` in `js/game-core.js`: `chaos.spd` 3 → 4, `unlimited.spd` 3 → 3,5 (Beschreibungen mit); Anzeige über `spdTxt()` in `js/ui-boot.js` (deutsch „3,5x“).
    - `.hhero`/`.hmap` mit `flex:none` (die Vorschau wurde sonst im hohen Menü zusammengedrückt), `ResizeObserver` + `requestAnimationFrame` zeichnen die Vorschau nach Größenänderungen neu; unter 760 px ist die Vorschau flacher (`clamp(160px,24vh,220px)`) und `.hmain` beginnt oben (`justify-content:flex-start`).
    - `index.html` Versionsparameter auf `v=21.18`; News v21.18 in `DEFAULT_NEWS` und `supabase/schema.sql`.

40. Update v21.19 – mehr Wasser auf allen Karten (gemessen über je 8 Karten in Klassisch und Unlimited: Landanteil 0,29–0,33 statt 0,38–0,47, Küstenabstand 6–9 bzw. 10–12 Zellen; Playwright-Gastmodus: Vorschau und Weltkarte gesichtet, Partie startet, 18–20 Gebiete, 7 Bots, keine Seitenfehler):
    - `buildMap` (`js/game-core.js`): Schwellwert 0,55 → 0,62, radialer Abfall 0,78 → 0,62, Randabstand 6 % statt 3 Zellen, zusätzlich Wasserring `max(4, min(GW,GH)*0,09)` nach `fillLakes` (Land wird dort entfernt, danach erneut größte zusammenhängende Fläche).
    - Landgrenzen für die Kartensuche auf `1500*SC … 2900*SC` gesenkt; Gebietsabstand der Startpunkte 10,5 → 9,2 und Mindestfüllung 75 % → 90 %, damit trotz kleinerer Landfläche wieder ~20 (Unlimited ~70) Gebiete entstehen.
    - `index.html` Versionsparameter auf `v=21.19`; News v21.19 in `DEFAULT_NEWS` und `supabase/schema.sql`.

41. Update v21.20 – Kartenvorschau im Hauptmenü randlos:
    - `homePreview()` (`js/ui-boot.js`): unscharfer Cover-Hintergrund und dunkler Schleier entfernt. Die Karte wird jetzt auf Höhe (bzw. Breite) eingepasst und der Rest der Fläche mit echten Meerzellen im selben Raster gefüllt (`hash2`-Farben `#2c6a93`/`#2a6390` + weiße Wellenstriche, Seed `M.seed`), darunter eine Meeres-Grundfläche. Dadurch keine Balken/Kanten mehr, auch bei 758×255 (Seitenverhältnis 2,97 gegen Karte 1,6).
    - Geprüft per Playwright-Gastmodus bei 1920×1080, 1400×800, 1000×700, 760×700, 430×760: Randpixel der Vorschau sind Meerblau (42,99,144 u. ä.) statt dunkler Balken, Bildmitte Land, keine Seitenfehler; Screenshots gesichtet.
    - `index.html` Versionsparameter auf `v=21.20`; News v21.20 in `DEFAULT_NEWS` und `supabase/schema.sql`.

42. Update v22 – Einfrieren behoben, gewählter Raum markiert, Bestenliste über die Kopfzeile:
    - `frame()`/`tick()` (`js/game-ui.js`): Zeichenschleife getrennt; ein Fehler im Frame wird abgefangen (`console.error`, max. 3 Meldungen) und der nächste Frame immer angefordert. Vorher riss jede Ausnahme in Update oder Zeichnen die rAF-Kette ab und das Spiel blieb stehen, während die Tabs weiter reagierten.
    - `nextFrame` (`js/game-settings.js`): im MessageChannel-Pfad ist jeder Callback einzeln abgesichert, damit der Taktgeber ohne VSync nicht stirbt.
    - Dock (`css/ui.css`): `#viewColony #dock .card.sel` markiert den gewählten Raum mit goldenem Rahmen, warmer Fläche, Glow und ✓-Badge; `:hover` gilt nur noch für nicht gewählte Karten, sonst überdeckte der Hover die Markierung.
    - Bestenliste (`js/game-hud.js`, `css/ui.css`): der freistehende Knopf `#wmLbT`/`#wmTopLeft` ist entfernt. Die Kopfzeile der Bestenliste ist jetzt ein `<button class="wmh">` mit Chevron und schaltet `ST.hideLb`; eingeklappt bleibt nur die Kopfzeile (`.shut` blendet Tabelle und „+“ aus). Panel sitzt dadurch auf `top:10px`.
    - Geprüft per Playwright-Gastmodus: Kopfzeile ist `BUTTON`, Klick klappt zu (Höhe 47 px, Tabelle `display:none`) und wieder auf; Fehler-Injektion in `updateWorld` (2 Würfe) – Spielzeit läuft weiter (4,53 s → 7,50 s), `frame.errs=2`, keine `pageerror`; gewählte Raumkarte `rgb(255,208,138)` und ✓ auch mit Hover auf Nachbarkarte. Screenshots von Bestenliste offen/zu und Dock gesichtet.
    - `index.html` Versionsparameter auf `v=22`; News v22 in `DEFAULT_NEWS` und `supabase/schema.sql`.
43. Update v23 – AntWars +, Kosmetik-Stufen, neuer Shop, freies Bauen, eckige Wege (geprüft: `node --check` aller geänderten Dateien, `node tests/solo.spec.js`, `hud.spec.js`, `radial.spec.js` grün im Gastmodus; Shop/Inventar/Profil per Playwright-Skript durchgeklickt):
    - Bauen ohne Limit: `OUT_MAX`, `WALL_MAX` und die Hafen-Einmaligkeit entfernt (`js/game-sea.js`, `js/game-radial.js`, `js/game-hud.js`, `js/game-ui.js`). Außenposten kosten jetzt steigend (`outCost(n)` in `js/game-world.js`, +75 % je Stück), Wälle verstärken bis ×7 (`1+0,5·min(12,n)`). Häfen liegen als `t.ports[]` mit `t.port` als Alias auf `ports[0]`; Schiffe je Hafen 3, so viele Häfen wie du willst (`game-sea.js`, `game-trade.js`, `game-radial.js`, Tooltip in `game-ui.js`). Alle eigenen Gebiete erzeugen Truppen, kleine Städte langsamer (Größe × 0,012 + 0,05 je Außenposten).
    - Wege: Glättung raus, `buildLink` nimmt nur noch `cellPos`-Punkte, `roadStroke` zeichnet mit `lineCap='square'`/`miter` – eckige Kreuzungen wie in den Bildern (`js/game-trade.js`, `js/svgart.js`).
    - Kolonie: `drawCaves` zeichnet nur den sichtbaren Ausschnitt (Kamera-Rechteck), `updateSide()` läuft im Vollbild nicht mehr; der unscharrfe Hintergrund hinter dem Spielfeld (`.stagebg`, Canvas-Abzug in `js/game-ui.js`) füllt die Ränder links/rechts.
    - Kosmetik in Stufen (`js/backend.js`): `TIERS`/`TIER_ORDER`, Stufe automatisch aus der Preisspanne je Art, „Am beliebtesten“-Band auf dem epischen Stück, 16 neue Plus-Stücke (2 je Art: Pharaonenkrone/Nebelkappe, Omega-/Polarlicht-Krone, Plus-/Polarlicht-Muster, Leviathan/Nebelgaleone, Aurum/Leer-Skins für Gebäude, Händler, Wege, AntWars+/Goldene-Kolonie-Flaggen). SVGs erzeugt (`scripts/gen-skins.js` → `img/skins/...`), Muster in `js/cosmetics.js`.
    - AntWars +: 900 Rubys / 30 Tage (`PLUS_COST`, `PLUS_DAYS`), `Remote.buyPlus` (RPC `buy_plus`), `Local.buyPlus`, `AW.plusActive`; Plus-Artikel sind nicht mit Rubys kaufbar (`buy` sperrt sie) und stehen nicht in `shop_items`. `+` vor dem Namen, Clan-Tag dahinter (Header, Profil, Rangliste).
    - Shop neu (`js/ui-screens.js`): Reiter „Kosmetik“ / „AntWars +“, darunter Arten und Stufenfilter, Karten mit Stufenfarbe, Preis-Button, Band; Detailansicht mit großem Vorschaufenster, Stufen-Badge, Vorschlägen derselben Art und „Es fehlen X“ → „Zu den Quests“. Plus-Reiter zeigt die Mitgliedschaftskarte und alle 16 Stücke.
    - Inventar neu: Slot-Liste entfernt, zwei Tabs (Kosmetik / AntWars +), Artenzeile, „+N Mehr im Shop“-Karte mit „Ansehen“ und Shop-Knopf oben rechts.
    - Profil: Karte für AntWars + (Status/Aktivierung) und Knopf „Konto wechseln“ (`AW.switchAccount`), `?v=23` in `index.html`.
    - CSS (`css/ui.css`, Abschnitt v23): Radien von Werbespalte und Screens vereinheitlicht (`#adrail .ad` 20 px, `#scr` bis `right:0` mit Innenabstand), mehr Abstand zwischen „Karte“-Label und Kartenbild (`.hbody`), Stufen-/Shop-/Modal-Styles.
    - Quests: Täglich 20/25/30/35/40 (Bonus 100), Wöchentlich 50/65/80/100 (Bonus 250) – im Client (`QUESTS`) und in `supabase/schema.sql` (v23-Block löscht Tages-/Wochenquests und legt sie neu an).
    - Datenbank: v23-Block in `supabase/schema.sql` am 28.11.2026 im Projekt `hkrnduhssueuijveffof` ausgeführt – `profiles.plus_until` angelegt, `buy_plus()` (900 Rubys, +30 Tage ab bestehendem Ende, 16 Plus-IDs in `owned`) angelegt und für `authenticated` freigegeben, Tages-/Wochenquests auf die 11 aktuellen IDs mit den neuen Belohnungen gebracht (20 veraltete v21.1-Zeilen entfernt, Karriere 150 Stufen unverändert), News v23 vorhanden. Per SQL geprüft: Spalte, Grant und Belohnungen stimmen; `buy_plus()` läuft mit unbekannter User-ID auf „Profil fehlt“ (echte Rubys unangetastet). `tests/worldupdate.spec.js` schlägt schon vor diesem Update fehl (Tunnel-Ziehen und erwartetes „line“-Segment im Bauen-Menü, beides seit v21.13 nicht mehr vorhanden) – mit `git worktree` gegen HEAD gegengeprüft, keine Regression.

- v26: Gegner-Städte erzeugen Truppen wie der Spieler (`updateWorld`: 0,012×Zellen + 0,05×Außenposten, Maximum wie beim Spieler); `DIFFS.regen` skaliert (Leicht 0,7 / Normal 1 / Schwer 1,3). News v26.
- v27: Gegner-Hauptstädte erzeugen keine Truppen, kleine Gegner-Städte nur 0,003×Zellen + 0,02×Außenposten pro s (× `DIFFS.regen`); Spieler unverändert. News v27.
- v28: Flagge Costa Rica (`cr` in flags.js/backend.js/schema.sql), Suchfeld in den Flaggen-Reitern von Shop und Inventar (`flagSearchBox`/`flagSearchBind` in ui-screens.js). News v28.
- v29 (Sicherheitsprüfung 2026-11-29): Namen im Spiel escaped (`esc` in game-ui.js, `cleanName` ohne `<>`), Profil-Schreibzugriff nur auf `PROFILE_WRITABLE`, Lobby-Insert mit Whitelist, Content-Security-Policy + Referrer-Policy als Meta-Tag in index.html, kein Inline-Handler mehr, `package.json` + `.github/dependabot.yml` (überwachen supabase-js), Verifizierungs-Meta-Tag. Weltflaggen `de` und `cr` sind „ultimativ“ (`PLUS_FLAGS`, nur AntWars +). Migrationen liegen in `supabase/migrations/` und sind NOCH NICHT eingespielt (Schreibrechte auf Ranglisten-Views!). News v29.
- v30: Eigene Hauptstadt erzeugt keine Truppen mehr, jedes andere eigene Gebiet genau 1 Ameise pro Spielminute (`updateWorld` in `js/game-world.js`, vorher 0,012×Zellen + 0,05×Außenposten pro Sekunde). Shop-Vorschauen (`js/cosmetics.js`): `drawSkin` markiert das Canvas mit `dataset.pending`, wenn das Skin-SVG noch lädt; `pvCanvas` zeichnet alle 250 ms nach, bis das Bild da ist – vorher blieben Hüte/Kronen/Schiffe/Gebäude bis zum Neuladen leer, weil nach dem Bild-`onload` nichts neu zeichnete. News v30, `?v=30` in `index.html` (SQL-Block noch nicht eingespielt).
  - v30 (Nachtrag Sicherheit): `js/frame-guard.js` sperrt Fremd-Frames (GitHub Pages kann weder `X-Frame-Options` noch `frame-ancestors` per Header setzen; als externe Datei, weil die CSP kein Inline-Skript erlaubt).
- v31: Schwierigkeits-Schiebregler im Hauptmenü (`js/ui-boot.js`, `css/ui.css`) statt `<input type=range>` + `.hmarks`: Verlauf Grün→Türkis→Blau→Violett als Füllung (per `clip-path` bis zum Griff), 7 Punkte als Marken (nur auf der Füllung sichtbar), weißer 28-px-Griff mit Leuchten in der Farbe der Stufe, Stufenname im Regler (links dunkel, rechts hell, mit Punkt an der Außenseite). Magnetisches Einrasten: innerhalb von 15 px zieht der Griff in die Stufe, beim Loslassen springt er animiert zum nächsten (`dslPos`/`dslPaint`/`dslSync`/`bindDiffSlider`). Maus, Touch (Pointer-Events, `touch-action:none`), Pfeiltasten, Pos1/Ende; `role="slider"` mit `aria-valuenow`. Geprüft per Playwright: Ziehen → „Schwer“, Pfeiltaste → „Normal“, Ziehen nach links → „Leicht“ (`#hTags` aktualisiert), keine Seitenfehler, 390 px ohne Überlauf. News v31, `?v=31`.
- v32: Kein automatisches Abholen mehr (`js/ui-quests.js`): `autoClaim()` entfernt, erreichte Quests zeigen in Liste und Karriere-Karte einen Knopf „Abholen“ (`data-claim`, `bindQClaims`), der erst dann `AW.claim` aufruft; `qCheck`/`setInterval` in `js/ui-boot.js` entfernt. Die Meldung „GESCHAFFT … +X Rubys“ (`.qAch`) sitzt jetzt oben rechts (`right:12px`, `top:calc(var(--hh) + 14px)`, Animation nur noch in Y), nicht mehr mittig. `css/ui.css`, `js/i18n-en.js` („Abholen“). News v32, `?v=32`. Live-DB: v26–v32-News, `20261129_flags_ultimate.sql` und `20261129_security_hardening.sql` am 29.11.2026 per Supabase ausgeführt (rate_hits/redeem_fail, 7 Trigger, 4 Constraints, neues redeem_code; de/cr nur noch mit AntWars+).
- v33: Uhr und Schutzzeit in der Spiel-Leiste (`#gTop`) liefen nur bei Interaktionen mit, weil `updateHud()` nur bei Klicks/`setView` aufgerufen wurde. Neu `hudClock()` in `js/game-hud.js` (setzt `#wmTime` und `#wmProt`/`#wmProtT`), aufgerufen aus `updateHud()` und alle 0,2 s aus `refreshLive()` in `js/game-ui.js` – damit ticken beide in Kolonie und Weltkarte. News v33, `?v=33`.
- v34: Gegner wieder aktiv (`js/game-world.js`): Auch die Hauptstädte der Bots erzeugen Truppen (`rate` 0,09 × `DIFFS.regen`, Fassungsvermögen `max(10, Zellen×0,5)+12+3×Außenposten`) – vorher besaßen Gegner am Start nur ihre Hauptstadt und kamen deshalb seit v27 nie über die Angriffsreserve. Neutrale Gebiete brauchen für Bots nur noch `D.ratio-0,25`, damit sie Land erobern. Wege zum Gegner (`js/game-trade.js`): `wantLinks` legt je eigenem Grenzgebiet einen Weg zum nächsten Gegner an (`x…`), `buildFoeLink` sucht die Grenzzelle über `M.bp` und läuft über eigene Zellen bis zur Grenze; ab dort zeichnet `roadDraw` die Reststrecke in `RFOE` (Feldweg-Textur, andere Farbe), Händler fahren dort nicht. Händler (`enterNode`) liefern jetzt `TRADE.amt` (2) Erde **oder** Blätter und schreiben die Menge als schwebende Zahl über das Gebäude (`addFloat` an `nodePt`). AGENTS.md mit „Before shipping“-Abschnitt angelegt, gleicher Abschnitt auch in CLAUDE.md. News v34, `?v=34`.
- v35: Sicherheitsfunde des Shippable-Scans (`npx shippable-dev scan`, 29.11.2026) behoben: Lobby-Codes im Gastmodus kommen aus `crypto.getRandomValues` statt `Math.random` (`rid()` in `js/backend.js`); `SELECT` auf `leaderboard_clans`, `leaderboard_players` und `player_of_day` für `anon` entzogen, `authenticated` behält es (`supabase/migrations/20261129_leaderboard_grants.sql`, live eingespielt, ACL geprüft: `anon=m`, `authenticated=rm`). Nachscan: 0 critical, 0 high (vorher 1 critical, 1 high), 3 medium (SECURITY DEFINER: `buy_plus`, `set_username`, `redeem_code` – prüfen `auth.uid()`, aber ohne `search_path=''`), 5 low. News v35, `?v=35`. Hinweis: Der Scan der Live-URL verlangt ein Verifikations-Meta-Tag auf `https://luistico12.github.io` (Wurzel-Repo), deshalb lokal gescannt.
- v36: Wege zum Gegner brechen nicht mehr an der Grenze ab (`js/game-trade.js`). Die Wegsuche ist jetzt allgemein (`routeCells(from,to,ok)`, `landRoute` nutzt sie mit eigener Landbedingung); `buildFoeLink` sucht hinter der Grenzzelle einen Weg durch das Gegnerland bis zur gegnerischen Hauptstadt (`routeCells` mit `T[M.tid[i]].owner===u.owner`) und endet am Hauptstadt-Punkt (`cityPt(u)`); gibt es keinen durchgehenden Weg, läuft `foeStub` bis zu 12 Zellen weit ins Gegnerland. `roadDraw` zeichnet den Gegnerteil in der Standard-Weg-Textur (`skinOf('rskin','default')`) mit der Flaggenfarbe des Gegners (`l.eo`), statt in der braunen Feldweg-Textur (`RFOE` entfernt) – der Weg wirkt dadurch durchgehend. Geprüft per Playwright: Foe-Link `x4-19`, `ownL` 80, `L` 150, Ende exakt am Hauptstadt-Punkt, `eo` 1, Zeichnen ohne Fehler; `tests/solo.spec.js` grün. News v36, `?v=36`.
