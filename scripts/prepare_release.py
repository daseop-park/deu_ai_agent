"""Package the standalone agent API from the repository root."""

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
    for name in ("demo_search.json", "campus.json"):
        shutil.copyfile(API / "data" / name, dest / "data" / name)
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
    with TemporaryDirectory(dir=dest.parent, prefix=".prepare-") as temp:
        work = Path(temp)
        release = work / "release"
        build_api(release / "src/api", args.index)
        release.rename(dest)
    print(f"API: {dest / 'src/api'}")


if __name__ == "__main__":
    main()
