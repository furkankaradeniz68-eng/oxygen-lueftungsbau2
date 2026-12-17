#!/usr/bin/env python3
"""kie.ai client for the /kie skill: create a task, wait for it, download the result.

Usage:
  kie.py run --model MODEL --input '{"prompt": "..."}' [--upload KEY=PATH ...] [--out DIR] [--name BASE]
  kie.py status TASK_ID [--out DIR] [--name BASE]   # resume or re-download a task
  kie.py credits                                    # show remaining credits
  kie.py upload PATH                                # upload a local file, print its URL

--upload KEY=PATH    uploads PATH and sets input[KEY] to its URL
--upload KEY[]=PATH  uploads PATH and appends its URL to the list input[KEY]

The API key is read from $KIE_API_KEY, or from ~/.config/kie/.env (KIE_API_KEY=...).
Only the standard library is used.
"""

import argparse
import json
import mimetypes
import os
import re
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from datetime import datetime
from pathlib import Path

API = "https://api.kie.ai"
UPLOAD_API = "https://kieai.redpandaai.co"
ENV_FILE = Path.home() / ".config" / "kie" / ".env"
DEFAULT_OUT = "generated"
DEFAULT_TIMEOUT = 30 * 60


def die(msg, code=1):
    print(json.dumps({"ok": False, "error": msg}, ensure_ascii=False))
    sys.exit(code)


def log(msg):
    print(msg, file=sys.stderr, flush=True)


def api_key():
    key = os.environ.get("KIE_API_KEY", "").strip()
    if not key and ENV_FILE.exists():
        for line in ENV_FILE.read_text().splitlines():
            m = re.match(r"\s*(?:export\s+)?KIE_API_KEY\s*=\s*['\"]?([^'\"\s]+)", line)
            if m:
                key = m.group(1)
    if not key:
        die(f"No API key. Set KIE_API_KEY or put KIE_API_KEY=... into {ENV_FILE}")
    return key


def ssl_context():
    ctx = ssl.create_default_context()
    try:
        import certifi  # python.org builds on macOS often ship without system certs

        ctx.load_verify_locations(certifi.where())
    except ImportError:
        pass
    return ctx


CTX = ssl_context()


def request(method, url, body=None, headers=None, timeout=120):
    headers = {"Authorization": f"Bearer {api_key()}", **(headers or {})}
    if isinstance(body, (dict, list)):
        body = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=body, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=CTX) as r:
            raw = r.read()
    except urllib.error.HTTPError as e:
        raw = e.read()
        if not raw:
            die(f"HTTP {e.code} from {url}")
    try:
        return json.loads(raw)
    except ValueError:
        die(f"Non-JSON response from {url}: {raw[:300]!r}")


def check(resp, what):
    # kie.ai answers HTTP 200 even on errors; the real status is in "code".
    if resp.get("code") != 200:
        hints = {401: "invalid API key", 402: "not enough credits", 422: "invalid parameters",
                 429: "rate limit, wait and retry", 455: "service under maintenance"}
        hint = hints.get(resp.get("code"), "")
        die(f"{what} failed: code {resp.get('code')} {hint} - {resp.get('msg')}".replace("  ", " "))
    return resp.get("data")


def upload(path):
    path = Path(path).expanduser()
    if not path.is_file():
        die(f"File not found: {path}")
    boundary = uuid.uuid4().hex
    mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    parts = []
    for name, value in (("uploadPath", "claude-kie"), ("fileName", f"{uuid.uuid4().hex[:8]}-{path.name}")):
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode())
    parts.append(
        f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="{path.name}"\r\n'
        f"Content-Type: {mime}\r\n\r\n".encode() + path.read_bytes() + b"\r\n"
    )
    parts.append(f"--{boundary}--\r\n".encode())
    log(f"Uploading {path.name} ...")
    resp = request("POST", f"{UPLOAD_API}/api/file-stream-upload", b"".join(parts),
                   {"Content-Type": f"multipart/form-data; boundary={boundary}"}, timeout=600)
    if not resp.get("success") and resp.get("code") != 200:
        die(f"Upload of {path} failed: {resp.get('msg')}")
    url = (resp.get("data") or {}).get("downloadUrl")
    if not url:
        die(f"Upload of {path} returned no URL: {resp}")
    return url


def apply_uploads(inp, uploads):
    for spec in uploads or []:
        if "=" not in spec:
            die(f"--upload expects KEY=PATH, got {spec!r}")
        key, path = spec.split("=", 1)
        url = upload(path)
        if key.endswith("[]"):
            inp.setdefault(key[:-2], []).append(url)
        else:
            inp[key] = url


def parse_json(text):
    if isinstance(text, (dict, list)):
        return text
    try:
        return json.loads(text) if text else {}
    except ValueError:
        return {}


def result_urls(data):
    """Collect result URLs; prefer the highest-resolution list when a model returns several."""
    res = parse_json(data.get("resultJson"))
    for key in ("result_urls", "resultUrls"):  # result_urls = 1080p/4k for Veo, origin_urls = 720p
        for scope in (res.get("data") if isinstance(res.get("data"), dict) else {}, res):
            if scope.get(key):
                return list(scope[key])
    found = []

    def walk(v):
        if isinstance(v, str) and v.startswith("http"):
            found.append(v)
        elif isinstance(v, dict):
            for x in v.values():
                walk(x)
        elif isinstance(v, list):
            for x in v:
                walk(x)

    walk(res)
    return list(dict.fromkeys(found))


def wait(task_id, timeout):
    start, delay, last = time.time(), 3, None
    while True:
        data = check(request("GET", f"{API}/api/v1/jobs/recordInfo?taskId={urllib.parse.quote(task_id)}"),
                     "Status query")
        state = data.get("state")
        if state != last:
            log(f"[{int(time.time() - start)}s] {state}")
            last = state
        if state == "success":
            return data
        if state == "fail":
            die(f"Generation failed ({data.get('failCode')}): {data.get('failMsg')} [taskId {task_id}]")
        if time.time() - start > timeout:
            die(f"Still '{state}' after {timeout}s. Resume later with: kie.py status {task_id}")
        time.sleep(delay)
        delay = min(delay + 2, 15)


def slug(text, n=40):
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s[:n].rstrip("-") or "kie"


def download(urls, out, base):
    out = Path(out).expanduser()
    out.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    paths = []
    for i, url in enumerate(urls):
        ext = Path(urllib.parse.urlparse(url).path).suffix or ".bin"
        name = f"{stamp}_{base}{'' if len(urls) == 1 else f'_{i + 1}'}{ext}"
        dest = out / name
        log(f"Downloading -> {dest}")
        req = urllib.request.Request(url, headers={"User-Agent": "kie-skill/1.0"})
        with urllib.request.urlopen(req, timeout=600, context=CTX) as r, open(dest, "wb") as f:
            while chunk := r.read(1 << 20):
                f.write(chunk)
        paths.append(str(dest.resolve()))
    return paths


def finish(data, out, base):
    urls = result_urls(data)
    if not urls:
        die(f"Task succeeded but no result URL found: {data.get('resultJson')}")
    print(json.dumps({
        "ok": True,
        "taskId": data.get("taskId"),
        "model": data.get("model"),
        "files": download(urls, out, base),
        "urls": urls,
        "creditsConsumed": data.get("creditsConsumed"),
        "seconds": data.get("costTime"),
    }, ensure_ascii=False, indent=2))


def cmd_run(a):
    try:
        inp = json.loads(a.input)
    except ValueError as e:
        die(f"--input is not valid JSON: {e}")
    if not isinstance(inp, dict):
        die("--input must be a JSON object")
    apply_uploads(inp, a.upload)
    body = {"model": a.model, "input": inp}
    if a.dry_run:
        print(json.dumps(body, ensure_ascii=False, indent=2))
        return
    data = check(request("POST", f"{API}/api/v1/jobs/createTask", body), "Create task")
    task_id = data.get("taskId")
    log(f"Task {task_id} created ({a.model})")
    finish(wait(task_id, a.timeout), a.out, a.name or slug(inp.get("prompt", a.model)))


def cmd_status(a):
    finish(wait(a.task_id, a.timeout), a.out, a.name or "kie")


def cmd_credits(_):
    print(json.dumps({"ok": True, "credits": check(request("GET", f"{API}/api/v1/chat/credit"), "Credits")}))


def cmd_upload(a):
    print(json.dumps({"ok": True, "url": upload(a.path)}))


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)

    r = sub.add_parser("run")
    r.add_argument("--model", required=True)
    r.add_argument("--input", required=True, help="JSON object with the model's input fields")
    r.add_argument("--upload", action="append", metavar="KEY=PATH")
    r.add_argument("--out", default=DEFAULT_OUT)
    r.add_argument("--name", help="base file name (default: slug of the prompt)")
    r.add_argument("--timeout", type=int, default=DEFAULT_TIMEOUT)
    r.add_argument("--dry-run", action="store_true", help="print the request body without sending it")
    r.set_defaults(fn=cmd_run)

    s = sub.add_parser("status")
    s.add_argument("task_id")
    s.add_argument("--out", default=DEFAULT_OUT)
    s.add_argument("--name")
    s.add_argument("--timeout", type=int, default=DEFAULT_TIMEOUT)
    s.set_defaults(fn=cmd_status)

    sub.add_parser("credits").set_defaults(fn=cmd_credits)

    u = sub.add_parser("upload")
    u.add_argument("path")
    u.set_defaults(fn=cmd_upload)

    a = p.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
