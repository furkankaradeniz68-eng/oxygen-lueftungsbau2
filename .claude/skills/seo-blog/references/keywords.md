# Keywords und organischer Traffic

Zweck des Blogs: mehr Besucher über die unbezahlte Google-Suche, die zu Anfragen werden. Deshalb beginnt jeder Artikel mit einem
Keyword, das Kunden wirklich suchen, und nicht mit einer Textidee. **Ohne belegtes Haupt-Keyword kein Artikel.**

## 1. Keywords finden

Quellen in dieser Reihenfolge, die ersten drei sind echte Daten:

1. **Search Console** der Website: Suchanfragen mit Impressionen auf Position 5 bis 20 (Skill `claude-seo:seo-google`, falls eingerichtet)
2. **Google Ads**: Bericht "Suchbegriffe" und Keyword-Planer, wenn der Nutzer Anzeigen schaltet. Daten liefert der Nutzer oder das Briefing
3. **DataForSEO** oder ein anderes Keyword-Tool, falls verbunden
4. **Suchergebnisse**: ähnliche Fragen, verwandte Suchen, Überschriften der besten Treffer, Blogs und Seiten der Wettbewerber
5. **Briefing**: Fragen, die Kunden am Telefon stellen

Das Feld `beleg` in `themen.json` nennt die Quelle ("Search Console, 340 Impressionen, Position 12" oder "Ähnliche Frage bei Google").
Suchvolumen nur aus den Quellen 1 bis 3, sonst `null`.

## 2. Auswählen

Ein gutes Haupt-Keyword erfüllt alle vier Punkte:

- **Gesucht**: mindestens ein Beleg aus der Liste oben
- **Passend**: Wer das sucht, könnte Kunde werden. Reine Wissensfragen ohne Bezug zur Leistung bringen Besucher, aber keine Anfragen
- **Erreichbar**: Auf Seite 1 stehen nicht nur große Portale. Kleine Firmen gewinnen mit genauen Begriffen, meist Leistung plus Ort oder
  Leistung plus Frage ("taxi neustadt flughafen frankfurt" statt "taxi")
- **Frei**: Keine eigene Seite zielt schon darauf. Sonst diese verbessern, zwei Seiten machen sich gegenseitig Konkurrenz

Dazu 3 bis 6 Neben-Keywords: Varianten und Teilfragen mit derselben Suchabsicht. Andere Absicht heißt eigener Artikel.

## 3. Einsetzen

| Stelle | Regel |
| --- | --- |
| Titel | Haupt-Keyword, möglichst vorn, natürlich formuliert |
| Einstieg | Haupt-Keyword in den ersten 2 bis 3 Sätzen, zusammen mit der Antwort |
| Beschreibung | Haupt-Keyword oder enge Variante, dazu ein Grund zum Klicken |
| Slug | die wichtigsten Wörter des Keywords |
| Überschriften | mindestens eine H2 mit Keyword oder Neben-Keyword, gern als echte Frage |
| Text | Neben-Keywords dort, wo ihre Frage beantwortet wird. Synonyme statt Wiederholung |
| Interne Links | sprechender Linktext, von passenden älteren Artikeln auf den neuen verlinken |

Das Keyword nie als Wortkette einsetzen. Aus "taxi neustadt kosten" wird "Was kostet ein Taxi in Neustadt?", nicht "Die Taxi Neustadt
Kosten sind". Google versteht Beugungen und Füllwörter, das Prüfskript auch.

Geschrieben wird für Menschen. Ein Satz, der nur wegen des Keywords dasteht, wird gestrichen: Überladene Texte schaden dem Ranking.
Das Prüfskript meldet ein fehlendes Haupt-Keyword in Titel oder Einstieg als Fehler.

## 4. Messen und nachsteuern

Neue Artikel brauchen meist Wochen bis Monate, bis sie ranken. Garantieren lässt sich keine Position, auch nicht gegenüber Kunden.

- Alle vier Wochen Klicks, Impressionen und Position je Artikel aus der Search Console ansehen, falls sie verbunden ist
- Viele Impressionen, wenig Klicks: Titel und Beschreibung verbessern
- Position 5 bis 20: Artikel ausbauen und intern stärker verlinken (Modus **auffrischen**)
- Nach 3 Monaten keine Impressionen: Keyword war falsch gewählt, Thema neu ausrichten
- Was gut läuft, bestimmt die nächsten Themen: verwandte Fragen desselben Bereichs
