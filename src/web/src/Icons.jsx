export function IconSymbols() {
  return (
    <svg className="symbols" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <symbol id="search-icon" viewBox="0 0 24 24">
        <circle cx="10.5" cy="10.5" r="7.3" />
        <path d="m16 16 5 5" />
      </symbol>
      <symbol id="arrow" viewBox="0 0 24 24">
        <path d="M4 12h15m-6-7 7 7-7 7" />
      </symbol>
      <symbol id="external" viewBox="0 0 24 24">
        <path d="M13 4h7v7m0-7L10 14m0-9H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4" />
      </symbol>
      <symbol id="bell" viewBox="0 0 24 24">
        <path d="M18 10a6 6 0 1 0-12 0c0 6-2 6-2 8h16c0-2-2-2-2-8M10 21h4" />
      </symbol>
      <symbol id="person" viewBox="0 0 24 24">
        <circle cx="12" cy="7" r="3.3" />
        <path d="M4 20v-2c0-3 3.5-5 8-5s8 2 8 5v2" />
      </symbol>
      <symbol id="trend" viewBox="0 0 24 24">
        <path d="m3 17 6-7 4 4 8-9m-6 0h6v6" />
      </symbol>
      <symbol id="speaker" viewBox="0 0 24 24">
        <path d="M3 10v5h5l10 4V6L8 10zm5 5 2 6h3l-2-5M21 9l2-1m-2 5h2" />
      </symbol>
      <symbol id="bolt" viewBox="0 0 24 24">
        <path d="m14 2-9 12h6l-1 8 9-13h-6z" />
      </symbol>
      <symbol id="target" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="4" />
        <path d="m12 12 8-9" />
      </symbol>
      <symbol id="document" viewBox="0 0 24 24">
        <path d="M6 3h8l4 4v14H6zm7 1v5h4M9 13h6m-6 3h6" />
      </symbol>
      <symbol id="calendar" viewBox="0 0 24 24">
        <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
        <path d="M3.5 10h17M8 3v4m8-4v4" />
      </symbol>
      <symbol id="chat-bubble" viewBox="0 0 24 24">
        <path d="M4 5h16v11H9l-5 4zM8 9.5h8M8 12.5h5" />
      </symbol>
    </svg>
  );
}

export function Icon({ name, className }) {
  return (
    <svg className={className} aria-hidden="true">
      <use href={'#' + name} />
    </svg>
  );
}
