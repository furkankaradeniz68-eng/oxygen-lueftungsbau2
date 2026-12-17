# Übergabe je Plattform

Schnittstellen ändern sich. Bei Shopify und Wix vor dem ersten Einsatz die offizielle Dokumentation lesen. Schlüssel legt
der Nutzer selbst an und setzt sie als Umgebungsvariablen. Nie im Chat erfragen, ausgeben oder committen.

## Repository (Next.js, Astro, statisches HTML)

**Next.js mit Erscheinungstermin:** Übersicht, Artikelseite und Sitemap bei jedem Aufruf rendern
(`dynamic = "force-dynamic"`, ohne `generateStaticParams`). Mit ISR (`revalidate`) wird das 404 von vor dem Termin
zwischengespeichert. Die erste erneuerte Fassung zeigt dann zwar den Artikel, trägt aber noch `noindex` und den Titel der
Startseite. Nachgewiesen am 17.12.2026 mit Next.js 16.3.8. Außerdem die Artikeldateien über `outputFileTracingIncludes`
mitliefern und im Produktions-Build prüfen: vor dem Termin 404, danach 200 mit `index`.

1. Bestehende Artikel ansehen und Format, Ordner und Frontmatter genau übernehmen (`plattform.inhalt_ordner`).
2. Neuer Branch `blog/<slug>` vom aktuellen Hauptzweig. Fremde, nicht committete Änderungen nicht anfassen und nur die
   eigenen Dateien hinzufügen.
3. Build ausführen und den Artikel im Browser ansehen, auch mobil.
4. Modus `live` (Standard): direkt in den Hauptzweig. Modus `entwurf`: Pull Request mit Titel, Keyword, Quellen und offenen Fragen. Bei Vercel oder Netlify entsteht daraus
   eine Vorschau, die der Nutzer ansehen und mit einem Klick freigeben kann.
   In beiden Fällen steht `erscheint_am` im Artikel. Wird früher freigegeben, erscheint er trotzdem erst am Termin.

Mit dem Commit-Autor der bisherigen Commits arbeiten und ihn in `.seo-blog/ablauf.md` festhalten: Vercel kann andere Autoren blockieren.

## WordPress

Braucht ein Anwendungspasswort (Benutzer, Profil, Anwendungspasswörter), am besten für einen eigenen Benutzer mit der Rolle
"Autor". Variablen: `WP_URL`, `WP_USER`, `WP_APP_PASSWORD`. Artikeltext als HTML ohne H1, weil das Theme den Titel ausgibt.

```bash
python3 ~/.claude/skills/seo-blog/scripts/publish_wordpress.py artikel.html --title "…" --slug "…" --excerpt "…" \
  --image foto.webp --image-alt "…"
```

Für die Cloud-Routine legt der Nutzer die drei Variablen in der Cloud-Umgebung auf claude.ai an. In der Cloud noch nicht erprobt, deshalb den
Probelauf genau prüfen. Im Modus `live` `--status future` mit Termin verwenden.

Ohne `--status` entsteht ein Entwurf. Mit `--date 2027-01-13T08:00:00` (Ortszeit der Website) ist der Termin schon eingetragen: Der Nutzer liest
den Entwurf in WordPress und klickt auf "Planen". `--status future` plant ohne Freigabe, `--status publish` veröffentlicht sofort. Beides nur im Modus `live`. Titel und Beschreibung von Yoast oder Rank Math lassen sich
über die Standard-Schnittstelle meist nicht setzen: im Bericht zum Einfügen mitliefern.

## Shopify

Blogartikel über die Admin-API, unveröffentlicht anlegen. Variablen: `SHOPIFY_STORE`, `SHOPIFY_ADMIN_TOKEN`.

## Wix

Entwurf über die Wix-Blog-API (Draft Posts). Variablen: `WIX_API_KEY`, `WIX_SITE_ID`.

## Alles andere

Artikel als HTML und Markdown nach `.seo-blog/entwuerfe/<slug>/` legen, dazu Titel, Beschreibung, Slug und Bilder zum
Einfügen. Das funktioniert auf jeder Plattform.
