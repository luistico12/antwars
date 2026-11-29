/* Clickjacking-Schutz ohne HTTP-Header (GitHub Pages kann keine Header setzen):
   Die App läuft nie in einem fremden Frame. Externe Datei statt Inline-Skript,
   damit die Content-Security-Policy ohne 'unsafe-inline' greifen kann. */
(function () {
  if (window.top === window.self) return;
  try { window.top.location.replace(window.self.location.href); } catch (e) { /* fremder Frame: Zugriff verboten */ }
  document.documentElement.style.display = 'none';
})();
