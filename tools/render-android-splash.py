from __future__ import annotations

import subprocess
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("Usage: render-android-splash.py <project-root>")

    project_root = Path(sys.argv[1]).resolve()
    template = project_root / "tools" / "android-splash.html"
    resizer = project_root / "tools" / "resize-android-splashes.py"
    if not template.is_file():
        raise SystemExit(f"Splash template not found: {template}")
    if not resizer.is_file():
        raise SystemExit(f"Android splash resizer not found: {resizer}")

    with tempfile.TemporaryDirectory(prefix="grade12-android-splash-") as temp_dir:
        temp_root = Path(temp_dir)
        portrait = temp_root / "portrait.png"
        landscape = temp_root / "landscape.png"
        template_url = template.as_uri()

        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                channel="msedge",
                headless=True,
                args=["--disable-extensions"],
            )
            try:
                for width, height, output in (
                    (1280, 1920, portrait),
                    (1920, 1280, landscape),
                ):
                    page = browser.new_page(
                        viewport={"width": width, "height": height},
                        device_scale_factor=1,
                    )
                    page.goto(template_url, wait_until="networkidle")
                    page.screenshot(path=str(output), full_page=False)
                    page.close()
            finally:
                browser.close()

        subprocess.run(
            [
                sys.executable,
                str(resizer),
                str(project_root),
                str(portrait),
                str(landscape),
            ],
            check=True,
        )

    print("Rendered custom Android splash artwork to all existing drawable variants.")


if __name__ == "__main__":
    main()
