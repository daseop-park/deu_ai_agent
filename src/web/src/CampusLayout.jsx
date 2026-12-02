import { useRef, useState } from 'react';
import demo from '../../api/data/demo_search.json' with { type: 'json' };
// Named imports let the bundle leave out the page text, which only the server searches.
import { meta, notices, schedule } from '../../api/data/campus.json';
import {
  formatLongDate,
  formatRange,
  formatShortDate,
  latestNotices,
  todayInSeoul,
  upcomingEvents,
} from './campusData.js';
import { Icon } from './Icons.jsx';

const collected = formatLongDate(meta.collected_on) + ' 수집본 기준';

export function Header() {
  return (
    <header className="top">
      <div className="top-inner wrap">
        <a className="brand" href="./index.html" aria-label="동의대학교 AI 검색 홈">
          <img src="assets/deu-logo.png" width="170" height="49" alt="동의대학교 Dong-Eui University" />
        </a>
        <nav className="nav" aria-label="주 메뉴">
          <a className="selected" href="#query" aria-current="page">
            AI 검색
          </a>
          <a href="#notices">공지사항</a>
          <a href="https://www.deu.ac.kr/www/scheduleList.do">학사정보</a>
          <a href="https://www.deu.ac.kr/www/deu-scholarship.do">장학·등록</a>
          <a href="https://www.deu.ac.kr/www/deu-student-council.do">학생생활</a>
          <a href="https://deuhome.deu.ac.kr/pluscenter/index.do">취업·진로</a>
          <a href="https://www.deu.ac.kr/www/deu-overview.do">대학소개</a>
        </nav>
        <div className="account">
          <a className="bell" href="#notices" aria-label="주요 공지사항">
            <Icon name="bell" />
          </a>
          <a className="login" href="https://www.deu.ac.kr/www/login.do">
            <Icon name="person" />
            로그인
          </a>
        </div>
      </div>
    </header>
  );
}

export function Categories() {
  return (
    <nav className="categories" aria-label="분야별 바로가기">
      <a href="https://www.deu.ac.kr/www/scheduleList.do">
        <img src="assets/academic.webp" alt="" />
        <span>
          <strong>학사정보</strong>
          <small>학사일정, 휴학·복학</small>
        </span>
      </a>
      <a href="https://www.deu.ac.kr/www/deu-scholarship.do">
        <img src="assets/tuition.webp" alt="" />
        <span>
          <strong>장학·등록</strong>
          <small>장학 공지, 국가장학금 신청</small>
        </span>
      </a>
      <a href="https://www.deu.ac.kr/www/deu-student-council.do">
        <img src="assets/life.webp" alt="" />
        <span>
          <strong>학생생활</strong>
          <small>학식, 기숙사, 동아리, 총학생회</small>
        </span>
      </a>
      <a href="https://deuhome.deu.ac.kr/pluscenter/index.do">
        <img src="assets/career.webp" alt="" />
        <span>
          <strong>취업·진로</strong>
          <small>채용 공지, 전공설계 지원</small>
        </span>
      </a>
      <a href="#notices">
        <img src="assets/news.webp" alt="" />
        <span>
          <strong>공지사항</strong>
          <small>7개 게시판 최근 공지</small>
        </span>
      </a>
      <a href="https://www.deu.ac.kr/www/deu-campus-map.do">
        <img src="assets/campus-icon.webp" alt="" />
        <span>
          <strong>캠퍼스 안내</strong>
          <small>통학버스, 시설물 사용, 복지시설</small>
        </span>
      </a>
    </nav>
  );
}

export function CampusBoard({ onSearch }) {
  return (
    <div className="board">
      <section className="panel faq" aria-labelledby="faq-heading">
        <h2 id="faq-heading">
          <Icon name="trend" />
          많이 찾는 질문
        </h2>
        <ol>
          {demo.frequentQuestions.map((question) => (
            <li key={question}>
              <button type="button" data-question={question} onClick={() => onSearch(question)}>
                {question}
              </button>
            </li>
          ))}
        </ol>
      </section>
      <CampusGuide />
      <Notices />
    </div>
  );
}

function CampusGuide() {
  return (
    <section className="guide" aria-labelledby="guide-title">
      <img className="robot" src="assets/guide.webp" alt="" />
      <div className="guide-copy">
        <h2 id="guide-title">
          AI와 함께,
          <br />
          <span>더 쉬운 대학생활</span>
        </h2>
        <p>
          복잡한 공지와 흩어진 정보를
          <br />한 번의 질문으로 빠르게 찾아보세요.
        </p>
      </div>
      <div className="traits">
        <span>
          <Icon name="bolt" />
          빠른 검색
        </span>
        <span>
          <Icon name="target" />
          자연어 질문
        </span>
        <span>
          <Icon name="document" />
          공식 출처 제공
        </span>
      </div>
    </section>
  );
}

function Notices() {
  const [selected, setSelected] = useState(0);
  const tabs = useRef([]);
  const board = notices[selected];

  function moveTab(event) {
    const last = notices.length - 1;
    const next = {
      ArrowRight: selected === last ? 0 : selected + 1,
      ArrowLeft: selected === 0 ? last : selected - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setSelected(next);
    tabs.current[next].focus();
  }

  return (
    <section className="panel notices" id="notices" aria-labelledby="notices-heading">
      <div className="panel-head">
        <h2 id="notices-heading">
          <Icon name="speaker" />
          주요 공지사항
        </h2>
        <a href={board.url} aria-label={board.board + ' 공지 더보기'}>
          더보기 ›
        </a>
      </div>
      <div className="tabs" role="tablist" aria-label="공지 게시판" onKeyDown={moveTab}>
        {notices.map((item, index) => (
          <button
            key={item.board}
            ref={(element) => {
              tabs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={'notice-tab-' + index}
            aria-controls="notice-list"
            aria-selected={index === selected}
            tabIndex={index === selected ? 0 : -1}
            onClick={() => setSelected(index)}
          >
            {item.board}
          </button>
        ))}
      </div>
      <div id="notice-list" role="tabpanel" aria-labelledby={'notice-tab-' + selected}>
        <ul>
          {latestNotices(board.items).map((item) => (
            <li key={item.url}>
              <a href={item.url}>{item.title}</a>
              <time dateTime={item.date}>{formatShortDate(item.date)}</time>
            </li>
          ))}
        </ul>
      </div>
      <p className="as-of">{collected}</p>
    </section>
  );
}

export function UpcomingSchedule() {
  const rows = upcomingEvents(schedule.events, todayInSeoul());
  return (
    <section className="panel schedule" aria-labelledby="schedule-heading">
      <div className="panel-head">
        <h2 id="schedule-heading">
          <Icon name="calendar" />
          다가오는 학사일정
        </h2>
        <a href={schedule.url}>전체 일정 ›</a>
      </div>
      {rows.length > 0 ? (
        <ol>
          {rows.map((row) => (
            <li key={row.start + row.title}>
              <span className="when">{formatRange(row.start, row.end)}</span>
              <span className="what">{row.title}</span>
              {row.ongoing && <em>진행 중</em>}
            </li>
          ))}
        </ol>
      ) : (
        <p className="schedule-empty">
          수집된 학사일정이 모두 지났어요. <a href={schedule.url}>학사일정 원문</a>에서 확인해 주세요.
        </p>
      )}
      <p className="as-of">{collected}</p>
    </section>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="wrap foot">
        <div>
          <strong>DONG-EUI UNIVERSITY</strong>
          <span>진리와 봉사를 실천하는 창의적 인재 양성</span>
        </div>
        <div>
          <span>서비스디자인 프로토타입</span>
          <a href="https://www.deu.ac.kr/www/deu-sitemap.do">사이트맵</a>
        </div>
      </div>
    </footer>
  );
}
