#!/usr/bin/env python3
"""Read-only responsive browser QA for the PARENO V0.11 homepage and Reader identity.

Run against a locally built Astro dist directory; never deploy or modify release assets.
Screenshots are browser evidence, not native macOS/iOS device captures.
"""
import json
import os
import shutil
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "website" / "homepage-qa"
OUT.mkdir(parents=True, exist_ok=True)
BASE = os.environ.get("PARENO_QA_URL", "http://127.0.0.1:8767/").rstrip("/") + "/"
RESULT = {"origin": BASE, "method": "Local built Astro site in headless Chromium", "viewports": [], "links": {}, "reader_device_modes": [], "errors": []}

def require(ok, message):
    if not ok:
        raise AssertionError(message)

def no_horizontal_overflow(page, label):
    metrics = page.evaluate("""() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth
    })""")
    require(metrics["document"] <= metrics["viewport"] + 1, f"{label} document overflow: {metrics}")
    return metrics

def loaded(page, selector):
    # CSS lazy-load visibility can precede image decoding; wait for the real loaded pixels.
    page.wait_for_function(
        "(selector) => { const e = document.querySelector(selector); return Boolean(e && e.complete && e.naturalWidth > 0 && e.naturalHeight > 0); }",
        arg=selector,
        timeout=15000,
    )
    return True

def color_close(observed, expected, threshold=12):
    return all(abs(int(a) - int(b)) <= threshold for a, b in zip(observed[:3], expected))

with sync_playwright() as p:
    chrome = shutil.which("google-chrome") or shutil.which("chromium")
    require(chrome is not None, "System Chromium/Chrome not installed on QA runner")
    browser = p.chromium.launch(executable_path=chrome, headless=True, args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page.on("pageerror", lambda e: RESULT["errors"].append(str(e)))

    # Test the exact path used by the published site build, not a root-relative filesystem guess.
    for path in ["", "pareno-reader-icon.svg", "lab/", "lab/reader/", "lab/assets/hero.svg"]:
        response = page.request.get(BASE + path)
        RESULT["links"][path or "/"] = response.status
        require(response.status == 200, f"Broken internal resource {path!r}: HTTP {response.status}")

    svg = page.request.get(BASE + "pareno-reader-icon.svg").text()
    require('viewBox="0 0 1254 1254"' in svg, "Unexpected Reader SVG viewBox")
    for c in ("#0F0E0C", "#F4EFE4", "#D8BC78"):
        require(c in svg, "Missing final brand color: " + c)

    viewports = [
        ("desktop", 1440, 900),
        ("tablet", 834, 1112),
        ("mobile", 390, 844),
        ("small-mobile", 320, 700),
    ]
    for label, width, height in viewports:
        page.set_viewport_size({"width": width, "height": height})
        response = page.goto(BASE, wait_until="domcontentloaded")
        require(response is not None and response.status == 200, f"{label}: homepage failed to load")
        page.locator("article:has(img.lab-reader-icon)").scroll_into_view_if_needed()
        image = page.locator("img.lab-reader-icon")
        require(loaded(page, "img.lab-reader-icon"), f"{label}: Reader icon image failed to decode")
        require(image.get_attribute("src") == "/pareno-reader-icon.svg", f"{label}: Reader asset path mismatch")
        require(page.locator('a[href="/lab/reader/"]').count() > 0, f"{label}: Reader link missing")
        require(page.locator('a[href="/lab/"]').count() > 0, f"{label}: Lab link missing")
        card_width = page.locator("article:has(img.lab-reader-icon)").bounding_box()["width"]
        icon_box = image.bounding_box()
        require(icon_box["width"] >= 95 and icon_box["width"] <= 113, f"{label}: icon unexpected width {icon_box}")
        require(icon_box["x"] >= 0 and icon_box["x"] + icon_box["width"] <= width + 1, f"{label}: icon clipped")
        overflow = no_horizontal_overflow(page, "homepage/" + label)
        page.screenshot(path=str(OUT / f"homepage-{label}.png"), full_page=True, animations="disabled")
        if label == "desktop":
            image.screenshot(path=str(OUT / "reader-icon-112.png"))
        RESULT["viewports"].append({"name": label, "size": [width, height], "card_width": round(card_width, 1), "icon_width": round(icon_box["width"], 1), "overflow": overflow})

    # Confirm SVG colors after Chromium rasterization at the actual homepage icon size.
    image = Image.open(OUT / "reader-icon-112.png").convert("RGB")
    # Element screenshot bounds round fractional CSS pixels independently; allow 1px rounding.
    require(all(abs(dim - 112) <= 1 for dim in image.size),
            f"Reader icon screenshot must be within 1px of 112px, got {image.size}")
    image = image.crop((0, 0, 112, 112))
    samples = {
        "background": ((10, 10), (15, 14, 12)),
        "ivory_stem": ((41, 53), (244, 239, 228)),
        "gold_bowl": ((56, 35), (216, 188, 120)),
        "gold_dot": ((70, 73), (216, 188, 120)),
    }
    RESULT["color_samples"] = {}
    for name, (xy, expected) in samples.items():
        rgb = image.getpixel(xy)
        RESULT["color_samples"][name] = list(rgb)
        require(color_close(rgb, expected), f"{name} rendered color {rgb} differs from {expected}")

    # Render actual 16/32/64/112px SVGs in Chrome for review, without changing the master.
    page.set_viewport_size({"width": 880, "height": 350})
    page.goto(BASE)
    html = '<html><head><style>body{background:#282522;color:white;font:14px sans-serif;padding:18px}.row{display:flex;gap:30px;align-items:end}.item{text-align:center}img{display:block;margin:0 auto 15px} </style></head><body><h2>Reader V1.0 scale inspection</h2><div class="row">'
    for s in (16, 32, 64, 112, 256):
        html += f'<div class="item"><img src="/pareno-reader-icon.svg" width="{s}" height="{s}" alt="Reader {s}px"><span>{s}px</span></div>'
    html += '</div></body></html>'
    page.set_content(html)
    page.locator("img").last.wait_for(state="visible")
    page.wait_for_function("() => Array.from(document.images).every((i) => i.complete && i.naturalWidth > 0)", timeout=15000)
    page.screenshot(path=str(OUT / "reader-icon-scale-review.png"), full_page=True, animations="disabled")

    # Verify actual navigation and Reader header identity, then exercise its six browser layouts.
    page.set_viewport_size({"width": 390, "height": 844})
    page.goto(BASE)
    page.locator('a[href="/lab/reader/"]').click()
    page.wait_for_url("**/lab/reader/")
    require(loaded(page, ".apphead .brand img"), "Reader prototype header icon failed to decode")
    require(page.locator(".apphead .brand img").get_attribute("src") == "../../pareno-reader-icon.svg", "Reader header uses wrong icon")
    require("PARENO Reader" in page.locator(".apphead").inner_text(), "Reader product name missing")
    for device in ("mac", "ipad", "iphone", "duo-closed", "duo-open", "duo-book"):
        page.locator(f'button[data-device="{device}"]').click()
        require(page.locator("#device").get_attribute("data-device") == device, f"{device}: mode not selected")
        no_horizontal_overflow(page, "reader/" + device)
        metrics = page.locator("#device").evaluate("(e) => ({client: e.clientWidth, scroll: e.scrollWidth})")
        require(metrics["scroll"] <= metrics["client"] + 1, f"{device}: internal overflow {metrics}")
        RESULT["reader_device_modes"].append({"name": device, **metrics})
    page.screenshot(path=str(OUT / "reader-mobile.png"), full_page=True, animations="disabled")
    require(not RESULT["errors"], "Browser runtime errors: " + "; ".join(RESULT["errors"]))

    for width in (1440, 820, 390, 320):
        page.set_viewport_size({"width": width, "height": 850})
        page.goto(BASE + "conversation/")
        require(loaded(page, ".identity img"), "Conversation icon failed to decode")
        no_horizontal_overflow(page, f"conversation/{width}")
        demo = page.frame_locator(".sample iframe")
        demo.locator(".meaning").first.click(timeout=5000)
        demo.locator("aside").wait_for(state="visible", timeout=3000)
        page.wait_for_function("""() => {
          const f = document.querySelector('.sample iframe')
          return f.clientHeight >= f.contentDocument.body.offsetHeight
        }""", timeout=3000)
        page.screenshot(path=str(OUT / f"conversation-{width}.png"), full_page=True)
        demo.locator('[data-act="close"]').click()
        require(demo.locator("aside").is_hidden(), "Dictionary did not close")
    require(not RESULT["errors"], "Browser runtime errors: " + "; ".join(RESULT["errors"]))
    browser.close()

(OUT / "qa-report.json").write_text(json.dumps(RESULT, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps({"status": "PASS", "viewports": RESULT["viewports"], "links": RESULT["links"], "reader_device_modes": RESULT["reader_device_modes"], "colors": RESULT["color_samples"]}, ensure_ascii=False))
