#!/usr/bin/env python3
"""Legt einen Artikel über die WordPress-REST-API an. Standard ist ein Entwurf.

Zugang über Umgebungsvariablen: WP_URL, WP_USER, WP_APP_PASSWORD (Anwendungspasswort).
"""
import argparse, base64, json, mimetypes, os, re, sys, urllib.error, urllib.parse, urllib.request
from pathlib import Path


class NoRedirect(urllib.request.HTTPRedirectHandler):
    """Zugangsdaten nicht an eine andere Adresse weiterreichen."""
    def redirect_request(self, *args):
        return None


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("html", type=Path)
    ap.add_argument("--title", required=True)
    ap.add_argument("--slug", required=True)
    ap.add_argument("--excerpt", default="")
    ap.add_argument("--image", type=Path)
    ap.add_argument("--image-alt", default="")
    ap.add_argument("--status", choices=["draft", "pending", "future", "publish"], default="draft")
    ap.add_argument("--date", help="Erscheinungstermin in Ortszeit der Website, z. B. 2027-01-13T08:00:00")
    a = ap.parse_args()

    missing = [k for k in ("WP_URL", "WP_USER", "WP_APP_PASSWORD") if not os.environ.get(k)]
    if missing:
        sys.exit("Umgebungsvariablen fehlen: " + ", ".join(missing))
    base = os.environ["WP_URL"].rstrip("/")
    url = urllib.parse.urlparse(base)
    if url.scheme != "https" and url.hostname not in ("localhost", "127.0.0.1"):
        sys.exit("WP_URL muss mit https:// beginnen, sonst geht das Passwort unverschlüsselt über die Leitung.")
    if a.image and not a.image_alt:
        sys.exit("--image braucht --image-alt")
    if a.date and not re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d", a.date):
        sys.exit("--date im Format JJJJ-MM-TTTHH:MM:SS angeben")
    if a.status == "future" and not a.date:
        sys.exit("--status future braucht --date")
    content = a.html.read_text(encoding="utf-8")
    if a.status in ("publish", "future") and re.search(r"\[PRÜFEN", content, re.I):
        sys.exit("Offene [PRÜFEN]-Stellen im Text: wird nicht veröffentlicht.")

    token = base64.b64encode(f"{os.environ['WP_USER']}:{os.environ['WP_APP_PASSWORD']}".encode()).decode()
    opener = urllib.request.build_opener(NoRedirect)

    def call(method, path, body=None, headers=None):
        h = {"Authorization": "Basic " + token, "User-Agent": "seo-blog"}
        if isinstance(body, dict):
            body, h["Content-Type"] = json.dumps(body).encode(), "application/json"
        req = urllib.request.Request(base + "/wp-json/wp/v2/" + path, data=body, method=method, headers=h | (headers or {}))
        try:
            with opener.open(req, timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            sys.exit(f"WordPress antwortet mit {e.code}: {e.read().decode(errors='replace')[:400]}")
        except urllib.error.URLError as e:
            sys.exit(f"WordPress nicht erreichbar: {e.reason}")

    q = urllib.parse.urlencode({"slug": a.slug, "status": "publish,draft,pending,future,private", "context": "edit"})
    found = call("GET", "posts?" + q)
    if found:
        sys.exit(f"Slug {a.slug!r} gibt es schon (ID {found[0]['id']}, {found[0]['status']}). Nichts geändert.")

    post = {"title": a.title, "slug": a.slug, "content": content, "excerpt": a.excerpt, "status": a.status}
    if a.date:
        post["date"] = a.date
    if a.image:
        name = re.sub(r"[^A-Za-z0-9._-]", "-", a.image.name)
        media = call("POST", "media", a.image.read_bytes(), {
            "Content-Type": mimetypes.guess_type(name)[0] or "application/octet-stream",
            "Content-Disposition": f'attachment; filename="{name}"'})
        call("POST", f"media/{media['id']}", {"alt_text": a.image_alt})
        post["featured_media"] = media["id"]
    r = call("POST", "posts", post)
    print(json.dumps({"id": r["id"], "status": r["status"], "link": r.get("link"),
                      "bearbeiten": f"{base}/wp-admin/post.php?post={r['id']}&action=edit"}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
