/* Mirtech Co */
/* mir_main.js - copyright all mirtech */
/* 이용자용 메인 전용 js 파일입니다. */
/* jQuery ********************************************************************************************** */
/**
 * 메인 전용 js
 * @author 2016.07.05 09:52 연동은
 * @version 2016.07.05 09:52 연동은
 */

/**
 * <h2>◈ 기본 이동 폼 반환 - 헤더전용 (get_next_header_frm)</h2> 
 */
function get_next_header_frm() {	
	return $("[name='next_header_frm']");
}

/**
 * <h2>◈ 메뉴 이동 - 헤더전용 (home_header_menu)</h2> 
 */
function home_header_menu(menu_code) {
	//loading("show");
	// validate rules를 설정할 menu_code 필터
	validate_rules_remove(menu_code);

	submit_next_header_frm(get_home_action(menu_code));
}

/**
 * <h2>◈ validate_rules 삭제 - 헤더전용 (validate_rules_remove)</h2> 
 * 
 */
function validate_header_rules_remove() {
	get_next_header_frm().validate({});
	$('[name=modal_frm]').validate({});
	get_next_header_frm().find(':input').each(function(index){
		$(this).rules("remove");
	});
	$('[name=modal_frm]').find(':input').each(function(index){
		$(this).rules("remove");
	});
}

/**
 * <h2>◈ 헤더전용 폼 'next_header_frm' submit (submit_next_frm)</h2> 
 */
function submit_next_header_frm(action) {
	var next_header_frm = $("[name='next_header_frm']");
	next_header_frm.attr({
		"action" : action == '' ? '/' : action
	}).submit();
}