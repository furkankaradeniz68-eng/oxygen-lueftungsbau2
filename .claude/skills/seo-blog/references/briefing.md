# Firmen-Briefing (Google Doc)

Jede Website beginnt mit einem Briefing, die Routine kommt ganz am Schluss. Der Nutzer trägt dort ein, was er über die Firma weiß, Claude ergänzt, was öffentlich
zu finden ist. Daraus entstehen Fakten, Themenplan und Artikel. Ohne gutes Briefing klingt jeder Artikel austauschbar.

Vorlage im Google Drive des Nutzers: Datei-ID `1-v9u40y1k73TorCYd_CewDbzan0Lkra6vqDLxwEP5ws`, Ordner "SEO-Blog-Briefings"
(`1JRwvqhb5zzpqiuQyCXhmvNK33tzwkEn4`).

## 1. Anlegen

1. Im Ordner nach einem vorhandenen Briefing der Firma suchen. Gibt es eins, dieses verwenden.
2. Website, Projektordner und vorhandene Unterlagen lesen. Danach die Wettbewerber recherchieren: ihre Websites wirklich
   öffnen, Sitemap und Blog ansehen, Stärken und Lücken notieren. Nur behaupten, was gesehen wurde, mit Datum.
3. Das Briefing **vorausgefüllt** anlegen: gleicher Aufbau wie die Vorlage, als HTML über Google Drive (`text/html` wird zu einem
   Google Doc). Herkunft in Klammern dazuschreiben (Website, Fragebogen). Eigene Ideen mit "Vorschlag:" kennzeichnen.
4. Widersprüche zwischen Quellen als Frage in Abschnitt 9 stellen, nicht selbst entscheiden.
5. Dem Nutzer den Link geben und sagen, welche Abschnitte nur er füllen kann: 3 (Kundenfragen) und 4 (eigene Beispiele).

Nicht ins Briefing: Passwörter, Steuernummern, Bankdaten, private Daten von Kunden. Stehen sie in den Unterlagen, weglassen.

Google Drive kann Dokumente anlegen und lesen, aber nicht bearbeiten. Ohne Google-Docs-Verbindung Ergänzungen im Chat nennen und
den Nutzer eintragen lassen. Kein zweites Dokument für dieselbe Firma anlegen, sonst ist unklar, welches gilt.

## 2. Freigabe

Oben steht **Status**. Erst bei "Freigegeben" geht es weiter. Eine Freigabe oder Antworten im Chat zählen genauso. Lässt der
Nutzer Abschnitte bewusst leer, das in `fakten.md` vermerken und nicht erneut fragen. Vorher nur Rückfragen und Recherche, keine Artikel. Reicht der
Inhalt trotz Freigabe nicht (Abschnitt 3 oder 4 leer), das offen sagen und gezielt 2 bis 3 Fragen stellen.

## 3. Übernehmen

- Bestätigte Angaben mit Quelle "Briefing, Datum" nach `.seo-blog/fakten.md`
- Profil, Ton, Wettbewerber, Rhythmus nach `.seo-blog/config.json`, dazu `briefing.url` und `briefing.stand`
- Themenwünsche als Kandidaten in den Modus **themen**

Einträge mit "Vorschlag:" gelten durch den Status "Freigegeben" als angenommen. Unbeantwortete Fragen aus Abschnitt 9 bleiben
gesperrt: Aussagen dazu kommen in keinen Artikel.

## 4. Aktuell halten

Vor jedem Artikel, falls Google Drive erreichbar ist: Änderungsdatum des Briefings mit `briefing.stand` vergleichen. Ist es neuer,
Änderungen übernehmen. Ist Drive nicht erreichbar, mit `fakten.md` weiterarbeiten und das im Bericht erwähnen.
