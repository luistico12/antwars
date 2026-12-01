-- ============ v43: Abholen ist wieder ein großer Knopf über das ganze Feld ============
-- Nur News; Oberfläche: js/ui-quests.js (rewardPill, careerCard) und css/ui.css (Abschnitt v43).
-- Am 1.12.2026 eingespielt.
insert into public.news (version, title, body)
select 'v43', 'Erfolge: großer Abholen-Knopf über das ganze Feld', 'Belohnungen holst du auf der Erfolge-Seite wieder mit einer großen orangen Taste ab, die das ganze Feld füllt – in den Tages- und Wochenquests genauso wie in den Karriere-Karten. Der Knopf glänzt wie in der Vorlage, poppt beim Drücken auf, und die Rubys fliegen danach zu deiner Anzeige.'
where not exists (select 1 from public.news where version = 'v43');
