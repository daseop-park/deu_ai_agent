from datetime import date

import httpx
import openai
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage, ToolMessage

from conftest import BUS_URL, DINING_URL, SCHEDULE_URL, Sleep, tool_call
from deu_agent.agent.context import SourceRegistry
from deu_agent.agent.tools import period_range, semester_range
from deu_agent.schemas import ChatTurn


async def collect(agent, message, history=None):
    return [ev async for ev in agent.astream(message, history or [])]


def types(events):
    return [e.type for e in events]


# ── 순수 함수 ───────────────────────────────────────────────


def test_period_ranges():
    wed = date(2026, 12, 2)
    assert period_range("today", wed) == (wed, wed)
    assert period_range("this_week", wed) == (date(2026, 11, 30), date(2026, 12, 6))
    assert period_range("next_week", wed) == (date(2026, 12, 7), date(2026, 12, 13))
    assert period_range("next_month", wed) == (date(2027, 1, 1), date(2027, 1, 31))
    assert period_range("this_semester", wed) == (date(2026, 9, 1), date(2027, 2, 28))
    assert period_range("next_semester", wed) == (date(2027, 3, 1), date(2027, 8, 31))
    assert semester_range(date(2027, 1, 10)) == (date(2026, 9, 1), date(2027, 2, 28))


def test_source_registry_cites_in_order_and_flags_invalid():
    reg = SourceRegistry()
    a = reg.register(key="a", title="A", url="u1", as_of=None)
    b = reg.register(key="b", title="B", url="u2", as_of=None)
    assert reg.register(key="a", title="A", url="u1", as_of=None) == a  # 같은 출처는 같은 번호
    cited, invalid = reg.cited(f"둘째 [{b}] 첫째 [{a}, {b}] 없는 번호 [9]")
    assert [s.ref for s in cited] == [b, a]
    assert invalid == [9]


# ── 에이전트 흐름 ───────────────────────────────────────────


async def test_search_then_answer_streams_events_with_sources(make_agent):
    agent, model = make_agent([
        tool_call("search_campus_info", {"query": "수덕전 학생 식당 운영시간"}),
        AIMessage("수덕전 학생 식당 중식은 11:00 ~ 15:00예요 [1]."),
    ])
    events = await collect(agent, "학식 몇 시까지 해?")
    t = types(events)
    assert t[0] == "meta" and t[-2:] == ["sources", "done"]
    assert "status" in t and t.index("status") < t.index("token")
    assert any(e.type == "status" and e.label == "학교 자료 찾는 중" for e in events)
    done = events[-1]
    assert done.answer.endswith("[1].")
    assert done.usage.input_tokens == 200 and done.usage.output_tokens == 20
    sources = events[-2].items
    assert [s.url for s in sources] == [DINING_URL]
    assert sources[0].as_of == "2026-03-04"
    # 시스템 프롬프트에 오늘 날짜가 들어감
    first_call = model.seen[0]
    assert isinstance(first_call[0], SystemMessage) and "2026-12-02 (수요일)" in first_call[0].content
    # 2차 호출에는 도구 결과([1] + URL)가 들어감
    tool_text = model.seen[1][-1].content
    assert "[1]" in tool_text and DINING_URL in tool_text


async def test_schedule_tool_uses_server_today(make_agent):
    agent, model = make_agent([
        tool_call("get_academic_schedule", {"period": "this_semester", "keyword": "기말고사"}),
        AIMessage("2026학년도 2학기 기말시험은 2026-12-15(화) ~ 2026-12-21(월)이에요 [1]."),
    ])
    answer = await agent.ainvoke("이번 학기 기말고사 언제야?")
    tool_text = model.seen[1][-1].content
    assert "2026-12-15(화) ~ 2026-12-21(월): 기말시험" in tool_text
    assert "중간시험" not in tool_text  # 키워드 필터
    assert answer.sources[0].url == SCHEDULE_URL
    assert answer.trace.tool_calls[0]["name"] == "get_academic_schedule"


async def test_schedule_out_of_coverage_is_flagged(make_agent):
    agent, model = make_agent([
        tool_call("get_academic_schedule", {"start_date": "2027-06-01", "end_date": "2027-06-30"}),
        AIMessage("제가 가진 자료에서는 확인되지 않아요."),
    ])
    answer = await agent.ainvoke("내년 6월 학사일정")
    assert "범위 밖" in model.seen[1][-1].content
    assert answer.trace.no_result is True


async def test_schedule_keyword_falls_back_when_period_out_of_coverage(make_agent):
    # "다음 학기 수강신청"처럼 기간은 수집 범위 밖이어도 키워드 일정이 있으면 찾아 줌
    agent, model = make_agent([
        tool_call("get_academic_schedule", {"period": "next_semester", "keyword": "졸업"}),
        AIMessage("2026학년도 전기 학위 수여식은 2027-02-12예요 [1]."),
    ])
    answer = await agent.ainvoke("다음 학기 졸업식 언제야?")
    tool_text = model.seen[1][-1].content
    assert "수집 범위 밖" in tool_text and "2027-02-12(금): 2026학년도 전기 학위 수여식" in tool_text
    assert "(지난 일정)" not in tool_text.split("2027-02-12")[1].splitlines()[0]
    assert answer.trace.no_result is False


async def test_search_tool_has_no_category_filter(make_agent):
    agent, model = make_agent([AIMessage("안녕하세요")])
    await agent.ainvoke("안녕")
    tool = next(t for t in agent.graph.get_graph().nodes["tools"].data.tools_by_name.values() if t.name == "search_campus_info")
    assert list(tool.tool_call_schema.model_json_schema()["properties"]) == ["query"]


async def test_list_notices_by_board_and_keyword(make_agent):
    agent, model = make_agent([
        tool_call("list_notices", {"board": "장학금", "limit": 5}),
        tool_call("list_notices", {"keyword": "재입학"}, call_id="call_2"),
        AIMessage("최근 장학 공지는 청년창업농장학금 신청 안내예요 [1]. 재입학 안내도 있어요 [3]."),
    ])
    answer = await agent.ainvoke("최근 장학 공지랑 재입학 공지 알려줘")
    first = model.seen[1][-1].content
    assert first.index("청년창업농장학금") < first.index("주거안정장학금")  # 최신순
    assert "재입학" not in first
    assert "본문은 없다" in first
    second = model.seen[2][-1].content
    assert "2027학년도 1학기 재입학 안내" in second and "articleNo=513968" in second
    assert [s.title for s in answer.sources] == [
        "[장학] 2027년 1학기 농림축산식품부 청년창업농장학금 신청 안내",
        "[일반] 2027학년도 1학기 재입학 안내",
    ]


async def test_unknown_board_lists_available(make_agent):
    agent, model = make_agent([tool_call("list_notices", {"board": "학과사무실"}), AIMessage("확인되지 않아요.")])
    await agent.ainvoke("학과사무실 공지")
    assert "가능한 게시판" in model.seen[1][-1].content


async def test_no_result_search_returns_guidance(make_agent):
    agent, model = make_agent(
        [tool_call("search_campus_info", {"query": "총장 연봉"}), AIMessage("제가 가진 자료에서는 확인되지 않아요.")],
        min_bm25_score=99.0,
    )
    answer = await agent.ainvoke("총장 연봉 얼마야?")
    assert "검색 결과 없음" in model.seen[1][-1].content
    assert answer.trace.no_result and answer.sources == []


async def test_history_is_passed_and_old_citations_stripped(make_agent):
    agent, model = make_agent([
        tool_call("search_campus_info", {"query": "창원 시외통학버스 하교 시간"}),
        AIMessage("창원 하교 버스는 18:10에 출발해요 [1]."),
    ])
    history = [
        ChatTurn(role="assistant", content="(앞에 잘린 답변)"),
        ChatTurn(role="user", content="울산 통학버스 몇 시 출발해?"),
        ChatTurn(role="assistant", content="울산 방면은 07:00 학성공원에서 출발해요 [1]."),
    ]
    answer = await agent.ainvoke("그럼 창원은?", history)
    msgs = model.seen[0]
    assert isinstance(msgs[1], HumanMessage) and msgs[1].content == "울산 통학버스 몇 시 출발해?"
    assert isinstance(msgs[2], AIMessage) and "[1]" not in msgs[2].content
    assert msgs[-1].content == "그럼 창원은?"
    assert answer.sources[0].url == BUS_URL


async def test_tool_budget_removes_tools_on_last_call(make_agent):
    script = [tool_call("search_campus_info", {"query": f"식당 {i}"}, call_id=f"c{i}") for i in range(3)]
    agent, model = make_agent(script + [AIMessage("찾은 자료로 답해요 [1].")], max_model_calls=4)
    answer = await agent.ainvoke("학식")
    assert len(model.seen) == 4
    assert answer.trace.model_calls == 4
    assert answer.answer.startswith("찾은 자료로")


async def test_invalid_input(make_agent):
    agent, _ = make_agent([])
    events = await collect(agent, "   ")
    assert types(events) == ["meta", "error"] and events[-1].code == "INVALID_INPUT"


async def test_timeout_becomes_error_event(make_agent):
    agent, _ = make_agent([Sleep(2.0)], llm_timeout_s=0.2)
    events = await collect(agent, "학식 몇 시?")
    assert types(events)[-1] == "error" and events[-1].code == "LLM_TIMEOUT"


async def test_openai_failure_becomes_unavailable(make_agent):
    req = httpx.Request("POST", "https://api.openai.com/v1/chat/completions")
    err = openai.RateLimitError("rate limited", response=httpx.Response(429, request=req), body=None)
    agent, _ = make_agent([err])
    events = await collect(agent, "학식 몇 시?")
    assert events[-1].type == "error" and events[-1].code == "LLM_UNAVAILABLE"
    assert "https://www.deu.ac.kr" in events[-1].message


async def test_empty_answer_gets_fallback(make_agent):
    agent, _ = make_agent([AIMessage("")])
    events = await collect(agent, "안녕")
    assert events[-1].type == "done" and events[-1].finish_reason == "empty"
    assert "교내 전화번호" in events[-1].answer


async def test_consumer_can_stop_early(make_agent):
    agent, _ = make_agent([AIMessage("아주 긴 답변입니다. " * 20)])
    gen = agent.astream("긴 답")
    seen = []
    async for ev in gen:
        seen.append(ev.type)
        if ev.type == "token":
            break
    await gen.aclose()
    assert seen[-1] == "token"


# ── 검색 선실행 (A안) ───────────────────────────────────────


async def test_prefetch_answers_in_one_model_call(make_agent):
    agent, model = make_agent([AIMessage("중식은 11:00 ~ 15:00예요 [1].")], prefetch_search=True)
    events = await collect(agent, "학식 몇 시까지 해?")
    assert types(events)[:3] == ["meta", "status", "status"]
    assert events[1].stage == "searching" and events[2].stage == "generating"
    assert len(model.seen) == 1  # 모델 호출 1번으로 답함
    first = model.seen[0]
    assert isinstance(first[-1], ToolMessage) and "미리 검색 결과" in first[-1].content and DINING_URL in first[-1].content
    assert isinstance(first[-2], AIMessage) and first[-2].tool_calls[0]["id"].startswith("prefetch_")
    assert [s.url for s in events[-2].items] == [DINING_URL]
    answer = await make_agent([AIMessage("중식은 15:00까지예요 [1].")], prefetch_search=True)[0].ainvoke("학식 몇 시까지 해?")
    assert answer.trace.tool_calls[0]["args"]["prefetch"] is True


async def test_prefetch_followup_uses_previous_question(make_agent):
    agent, model = make_agent([AIMessage("창원은 18:10에 출발해요 [1].")], prefetch_search=True)
    history = [
        ChatTurn(role="user", content="울산 통학버스 몇 시 출발해?"),
        ChatTurn(role="assistant", content="울산 방면은 07:00에 출발해요."),
    ]
    await agent.ainvoke("그럼 창원은?", history)
    call = model.seen[0][-2].tool_calls[0]
    assert call["args"]["query"] == "울산 통학버스 몇 시 출발해? 그럼 창원은?"
    assert BUS_URL in model.seen[0][-1].content


async def test_prefetch_skipped_when_nothing_found(make_agent):
    agent, model = make_agent([AIMessage("제가 가진 자료에서는 확인되지 않아요.")], prefetch_search=True, min_bm25_score=99.0)
    events = await collect(agent, "총장 연봉 얼마야?")
    assert not any(isinstance(m, ToolMessage) for m in model.seen[0])
    assert [e.stage for e in events if e.type == "status"] == ["searching"]
    assert events[-2].items == []


async def test_prefetch_then_model_can_still_call_tools(make_agent):
    agent, model = make_agent(
        [tool_call("get_academic_schedule", {"keyword": "기말"}), AIMessage("기말시험은 2026-12-15부터예요 [2].")],
        prefetch_search=True,
    )
    answer = await agent.ainvoke("학생 식당 문 닫는 기말고사 기간은 언제야?")  # 미리 검색에 식당 자료가 걸리는 질문
    assert [c["name"] for c in answer.trace.tool_calls] == ["search_campus_info", "get_academic_schedule"]
    assert answer.trace.tool_calls[0]["args"]["prefetch"] is True
    retrieved = [s.url for s in answer.trace.retrieved]
    assert DINING_URL in retrieved and retrieved[-1] == SCHEDULE_URL  # 미리 검색 출처 뒤에 일정 출처가 이어서 번호를 받음


async def test_retriever_can_exclude_doc_types(make_agent):
    agent, _ = make_agent([])
    res = await agent.retriever.search("수덕전 학생 식당", exclude_doc_types={"info"})
    assert not res.hits  # 테스트 인덱스는 모두 info


def test_budget_ignores_prefetch_call():
    from deu_agent.agent.middleware import model_calls_this_turn

    msgs = [
        HumanMessage("q"),
        AIMessage("", tool_calls=[{"name": "search_campus_info", "args": {}, "id": "prefetch_1"}]),
        ToolMessage("r", tool_call_id="prefetch_1"),
        AIMessage("", tool_calls=[{"name": "list_notices", "args": {}, "id": "call_9"}]),
        ToolMessage("r", tool_call_id="call_9"),
    ]
    assert model_calls_this_turn(msgs) == 1


def test_health(make_agent):
    agent, _ = make_agent([])
    h = agent.health()
    assert h["index_version"] == "vtest" and h["chunk_count"] == 3 and h["notice_count"] == 3
