# Einrichten

Einmal pro Website. Ziel: Nach der Einrichtung kann jeder Lauf ohne Rückfragen arbeiten.

## 1. Selbst herausfinden, was geht

Erst Website und Projekt lesen, dann fragen. Aus Startseite, Leistungsseiten, Über uns, Impressum und Sitemap lassen
sich Name, Leistungen, Region, Sprache und Tonfall meist ablesen. Plattform erkennen:

- `package.json` mit `next`, `astro` usw.: Repository-Website. Projektregeln (`AGENTS.md`, `CLAUDE.md`) beachten.
- `/wp-json/` antwortet: WordPress
- `cdn.shopify.com` im Quelltext: Shopify
- `static.wixstatic.com` im Quelltext: Wix

## 2. Briefing übernehmen

Das freigegebene Briefing ist die Grundlage, siehe [briefing.md](briefing.md). Im Chat nur noch fragen, was dort fehlt und die
Arbeit blockiert.

`sensibel: true` setzen, wenn die ganze Website von Gesundheit, Recht, Steuern, Finanzen oder Sicherheit handelt. Betrifft es nur
einzelne Themen, diese weglassen oder nur mit Aussagen aus Primärquellen schreiben. `freigabe_noetig: true` nur setzen, wenn der Nutzer ein
Thema selbst lesen will: Die Vollautomatik überspringt es.

## 3. Dateien anlegen

`.seo-blog/config.json` und `.seo-blog/themen.json` nach den Vorlagen in `assets/`, dazu `.seo-blog/fakten.md`:

```markdown
# Bestätigte Fakten

- Einsatzgebiet: Düsseldorf und 30 km Umkreis (Quelle: Startseite, 12.01.2027)
- Anfahrt kostenlos ab 200 € Auftragswert (Quelle: Inhaber, Chat 12.01.2027)
```

`.seo-blog/` darf nicht im öffentlich ausgelieferten Ordner liegen (`public/`, `dist/`).

## 4. Blog-Grundlage prüfen

Ohne diese Teile bringt der beste Artikel nichts. Was fehlt, zuerst im Stil der Website bauen:

- Übersichtsseite `/blog` und Artikelseite, im Menü oder Footer verlinkt
- Titel, Beschreibung, Canonical und Open-Graph-Bild je Artikel
- Titelbild über dem Artikel und in der Übersicht, siehe [titelbild.md](titelbild.md)
- `BlogPosting`-Schema mit Autor, Datum und Bild
- Artikel landen automatisch in `sitemap.xml`, `robots.txt` sperrt sie nicht
- Artikel mit Datum in der Zukunft bleiben unsichtbar, auch in Sitemap und RSS, und erscheinen am Termin von selbst
- Text steht im ausgelieferten HTML und wird nicht erst im Browser nachgeladen

Search Console ist kostenlos und die wichtigste Messquelle. Ist sie nicht eingerichtet, dem Nutzer empfehlen.

## 5. Themenplan und erster Artikel

Modus **themen** ausführen, dann den ersten Artikel schreiben und veröffentlichen. Kommen vom Nutzer Korrekturen am Tonfall, in
`config.json` unter `tonfall` festhalten. Nicht auf eine Abnahme warten.

## 6. Routine

Pflichtschritt direkt nach dem ersten Artikel, siehe [rhythmus.md](rhythmus.md). Immer in der Cloud. Ohne anderen Wunsch: mittwochs 13:00 Uhr,
Schreiben und Veröffentlichen im selben Lauf, Modus `live`. Dafür muss das Projekt auf GitHub liegen. Fehlt es dort, ein privates Repository anlegen. Ergebnis in `veroeffentlichung` und `rhythmus` festhalten, Probelauf auswerten, dem Nutzer den Link zur Routine geben.
Besonderheiten der Website (Kopfdaten, Bilder, Build, Git-Autor) in `.seo-blog/ablauf.md` schreiben, damit jeder Lauf sie kennt.
