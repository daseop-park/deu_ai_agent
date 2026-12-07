"""Build the two deployable directories from the repository root."""

import argparse
import json
import shutil
import subprocess
import sys
from datetime import UTC, datetime
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
API = ROOT / "src" / "api"
WEB = ROOT / "src" / "web"
AGENT = ROOT / "ai_agent"
INDEX_FILES = (
    "manifest.json",
    "vectors.json",
    "chunks.jsonl",
    "schedule.json",
    "notices.json",
)


def build_api(dest: Path, index: Path) -> None:
    # Resolve 'current' once so a concurrent index refresh cannot mix versions.
    index = index.resolve(strict=True)
    manifest = json.loads((index / "manifest.json").read_text(encoding="utf-8"))
    if not manifest.get("version") or not manifest.get("embed_model"):
        raise ValueError("Index manifest must specify version and embed_model.")
    (dest / "index").mkdir(parents=True)
    for name in INDEX_FILES:
        shutil.copyfile(index / name, dest / "index" / name)

    for name in ("campus_api.py", "campus_demo.py"):
        shutil.copyfile(API / name, dest / name)
    (dest / "data").mkdir()
    shutil.copyfile(API / "data/demo_search.json", dest / "data/demo_search.json")
    vendor = dest / "vendor"
    vendor.mkdir()
    subprocess.run(
        [
            sys.executable,
            "-m",
            "pip",
            "wheel",
            "--no-deps",
            "--wheel-dir",
            str(vendor),
            str(AGENT),
        ],
        check=True,
    )
    (wheel,) = vendor.glob("deu_agent-*.whl")
    base = (API / "requirements.txt").read_text(encoding="utf-8").rstrip()
    (dest / "requirements.txt").write_text(
        f"{base}\n./vendor/{wheel.name}\n", encoding="utf-8"
    )


def build_web(dest: Path, work: Path) -> None:
    # Supply exactly the two data files imported by the frontend at build time.
    web = work / "web"
    shutil.copytree(WEB / "src", web / "src")
    for name in ("package.json", "package-lock.json", "vite.config.js"):
        shutil.copyfile(WEB / name, web / name)
    data = work / "api" / "data"
    data.mkdir(parents=True)
    for name in ("campus.json", "demo_search.json"):
        shutil.copyfile(API / "data" / name, data / name)
    subprocess.run(
        ["npm", "ci", "--include=dev", "--no-audit", "--no-fund"], cwd=web, check=True
    )

    public = dest / "public"
    assets = public / "assets"
    assets.mkdir(parents=True)
    for name in ("index.html", "styles.css"):
        shutil.copyfile(WEB / name, public / name)
    for asset in (WEB / "assets").iterdir():
        if asset.suffix in {".webp", ".png"}:
            shutil.copyfile(asset, assets / asset.name)
    subprocess.run(
        ["npm", "run", "build", "--", "--mode", "release", "--outDir", str(assets)],
        cwd=web,
        check=True,
    )
    shutil.copyfile(WEB / "Caddyfile", dest / "Caddyfile")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--index", type=Path, default=AGENT / "index/current")
    parser.add_argument(
        "--output",
        type=Path,
        help="New release directory (default: dist/<UTC timestamp>)",
    )
    args = parser.parse_args()
    stamp = datetime.now(UTC).strftime("%Y%m%dT%H%M%S%fZ")
    dest = (args.output or ROOT / "dist" / stamp).absolute()
    if dest.exists() or dest.is_symlink():
        parser.error(f"Output already exists: {dest}")
    dest.parent.mkdir(parents=True, exist_ok=True)
    # Publish the pair together only after both builds succeed.
    with TemporaryDirectory(dir=dest.parent, prefix=".prepare-") as temp:
        work = Path(temp)
        release = work / "release"
        build_api(release / "src/api", args.index)
        build_web(release / "src/web", work / "build")
        release.rename(dest)
    print(f"Web: {dest / 'src/web'}\nAPI: {dest / 'src/api'}")


if __name__ == "__main__":
    main()
