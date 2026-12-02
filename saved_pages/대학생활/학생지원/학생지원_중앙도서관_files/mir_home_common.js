/* Mirtech Co */
/* mir_common.js - copyright all mirtech */
/* 이용자용 공통 기능 전용 js 파일입니다. */
/* jQuery ********************************************************************************************** */
/**
 * 공통 js
 * @author 2016.02.26 16:49 연동은
 * @version 2016.07.05 10:00 연동은
 */

/**
 * <h2>◈ validate_rules 삭제 (validate_rules_remove)</h2> 
 * 
 * @version 2017. 5. 10. 오후 2:20:37 - LYC
 */
function validate_rules_remove() {
	get_next_frm().validate({});
	$('[name=modal_frm]').validate({});
	get_next_frm().find(':input').each(function(index){
		$(this).rules("remove");
	});
	$('[name=modal_frm]').find(':input').each(function(index){
		$(this).rules("remove");
	});
}

/**
 * <h2>◈ validate rules 사용할 menu_code를 선별한다 (validate_menu_code_filter)</h2> 
 * 
 * @version 2017. 5. 10. 오후 1:30:04 - LYC
 */
function validate_menu_code_filter(menu_code) {
	var filter_check = false;
	if (menu_code == 'purchase_write_confirm') 						{ filter_check = true; }
	else if (menu_code == 'purchase_modify_confirm_ok') 			{ filter_check = true; }
	else if (menu_code == 'register_modify_confirm') 				{ filter_check = true; }	
	else if (menu_code == 'register_passwd_modify_confirm_ok') 		{ filter_check = true; }
	else if (menu_code == 'join_real_name_authentication') 			{ filter_check = true; }
	else if (menu_code == 'join_write_confirm') 					{ filter_check = true; }
	else if (menu_code == 'find_write_user_id_confirm_ok') 			{ filter_check = true; }
	else if (menu_code == 'find_write_user_passwd_confirm_ok') 		{ filter_check = true; }
	else if (menu_code == 'home_security_login_write_prss') 		{ filter_check = true; }
	else if (menu_code == 'home_login_write_prss') 					{ filter_check = true; }
	else if (menu_code == 'register_login_prss') 					{ filter_check = true; }
	else if (menu_code == 'perusal_write_confirm') 					{ filter_check = true; }
	else if (menu_code == 'perusal_write_confirm_ok')				{ filter_check = true; }
	else if (menu_code == 'education_write_confirm') 				{ filter_check = true; }
	else if (menu_code == 'education_write_confirm_ok') 			{ filter_check = true; }
	else if (menu_code == 'copy_write_confirm') 					{ filter_check = true; }
	else if (menu_code == 'copy_write_confirm_ok') 					{ filter_check = true; }
	else if (menu_code == 'copy_write_confirm_ok_modal') 			{ filter_check = true; }
	else if (menu_code == 'lecture_reference_write_confirm') 		{ filter_check = true; }
	else if (menu_code == 'lecture_reference_modify_confirm') 		{ filter_check = true; }
	else if (menu_code == 'lecture_purchase_write_confirm') 		{ filter_check = true; }
	else if (menu_code == 'lecture_purchase_modify_confirm') 		{ filter_check = true; }
	else if (menu_code == 'find_write_user_passwd_send_mail') 		{ filter_check = true; }
	if (filter_check == true) {
		loading("hide");
	}	
	if (filter_check == false) {		
		validate_rules_remove();		
	}	
}

/**
 * <h2>◈ 기본 이동 폼 반환 (get_next_frm)</h2> 
 */
function get_next_frm() {	
	return $("[name='next_frm']");
}

/**
 * <h2>◈ action url 반환 (get_home_action)</h2> 
 */
function get_home_action(menu_code) {
	return home_path() + menu_code + ".mir";
}

/**
 * <h2>◈ 기본 폼 'next_frm' submit (submit_next_frm)</h2> 
 */
function submit_next_frm(action) {
	var next_frm = $("[name='next_frm']");
	next_frm.attr({
		"action" : action == '' ? '/' : action
	}).submit();
	//loading("hide");
}

/**
 * <h2>◈ 모달 폼 'modal_frm' submit (submit_modal_frm)</h2>
 */
function submit_modal_frm(action) {
	var modal_frm = $("[name='modal_frm']");
	modal_frm.attr({
		"action" : action == '' ? '/' : action
	}).submit();
}

/**
 * <h2>◈ 메뉴 이동 (home_menu)</h2> 
 */
function home_menu(menu_code) {
	//loading("show");
	// validate rules를 설정할 menu_code 필터
	validate_menu_code_filter(menu_code);
	submit_next_frm(get_home_action(menu_code));
}

/**
 * <h2>◈ 모달 띄우기 (home_modal)</h2> 
 */
function home_modal(menu_code, modal_size) {
	home_modal(menu_code, modal_size, "");
}
function home_modal(menu_code, modal_size, params) {
	home_modal_init();													// 모달 초기화.
	
	$("a[data-toggle^=modal]").attr({'data-target':'#modal_mir','data-backdrop':'static','data-keyboard':'false'});			// 모달 타겟 설정(<a>)
	$("button[data-toggle^=modal]").attr({'data-target':'#modal_mir','data-backdrop':'static','data-keyboard':'false'});	// 모달 타겟 설정(<button>)
	
	$('#modal_mir').attr('class', 'modal fade modal_' + modal_size); 	// 모달 사이즈 조정
	inner_html(get_home_action(menu_code), params, "#modal_mir");		// 모달 내용 넣기	
}

/**
 * <h2>◈ 모달 초기화 (home_modal_init)</h2> 
 * 
 * <pre>
 *  - 한번 모달을 띄우면 모달 타겟, 사이즈, 내용이 남아 있으므로 이를 초기화 시킨다.
 * </pre>
 */
function home_modal_init() {
	$("a[data-toggle^=modal]").attr('data-target','');					// 모달 타겟 초기화(<a>)
	$("button[data-toggle^=modal]").attr('data-target','');				// 모달 타겟 초기화(<button>)
	
	$('#modal_mir').attr('class', 'modal fade modal'); 					// 모달 사이즈 초기화
	$("#modal_mir").html("");											// 모달 내용 초기화
}

/** 모달 값 셋팅 후 처리 */
function alert_message(alert_message, menu_code) {
	$('#modal_mir').attr('class', 'modal fade modal_s500');
	var path = get_home_action('common_alert');
	var url = "";
	if (menu_code != "") {
		url = get_home_action(menu_code);
	}
	common_modal(path,{"alert_message":alert_message,"url":url});
}

/** 공통 모달 함수 */
function common_modal(action, params) {
	$.ajax({
		type : "POST",
		url : action,
		data : params,
		error : function(xhr, textStatus) {
			alert(textStatus);
		},
		success : function(text) {
			$("#modal_mir").html(text);
			$("#modal_mir").css('display','block').attr('tabindex',0).focus(); //웹접근성 관련 추가
		}
	});
}

/** ETC 모달 출력 */
function common_modal_etc(modalRemove, menu_code, params, modal_size) {
	
	/** modalRemove = Y : 기존 모달제거 여부 */
	if(modalRemove == "Y"){
		$('#modal_mir').attr('class', 'modal fade modal'); 					
		$("#modal_mir").html("");											
		$('#modal_mir').modal('hide');   		
	}
	
	/** modal_size 없을시 기본값 설정 */
	if(isEmpty(modal_size)){
		modal_size = 'modal fade modal_s500'
	}
	
	$('#modal_mir_etc').attr('class', modal_size);
	inner_html(get_home_action(menu_code), params, "#modal_mir_etc"); 	// 모달 내용 넣기
	
	$('#modal_mir_etc').modal('show');
}

/**
 * <h2>◈ JQuery Inner Html (inner_html)</h2> 
 * 
 * <pre>
 *  - 호출한 action에서 리턴된 html을 element(#id)의 text노드에 넣기.
 * </pre>
 */
function inner_html(action, params, element) {
	$.ajax({
		type : "POST",
		url : action,
		data : params,
		beforeSend : function(){
			loading('show');
		},
		error : function(xhr, textStatus) {
			alert(textStatus);
		},
		success : function(text) {
			$(element).html(text);
			loading('hide');
		}
	});
}

/**
 * <h2>◈ form data 전송 ajax (serialize_inner_html)</h2> 
 * 
 * @version 2017. 4. 20. 오전 10:09:28 - LYC
 */
function serialize_inner_html(action, element) {
	var formData = get_next_frm().serialize();
	$.ajax({
		type : "POST",
		url : action,
		cache : false,
		data : formData,
		error : function(xhr, textStatus) {
			alert(textStatus);
		},
		success : function(text) {
			$(element).html(text);
		}
	});
}

/**
 * 일반용 공통 이동
 * @param url : 이동 URL
 */
function common_next(action) {
	var next_frm = $("[name='next_frm']");
	next_frm.attr({
		"action" : action == '' ? '/' : action
	}).submit();
}

/**
 * 모달용 공통 이동
 * @param url : 이동 URL
 */
function modal_next(action) {
	var modal_frm = $("[name='modal_frm']");
	modal_frm.attr({
		"action" : action == '' ? '/' : action
	}).submit();
}

/**
 * form 태그에 hidden 타입 추가
 * @param form : form selector
 * @param name : hidden 이름
 * @param value : hidden 값
 */
function hidden_add(form, name, value) {
	
	/** 기존값 존재할경우 초기화 (사파리,파이어폭스 문제)**/
	if ($("[name='"+name+"']").length) {
		$("[name='"+name+"']").remove();
	}
	
	$('<input>').attr({
		type : 'hidden',
		name : name,
		value : value
	}).appendTo(form);
}

function hidden_add_list(form, name, value) {
	$('<input>').attr({
		type : 'hidden',
		name : name,
		value : value
	}).appendTo(form);
}

/**
 * 언어코드 변경
 * @param action
 * @param home_lang_code
 * @param home_mloc_code
 */
function home_trans_lang_code(action, lang_code) {
	var params = new Object();
	params["lang_code"] = lang_code;

	$.ajax({
		type : "POST",
		url : action,
		data : params,
		error : function(xhr, textStatus) {
		},
		success : function(text) {
			document.location.reload();
		}
	});
}

/** 기본 ajax (공통)  */
function common_ajax(action, params, message) {
	loading('show');
	$.ajax({
		type : "POST",
		url : action,
		data : params,
		error : function(xhr, textStatus) {
			alert("서비스 에러");
		},
		success : function(text) {
			alert(message);						
		},
	    complete : function() {
	    	loading('hide'); 
	    }
	});	
}

/** html 방식 ajax (공통)  */
function ajax_html(action, params, ajax_id) {
	$.ajax({
		type : "POST",
		url : action,
		data : params,
		error : function(xhr, textStatus) {
			alert("서비스 에러");
		},
		success : function(text) {
			if (ajax_id != '') {
				$("#"+ajax_id).html(text);
			}						
		}
	});
}

/** 동기 html 방식 ajax (공통)  */
function no_async_ajax_html(action, params, ajax_id) {
	$.ajax({
		type : "POST",
		url : action,
		data : params,
		async: false,
		error : function(xhr, textStatus) {
			alert("서비스 에러");
		},
		success : function(text) {
			$("#"+ajax_id).html(text);			
		}
	});
}

function select_dropdown_menu(code, name) {
	$("[name='"+name+"']").val(code);
}

/**
 * <h2>◈ 로딩중 표시 (loading)</h2> 
 * 
 * <pre>
 *  - 'show' : 로딩중 보이기, 'hide' : 로딩중 숨기기
 * </pre>
 */
function loading(loading) {
	
	if (loading == 'show') {
		$("#loading").show();
	} 
	else {
		$("#loading").hide();
	}
}

/** 싱글 달력 */
$(document).ready(function() {
	$('.form_date').datetimepicker({
		format: 'yyyy-mm-dd',
        language:  'ko',
        weekStart: 1,
        todayBtn:  1,
		autoclose: 1,
		todayHighlight: 1,
		startView: 2,
		minView: 2,
		forceParse: 0
    });
});

/** 숫자자리맞추기 */
function leadingZeros(n, digits) {
    var zero = '';
    n = n.toString();
 
    if (n.length < digits) {
        for (i = 0; i < digits - n.length; i++)
            zero += '0';
    }
    return zero + n;
}

/** 오늘날짜 'YYYY-MM-DD' */
function getTimeStamp() {
    var d = new Date(); 
    var s =
        leadingZeros(d.getFullYear(), 4) + '-' +
        leadingZeros(d.getMonth() + 1, 2) + '-' +
        leadingZeros(d.getDate(), 2); 
    return s;
}

/**
 * 
 * <h2>◈ 필수값 * 표시 (validate_required)</h2> 
 * 
 * @version 2017. 4. 27. 오후 5:53:12 - 연동은
 */
function validate_required(required_array) {
	for(var i=0; i<required_array.length;i++) {
		$("label[for=" + required_array[i] + "]").prepend('<span class="input_required">*</span>');
	}
}

/**
 * 
 * <h2>◈ 필수값 * 표시 (sr_only class 전용) (validate_required_for_srOnly)</h2>
 * 
 * 
 * @version 2024. 3. 28. 오전 11:35:27 - dudin
 */
function validate_required_for_srOnly(required_array) {
	for(var i=0; i<required_array.length;i++) {
		$("label[for=" + required_array[i] + "]").before('<span class="input_required">*</span>');
	}
}

/**
 * <h2>◈ validate method 추가 (get_validator_addMethod)</h2> 
 * 
 * @version 2017. 5. 10. 오후 4:26:15 - LYC
 */
function get_validator_addMethod() {	
	$.validator.addMethod("regx", function(value, element) {          
		return this.optional(element) ||/^(?=.*\d)(?=.*[a-zA-Z])(?=.*[\{\}\[\]\/?.,;:|\)*~`!^\-_+<>@\#$%&\\\=\(\'\"]).*$/.test(value);
	}, "문자, 숫자, 특수문자를 조합하여 8자리 이상 15자리 이하를 입력하세요.");	
	
	$.validator.addMethod("regx_str_num", function(value, element) {          
	    return this.optional(element) ||/^[a-zA-Z][a-zA-Z0-9]*$/.test(value);
	}, "영문 알파벳으로 시작해야 하며 특수문자는 사용할 수 없습니다.");
}

// 체크박스 제어
$(document).on("click",".checkbox_chk",function() {	
	var index = $(".checkbox_chk").index(this);
	// 전체체크 기능
	if (index == 0) {									
		if ($(this).prop("checked")) {
			$(".checkbox_chk").prop("checked",true);				
		}
		else {
			$(".checkbox_chk").prop("checked",false);	
		}
	}
	// 개별체크시 전체체크 체크 여부 설정
	var flag = -1;
	$(".checkbox_chk").each(function(index){
		if (index == 0) { return true; }
		else {					
			if ($(this).prop("checked") == false) {
				flag = 1;						
			}					
		}				
	});	
	if (flag == 1) {
		$(".checkbox_chk").eq(0).prop("checked",false);					
	}
	else {
		$(".checkbox_chk").eq(0).prop("checked",true);
	}
});


/** 체크박스 체크여부 확인 */
function is_checked_check() {
	var checked_num = $("input[name^=check_box]:checkbox:checked").length;
	if (checked_num > 0) {
		return true;
	} 
	else {
		return false;
	}
}

/** 쿠키 가져오기 */
function getCookie( cookieName ) {
	var search = cookieName + "=";
	var cookie = document.cookie;
  	
  	// 현재 쿠키가 존재할 경우
  	if( cookie.length > 0 ) {
	  	// 해당 쿠키명이 존재하는지 검색한 후 존재하면 위치를 리턴.
   		startIndex = cookie.indexOf( cookieName );
   		// 만약 존재한다면
   		if( startIndex != -1 ) {
	   		// 값을 얻어내기 위해 시작 인덱스 조절
    		startIndex += cookieName.length;
    		// 값을 얻어내기 위해 종료 인덱스 추출
    		endIndex = cookie.indexOf( ";", startIndex );
    		// 만약 종료 인덱스를 못찾게 되면 쿠키 전체길이로 설정
    		if( endIndex == -1) endIndex = cookie.length;
    		// 쿠키값을 추출하여 리턴
    		return unescape( cookie.substring( startIndex + 1, endIndex ) );
   		}
   		else {
	   		// 쿠키 내에 해당 쿠키가 존재하지 않을 경우
    		return "";
   		}
  	}
  	else {
   		// 쿠키 자체가 없을 경우
   		return "";
  	}
}

/**문자열 빈값 체크 */
function isEmpty(str){
    
    if(typeof str == "undefined" || str == null || str == "")
        return true;
    else
        return false ;
}

 