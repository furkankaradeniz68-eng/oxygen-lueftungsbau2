# Artikel schreiben

## Aufbau

- **Titel**: Haupt-Keyword möglichst vorn, konkreter Nutzen, höchstens etwa 60 Zeichen. Nichts versprechen, was der
  Artikel nicht hält.
- **Einstieg**: Die Antwort in den ersten 2 bis 3 Sätzen. Wer sucht, will kein Vorwort. Solche Absätze übernehmen auch
  Google und KI-Assistenten am ehesten.
- **Abschnitte**: Jede H2 beantwortet eine echte Teilfrage. Der erste Satz darunter gibt die Antwort, der Rest erklärt.
  H3 nur, wenn ein Abschnitt wirklich Unterteile hat.
- **Form nach Inhalt**: Preise und Vergleiche als Tabelle, Abläufe als nummerierte Liste, Begründungen als Fließtext.
- **Eigener Beitrag**: mindestens ein Abschnitt mit etwas, das es nur hier gibt: ein echtes Projekt, eine Rechnung, ein
  typischer Fehler aus der Praxis, ein eigenes Foto. Grundlage ist `fakten.md`. Keine erfundenen Kunden, Zitate,
  Bewertungen oder Erfahrungen.
- **Schluss**: ein nächster Schritt, der zur Suchabsicht passt, mit dem CTA aus `config.json`. Keine Zusammenfassung des
  gerade Gelesenen.

Länge folgt der Frage. Google hat keine Mindestwortzahl. Ein kurzer vollständiger Artikel schlägt einen gestreckten.

## Sprache

Wie jemand aus dem Betrieb, der es einem Kunden erklärt. Anrede und Tonfall aus `config.json`.

- Konkretes statt Adjektive: "Anfahrt in 25 Minuten" statt "schneller Service".
- Floskeln streichen: "In der heutigen Zeit", "Es ist wichtig zu beachten", "Tauchen wir ein", "nahtlos", "maßgeschneidert",
  "Fazit: Zusammenfassend lässt sich sagen".
- Keywords nach der Tabelle in [keywords.md](keywords.md) setzen: Titel, Einstieg, Beschreibung, Slug, eine Überschrift. Danach Synonyme.
- Interne Vorgaben gehören nicht in den Text. Darf kein Preis genannt werden, steht dort "Den Festpreis nennen wir Ihnen auf Anfrage", nicht
  "Beträge nennen wir hier nicht".
- Behauptungen über andere Seiten ("viele Rechner zeigen alte Preise") nur, wenn es in diesem Lauf gesehen wurde.
- Zum Schluss den ganzen Artikel einmal wie ein Kunde lesen. Jeden Satz umschreiben, den niemand so sagen würde.
- Korrekte Umlaute und deutsche Anführungszeichen, bei anderen Sprachen deren Regeln.

## Links und Bilder

- 2 bis 5 interne Links zu passenden Leistungsseiten und Artikeln, mit beschreibendem Linktext. Nur URLs, die es gibt.
- Auch von 1 bis 2 bestehenden Seiten auf den neuen Artikel verlinken, sonst findet ihn kaum jemand.
- Externe Links auf Primärquellen: Gesetze, Behörden, Normen, Hersteller, Studien.
- Titelbild für jeden Artikel neu erzeugen, siehe [titelbild.md](titelbild.md). Im Text echte Fotos des Unternehmens zuerst. Generierte
  Bilder nur als Illustration, nie als angebliches Projekt, Team oder Ergebnis. Alt-Text beschreibt, was zu sehen ist. Maße angeben, WebP oder AVIF.

## Meta-Daten

- Beschreibung: etwa 120 bis 155 Zeichen, sagt, was man erfährt.
- Slug: kurz, Kleinbuchstaben, Bindestriche, ohne Jahreszahl, Umlaute umschreiben (`ae`, `oe`, `ue`, `ss`).
- Schema `BlogPosting`: `headline`, `description`, `image`, `datePublished`, `dateModified`, `author` als echte Person,
  `publisher`, `mainEntityOfPage`. Nur auszeichnen, was sichtbar auf der Seite steht.
