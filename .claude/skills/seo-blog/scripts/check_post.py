#!/usr/bin/env python3
"""Formale Prüfung eines Blogartikels (.md, .mdx, .html). Exit 1 bei Fehlern, 0 sonst."""
import argparse, json, re, sys, urllib.error, urllib.request
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse

PLACEHOLDER = re.compile(r"\[PRÜFEN\b[^\]]*\]?|\bTODO\b|\bTBD\b|\bXXX+\b|lorem ipsum|\[(?:Name|Ort|Firma|Datum|Link|Preis)[^\]]*\](?!\()", re.I)
FLOSKELN = ["in der heutigen zeit", "in der heutigen digitalen", "es ist wichtig zu beachten", "tauchen wir ein",
            "zusammenfassend lässt sich sagen", "nahtlos", "maßgeschneidert", "in today's", "delve into", "game-changer"]


def norm(s):
    return re.sub(r"\s+", " ", s or "").strip().lower()


def missing(keyword, text):
    """Wörter des Keywords, die im Text fehlen. Endungen dürfen abweichen (kosten, kostet)."""
    t = norm(text)
    return [w for w in norm(keyword).split() if len(w) > 2 and w[:max(4, len(w) - 2)] not in t]


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = self.desc = ""
        self.heads, self.links, self.images, self.ld, self.text = [], [], [], [], []
        self._skip = self._in = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "script":
            self._skip = "ld" if a.get("type") == "application/ld+json" else "script"
            if self._skip == "ld":
                self.ld.append("")
        elif tag == "style":
            self._skip = "style"
        elif tag == "title":
            self._in = "title"
        elif re.fullmatch(r"h[1-6]", tag):
            self._in = "h"
            self.heads.append([int(tag[1]), ""])
        elif tag == "a" and a.get("href"):
            self.links.append(a["href"])
        elif tag == "img":
            self.images.append((a.get("src", ""), a.get("alt")))
        elif tag == "meta" and (a.get("name") or "").lower() == "description":
            self.desc = a.get("content") or ""

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self._skip = None
        elif tag == "title" or re.fullmatch(r"h[1-6]", tag):
            self._in = None

    def handle_data(self, data):
        if self._skip:
            if self._skip == "ld":
                self.ld[-1] += data
        elif self._in == "title":
            self.title += data
        else:
            if self._in == "h":
                self.heads[-1][1] += data
            self.text.append(data)


def frontmatter(raw):
    m = re.match(r"\A---\s*\n(.*?)\n---\s*\n", raw, re.S)
    if not m:
        return {}, raw
    meta = {}
    for line in m.group(1).splitlines():
        k = re.match(r"([A-Za-z_][\w-]*):\s*(.*)$", line)
        if k:
            meta[k.group(1).lower()] = k.group(2).strip().strip("\"'")
    return meta, raw[m.end():]


def load(path):
    raw = path.read_text(encoding="utf-8")
    if path.suffix.lower() in (".html", ".htm"):
        p = Page()
        p.feed(raw)
        return dict(title=p.title.strip(), desc=p.desc, heads=p.heads, links=p.links, images=p.images, ld=p.ld,
                    text=" ".join(p.text), raw=raw, slug="", html=True)
    meta, body = frontmatter(raw)
    ld = re.findall(r"<script[^>]*ld\+json[^>]*>(.*?)</script>", body, re.S)
    clean = re.sub(r"<script.*?</script>|```.*?```", "", body, flags=re.S)
    images = [(s, a) for a, s in re.findall(r"!\[([^\]]*)\]\(([^)\s]+)[^)]*\)", clean)]
    tags = Page()
    tags.feed(clean)
    links = re.findall(r"(?<!!)\[[^\]]+\]\(([^)\s]+)[^)]*\)", clean) + tags.links
    heads = [[len(h), t.strip()] for h, t in re.findall(r"^(#{1,6})\s+(.+)$", clean, re.M)]
    text = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", re.sub(r"<[^>]+>", " ", clean))
    return dict(title=meta.get("title") or meta.get("titel", ""),
                desc=meta.get("description") or meta.get("beschreibung") or meta.get("excerpt", ""),
                heads=heads, links=links, images=images + tags.images, ld=ld, text=text, raw=raw,
                slug=meta.get("slug", ""), date=meta.get("erscheint_am", ""), html=False,
                cover=meta.get("bild") or meta.get("image", ""), cover_alt=meta.get("bild_alt") or meta.get("image_alt", ""))


def status(url):
    for method in ("HEAD", "GET"):
        try:
            req = urllib.request.Request(url, method=method, headers={"User-Agent": "Mozilla/5.0 (link-check)"})
            with urllib.request.urlopen(req, timeout=15) as r:
                return r.status
        except urllib.error.HTTPError as e:
            if method == "GET" or e.code in (404, 410):
                return e.code
        except Exception as e:
            if method == "GET":
                return type(e).__name__


def check(path, keyword="", themen=None, site="", offline=False, webroot=None):
    d, err, warn = load(path), [], []
    slug = d["slug"] or (path.parent.name if path.stem in ("index", "page") else path.stem)

    if not d["title"]:
        err.append("Titel fehlt (Frontmatter title bzw. <title>)")
    elif len(d["title"]) > 60:
        warn.append(f"Titel hat {len(d['title'])} Zeichen und wird bei Google evtl. gekürzt (Richtwert 60)")
    if not d["desc"]:
        err.append("Meta-Beschreibung fehlt")
    elif not 70 <= len(d["desc"]) <= 160:
        warn.append(f"Meta-Beschreibung hat {len(d['desc'])} Zeichen (Richtwert 120 bis 155)")
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug):
        err.append(f"Slug ungültig: {slug!r} (nur a-z, 0-9, Bindestriche)")

    for hit in sorted({m.group(0) for m in PLACEHOLDER.finditer(d["raw"])}):
        err.append(f"Offene Stelle: {hit}")

    h1 = sum(1 for lvl, _ in d["heads"] if lvl == 1)
    if h1 > 1:
        err.append(f"{h1} H1-Überschriften, erlaubt ist eine")
    if h1 == 1 and not d["html"]:
        warn.append("H1 im Markdown: prüfen, ob die Vorlage den Titel schon als H1 ausgibt")
    if not any(lvl == 2 for lvl, _ in d["heads"]):
        warn.append("Keine H2-Überschrift")
    last = 1
    for lvl, text in d["heads"]:
        if lvl > last + 1:
            err.append(f"Überschriften-Sprung H{last} zu H{lvl}: {text.strip()!r}")
        last = lvl

    for src, alt in d["images"]:
        if alt is None or (not d["html"] and not alt.strip()):
            err.append(f"Bild ohne Alt-Text: {src}")

    cover = d.get("cover")
    if cover and not d["cover_alt"]:
        err.append("Titelbild ohne Alt-Text (bild_alt)")
    if cover and webroot and cover.startswith("/") and not (webroot / cover.lstrip("/")).is_file():
        err.append(f"Titelbild nicht gefunden: {webroot / cover.lstrip('/')}")
    if not cover and webroot and not d["html"]:
        warn.append("Kein Titelbild (bild)")

    for block in d["ld"]:
        try:
            json.loads(block)
        except ValueError as e:
            err.append(f"JSON-LD ungültig: {e}")

    host = urlparse(site).netloc.removeprefix("www.")
    web = [l for l in d["links"] if not l.startswith(("#", "mailto:", "tel:"))]
    internal = [l for l in web if not urlparse(l).netloc or (host and urlparse(l).netloc.removeprefix("www.") == host)]
    external = [l for l in web if l not in internal]
    if not internal:
        warn.append("Kein interner Link")
    if not external:
        warn.append("Keine externe Quelle verlinkt")
    planned = {}
    for t in json.loads(Path(themen).read_text(encoding="utf-8")) if themen else []:
        if t.get("url") and t.get("erscheint_am") and t.get("status") != "verworfen":
            planned[urlparse(t["url"]).path.rstrip("/")] = t["erscheint_am"]
    own = d.get("date") or ""
    if not offline:
        for l in sorted(set(external + (internal if site else []))):
            due = planned.get(urlparse(l).path.rstrip("/")) if l in internal else None
            if due and own and datetime.fromisoformat(due) < datetime.fromisoformat(own):
                continue
            code = status(urljoin(site.rstrip("/") + "/", l))
            if code in (404, 410):
                err.append(f"Toter Link ({code}): {l}")
            elif not (isinstance(code, int) and code < 400):
                warn.append(f"Link nicht prüfbar ({code}): {l}")

    plan = json.loads(Path(themen).read_text(encoding="utf-8")) if themen else []
    nk = next((t.get("neben_keywords") or [] for t in plan if t.get("slug") == slug), [])
    body = norm(d["text"])
    words = re.findall(r"\w+", body)
    if keyword:
        kw = norm(keyword)
        if missing(kw, d["title"]):
            err.append(f"Haupt-Keyword nicht vollständig im Titel, es fehlt: {missing(kw, d['title'])}")
        intro = " ".join(words[:400 if d["html"] else 120])
        if missing(kw, intro):
            err.append(f"Haupt-Keyword fehlt im Einstieg (erste 120 Wörter), es fehlt: {missing(kw, intro)}")
        if len(missing(kw, d["desc"])) > 1:
            warn.append("Haupt-Keyword kommt in der Meta-Beschreibung kaum vor")
        if len(missing(kw, slug.replace("-", " "))) > 1:
            warn.append("Haupt-Keyword kommt im Slug kaum vor")
        h2 = [t for lvl, t in d["heads"] if lvl == 2]
        if h2 and not any(len(missing(k, t)) <= len(k.split()) // 2 for k in [kw] + nk for t in h2):
            warn.append("Keine H2 greift das Haupt-Keyword oder ein Neben-Keyword auf")
        n = body.count(kw)
        if words and n > 5 and n * len(kw.split()) / len(words) > 0.025:
            warn.append(f"Haupt-Keyword {n}-mal bei {len(words)} Wörtern: wirkt überladen")
        open_nk = [k for k in nk if missing(k, body)]
        if nk and len(open_nk) > len(nk) / 2:
            warn.append(f"Neben-Keywords kaum abgedeckt: {', '.join(open_nk)}")
    else:
        warn.append("Ohne --keyword geprüft: SEO-Vorgaben nicht kontrolliert")
    for f in FLOSKELN:
        if f in body:
            warn.append(f"Floskel: {f!r}")

    for t in plan:
        if t.get("status") in ("geplant", "verworfen") or t.get("slug") == slug:
            continue
        if keyword and norm(t.get("keyword")) == norm(keyword):
            err.append(f"Keyword schon belegt durch: {t.get('titel')!r}")
    return err, warn, len(words)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("artikel", type=Path)
    ap.add_argument("--keyword", default="")
    ap.add_argument("--themen", help="Pfad zu themen.json")
    ap.add_argument("--site", default="", help="https://domain, prüft auch interne Links")
    ap.add_argument("--webroot", type=Path, help="öffentlicher Ordner (z. B. public), prüft das Titelbild")
    ap.add_argument("--offline", action="store_true", help="Links nicht abrufen")
    a = ap.parse_args()
    err, warn, n = check(a.artikel, a.keyword, a.themen, a.site, a.offline, a.webroot)
    print(f"{a.artikel.name}: {n} Wörter, {len(err)} Fehler, {len(warn)} Warnungen")
    for e in err:
        print("FEHLER  ", e)
    for w in warn:
        print("WARNUNG ", w)
    return 1 if err else 0


if __name__ == "__main__":
    sys.exit(main())
