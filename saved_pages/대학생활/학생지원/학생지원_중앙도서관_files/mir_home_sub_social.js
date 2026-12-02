/* Mirtech Co */
/* mir_sub_social.js - copyright all mirtech */
/* 이용자용 커뮤니티 전용 js 파일입니다. */
/* jQuery ********************************************************************************************** */
/**
 * 커뮤니티 전용 js
 * @author 2016.01.04 10:31 이영찬
 * @version 2016.01.04 10:31 이영찬
 */

/**
 * <h2>◈ 게시판 path (get_sb_path)</h2>
 */
function get_sb_path() {
	return "sb/";
}

/**
 * <h2>◈ 게시판 action url 반환 (get_sb_action)</h2> 
 */
function get_sb_action(menu_code) {
	return home_path() + get_sb_path() + menu_code + ".mir";
}

/**
 * <h2>◈ 게시판 메뉴 이동 (go_sb_menu)</h2> 
 */
function go_sb_menu(menu_code) {
	//loading("show");
	var action = get_sb_action(menu_code);
	submit_next_frm(action);
}

/**
 * <h2>◈ list 화면으로 이동 (go_list)</h2>  
 */
function go_list(menu_code) {	
	// 리스트로 이동 할때는 validation의 rules를 제거한다
	validate_rules_remove();
	go_sb_menu(menu_code);
}

/**
 * <h2>◈ view 화면으로 이동 (go_view)</h2>  
 */
function go_view(sb_no,menu_code) {
	var next_frm = get_next_frm();
	hidden_add(next_frm, "sb_no", sb_no);
	go_sb_menu(menu_code);
}

/**
 * <h2>◈ 글쓰기 화면으로 이동 (go_write)</h2> 
 */
function go_write(menu_code) {	
	go_sb_menu(menu_code);
}

/**
 * <h2>◈ 답변 글쓰기 화면으로 이동 (go_reply)</h2> 
 * 
 * @version 2017. 5. 10. 오전 10:07:53 - LYC
 */
function go_reply(menu_code) {
	var next_frm = get_next_frm();
	go_sb_menu(menu_code);
}

/**
 * <h2>◈ 이전, 다음글 view 화면 이동 (go_view_PrevNext)</h2> 
 * 
 * @version 2018. 1. 24. 오전 9:45:20 - trace
 */
function go_view_PrevNext(sb_no,menu_code) {
	document.getElementById("sb_no").value=sb_no;
	go_sb_menu(menu_code);
}
/**
 * <h2>◈ 기본 데이터 체크 (data_chk)</h2> 
 */
function data_chk() {
	var next_frm = get_next_frm();
	var sb_skin = $('[name=sb_skin]').val();

//	if (next_frm.find($('#select_sb_category')).length > 0) {								// 카테고리를 사용한다면 체크
//		if ($('#select_sb_category option:selected').val() == 'unselected') {
//			alert('카테고리를 선택해 주세요'); return false;
//		}
//	}
//	if (next_frm.find($("input[id=title]")).val() == "") {
//		alert('제목을 입력해 주세요'); return false;		
//	}	 
//	
//	if (next_frm.find($("input[id=content]")).val() == "") {
//		alert('내용을 입력해 주세요'); return false;
//	}
	
	// 편집기에 있는 내용을 따로 담는다 (XSS보완코드)
	if ( ($('textarea[name=content]').length > 0) && (tinyMCE.get('content_value') != null) && ($('div[name=content_value]').hasClass('sb_content')) ) {
		$('textarea[name=content]').val(tinyMCE.get('content_value').getContent());		
	}	
	if ( ($('textarea[name=clob_data1]').length > 0) && (tinyMCE.get('clob_data1_content_value') != null) && ($('div[name=clob_data1_content_value]').hasClass('sb_content')) ) {		
		$('textarea[name=clob_data1]').val(tinyMCE.get('clob_data1_content_value').getContent());
	}

	// 게시기간 체크
	if ( (next_frm.find($('input[id=sb_s_datev]'))) || (next_frm.find($('input[id=sb_e_datev]'))) ) {
		if (next_frm.find($('input[id=sb_s_datev]')).val() == "") {
			alert('게시 시작일을 입력해주세요.'); return false;
		}
		if (next_frm.find($('input[id=sb_e_datev]')).val() == "") {
			alert('게시 종료일을 입력해주세요.'); return false;
		}
	}

	return true;
}

/**
 * <h2>◈ 글쓰기 처리 (go_write_prss)</h2> 
 */
function go_write_confirm(action) {	
	var chk_value = data_chk();				// 기본 데이터 체크	
	if (chk_value) {
		go_sb_menu(action);
	}		
}

/**
 * <h2>◈ 답변 처리 (go_reply_prss)</h2> 
 */
function go_reply_confirm(action) {
	var chk_value = data_chk();				// 기본 데이터 체크	
	if (chk_value) {
		go_sb_menu(action);
	}
}

/**
 * <h2>◈ 수정 화면으로 이동 (go_modify)</h2> 
 */
function go_modify(action) {	
	go_sb_menu(action);
}

/**
 * <h2>◈ 수정 처리 (go_modify_prss)</h2> 
 */
function go_modify_confirm(action) {
	var chk_value = data_chk();				// 기본 데이터 체크	
	if (chk_value) {
		go_sb_menu(action);
	}	
	
}

/**
 * <h2>◈ 삭제 확인 모달 (go_delete)</h2> 
 * 
 * @version 2017. 1. 24. 오전 11:13:40 - lyc
 */
function go_delete(menu_code) {
	if (confirm("정말 삭제하시겠습니까?") == true){    
	    go_sb_menu(menu_code);
	}else{   //취소
	    return;
	}
}

/**
 * <h2>◈ 게시글 삭제 처리 (go_delete_prss)</h2> 
 * 
 * @version 2017. 1. 24. 오후 2:31:56 - lyc
 */
function go_delete_confirm(menu_code) {
	go_sb_menu(menu_code);
}

/**
 * <h2>◈ 서지번호에 대한 도서정보 추출 (add_book)</h2> 
 * 
 * @version 2017. 2. 27. 오전 10:48:27 - LYC
 */
function add_book() {
	var next_frm = get_next_frm();
	var rno = next_frm.find('[name=var_data1]').val();
	var params = new Object();
	params["rno"] = rno;
	// isbn 값 추출
	$.ajax({
		type : "POST",
		url : get_home_action('common_get_book_info_for_rno'),
		data : params,
		dataType : "json",
		error : function(xhr, textStatus) {
			alert("정상적으로 로딩되지 않았습니다.");
		},
		success : function(data) {
			del_value();
			if (data.isbn != "") {

			}
			if (data.image == null) {
				data.image = home_path()+"liberty/home/images/ko/page/empty_book_img.png";
			}
			next_frm.find('[name=title]').val(data.title);
			next_frm.find('[name=var_data1]').val(rno.trim());
			next_frm.find('[name=var_data2]').val(data.author);
			next_frm.find('[name=var_data3]').val(data.publisher);
			next_frm.find('[name=var_data4]').val(data.pub_year);
			$('.recommend_upload_img > img').attr('src',data.image);
			next_frm.find(':hidden[name=var_data6]').val(data.image);
			tinymce.get("content_value").execCommand("mceInsertContent",'false',data.intro_content);
		}
	});	
}

/**
 * <h2>◈ 추천도서 서지정보 초기화 (del_value)</h2>
 * 
 * @version 2017. 2. 27. 오후 4:45:22 - LYC
 */
function del_value() {
	var next_frm = get_next_frm();
	next_frm.find('[name=title]').val("");
	next_frm.find('[name=var_data2]').val("");
	next_frm.find('[name=var_data3]').val("");
	next_frm.find('[name=var_data4]').val("");
	next_frm.find(':hidden[name=var_data5]').val("");
	tinyMCE.activeEditor.setContent(""); 
	$('.recommend_upload_img > img').attr('src',home_path()+'/liberty/home/images/ko/page_sub/img_coverbook.png');
}

/**
 * <h2>◈ 댓글 쓰기 처리 (sb_comment_write_confirm)</h2> 
 * 
 * @version 2017. 9. 29. 오전 10:26:53 - LYC
 */
function sb_comment_write_confirm(sb_skin, sb_code) {
	
	var params = get_next_frm().serialize();
	$.ajax({
		type : "POST",
		url : get_sb_action('comment_write_confirm'),
		data : params,
		dataType : "json",
		error : function(xhr, textStatus) {
			alert("정상적으로 저장되지 않았습니다.");
		},
		success : function(object) {			
			if (object.result == "Y") {				
				go_sb_menu(sb_skin+"_"+sb_code+"_view");
			}			
			else if (object.result == "D") {
				alert("이미 작성한 평점이 있습니다. ");
			}	
		}
	});
}

/**
 * <h2>◈ 댓글 수정창 열기 (sb_comment_modify_open)</h2> 
 * 
 * @version 2017. 10. 10. 오후 4:00:19 - LYC
 */
function sb_comment_modify_open(sb_comment_no) {
	
	var $sb_comment_modify = $("#sb_comment_modify_" + sb_comment_no);
	var $sb_comment_modify_btn = $('#sb_comment_modify_btn_' + sb_comment_no);
	if ($sb_comment_modify.css("display") == "none") {
		$sb_comment_modify.show();
		$sb_comment_modify_btn.show();
	} else {
		$sb_comment_modify.hide();
		$sb_comment_modify_btn.hide();
	}
}

/**
 * <h2>◈ 댓글 수정 처리 (sb_comment_modify_confirm)</h2> 
 * 
 * @version 2017. 10. 10. 오후 4:04:16 - LYC
 */
function sb_comment_modify_confirm(sb_no, sb_comment_no, sb_skin, sb_code) {
		
	var params = new Object();
	params["sb_no"] = sb_no;
	params["sb_comment_no"] = sb_comment_no;
	params["sb_comment_content"] = $("[name=sb_comment_modify_" + sb_comment_no + "]").val();	
	params["score_yn"] = $("[name=score_yn]").val();
	params["score_data"] = $("[name=score_data]").val();
	$.ajax({
		type : "POST",
		url : get_sb_action('comment_modify_confirm'),
		data : params,
		dataType : "json",
		error : function(xhr, textStatus) {
			alert("댓글 수정 실패");
		},
		success : function(object) {			
			if (object.result == "Y") {				
				go_sb_menu(sb_skin+"_"+sb_code+"_view");
			}			
		}
	});
}

/**
 * <h2>◈ 댓글 삭제 처리 (sb_comment_delete_confirm)</h2> 
 * 
 * @version 2017. 10. 10. 오후 5:00:05 - LYC
 */
function sb_comment_delete_confirm(sb_no, sb_comment_no, sb_skin, sb_code) {
	
	if (confirm("댓글을 삭제하시겠습니까?")) {
		
		var params = new Object();
		params["sb_no"] = sb_no;
		params["sb_comment_no"] = sb_comment_no;	
		params["score_yn"] = $("[name=score_yn]").val();	
		params["sb_code"] = sb_code;	
		
		$.ajax({
			type : "POST",
			url : get_sb_action('comment_delete_confirm'),
			data : params,
			dataType : "json",
			error : function(xhr, textStatus) {
				alert("댓글 삭제 실패");
			},
			success : function(object) {			
				if (object.result == "Y") {				
					go_sb_menu(sb_skin+"_"+sb_code+"_view");
				}			
			}
		});
	}	
}

/**
 * <h2>◈ 게시일자 초기 기본 날짜 셋팅 (set_start_end_date)</h2> 
 * 
 * @version 2017. 12. 7. 오전 9:39:10 - LYC
 */
function set_start_end_date() {
	var today = getTimeStamp();
	$("#sb_s_datev_text").val(today);
	$("#sb_e_datev_text").val(today);
	$("#sb_s_datev").val(today);
	$("#sb_e_datev").val(today);
}

/**
 * <h2>◈ 게시글 제목입력란 왼쪽에 글자색 변경버튼 관련 함수들</h2> 
 */
var show_layer = false;

function show_font_color_layer() {
	show_layer = !show_layer;

	if(show_layer)
		document.getElementById("font_color").style.display = "";
	else
		document.getElementById("font_color").style.display = "none";
}

function check_color(color) {
	var regEx = new RegExp("^([0-9a-f]){6}$", "i");
	if(!regEx.test(color)) {
    	alert("색상을 정확하게 입력해주세요");
		cnf = false;
	}
	else
		cnf = true;
		return cnf;
}

function set_font_color(color) {
	if(color == "") {
		color = document.getElementById("sc_title_color").value;
		fClose = true;
	}
	else {
		document.getElementById("sc_title_color").value = color;
		fClose = false;
	}

	cnt = check_color(color);
	if(cnf) {
		document.getElementById("font_color_view").style.background = "#"+color;
		document.getElementById("sc_title").style.color = "#"+color;
		document.getElementById("sc_title_color").value = color;

		if(fClose)
			show_font_color_layer(false);
	}
}

function show_font_color(color) {
	document.getElementById("font_color_view").style.background = color;
}

function clear_text(obj) {
	if(obj.value == "직접입력")
		document.getElementById(obj.id).value = "";
}

/**
 * <h2>◈ 서재담기 (sb_to_knowledge)</h2> 
 * 
 * @version 2017. 9. 13. 오후 2:42:19 - 연동은
 */
function sb_to_knowledge() {
	var params = new Object();
	params["sb_no"] = $('[name=sb_no]').val();
	params["sb_code"] = $('[name=sb_code]').val();
	params["type"] = "SB";
	home_modal("knowledge_data_put_confirm", 's500', params);
}

/**
 * <h2>◈ 게시글 추천 참여 처리 (sb_vote_write_confirm)</h2> 
 * 
 * @version 2020. 5. 22. 오전 11:41:10 - 연동은
 */
function sb_vote_write_confirm(sb_skin, sb_code) {
	var params = get_next_frm().serialize();
	$.ajax({
		type : "POST",
		url : get_sb_action('vote_write_confirm'),
		data : params,
		dataType : "json",
		error : function(xhr, textStatus) {
			alert("정상적으로 저장되지 않았습니다.");
		},
		success : function(object) {	
			var result = object.result.split("▒")[0];
			var count = object.result.split("▒")[1];
			if (result == "Y") {			// 추천 
				$("#like").html('<i class="fa fa-heart" aria-hidden="true"></i> ' + count);
			}	
			else if (result == "N") {		// 취소 
				$("#like").html('<i class="fa fa-heart-o" aria-hidden="true"></i> ' + count);
			}
		}
	});
}

/**
 * <h2>◈ 게시글 찬성/반대 참여 처리 (sb_yn_write_confirm)</h2> 
 * 
 * @version 2020. 6. 11. 오후 2:42:19 - 연동은
 */
function sb_yn_write_confirm(sb_skin, sb_code, yn_data) {
	$("[name=yn_data]").val(yn_data);
	var params = get_next_frm().serialize();
	$.ajax({
		type : "POST",
		url : get_sb_action('yn_write_confirm'),
		data : params,
		dataType : "json",
		error : function(xhr, textStatus) {
			alert("정상적으로 저장되지 않았습니다.");
		},
		success : function(object) {	
			var result = object.result.split("▒")[0];
			var liked_count = object.result.split("▒")[1];
			var hated_count = object.result.split("▒")[2];
			if (result == "D") {
				alert("이미 선택하였습니다.");
			}
			else if (result == "Y") {			// 추천
				$(".btn_mir_like").addClass("clicked");
				$("#sb_yn_like").html('<span class="glyphicon glyphicon-thumbs-up"></span> 추천 <span class="badge">'+liked_count+'</span>');
			}					
			else if (result == "N") {		// 비추천
				$(".btn_mir_hate").addClass("clicked");
				$("#sb_yn_hate").html('<span class="glyphicon glyphicon-thumbs-down"></span> 비추천 <span class="badge">'+hated_count+'</span>');
			}
		}
	});
}

/**
 * <h2>◈ 처리현황 모달창 열기 (receiptModal)</h2> 
 * 
 * @version 2020. 08. 18. 오후 3:44:10 - 최시준
 */
function receiptModal(menu_code,sb_no,sb_code){
	var params = new Object();
	params["sb_no"] = sb_no;
	params["sb_code"] = sb_code;
	home_modal(menu_code, 's400', params);
}

/**
 * <h2>◈ 처리현황 데이터 수정처리 (receiptPrss)</h2> 
 * 
 * @version 2020. 08. 18. 오후 3:48:10 - 최시준
 */
function receiptPrss(menu_code,sb_no){
	
	var receipt_code = $("#modal_receipt_code").val();
	var sb_skin = $("#sb_skin").val();
	var sb_code = $("#sb_code").val();
	var depth_num = $("#depth_num").val();
	var params = new Object();

	params['sb_no'] = sb_no;
	params['sb_skin'] = sb_skin;
	params['sb_code'] = sb_code;
	params['receipt_code'] = receipt_code;
	params['depth_num'] = depth_num;

	$.ajax({
		type : "POST",
		url : get_home_action(menu_code),
		data : params,
		error : function(xhr, textStatus) {
			alert(textStatus);
		},
		success : function(text) {
			home_modal_init();
			alert("처리되었습니다.");
			location.reload(true);
			
		}
	});
}