import demo from '../../api/data/demo_search.json' with { type: 'json' };
import { Icon } from './Icons.jsx';

export function SearchHero({ query, inputRef, onChange, onSearch }) {
  function submit(event) {
    event.preventDefault();
    const question = query.trim();
    if (question) {
      onSearch(question);
      return;
    }
    inputRef.current.setCustomValidity('궁금한 내용을 입력해 주세요.');
    inputRef.current.reportValidity();
  }

  return (
    <section className="hero" aria-labelledby="headline">
      <div className="hero-inner">
        <div className="motto" aria-hidden="true">
          <img src="assets/motto.webp" alt="" />
        </div>
        <h1 id="headline">
          무엇이 <span>궁금하신가요?</span>
        </h1>
        <p className="subhead">동의대학교의 정보를 AI가 찾아드립니다.</p>
        <form className="search-box" role="search" id="search-form" onSubmit={submit}>
          <label className="sr" htmlFor="query">
            동의대학교에 궁금한 점
          </label>
          <Icon name="search-icon" className="glass" />
          <input
            id="query"
            name="q"
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            required
            placeholder="오늘 학식 뭐야? 수강신청 기간이 언제야?"
            ref={inputRef}
            value={query}
            onChange={(event) => onChange(event.target.value)}
          />
          <button className="submit" type="submit" aria-label="검색">
            <Icon name="arrow" />
          </button>
        </form>
        <div className="suggestions" aria-label="추천 질문">
          {demo.suggestions.map(({ label, question = label }) => (
            <button type="button" key={label} data-question={question} onClick={() => onSearch(question)}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

