/* Mirtech Co */
/* mir_sub_social_zmng.js - copyright all mirtech */
/* 이용자용 관리자 커뮤니티 전용 js 파일입니다. */
/* jQuery ********************************************************************************************** */
/**
 * 관리자 커뮤니티 전용 js
 * @author 2017.10.11 13:48 이영찬
 * @version 2017.10.11 13:48 이영찬
 * 
 */

/**
 * <h2>◈ 게시판별 관리자 페이지로 이동 (go_mng)</h2> 
 * 
 * @version 2017. 3. 10. 오후 3:27:36 - LYC
 */
function go_mng(menu_code) {	
	go_sb_menu(menu_code);
}

/**
 * <h2>◈ 게시판별 관리자 권한 수정 (sb_edit_mng_grade)</h2> 
 * 
 * @version 2017. 3. 13. 오전 11:15:49 - LYC
 */
function sb_edit_mng_grade(menu_code) {		
	var next_frm = get_next_frm();
	var params = new Object();
	params["sb_grade_list"] = next_frm.find($("[name='sb_grade_list'] > option:selected")).val();
	params["sb_grade_view"] = next_frm.find($("[name='sb_grade_view'] > option:selected")).val();
	params["sb_grade_write"] = next_frm.find($("[name='sb_grade_write'] > option:selected")).val();
	params["sb_grade_reply"] = next_frm.find($("[name='sb_grade_reply'] > option:selected")).val();
	params["sb_grade_comment"] = next_frm.find($("[name='sb_grade_comment'] > option:selected")).val();
	params["sb_grade_modify"] = next_frm.find($("[name='sb_grade_modify'] > option:selected")).val();
	params["sb_grade_delete"] = next_frm.find($("[name='sb_grade_delete'] > option:selected")).val();
	params["sb_grade_html"] = next_frm.find($("[name='sb_grade_html'] > option:selected")).val();
	
	common_ajax(get_sb_action(menu_code), params, '저장되었습니다.');
}

/**
 * <h2>◈ 게시판 관리자 아이디 추가 (add_sb_zmng)</h2> 
 * 
 * @version 2017. 10. 11. 오후 1:49:58 - LYC
 */
function add_sb_zmng(sb_skin, sb_code){
	
	var sb_zmng_id = $('[name=sb_zmng_id]').val();
	if (sb_zmng_id == "") {
		alert("아이디를 입력해주세요."); return false;
	}
	
	var params = new Object();
	params['sb_zmng'] = sb_zmng_id+"^";
	$.ajax({
		type : "POST",
		url : get_sb_action(sb_skin+'_'+sb_code+'_add_sb_zmng'),
		data : params,
		dataType : "json",
		error : function(xhr, textStatus) {
			alert("아이디 추가 실패");
		},
		success : function(object) {
			if (object.result == "Y") {
				go_sb_menu(sb_skin+'_'+sb_code+'_mng');
			}
			else {
				alert(object.result);
			}
		}
	});
}

/**
 * <h2>◈ 게시판 관리자 아이디 삭제 (delete_sb_zmng)</h2> 
 * 
 * @version 2017. 10. 12. 오후 2:17:47 - LYC
 */
function delete_sb_zmng(sb_skin, sb_code) {
	
	var $selected_sb_zmng_id_list = $('[name=sel_sb_zmng_id] option:selected');
	var selected_sb_zmng_id_list_val = "";
	$selected_sb_zmng_id_list.each(function(){
		selected_sb_zmng_id_list_val += $(this).text()+"^";		
	});
	
	var params = new Object();
	params['sb_zmng'] = selected_sb_zmng_id_list_val;
	$.ajax({
		type : "POST",
		url : get_sb_action(sb_skin+'_'+sb_code+'_delete_sb_zmng'),
		data : params,
		dataType : "json",
		error : function(xhr, textStatus) {
			alert("아이디 삭제 실패");
		},
		success : function(object) {
			if (object.result == "Y") {
				go_sb_menu(sb_skin+'_'+sb_code+'_mng');
			}
			else {
				alert(object.result);
			}
		}
	});
}