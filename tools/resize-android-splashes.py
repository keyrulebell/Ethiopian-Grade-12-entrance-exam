from pathlib import Path
import sys

from PIL import Image, ImageOps

if len(sys.argv) != 4:
    raise SystemExit("usage: resize-android-splashes.py <repo-root> <portrait.png> <landscape.png>")

root = Path(sys.argv[1]).resolve()
portrait = Path(sys.argv[2]).resolve()
landscape = Path(sys.argv[3]).resolve()
resource_root = root / "android" / "app" / "src" / "main" / "res"

updated = 0
for target in resource_root.glob("drawable*/splash.png"):
    folder = target.parent.name
    source = landscape if "land" in folder else portrait
    with Image.open(source) as original:
        canvas = ImageOps.fit(
            original.convert("RGB"),
            (original.width, original.height),
            method=Image.Resampling.LANCZOS,
            centering=(0.5, 0.5),
        )
    with Image.open(source) as original:
        # Keep each Android density's dimensions and aspect ratio while using
        # a centered high-quality crop if its ratio differs slightly.
        with Image.open(target) as current:
            fitted = ImageOps.fit(
                canvas,
                current.size,
                method=Image.Resampling.LANCZOS,
                centering=(0.5, 0.5),
            )
        fitted.save(target, format="PNG", optimize=True)
    updated += 1

if updated == 0:
    raise SystemExit(f"No Android splash resources found under {resource_root}")
print(f"Updated {updated} Android splash resources from the hand-authored templates.")
