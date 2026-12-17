# Titelbild

Jeder Artikel bekommt ein eigenes Titelbild, das zum Thema passt (Vorgabe des Nutzers, 17.12.2026). Es steht über dem Artikel, in der
Übersicht, in der Vorschau beim Teilen (`og:image`) und im Schema. Erzeugt wird es mit kie.ai über `scripts/titelbild.py`. Das Skript
bringt alles mit, der Skill `/kie` ist dafür nicht nötig und in der Cloud auch nicht vorhanden.

## Ablauf

1. `pip install pillow`, dann `python3 .claude/skills/seo-blog/scripts/titelbild.py --check` (Schlüssel und Guthaben, kostenlos).
2. **Motiv wählen.** Die Frage des Artikels in eine konkrete Alltagsszene übersetzen, die ein Kunde sofort versteht. Nicht: Handschlag,
   schwebende Symbole, Glühbirnen, Sparschweine. Zum Stil der Website passen (`titelbild.stil` in `config.json`) und sich von den
   letzten 4 Titelbildern unterscheiden.
3. **Erzeugen**, Prompt auf Englisch mit Motiv, Umgebung, Licht und Perspektive:
   `python3 .claude/skills/seo-blog/scripts/titelbild.py --out <titelbild.ordner>/<slug>.jpg --prompt "…"`
   Das Verbot von Schrift, Logos, Gesichtern und Wahrzeichen ergänzt das Skript. Es dauert oft einige Minuten. Bricht das Warten ab,
   mit `--task-id <id>` kostenlos abholen statt neu zu erzeugen.
4. **Ansehen** (mit Read) und wie ein Kunde prüfen: Passt es zum Artikel? Hände, Werkzeug, Fahrzeuge und Perspektive stimmig? Keine
   Schrift, keine Logos, keine erkennbaren Gesichter? Passt es nicht, genau einmal mit besserem Prompt neu erzeugen. Höchstens
   2 Bilder je Artikel, denn jedes kostet Guthaben (zuletzt etwa 18 Credits).
5. **Eintragen**: Bildpfad und Alt-Text in die Kopfdaten, die Feldnamen stehen in `ablauf.md`. Der Alt-Text beschreibt, was zu sehen
   ist. Als Nachweis "Symbolbild, mit KI erstellt" angeben.

## Grenzen

- Ein erzeugtes Bild nie als echtes Foto von Betrieb, Team, Fahrzeug, Kunden oder Projekt ausgeben.
- Echte Orte nicht erzeugen. Geht es um einen bestimmten Ort und gibt es dazu ein eigenes oder frei lizenziertes Foto im Projekt, dieses nehmen.
- Produkte nur mit eigenem Produktbild als Vorlage (`--ref`), sonst entstehen Fantasieteile.
- `KIE_API_KEY` nie ausgeben, in Dateien schreiben oder committen.

## Wenn es nicht klappt

Schlüssel fehlt, Guthaben leer, Dienst nicht erreichbar oder beide Bilder unbrauchbar: Der Artikel erscheint trotzdem, mit einem passenden
vorhandenen Bild oder ohne. Den Grund und das Restguthaben im Bericht deutlich nennen.

## Einmal einrichten

- Cloud: `KIE_API_KEY` als Umgebungsvariable der Cloud-Umgebung auf claude.ai. In der Umgebung "Default" des Nutzers ist er
  vorhanden (geprüft am 16.12.2026). Den Schlüssel trägt nur der Nutzer ein.
- Website: Artikelseite, Übersicht, `og:image` und Schema müssen das Bild ausgeben. Fehlt das, beim Einrichten bauen.
- `config.json`: `titelbild` mit `aktiv`, `ordner` (Pfad im Projekt) und `stil`.
