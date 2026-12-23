# Ablauf für diese Website (verbindlich)

## Wo was liegt
- Artikel: `api/_blog/artikel/<slug>.md`, Dateiname = `slug`. Vorbild ist der neueste Artikel dort.
- Die Seite `/blog/<slug>` entsteht bei jedem Aufruf aus der Datei. Vor `erscheint_am` liefert sie 404, danach erscheint sie von selbst, auch in der Übersicht und der Sitemap. Es ist kein zweiter Push nötig.
- Titelbilder: `assets/blog/<slug>.jpg`.
- Nie ändern: alles außerhalb von `api/_blog/artikel/`, `assets/blog/` und `.seo-blog/`. Auch nicht `render.js`, `shell.html`, `site.json`, HTML-Seiten, CSS oder `package.json`.

## Kopf des Artikels
Pflichtfelder: `title` (höchstens 60 Zeichen), `description` (120 bis 155 Zeichen), `slug`, `erscheint_am`, `bild`, `bild_alt`, `bild_nachweis`. `og` nur bei einem Ersatzbild.
- `erscheint_am` immer mit Zeitzone: `2027-01-13T13:00:00+01:00`, in der Sommerzeit (Ende März bis Ende Oktober) `+02:00`.
- `aktualisiert_am` nur beim Auffrischen, gleiches Format.
- Keine H1 im Text, der Titel wird als H1 ausgegeben. Autor ist immer die Firma, kein Feld nötig.

## Titelbild
Jeder Artikel bekommt ein eigenes Bild nach `.claude/skills/seo-blog/references/titelbild.md`:
```bash
pip install pillow
python3 .claude/skills/seo-blog/scripts/titelbild.py --check
python3 .claude/skills/seo-blog/scripts/titelbild.py --out assets/blog/<slug>.jpg --prompt "..."
```
Kopf: `bild: /assets/blog/<slug>.jpg`, `bild_alt` beschreibt das Sichtbare, `bild_nachweis: "Symbolbild, mit KI erstellt"`, kein `og`. Nie als echtes Projekt, Team oder Kunden ausgeben. Das Bild wird auf dem Desktop oben und unten leicht beschnitten (21:9), Wichtiges gehört in die Mitte. Warnwesten, Jacken, Helme und Pläne genau ansehen: Dort entsteht leicht Fantasieschrift. Im Prompt „plain unmarked safety vest“ schreiben oder die Weste weglassen.

Klappt die Erzeugung nicht, eines dieser vorhandenen Bilder mit passendem `og` nehmen. Der Nachweis bleibt gleich, nicht zweimal nacheinander dasselbe Bild:

| Thema | bild | og |
| --- | --- | --- |
| Bauleitung, Schriftverkehr | /assets/phase9/hero-einsatzmodelle.webp | /assets/og/einsatzmodelle.jpg |
| Lüftung, Reinigung, Brandschutz | /assets/phase10/hero-lueftung.webp | /assets/og/lueftung-klimatechnik.jpg |
| Anlagenbau, Abnahme | /assets/phase10/hero-anlagenbau.webp | /assets/og/anlagenbau.jpg |
| Planung, Aufmaß, Dokumentation | /assets/phase8/hero-cad.webp | /assets/og/cad-tga-planung.jpg |
| Rohrleitung | /assets/phase8/hero-rohrleitung.webp | /assets/og/rohrleitungsbau.jpg |

## Inhalt
- Sie-Form, sachlich, praxisnah, direkt. 700 bis 1200 Wörter, gern Tabelle oder Checkliste.
- Keine Rechtsberatung. Bei VOB, BGB und HOAI nur den Wortlaut aus der geöffneten Quelle erklären und am Ende den Hinweis wie im ersten Artikel setzen.
- Gesetzes- und Vertragstexte im Original lesen, nicht nur über WebFetch, das fasst zusammen: `curl -sL <url>` und den ganzen Paragrafen mit allen Absätzen lesen, auf die sich der Artikel stützt. Aufzählungen in Regeln nicht verkürzen.
- Aussagen wie „besonders oft“, „häufig“ oder „die meisten“ nur mit Quelle.
- Brandschutz-Anforderungen nur mit Norm, Zulassung oder Herstellerunterlage als Quelle.
- Gesperrt: Arbeitnehmerüberlassung, Personaldienstleistung, Zeitarbeit, Leiharbeit. Auch nicht am Rand erwähnen. Geht ein Thema nicht ohne, überspringen.
- Interne Ziele: /leistungen, /lueftung-klimatechnik, /anlagenbau, /rohrleitungsbau, /cad-tga-planung, /einsatzmodelle, /kontakt und bereits erschienene Artikel. Mindestens zwei, davon einmal /kontakt.
- Passt der neue Artikel zu einem älteren, dort einen Link auf den neuen setzen, aber erst wenn der neue schon erschienen ist.

## Prüfungen vor jedem Push
```bash
npm ci
node api/_blog/pruefen.js
python3 .claude/skills/seo-blog/scripts/check_post.py api/_blog/artikel/<slug>.md --keyword "<haupt-keyword>" --themen .seo-blog/themen.json --site https://www.oxygen-lueftungsbau.de --webroot .
git status --short
```
Beide Prüfungen müssen ohne Fehler enden. `git status` darf nur Dateien aus `api/_blog/artikel/`, `assets/blog/` und `.seo-blog/` zeigen.

## Git
- Branch `main`, jeder Push geht sofort online. Kein Pull Request, kein force push.
- Autor wie beim Besitzer setzen, weil Vercel andere Autoren blockieren kann:
```bash
git config user.name "$(git log -1 --author='Furkan Karadeniz' --format=%an)"
git config user.email "$(git log -1 --author='Furkan Karadeniz' --format=%ae)"
```
- Commit-Nachricht auf Englisch, zum Beispiel `Add blog article: site obstruction notice`.

## Termine
Jeden Mittwoch um 13:00 Uhr (Europe/Berlin) wird ein Artikel geschrieben und im selben Lauf veröffentlicht. `erscheint_am` ist das heutige Datum mit
13:00 Uhr. Gibt es schon einen Artikel mit dem heutigen Datum, keinen neuen schreiben und den Lauf beenden. Keine Artikel auf Vorrat.
