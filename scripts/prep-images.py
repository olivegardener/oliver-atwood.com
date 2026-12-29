#!/usr/bin/env python3
"""Turn source artwork into web masters under src/assets/projects/<slug>/.

Usage:
    python scripts/prep-images.py scripts/manifests/<name>.yaml     # run a manifest
    python scripts/prep-images.py --info <pdf> <page>                # list image boxes on a PDF page
    python scripts/prep-images.py --sheet <folder> <out.jpg>         # contact sheet of a source folder

Source paths are relative to private/source/ (a local, gitignored copy of the
portfolio folder). Each manifest entry is one output image:

    - slug: hotspot-stoplight
      name: map-san-jose            # output file stem
      pdf: OA_Portfolio_24_Spreads.pdf
      page: 5                       # 1-based
      clip: [883, 43, 1641, 553]    # PDF points: x0, y0, x1, y1
    - slug: taking-root
      name: section-2035
      file: WorkSample/601/SuccessionalRemediationSection2035.jpg
      crop: [0, 0, 1, 1]            # optional (file or pdf entries), fractions of the loaded image: l, t, r, b
      max: 2400                     # optional long edge in px (default 2400)
      trim: true                    # optional: cut thin slivers of white page from the edges
                                    # (default true for pdf entries, false for file entries)
      format: jpg                   # jpg (default) or png
    - slug: who-makes-the-city
      name: street-scenes
      compose:                      # several originals laid out as one figure, on white
        size: [154.09, 510.24]      # the layout's width and height, in any unit (here PDF points)
        panels:
          - file: WorkSample/602/View.jpg
            crop: [0.3, 0, 0.9, 0.93]       # fractions of the original, as above
            box: [0, 0, 154.09, 154.09]     # where it sits in the layout: x0, y0, x1, y1
            mask: ellipse                   # optional: show the panel through an ellipse
            opacity: 0.75                   # optional: fade the panel towards the white ground

Prefer a crop of the original file: it is sharper than the copy placed in the
portfolio and has no page edge to trim. Clip from the portfolio PDF only when
the published figure differs from the original (a legend or labels added in
layout, a title removed) or no original is at hand. A figure the portfolio
built from several images is rebuilt with `compose`, each panel cropped from
its own original and set in the box it had on the page. Rendering a clip reproduces the figure exactly as it was published,
vector overlays included. Outputs are sRGB, carry no EXIF, and are not enlarged
beyond the source: a composed figure is never larger than its least sharp
panel allows, and a PDF clip is not enlarged beyond 1.15 times the resolution
of the images embedded in the clip (with a 1400 px floor for clips that are
mostly vector artwork). Every conversion is appended to scripts/image-log.csv
so the provenance of each web image stays on record.
"""
import csv
import io
import sys
from pathlib import Path

import fitz  # PyMuPDF
import numpy as np
import yaml
from PIL import Image, ImageCms, ImageDraw, ImageOps

Image.MAX_IMAGE_PIXELS = None
ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "private" / "source"
OUT = ROOT / "src" / "assets" / "projects"
LOG = ROOT / "scripts" / "image-log.csv"
SRGB = ImageCms.createProfile("sRGB")


def to_srgb(im: Image.Image) -> Image.Image:
    icc = im.info.get("icc_profile")
    if icc:
        try:
            im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), SRGB, outputMode="RGBA" if "A" in im.getbands() else "RGB")
        except Exception as e:  # keep going, but say so
            print(f"    WARNING: could not convert colour profile ({e}); pixels kept as-is")
    if im.mode == "CMYK":
        # No embedded profile. Pillow's plain conversion is too light and too
        # blue, so use MuPDF's colour-managed one, which matches how the same
        # file renders when placed in a PDF.
        pix = fitz.Pixmap(fitz.csRGB, fitz.Pixmap(fitz.csCMYK, im.width, im.height, im.tobytes(), False))
        im = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
    if im.mode in ("P", "LA", "I;16", "I", "F"):
        im = im.convert("RGBA" if "transparency" in im.info or im.mode == "LA" else "RGB")
    return im


def load_pdf_clip(pdf: Path, page: int, clip, long_edge: int) -> Image.Image:
    doc = fitz.open(pdf)
    pg = doc[page - 1]
    rect = fitz.Rect(*clip) if clip else pg.rect
    # Render so the long edge lands on the target, capped at 600 dpi.
    zoom = min(long_edge / max(rect.width, rect.height), 600 / 72)
    # Do not upscale photographs: if the clip holds raster images, stop at the
    # sharpest one's native density (plus a little, for vector labels drawn on
    # top), with a floor of 1400 px so small diagrams stay legible.
    native = [
        im["width"] / (im["bbox"][2] - im["bbox"][0])
        for im in pg.get_image_info()
        if fitz.Rect(im["bbox"]).intersects(rect) and im["bbox"][2] > im["bbox"][0]
    ]
    if native:
        zoom = min(zoom, max(max(native) * 1.15, 1400 / max(rect.width, rect.height)))
    pix = pg.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=rect, alpha=False, colorspace=fitz.csRGB)
    return Image.frombytes("RGB", (pix.width, pix.height), pix.samples)


def trim_page_white(im: Image.Image, white: int = 250, limit: float = 0.025, ground: float = 0.6):
    """Cut slivers of white page from the edges of a rendered clip.

    A clip rectangle typed by hand rarely lands exactly on the picture frame,
    so a few pixels of the white page show along an edge. Each edge is handled
    on its own, and only where a picture with its own ground meets the page:

    - A run of rows (or columns) that are page white from end to end is cut
      when it is thinner than `limit` of that dimension, together with up to
      two blended rows where page and picture meet.
    - With no such run, one or two blended rows are still cut if they are
      much lighter than the picture just inside them.
    - Nothing is cut when the rows inside are themselves mostly white (more
      than `ground`), or when half or more of the whole clip is white. That is
      a drawing on a white ground: its margin is part of the figure and may
      hold labels or the outer edge of a line.

    Returns the image and the pixels cut from (left, top, right, bottom).
    """
    rgb = im
    if "A" in im.getbands():  # judge transparent pixels as the white they will be flattened onto
        rgb = Image.new("RGB", im.size, "white")
        rgb.paste(im, mask=im.getchannel("A"))
    a = np.asarray(rgb.convert("RGB")).astype(np.int16)
    lum = a.mean(axis=2)
    is_white = a.min(axis=2) >= white
    if is_white.mean() >= 0.5:
        return im, (0, 0, 0, 0)

    def cut(white_rows: np.ndarray, lum_rows: np.ndarray) -> int:
        size = len(white_rows)
        look = max(6, int(0.01 * size))  # rows sampled to judge what lies inside
        n = 0
        while n < size and white_rows[n].all():
            n += 1
        if n > limit * size or n + 2 + look >= size:
            return 0
        if white_rows[n + 2 : n + 2 + look].mean() > ground:
            return 0  # white ground inside: leave the margin alone
        extra = 0
        while extra < 2 and lum_rows[n + extra].mean() - lum_rows[n + extra + 3 : n + extra + 3 + look].mean() > 20:
            extra += 1
        return n + extra

    t = cut(is_white, lum)
    b = cut(is_white[::-1], lum[::-1])
    l = cut(is_white.T, lum.T)
    r = cut(is_white.T[::-1], lum.T[::-1])
    if not (t or b or l or r):
        return im, (0, 0, 0, 0)
    return im.crop((l, t, im.width - r, im.height - b)), (l, t, r, b)


def edge_warnings(im: Image.Image, white: int = 244) -> list[str]:
    """Flag edges that are partly white in a way that fades out inwards.

    That pattern is what a crooked or stepped clip looks like, and it is not
    fixed automatically: the manifest entry needs a better rectangle.
    """
    a = np.asarray(im.convert("RGB"))
    w = a.min(axis=2) >= white
    out = []
    for name, rows in (("top", w), ("bottom", w[::-1]), ("left", w.T), ("right", w.T[::-1])):
        depth = max(4, int(0.02 * len(rows)))
        at_edge, inside = rows[:2].mean(), rows[depth : depth + 2].mean()
        if at_edge >= 0.25 and at_edge - inside >= 0.2:
            out.append(f"{name} edge {at_edge:.0%} white, {inside:.0%} just inside")
    return out


def load_file(path: Path, page: int, long_edge: int) -> Image.Image:
    if path.suffix.lower() == ".pdf":
        return load_pdf_clip(path, page or 1, None, long_edge)
    im = Image.open(path)
    im = ImageOps.exif_transpose(im)  # apply camera rotation before EXIF is dropped
    return to_srgb(im)


def compose(spec: dict, long_edge: int):
    """Lay several cropped originals out as one figure on a white ground.

    `size` and each panel's `box` share one unit (the points of the portfolio
    page the layout was measured from). The figure is drawn at `long_edge`, or
    smaller if that would enlarge any panel beyond its own pixels. A panel is
    not stretched to fit: its crop must have the proportions of its box to
    within 0.5%, and boxes may not overlap.

    Returns the image, a description of the sources, and the size the figure
    would have at the resolution of its least sharp panel.
    """
    unknown = set(spec) - {"size", "panels"}
    if unknown or "size" not in spec or not spec.get("panels"):
        raise ValueError(f"compose needs `size` and `panels` and nothing else (unknown: {sorted(unknown) or 'none'})")
    W, H = (float(v) for v in spec["size"])
    panels = []
    for p in spec["panels"]:
        unknown = set(p) - {"file", "crop", "box", "mask", "opacity"}
        if unknown or "file" not in p or "box" not in p:
            raise ValueError(f"a panel needs `file` and `box`, and may set crop, mask, opacity (unknown: {sorted(unknown) or 'none'})")
        im = load_file(SRC / p["file"], 0, long_edge)
        if "A" in im.getbands():  # transparent pixels become the white ground
            bg = Image.new("RGB", im.size, "white")
            bg.paste(im, mask=im.getchannel("A"))
            im = bg
        l, t, r, b = p.get("crop", [0, 0, 1, 1])
        if not (0 <= l < r <= 1 and 0 <= t < b <= 1):
            raise ValueError(f"crop {p['crop']} of {p['file']} reaches outside the image")
        im = im.convert("RGB").crop((round(l * im.width), round(t * im.height), round(r * im.width), round(b * im.height)))
        if not (im.width and im.height):
            raise ValueError(f"crop {p['crop']} of {p['file']} is empty")
        x0, y0, x1, y1 = (float(v) for v in p["box"])
        if not (0 <= x0 < x1 <= W + 1e-6 and 0 <= y0 < y1 <= H + 1e-6):
            raise ValueError(f"box {p['box']} of {p['file']} reaches outside the layout {spec['size']}")
        stretch = (im.width / im.height) / ((x1 - x0) / (y1 - y0))
        if abs(stretch - 1) > 0.005:
            raise ValueError(f"crop of {p['file']} is {im.width}x{im.height} px but its box is {x1 - x0:g}x{y1 - y0:g}: it would be stretched by {stretch:.3f}")
        if p.get("mask") not in (None, "ellipse"):
            raise ValueError(f"unknown mask {p['mask']!r}")
        if not 0 < float(p.get("opacity", 1)) <= 1:
            raise ValueError(f"opacity {p['opacity']!r} of {p['file']} is not between 0 and 1")
        for q, _, (a0, b0, a1, b1), _ in panels:
            if min(x1, a1) - max(x0, a0) > 1e-6 and min(y1, b1) - max(y0, b0) > 1e-6:
                raise ValueError(f"box {p['box']} of {p['file']} overlaps box {q['box']} of {q['file']}")
        panels.append((p, im, (x0, y0, x1, y1), im.width / (x1 - x0)))
    native = min(density for *_, density in panels)
    scale = min(long_edge / max(W, H), native)
    canvas = Image.new("RGB", (round(W * scale), round(H * scale)), "white")
    parts = []
    for p, im, (x0, y0, x1, y1), _ in panels:
        px0, py0, px1, py1 = round(x0 * scale), round(y0 * scale), round(x1 * scale), round(y1 * scale)
        part = im.resize((px1 - px0, py1 - py0), Image.LANCZOS)
        if float(p.get("opacity", 1)) < 1:
            part = Image.blend(Image.new("RGB", part.size, "white"), part, float(p["opacity"]))
        mask = None
        if p.get("mask") == "ellipse":
            big = Image.new("L", (part.width * 4, part.height * 4), 0)  # drawn large, then reduced, for a smooth edge
            ImageDraw.Draw(big).ellipse((0, 0, big.width - 1, big.height - 1), fill=255)
            mask = big.resize(part.size, Image.LANCZOS)
        canvas.paste(part, (px0, py0), mask)
        parts.append(f"{p['file']} crop {p.get('crop', '')} {im.width}x{im.height} at box {p['box']}" + (f" mask {p['mask']}" if p.get("mask") else "") + (f" opacity {p['opacity']}" if "opacity" in p else ""))
    return canvas, parts, f"{round(W * native)}x{round(H * native)}"


def run(manifest: Path) -> int:
    entries = yaml.safe_load(manifest.read_text())
    new_log = not LOG.exists()
    failures = 0
    with LOG.open("a", newline="") as fh:
        w = csv.writer(fh)
        if new_log:
            w.writerow(["manifest", "slug", "output", "source", "page", "clip_or_crop", "src_px", "out_px", "bytes"])
        for e in entries:
            slug, name = e["slug"], e["name"]
            fmt = e.get("format", "jpg")
            try:
                unknown = sorted(set(e) - {"slug", "name", "pdf", "page", "clip", "file", "crop", "max", "trim", "format", "quality", "compose"})
                if unknown:
                    raise ValueError(f"unknown setting: {', '.join(unknown)}")
                long_edge = int(e.get("max", 2400))
                if fmt not in ("jpg", "png"):
                    raise ValueError(f"format {fmt!r} is not jpg or png")
                native_px = None
                if "compose" in e:
                    stray = sorted(set(e) - {"slug", "name", "compose", "max", "format", "quality"})
                    if stray:
                        raise ValueError(f"{', '.join(stray)} cannot be set on a compose entry (crop each panel instead)")
                    if not isinstance(e["compose"], dict):
                        raise ValueError("compose must hold `size` and `panels`")
                    im, parts, native_px = compose(e["compose"], long_edge)
                    source = " + ".join(p["file"] for p in e["compose"]["panels"])
                    region = "compose " + "; ".join(parts)
                elif "pdf" in e:
                    source = e["pdf"]
                    im = load_pdf_clip(SRC / source, int(e["page"]), e.get("clip"), long_edge)
                    region = f"clip {e.get('clip', '')}"
                else:
                    source = e["file"]
                    im = load_file(SRC / source, int(e.get("page", 0)), long_edge)
                    region = ""
                if e.get("crop") and "compose" not in e:
                    l, t, r, b = e["crop"]
                    im = im.crop((round(l * im.width), round(t * im.height), round(r * im.width), round(b * im.height)))
                    region = f"{region} crop {e['crop']}".strip()
                # Clips from the portfolio PDF are trimmed unless the entry says
                # `trim: false`; files are trimmed only with `trim: true`.
                if "compose" not in e and e.get("trim", "pdf" in e):
                    im, cut = trim_page_white(im)
                    if any(cut):
                        region = f"{region} trimmed l{cut[0]} t{cut[1]} r{cut[2]} b{cut[3]} px".strip()
                # A masked panel leaves white at the figure's edge on purpose.
                masked = any(p.get("mask") for p in e.get("compose", {}).get("panels", []))
                for warning in [] if masked else edge_warnings(im):
                    print(f"    CHECK {slug}/{name}: {warning}")
                src_px = native_px or f"{im.width}x{im.height}"
                if max(im.size) > long_edge:
                    im.thumbnail((long_edge, long_edge), Image.LANCZOS)
                out_dir = OUT / slug
                out_dir.mkdir(parents=True, exist_ok=True)
                out = out_dir / f"{name}.{fmt}"
                if fmt == "png":
                    im.save(out, "PNG", optimize=True)
                else:
                    if im.mode != "RGB":  # flatten transparency onto white
                        bg = Image.new("RGB", im.size, "white")
                        bg.paste(im, mask=im.getchannel("A") if "A" in im.getbands() else None)
                        im = bg
                    im.save(out, "JPEG", quality=int(e.get("quality", 88)), optimize=True, progressive=True)
                w.writerow([manifest.name, slug, str(out.relative_to(ROOT)), source, e.get("page", ""), region, src_px, f"{im.width}x{im.height}", out.stat().st_size])
                print(f"  {out.relative_to(ROOT)}  {src_px} -> {im.width}x{im.height}  {out.stat().st_size // 1024} KB")
            except Exception as ex:
                failures += 1
                print(f"  FAILED {slug}/{name}: {ex}")
    return failures


def info(pdf: str, page: str) -> None:
    doc = fitz.open(SRC / pdf if not Path(pdf).is_absolute() else pdf)
    pg = doc[int(page) - 1]
    print(f"page {page}: {pg.rect.width:.0f} x {pg.rect.height:.0f} pt")
    for im in pg.get_image_info():
        x0, y0, x1, y1 = (round(v) for v in im["bbox"])
        print(f"  image clip [{x0}, {y0}, {x1}, {y1}]   placed {x1 - x0}x{y1 - y0} pt   pixels {im['width']}x{im['height']}")
    for b in pg.get_text("blocks"):
        print(f"  text  [{round(b[0])}, {round(b[1])}, {round(b[2])}, {round(b[3])}]  {b[4][:50]!r}")


def sheet(folder: str, out: str) -> None:
    base = SRC / folder
    files = sorted(p for p in base.rglob("*") if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".tif", ".tiff", ".webp", ".pdf"})
    thumbs = []
    for p in files:
        try:
            im = load_file(p, 1, 360).convert("RGB")
            full = f"{im.width}x{im.height}"
            im.thumbnail((360, 300))
            thumbs.append((p.relative_to(base), im, full))
        except Exception as ex:
            print(f"  skip {p.name}: {ex}")
    cols = 4
    rows = -(-len(thumbs) // cols)
    canvas = Image.new("RGB", (cols * 380, rows * 340), "white")
    d = ImageDraw.Draw(canvas)
    for i, (name, im, full) in enumerate(thumbs):
        x, y = (i % cols) * 380 + 10, (i // cols) * 340 + 6
        canvas.paste(im, (x, y))
        d.text((x, y + 304), f"{name}"[:58], fill="black")
        d.text((x, y + 318), full, fill="gray")
    canvas.save(out, quality=80)
    print(f"{len(thumbs)} files -> {out}")


if __name__ == "__main__":
    if len(sys.argv) >= 4 and sys.argv[1] == "--info":
        info(sys.argv[2], sys.argv[3])
    elif len(sys.argv) >= 4 and sys.argv[1] == "--sheet":
        sheet(sys.argv[2], sys.argv[3])
    elif len(sys.argv) == 2:
        sys.exit(1 if run(Path(sys.argv[1])) else 0)
    else:
        print(__doc__)
        sys.exit(2)
