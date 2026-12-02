"""
첨부파일 텍스트 추출 (PDF / HWPX / HWP / TXT)

사용법:
    python extract_attachments.py

입력:
    attachments/<페이지 파일명(확장자 제외)>/<첨부파일>
    예) saved_pages/장학/장학공지/장학공지_20261007_희망사다리.html 의 첨부는
        attachments/장학공지_20261007_희망사다리/신청서.hwp
출력:
    output/attachments.jsonl   첨부 1개 = 1줄(JSON), page_id로 pages.jsonl과 연결

필요 패키지:
    pip install pymupdf pyhwp six
"""

import hashlib
import json
import re
import shutil
import subprocess
import unicodedata
import zipfile
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
ATTACH_DIR = BASE_DIR / "attachments"
OUT_DIR = BASE_DIR / "output"


def pdf_text(path):
    import pymupdf  # pip install pymupdf
    with pymupdf.open(path) as doc:
        return "\n".join(page.get_text() for page in doc)


def hwpx_text(path):
    """HWPX는 ZIP 안에 XML이 들어 있는 형식이라 압축을 풀어 글자만 꺼냅니다."""
    parts = []
    with zipfile.ZipFile(path) as z:
        sections = sorted(n for n in z.namelist() if re.match(r"Contents/section\d+\.xml", n))
        for name in sections:
            xml = z.read(name).decode("utf-8", errors="ignore")
            xml = re.sub(r"</hp:p>", "\n", xml)       # 문단 끝 → 줄바꿈
            parts.append(re.sub(r"<[^>]+>", "", xml))  # 나머지 태그 제거
    return "\n".join(parts)


def hwp_text(path):
    """옛 HWP(바이너리)는 pyhwp의 hwp5txt 명령으로 변환합니다."""
    exe = shutil.which("hwp5txt")
    if not exe:
        raise RuntimeError("hwp5txt 없음: pip install pyhwp")
    result = subprocess.run([exe, str(path)], capture_output=True, timeout=120)
    if result.returncode != 0:
        raise RuntimeError(result.stderr.decode("utf-8", errors="ignore")[:200])
    return result.stdout.decode("utf-8", errors="ignore")


EXTRACTORS = {".pdf": pdf_text, ".hwpx": hwpx_text, ".hwp": hwp_text, ".txt": lambda p: p.read_text(encoding="utf-8", errors="ignore")}


def nfc(s):
    """맥은 한글 파일명을 자모 분리형(NFD)으로 저장하기도 해서 완성형(NFC)으로 맞춥니다."""
    return unicodedata.normalize("NFC", s)


def main():
    OUT_DIR.mkdir(exist_ok=True)
    files = sorted(p for p in ATTACH_DIR.rglob("*") if p.is_file() and not p.name.startswith("."))  # .DS_Store 등 숨김 파일 제외
    done = skipped = failed = dup = 0
    records, by_hash = [], {}
    for path in files:
        name = nfc(path.name)
        page_id = nfc(path.parent.name) if path.parent != ATTACH_DIR else ""
        # 같은 페이지 안에서 내용이 똑같은 파일(여러 시설이 같은 지침을 쓰는 경우 등)은 한 번만 추출하고 이름만 모음
        key = (page_id, hashlib.sha1(path.read_bytes()).hexdigest())
        if key in by_hash:
            by_hash[key]["same_as"].append(name)
            print(f"[중복] {name} = {by_hash[key]['name']} (내용 같음, 이름만 기록)")
            dup += 1
            continue
        ext = path.suffix.lower()
        fn = EXTRACTORS.get(ext)
        if fn is None:
            print(f"[건너뜀] {name} (지원하지 않는 형식 {ext}: 한글/PDF로 변환 후 다시 넣으세요)")
            skipped += 1
            continue
        try:
            text = re.sub(r"\n{3,}", "\n\n", fn(path)).strip()
        except Exception as e:
            print(f"[실패] {name}: {e}")
            failed += 1
            continue
        if len(text) < 30:
            print(f"[확인 필요] {name}: 글자가 거의 없음(스캔 이미지일 수 있음)")
        rec = {
            "page_id": page_id,
            "file": nfc(str(path.relative_to(BASE_DIR))),
            "name": name,
            "same_as": [],  # 내용이 똑같은 다른 파일 이름들
            "type": ext.lstrip("."),
            "text": text,
        }
        by_hash[key] = rec
        records.append(rec)
        done += 1

    with (OUT_DIR / "attachments.jsonl").open("w", encoding="utf-8") as out:
        for rec in records:
            out.write(json.dumps(rec, ensure_ascii=False) + "\n")
    print(f"완료: 추출 {done}개, 중복 {dup}개, 건너뜀 {skipped}개, 실패 {failed}개 → output/attachments.jsonl")


if __name__ == "__main__":
    main()
