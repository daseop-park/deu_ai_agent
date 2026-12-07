const campusClock = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });

/** Use the snapshot delivered with the page when the browser goes offline. */
export function offlineAnswer(question, demo, now = new Date()) {
  if (!demo) {
    return {
      context: '검색 안내', title: '학교 자료에 연결할 수 없어요.',
      detail: '연결이 복구된 뒤 다시 시도해 주세요.', label: '', url: '',
    };
  }
  const text = question.normalize('NFKC').replace(/\s+/g, '');
  if (new RegExp(demo.mealPattern).test(text) && !new RegExp(demo.otherIntentPattern).test(text)) {
    const meal = demo.savedMeal;
    const current = meal.date === campusClock.format(now);
    return {
      context: (current ? '오늘의 학식' : '시연용 식단') + ' · ' + meal.date + ' · 효민생활관 점심',
      title: current ? '오늘 효민생활관 점심 메뉴예요.' : '효민생활관 점심 메뉴 예시예요.',
      detail: meal.menu,
      label: '공식 식단표 보기',
      url: meal.source,
    };
  }

  const guide = demo.guides.find((item) => new RegExp(item.pattern).test(text));
  return {
    context: '검색 안내',
    title: '서버에 연결되지 않아 오늘의 학식만 답할 수 있어요.',
    detail: guide
      ? '질문하신 내용은 동의대학교 ' + guide.name + '에서 확인할 수 있어요.'
      : '검색창에 “오늘 학식 뭐야?”라고 입력해 보세요.',
    label: guide ? guide.name + ' 바로가기' : '',
    url: guide?.url ?? '',
  };
}
