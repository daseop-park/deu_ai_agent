/* Mirtech Co */
/* mir_sub_data_contents.js - copyright all mirtech */
/* 이용자용 기사(목차) 전용 js 파일입니다. */
/* jQuery ********************************************************************************************** */

/**
 * <h2>◈ 목차 검색 (data_contents_submit)</h2> 
 * 
 * @version 2018. 7. 5. 오후 4:16:53 - LYC
 */
function data_contents_search_list() {
	home_menu('data_contents_search_list');
}

/**
 * <h2>◈ 목차 상세정보 보기 (data_contents_view)</h2> 
 * 
 * @version 2019. 12. 16. 오후 4:29:37 - 연동은
 */
function data_contents_view(article_no, rno) {
	hidden_add(get_next_frm(), 'article_no', article_no);
	hidden_add(get_next_frm(), 'rno', rno);
	home_menu('data_contents_view');
}

/**
 * <h2>◈ 목차 페이지 이동 (go_data_contents_page)</h2> 
 * 
 * @version 2018. 7. 6. 오전 10:32:19 - LYC
 */
function go_data_contents_page(page_no){
	var next_frm = get_next_frm();
	next_frm.find(':hidden[name=page_num]').val(page_no);
	home_menu('data_contents_search_list');
}