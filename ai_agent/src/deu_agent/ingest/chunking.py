"""표를 인식하는 청킹 (SDD 5.4).

- 약 700자, 겹침 100자. 줄 단위로 쌓고, 한 줄이 너무 길면 문장 단위로 자릅니다.
- 표 행("칸 | 칸")이 청크 경계에서 끊기면, 다음 청크 맨 앞에 표 머리 행을 다시 붙입니다.
- ":"로 시작하는 줄은 앞 줄에 붙여 "위치 : 수덕전 1층"처럼 읽히게 합니다.
"""

from __future__ import annotations

import re

SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?。])\s*(?=\S)")
DROP_LINES = {"•", "·", "-", "|", "+"}


def is_table_row(line: str) -> bool:
    return " | " in line


def normalize_lines(text: str) -> list[str]:
    out: list[str] = []
    for raw in text.splitlines():
        line = re.sub(r"[ \t]+", " ", raw).strip()
        if not line or line in DROP_LINES:
            continue
        if line.startswith(":") and out:
            out[-1] = f"{out[-1]} {line}"
            continue
        out.append(line)
    return out


def _split_long_line(line: str, size: int) -> list[str]:
    if len(line) <= size:
        return [line]
    pieces: list[str] = []
    buf = ""
    for sent in SENTENCE_SPLIT_RE.split(line):
        if not sent:
            continue
        if len(buf) + len(sent) + 1 > size and buf:
            pieces.append(buf)
            buf = ""
        while len(sent) > size:  # 마침표 없이 아주 긴 문장
            pieces.append(sent[:size])
            sent = sent[size:]
        buf = f"{buf} {sent}".strip() if buf else sent
    if buf:
        pieces.append(buf)
    return pieces


def split_into_chunks(text: str, size: int = 700, overlap: int = 100) -> list[str]:
    # (줄, 이 줄이 속한 표의 머리 행) 목록
    units: list[tuple[str, str | None]] = []
    header: str | None = None
    prev_table = False
    for line in normalize_lines(text):
        if is_table_row(line):
            if not prev_table:
                header = line
            units.append((line, header))
            prev_table = True
        else:
            header = None
            prev_table = False
            units.extend((piece, None) for piece in _split_long_line(line, size))

    chunks: list[str] = []
    cur: list[tuple[str, str | None]] = []
    cur_len = 0

    def flush() -> None:
        if cur:
            chunks.append("\n".join(u[0] for u in cur))

    for unit in units:
        line, tbl_header = unit
        if cur and cur_len + len(line) + 1 > size:
            flush()
            # 겹침: 마지막 줄들 중 overlap 글자 이내만 다음 청크로 가져감
            carry: list[tuple[str, str | None]] = []
            carry_len = 0
            for u in reversed(cur):
                if carry_len + len(u[0]) + 1 > overlap:
                    break
                carry.insert(0, u)
                carry_len += len(u[0]) + 1
            # 표 중간에서 끊겼으면 머리 행을 맨 앞에
            if tbl_header and tbl_header != line and not any(c[0] == tbl_header for c in carry):
                carry.insert(0, (tbl_header, tbl_header))
                carry_len += len(tbl_header) + 1
            cur = carry
            cur_len = carry_len
        cur.append(unit)
        cur_len += len(line) + 1
    flush()
    return chunks
