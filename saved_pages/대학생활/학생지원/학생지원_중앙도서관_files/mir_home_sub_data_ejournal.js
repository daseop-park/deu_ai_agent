/**
 * <h2>◈ 전자저널 검색 구분코드 (1:전자저널 검색) (get_ejournal_search_gubun_code)</h2> 
 * 
 * @version 2018. 4. 13. 오전 9:22:22 - LYC
 */
function get_ejournal_search_gubun_code() {
	return 1;
}

/**
 * <h2>◈ 전자저널 검색 구분코드 (2:가나다 검색) (get_ejournal_ganada_search_gubun_code)</h2> 
 * 
 * @version 2018. 4. 13. 오전 9:22:24 - LYC
 */
function get_ejournal_ganada_search_gubun_code() {
	return 2;
}
/**
 * <h2>◈ 전자저널 검색 (edatabase_search)</h2> 
 * 
 * @version 2018. 4. 11. 오후 3:48:31 - LYC
 */
function ejournal_search() {
	
	var next_frm = get_next_frm();
	
	// 전자저널 검색을 하기위한 구분코드 셋팅
	next_frm.find('[name=search_gubun_code]').val(get_ejournal_search_gubun_code());
	
	var ejournal_search_scope = next_frm.find('#ejournal_search_scope');
	var search_keyword1_value = ejournal_search_scope.find('[name=search_keyword1]').val();
	
	if (search_keyword1_value == "")  { 
		alert("검색어를 입력하십시오."); 
		ejournal_search_scope.find('[name=search_keyword1]').focus();
		return false;
	}	
	
	// 검색 타입 셋팅
	var search_keyword_type1 = $('#ejournal_search_scope ul li.active').attr('value');
	$('[name=search_keyword_type1]').val(search_keyword_type1);
	
	home_menu('ejournal_search');
}

/**
 * <h2>◈ 전자저널 상세페이지로 이동 (ejournal_view)</h2> 
 * 
 * @version 2018. 4. 11. 오후 3:49:06 - LYC
 */
function ejournal_view(ejno) {	
	$('[name=ejno]').val(ejno);
	home_menu('ejournal_view');
}

/**
 * <h2>◈ 소장자료 페이지 이동 (go_ejournal_page)</h2> 
 * 
 * @version 2018. 4. 5. 오전 9:35:06 - LYC
 */
function go_ejournal_page(page_no){
	var next_frm = get_next_frm();
	next_frm.find(':hidden[name=page_num]').val(page_no);
	$('[name=search_keyword1]').val($('[name=search_keyword1_temp]').val());	
	home_menu('ejournal_search');
}

/**
 * <h2>◈ 대주제 검색 (ejournal_subjectl1_search)</h2> 
 * 
 * @version 2018. 4. 12. 오전 9:31:24 - LYC
 */
function ejournal_subjectl1_search(subjectl1_code) {
	
	// 전자저널 검색을 하기위한 구분코드 셋팅	
	hidden_add(get_next_frm(),'search_gubun_code',get_ejournal_search_gubun_code());
	// 전자저널 검색을 하기 위한 값 셋팅
	hidden_add(get_next_frm(),'search_keyword_type1','subject_l1_code');
	hidden_add(get_next_frm(),'search_keyword1',subjectl1_code);
	home_menu('ejournal_search');
}

/**
 * <h2>◈ 중주제 검색 (ejournal_subjectl2_search)</h2> 
 * 
 * @version 2018. 4. 12. 오전 9:32:05 - LYC
 */
function ejournal_subjectl2_search(subjectl1_code, subjectl2_code) {
	
	// 전자저널 검색을 하기위한 구분코드 셋팅	
	hidden_add(get_next_frm(),'search_gubun_code',get_ejournal_search_gubun_code());
	// 전자저널 검색을 하기 위한 값 셋팅
	hidden_add(get_next_frm(),'search_keyword_type1','subject_l1_code');
	hidden_add(get_next_frm(),'search_keyword1',subjectl1_code);
	hidden_add(get_next_frm(),'search_condition1','AND');	
	hidden_add(get_next_frm(),'search_keyword_type2','subject_l2_code');
	hidden_add(get_next_frm(),'search_keyword2',subjectl2_code);
	home_menu('ejournal_search');
}