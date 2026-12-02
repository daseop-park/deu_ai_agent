"""개인정보 마스킹 (SDD 5.5, NFR-08).

색인할 자료와, 백엔드에 저장할 대화 이력 양쪽에서 씁니다.
"""

from __future__ import annotations

import re

MOBILE_RE = re.compile(r"(?<!\d)01[016789][-. ]?\d{3,4}[-. ]?\d{4}(?!\d)")
STUDENT_ID_RE = re.compile(r"(?<!\d)20\d{6}(?!\d)")
EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")

# 학교 도메인 메일은 부서·교직원 공용 주소라 유지
OFFICIAL_EMAIL_DOMAINS = ("deu.ac.kr",)

# 사람이 검토해서 개인정보가 아니라고 확인한 값 (예: 파일명 예시 "20260000_김동의.hwp")
REVIEWED_ALLOWLIST = frozenset({"20260000"})


def _is_official_email(addr: str) -> bool:
    domain = addr.rsplit("@", 1)[-1].lower()
    return any(domain == d or domain.endswith("." + d) for d in OFFICIAL_EMAIL_DOMAINS)


def mask_pii(text: str) -> tuple[str, dict[str, int]]:
    """휴대폰 번호, 학번 형태 숫자, 학교 밖 이메일을 가립니다. (가린 결과, 종류별 건수)"""
    counts: dict[str, int] = {}

    def _count(kind: str) -> None:
        counts[kind] = counts.get(kind, 0) + 1

    def _mobile(m: re.Match[str]) -> str:
        _count("phone")
        return "010-****-****"

    def _sid(m: re.Match[str]) -> str:
        if m.group(0) in REVIEWED_ALLOWLIST:
            return m.group(0)
        _count("student_id")
        return "20******"

    def _email(m: re.Match[str]) -> str:
        if _is_official_email(m.group(0)):
            return m.group(0)
        _count("email")
        return "***@" + m.group(0).rsplit("@", 1)[-1]

    text = MOBILE_RE.sub(_mobile, text)
    text = EMAIL_RE.sub(_email, text)
    text = STUDENT_ID_RE.sub(_sid, text)
    return text, counts


def mask_text(text: str) -> str:
    return mask_pii(text)[0]
