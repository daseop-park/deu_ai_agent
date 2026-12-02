function extractCleanText(rawHtml) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawHtml, 'text/html');
    let cleanText = doc.body.innerText;
	return cleanText
        // 1. CSS 블록 제거 (* {...}, .class {...})
        .replace(/[^{}]+\{[^}]+\}/gs, '') 
        // 2. &nbsp; 제거 (공백으로 변환)
        .replace(/&nbsp;/g, ' ')
        // 3. 앞뒤 공백 제거 및 연속된 줄바꿈 정리
        .trim()
        .replace(/\n\s*\n/g, '\n');
}
$(document).ready(function(){
	$(".list_contents").each(function(){
		let rawHtml = $(this).html();
		rawHtml = extractCleanText(rawHtml);
		$(this).html(rawHtml);
	});
});