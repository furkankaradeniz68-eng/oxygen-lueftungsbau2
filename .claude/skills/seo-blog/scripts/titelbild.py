#!/usr/bin/env python3
"""Titelbild für einen Blogartikel mit kie.ai erzeugen und als JPG (1600 x 900) speichern.

  titelbild.py --check                                          # Schlüssel und Guthaben prüfen (kostenlos)
  titelbild.py --out public/img/blog/<slug>.jpg --prompt "..."  # neues Bild, kostet Guthaben
  titelbild.py --out public/img/blog/<slug>.jpg --task-id <id>  # fertigen Auftrag nur abholen (kostenlos)

--ref BILD   eigenes Foto als Vorlage, bis zu 4 (zum Beispiel ein echtes Produkt)
Der Schlüssel kommt aus KIE_API_KEY (Cloud) oder ~/.config/kie/.env (Mac). Braucht Pillow: pip install pillow
"""
import argparse
import re
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
import kie  # noqa: E402

RULES = (" Photorealistic editorial photograph, natural colours, natural light, believable everyday scene, 16:9 composition."
         " Absolutely no text, no letters, no numbers, no logos, no brand names, no readable signs, screens or licence plates."
         " No recognisable faces: people only from behind, cropped or out of focus. No recognisable landmarks.")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--out", type=Path)
    p.add_argument("--prompt")
    p.add_argument("--ref", action="append", default=[])
    p.add_argument("--task-id")
    p.add_argument("--check", action="store_true")
    a = p.parse_args()

    if a.check:
        return kie.cmd_credits(None)
    if not a.out or not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*\.jpg", a.out.name):
        kie.die("--out fehlt oder ist ungültig (Dateiname nur a-z, 0-9, Bindestriche, Endung .jpg)")
    if bool(a.prompt) == bool(a.task_id):
        kie.die("Entweder --prompt oder --task-id angeben")
    try:
        from PIL import Image
    except ImportError:
        kie.die("Pillow fehlt: pip install pillow")

    with tempfile.TemporaryDirectory() as tmp:
        task_id = a.task_id
        if not task_id:
            urls = []
            for i, ref in enumerate(a.ref[:4]):
                im = Image.open(ref).convert("RGBA")
                flat = Image.new("RGB", im.size, "white")
                flat.paste(im, (0, 0), im)
                path = Path(tmp) / f"ref{i}.png"
                flat.save(path)
                urls.append(kie.upload(path))
            inp = {"prompt": a.prompt.strip() + RULES, "aspect_ratio": "16:9", "resolution": "2K", "output_format": "png"}
            if urls:
                inp["image_input"] = urls
            task_id = kie.check(kie.request("POST", f"{kie.API}/api/v1/jobs/createTask",
                                            {"model": "nano-banana-pro", "input": inp}), "Create task")["taskId"]
            kie.log(f"Task {task_id}")
        data = kie.wait(task_id, 480)
        im = Image.open(kie.download(kie.result_urls(data)[:1], tmp, a.out.stem)[0]).convert("RGB")
        w, h = im.size
        cw, ch = min(w, h * 16 // 9), min(h, w * 9 // 16)
        x, y = (w - cw) // 2, (h - ch) // 2
        im = im.crop((x, y, x + cw, y + ch)).resize((1600, 900), Image.LANCZOS)
        a.out.parent.mkdir(parents=True, exist_ok=True)
        im.save(a.out, quality=82, optimize=True, progressive=True)
    print(f"OK {a.out} ({a.out.stat().st_size // 1024} KB), Task {task_id}, Credits: {data.get('creditsConsumed')}")


if __name__ == "__main__":
    main()
