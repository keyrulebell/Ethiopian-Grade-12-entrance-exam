"""Generate installable PWA icons from the canonical app emblem.

Keeps Android maskable icons opaque with the emblem inside the safe zone and
creates an opaque iOS home-screen icon.
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
SOURCE = ASSETS / "ic_launcher.png"


def diagonal_gradient(size: int) -> Image.Image:
    start = (27, 73, 101)   # #1b4965
    end = (15, 42, 67)      # #0f2a43
    image = Image.new("RGBA", (size, size))
    pixels = image.load()
    denominator = max(1, 2 * (size - 1))
    for y in range(size):
        for x in range(size):
            t = (x + y) / denominator
            pixels[x, y] = (
                round(start[0] + (end[0] - start[0]) * t),
                round(start[1] + (end[1] - start[1]) * t),
                round(start[2] + (end[2] - start[2]) * t),
                255,
            )
    return image


def with_emblem(emblem_fraction: float, size: int, base: Image.Image) -> Image.Image:
    canvas = base.resize((size, size), Image.Resampling.LANCZOS)
    inner = round(size * emblem_fraction)
    emblem = Image.open(SOURCE).convert("RGBA").resize((inner, inner), Image.Resampling.LANCZOS)
    offset = ((size - inner) // 2, (size - inner) // 2)
    canvas.alpha_composite(emblem, offset)
    return canvas.convert("RGB")


def main() -> None:
    source = Image.open(SOURCE).convert("RGBA")
    gradient = diagonal_gradient(512)

    for name, size in (
        ("icon-192.png", 192),
        ("icon-512.png", 512),
        ("favicon-32.png", 32),
    ):
        source.resize((size, size), Image.Resampling.LANCZOS).save(ASSETS / name, optimize=True)

    for name, size in (
        ("icon-maskable-192.png", 192),
        ("icon-maskable-512.png", 512),
    ):
        with_emblem(0.78, size, gradient).save(ASSETS / name, optimize=True)

    # iOS applies its own rounded mask and does not want transparent corners.
    with_emblem(0.90, 180, gradient).save(ASSETS / "apple-touch-icon.png", optimize=True)
    print("Generated PWA icons in assets/")


if __name__ == "__main__":
    main()
