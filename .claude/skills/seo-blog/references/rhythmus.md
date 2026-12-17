# Rhythmus und Routine

Ziel: Am festgelegten Tag erscheint verlässlich ein Artikel, ohne dass der Nutzer etwas tun muss und ohne dass sein Mac läuft.

1. **Schreiben**: Die Cloud-Routine läuft `schreiben_tage_vorher` Tage vor dem Termin, bei Mittwoch also montags.
2. **Prüfen**: Prüfskript, Fakten gegen Quellen, Build. Ein Fehler, der sich nicht beheben lässt, stoppt die Veröffentlichung.
3. **Erscheinen**: Der Artikel trägt sein Datum `erscheint_am`. Die Website zeigt ihn erst ab diesem Zeitpunkt.

## Vollautomatik ohne Freigabe (Standard)

Niemand liest gegen. Deshalb gilt: Im Zweifel erscheint kein Artikel statt eines falschen. Jede Aussage steht in `fakten.md` oder in
einer im selben Lauf geöffneten Quelle, Recht, Preise und Gesundheit nur aus Primärquellen. Der Abstand zwischen Schreiben und Erscheinen
bleibt, damit der Nutzer eingreifen kann, wenn er möchte. Er muss es nicht.

Nur wenn der Nutzer für eine Website eine Freigabe je Artikel wünscht: Modus `entwurf`, die Routine legt einen Pull Request an, und ohne
seine Freigabe erscheint am Termin nichts.

## Termin technisch umsetzen

- **Next.js**: Artikel mit Datum in der Zukunft in Übersicht, Artikelseite, Sitemap und RSS ausfiltern und die Seiten regelmäßig
  neu rendern, siehe [plattformen.md](plattformen.md) (kein ISR für Artikelseiten).
- **Rein statische Seiten**: Sie brauchen am Termin einen neuen Build, zum Beispiel über eine geplante GitHub Action.
- **WordPress**: kann Termine von Haus aus.

Zeitzone ausdrücklich festlegen (Europe/Berlin). Server rechnen meist in UTC.

## Wie oft?

| Wunsch | Schreib-Routine |
| --- | --- |
| Jeden Mittwoch | montags: `0 8 * * 1` |
| Etwa alle 3 Tage | zwei feste Tage, Erscheinen Montag und Donnerstag: `0 8 * * 2,6` |

`*/3` im Tagesfeld meiden: Der Zähler beginnt jeden Monat neu, am Monatswechsel liegen die Artikel dann zu dicht.

Einmal pro Woche ist der Standard. Öfter nur, wenn genug Themen mit eigenem Beitrag da sind. Ein lokaler Betrieb hat oft 20 bis 40
echte Fragen, keine 120. Gehen die guten Themen aus, seltener schreiben oder auffrischen, nicht strecken. Nach 8 bis 12 Wochen in
der Search Console prüfen, was wirkt, und danach entscheiden.

## Routine anlegen

Immer als **Cloud-Routine** (Skill `schedule`, Werkzeug `RemoteTrigger`), eine pro Website. Nie als geplante Aufgabe der Desktop-App
(`create_scheduled_task`): Sie läuft nur bei eingeschaltetem Mac, offener App und angeschlossener Festplatte und kann an Berechtigungsfragen
hängen bleiben. Lokal nur, wenn der Nutzer es ausdrücklich verlangt. Geht die Cloud nicht, den Grund nennen und lösen, nicht still auf lokal
ausweichen.

1. **Doppelte vermeiden.** Vorhandene Cloud-Routinen und lokale Aufgaben auflisten. Gibt es für die Website schon eine, diese anpassen.
2. **Projekt auf GitHub.** Skill, `.seo-blog/` und Blog müssen auf dem Hauptzweig liegen:
   `cp -R ~/.claude/skills/seo-blog <projekt>/.claude/skills/`, dann committen und pushen. Die Cloud sieht nur, was dort liegt. In
   `ablauf.md` dürfen keine Pfade vom Mac stehen.
3. **Anlegen** mit dem Auftragstext aus [../assets/routine-auftrag.md](../assets/routine-auftrag.md). Cron mit `CRON_TZ=Europe/Berlin`,
   Modell `claude-sonnet-5-5`, Werkzeuge Bash, Read, Write, Edit, Glob, Grep, WebSearch, WebFetch, Skill, ToolSearch, von den verbundenen
   Diensten nur Google Drive zum Lesen.
4. **Probelauf** starten und selbst prüfen: Protokoll, Commit auf dem Hauptzweig mit richtigem Autor, nur Artikel und `.seo-blog/` geändert,
   Veröffentlichung erfolgreich, Artikel inhaltlich und sprachlich gut, vor dem Termin 404. Schreibt der Probelauf den nächsten Artikel
   schon auf Vorrat, kann der erste reguläre Lauf wegen `rhythmus.vorrat` nichts schreiben. Das ist richtig so und gehört in den Bericht.
5. **Alte Aufgabe abschalten.** Gab es vorher eine lokale, sie erst nach dem gelungenen Probelauf pausieren.
6. Dem Nutzer den Link zur Routine und den ersten Termin nennen.
