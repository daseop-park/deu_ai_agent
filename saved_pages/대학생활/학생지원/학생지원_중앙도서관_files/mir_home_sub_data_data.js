/* Mirtech Co */
/* mir_sub_data.js - copyright all mirtech */
/* 이용자용 소장자료 전용 js 파일입니다. */
/* jQuery ********************************************************************************************** */
/**
 * 소장자료 전용 js
 * @author 2016.07.05 09:58 연동은
 * @version 2016.07.05 09:58 연동은
 */
/** 공통 ******************************************************************************************** */
/** mir_home_data_data.js로 공통기능 이동 */
/** 공통 끝 ******************************************************************************************** */

/** 상세서지 시작 ******************************************************************************************** */

/**
 * <h2>◈ 우선정리요청 모달 (priority_write_confirm)</h2> 
 * 
 * @version 2018. 7. 19. 오후 1:34:09 - 연동은
 */
function priority_write_confirm(regno, hloc_code) {
	var params = new Object();
	params["regno"] = regno;
	params["hloc_code"] = hloc_code;
	common_modal(get_home_action('priority_write_confirm'), params);
}

/**
 * <h2>◈ 우선정리요청 처리 (priority_write_confirm_ok)</h2> 
 * 
 * @version 2018. 7. 19. 오후 1:34:25 - 연동은
 */
function priority_write_confirm_ok(regno, hloc_code) {
	var modal_frm = $('[name=modal_frm]');
	hidden_add(modal_frm, "regno", regno);
	hidden_add(modal_frm, "hloc_code", hloc_code);
	modal_frm.attr('action', get_home_action('priority_write_confirm_ok'));
	modal_frm.submit();
}

/**
 * <h2>◈ 서가에없는도서 신고 모달 (lostbook_write_confirm)</h2> 
 * 
 * @version 2018. 7. 19. 오후 1:34:37 - 연동은
 */
function lostbook_write_confirm(menu_code, mloc_code, rno) {
	var params = new Object();
	params["mloc_code"] = mloc_code;
	params["rno"] = rno;
	home_modal(menu_code, "s1000", params);
}

/**
 * <h2>◈ 서가에없는도서 신고 처리 (lostbook_write_confirm_ok)</h2> 
 * 
 * @version 2018. 7. 19. 오후 1:34:55 - 연동은
 */
function lostbook_write_confirm_ok() {
	if ($('input:radio[name=regno]').is(':checked') == false) {
		alert("등록번호를 선택해주시기 바랍니다.");
		return false;
	}
	var modal_frm = $('[name=modal_frm]');
	modal_frm.attr('action', get_home_action('lostbook_write_confirm_ok'));
	modal_frm.submit();	
}

/**
 * <h2>◈ 단행본 원문복사 신청 모달 (copy_write_confirm_modal)</h2>
 * 
 * - 상세서지에서 단행본을 원문복사 신청할 경우 호출한다.
 * - write_type은 원문복사 신청 권한을 자관/타관으로 체크하기 위해 사용한다. (search:자관, directly:타관) 
 * 
 * @version 2018. 4. 6. 오후 1:59:58 - 장성희
 */
function copy_write_confirm_modal(menu_code, mloc_code, rno) {
	var params = new Object();
	params["mloc_code"] = mloc_code;
	params["rno"] = rno;
	params["mtype_code"] = "M";
	params["write_type"] = "search";
	home_modal(menu_code, "s1000", params);
}

/**
 * <h2>◈ 연속간행물 원문복사 신청 모달 (copy_write_confirm_modal_S)</h2>
 * 
 * - 상세서지에서 연속간행물을 원문복사 신청할 경우 호출한다.
 * - write_type은 원문복사 신청 권한을 자관/타관으로 체크하기 위해 사용한다. (search:자관, directly:타관) 
 * 
 * - 버튼 위치에 따라 파라미터(year, vol, issue, tvol, part, supl) 넘겨주는 방식이 달라질 수 있기 때문에 버튼 위치를 빨리 정해야 한다.
 * 
 * @version 2018. 4. 10. 오전 10:00:25 - 장성희
 */
function copy_write_confirm_modal_S(menu_code, mloc_code, rno, year, vol, issue, tvol, part, supl) {
	var params = new Object();
	params["mloc_code"] = mloc_code;
	params["rno"] = rno;
	parmas["year"] = year;
	params["vol"] = vol;
	params["issue"] = issue;
	params["tvol"] = tvol;
	params["part"] = part;
	params["supl"] = supl;
	params["mtype_code"] = "S";
	params["write_type"] = "search";
	home_modal(menu_code, "s1000", params);
}

/**
 * <h2>◈ 원문복사신청 처리 (priority_write_confirm_ok)</h2>
 * 
 * @version 2018. 4. 6. 오후 4:13:29 - 장성희
 */
function copy_write_confirm_ok_modal() {
	submit_modal_frm(get_home_action('copy_write_confirm_ok_modal'));
}

// 대출예약
function lend_resv_confirm(rno, reg_no, hloc_code) {
	var params = new Object();
	params["rno"] = rno;
	params["reg_no"] = reg_no;
	params["hloc_code"] = hloc_code;
	common_modal(get_home_action('lend_resv_confirm'), params);
}

// 대출예약처리
function lend_resv_confirm_ok() {
	var modal_frm = $('[name=modal_frm]');
	modal_frm.attr('action',get_home_action('lend_resv_confirm_ok'));
	modal_frm.submit();
}

// 상호대차
function lend_inter_library_confirm(reg_no, hloc_code, all_hloc_code) {
	var params = new Object();
	params["reg_no"] = reg_no;
	params["hloc_code"] = hloc_code;			// 등록번호를 가지고 있는 소장기관		(ex:MIRL)
	params["all_hloc_code"] = all_hloc_code;	// 등록번호를 가지고 있는 모든 소장기관		(ex:MIRL▒MIRL2)
	common_modal(get_home_action('lend_inter_library_confirm'), params);
}

// 상호대차 처리
function lend_inter_library_confirm_ok() {
	if ($('[name=mloc_code]').val() == "") {
		alert('수령기관을 선택하세요.');
		return false;
	}
	var modal_frm = $('[name=modal_frm]');
	modal_frm.attr('action',get_home_action('lend_inter_library_confirm_ok'));
	modal_frm.submit();
}
/** 상세서지 끝 ******************************************************************************************** */


/** 소장자료 ******************************************************************************************** */

// 첫 화면시 고급검색 부분은 사용하지 않음으로 설정	
function data_data_init() {			
	$('#data_data_detail').css('display','none').find('input').attr('disabled','disabled');		
}

// 일반검색
function data_submit() {
	var next_frm = get_next_frm();
	var srch_elements = next_frm.find('#data_data');
	var srch_key = srch_elements.find('[name=search_keyword1]').val();
	
	// 영어오타를 한글로 변환처리 (e2k)
	//srch_elements.find('[name=search_keyword1]').val(e2k(srch_key));

	if (srch_key == "")  { 
		alert("검색어를 입력하십시오."); 
		srch_elements.find('[name=search_keyword1]').focus();
		return false;
	}
	
	$('ul.dropdown-menu').remove();	
	home_menu('data_data_list');			
}

// 고급검색
function data_detail_submit() {
	var next_frm = get_next_frm();
	var srch_elements = next_frm.find('#data_data_detail');
	
	var search_keyword1 = srch_elements.find('[name=search_keyword1]');
	var search_keyword2 = srch_elements.find('[name=search_keyword2]');
	var search_keyword3 = srch_elements.find('[name=search_keyword3]');
	
	// 영어오타를 한글로 변환처리 (e2k)
	/*search_keyword1.val(e2k(search_keyword1.val()));
	search_keyword2.val(e2k(search_keyword2.val()));
	search_keyword3.val(e2k(search_keyword3.val()));*/
	
	var srchKey = search_keyword1.val() + search_keyword2.val() + search_keyword3.val();
	if(srchKey == '')  { 
		alert('검색어를 입력하십시오.'); 
		document.Search.SrchKey01.focus();
		return false;
	}
	
	// 자료유형(scope_code) 체크 및 셋팅 
	if ($('#scope_chk_scope [name=check_scope_code]').length > 0) {
		var result = set_scope_code_value();
		if (result == false) return false;
	}
	// 중자료유형(type_code) 체크 및 셋팅 
	if ($('#type_chk_scope [name=check_type_code]').length > 0) {
		var result = set_type_code_value();
		if (result == false) return false;
	}
	// 중자료유형(type_code) 체크 및 셋팅 
	if ($('#mtype_chk_scope [name=check_mtype_code]').length > 0) {
		var result = set_mtype_code_value();
		if (result == false) return false;
	}
	
	$('ul.dropdown-menu').remove();
	home_menu('data_data_list');
}

/**
 * <h2>◈ 체크된 scope_code를 hidden에 담는다 (이유는 검색후 파셋검색도 있기 때문에 코드가 남아있어야 됨) (set_scope_code_value)</h2> 
 * 
 * @version 2018. 6. 26. 오후 5:03:41 - 이영찬
 */
function set_scope_code_value() {	
	
	if ($('#scope_chk_scope [name=check_scope_code]:checked').length == 0) {
		alert("자료유형을 선택하세요");
		return false;
	}
	
	var data = "";
	$('#scope_chk_scope [name=check_scope_code]:checked').each(function(){
		data += $(this).val()+"▒";		
	});
	$('[name=scope_code]').val(data);
}

/**
 * <h2>◈ 체크된 mtype_code를 hidden에 담는다 (이유는 검색후 파셋검색도 있기 때문에 코드가 남아있어야 됨) (set_mtype_code_value)</h2> 
 * 
 * @version 2018. 8. 21. 오후 1:22:25 - 이영찬
 */
function set_mtype_code_value() {	
	
	if ($('#mtype_chk_scope [name=check_mtype_code]:checked').length == 0) {
		alert("자료유형을 선택하세요");
		return false;
	}
	
	var data = "";
	$('#mtype_chk_scope [name=check_mtype_code]:checked').each(function(){
		data += $(this).val()+"▒";		
	});
	$('[name=mtype_code]').val(data);
}

/**
 * <h2>◈ 체크된 type_code를 hidden에 담는다 (이유는 검색후 파셋검색도 있기 때문에 코드가 남아있어야 됨) (set_type_code_value)</h2> 
 * 
 * @version 2018. 6. 27. 오전 11:08:49 - 이영찬
 */
function set_type_code_value() {	
	
	if ($('#type_chk_scope [name=check_type_code]:checked').length == 0) {
		alert("자료유형을 선택하세요");
		return false;
	}
	
	var data = "";
	$('#type_chk_scope [name=check_type_code]:checked').each(function(){
		data += $(this).val()+"▒";		
	});
	$('[name=type_code]').val(data);
}

// 인기검색어에서 검색
function popularity_data_submit(search_keyword_type,search_keyword) {
	
	hidden_add(get_next_frm(),"search_keyword_type1",search_keyword_type);
	hidden_add(get_next_frm(),"search_keyword1",search_keyword);
	hidden_add(get_next_frm(),"srch_type","ex");
	
	home_menu('data_data_list');			
}

// 검색방식(일반검색, 고급검색) 변경
function search_method_choice(id) {
	if (id == 'data_data') {
		$('#data_data_detail').css('display','none').find('input').attr('disabled','disabled');
		$('#'+id).css('display','block').find('input').removeAttr('disabled');
		$('#data_data_method').attr('onclick',"search_method_choice('data_data_detail');").text("고급검색");
		$('#srch_type_scope').css('display','none');
	}
	else if (id == 'data_data_detail') {
		$('#data_data').css('display','none').find('input').attr('disabled','disabled');
		$('#'+id).css('display','block').find('input').removeAttr('disabled');
		$('#data_data_method').attr('onclick',"search_method_choice('data_data');").text("일반검색");
		$('#data_all_scope').find('input[type=checkbox]').prop('checked',true);
		$('#srch_type_scope').css('display','block');
	}
	else {}			
}

// 소장자료 페이지 이동
function go_data_page(page_no){
	var next_frm = get_next_frm();
	next_frm.find(':hidden[name=page_num]').val(page_no);
	home_menu('data_data_list');
}

//소장자료 자료유형 제한 검색
function set_mtype_code(mtype_code) {
	var next_frm = get_next_frm();	
	var mtype_chk_scope = $('#mtype_chk_scope').find('input[type=checkbox]');	
	if (mtype_code == 'all') {		// 전체 체크
		if ($("#mtype_code1").is(':checked')) {
			mtype_chk_scope.prop('checked',true);					
		}
		else {
			mtype_chk_scope.prop('checked',false);
		}
	}
	else {							// 개별 체크
		$('#mtype_code1').prop('checked',false);				
	}
}

/**
 * <h2>◈ 소장자료 자료형태코드 제한 검색 (set_scope_code)</h2> 
 * 
 * @version 2018. 6. 27. 오전 11:13:59 - 이영찬
 */
function set_data_code(self,data_code) {	
	
	var checkbox_name = $(self).attr('name');												// 해당하는 체크박스의 이름을 설정
	console.log("checkbox_name : " + checkbox_name);
	var checkbox_first_id = $('[name='+checkbox_name+']').eq(0).attr('id');					// 해당하는 체크박스의 아이디를 설정
	
	var next_frm = get_next_frm();	
	var scope_chk_scope = $('[name='+checkbox_name+']');									// 모든 data_code checkbox
	var scope_chk_scope_length = scope_chk_scope.length; 									// 모든 data_code checkbox 갯수
	var scope_checked_code = $('[name='+checkbox_name+']:checked');							// 체크된 checkbox의 모든 data_code
	var scope_checked_code_length = scope_checked_code.length;								// 체크된 checkbox의 모든 data_code 갯수
	var scope_chk_for_all_length = $('#'+checkbox_first_id+':checked').length;				// 전체 체크박스 체크 여부 확인하는 길이	
	
	if (data_code == 'all') {		// 전체 체크
		if ($("#"+checkbox_first_id).is(':checked')) {
			scope_chk_scope.prop('checked',true);
		}
		else {
			scope_chk_scope.prop('checked',false);
		}
	}
	else {							// 개별 체크
		if ( (scope_chk_scope_length-1) == (scope_checked_code_length-scope_chk_for_all_length) ) {
			scope_chk_scope.prop('checked',true);
		}
		else {
			$('#'+checkbox_first_id).prop('checked',false);
		}						
	}
}

/**
 * <h2>◈ 연간물 소장사항 리스트 추출 (get_serial_data_list)</h2> 
 * 
 * @version 2018. 1. 22. 오후 3:31:49 - 이영찬
 */
function get_serial_data_list(rno, mloc_code) {
	var serial_year = $('[name=serial_year] > option:selected').val();	
	$.ajax({
		type : "POST",
		url : get_home_action("data_data_serial_list"),
		data : {"rno" : rno, "mloc_code" : mloc_code, "serial_year" : serial_year},
		error : function(xhr, textStatus) {
		},
		success : function(text) {										
			$('#serial_data_List').html(text);
		}
	});
}

/**
 * <h2>◈ 가나다리스트 (data_data_ganada)</h2> 
 * 
 * @version 2018. 6. 20. 오후 2:10:29 - 이영찬
 */
function data_data_ganada() {
	home_menu('data_data_ganada');
}

/**
 * <h2>◈ 이 분야 대출 BEST (data_data_lend_best)</h2> 
 * 
 * @version 2018. 7. 12. 오후 2:05:38 - 이영찬
 */
function data_data_lend_best(mloc_code, rno) {
		
	var params = new Object();
	params["mloc_code"] = mloc_code;
	params["rno"] = rno;
	
	$.ajax({
		type : "POST",
		url : get_home_action('data_data_lend_best'),
		data : params,
		error : function(xhr, textStatus) {
			//alert(textStatus);
		},
		success : function(text) {
			$('#data_data_lend_best_scope .data_search_list_img_loading').css('display','none');
			$('#data_data_lend_best_scope').html(text);
		}
	});
}

/** 소장자료 끝 ******************************************************************************************** */

/** 신착자료 ******************************************************************************************** */

// 신착자료 페이지 이동
function go_new_data_page(page_no){
	var next_frm = get_next_frm();
	next_frm.find(':hidden[name=page_num]').val(page_no);
	home_menu('newdata_list');
}

// 신착자료 페이지 이동
function go_new_class_data_page(page_no){
	var next_frm = get_next_frm();
	next_frm.find(':hidden[name=page_num]').val(page_no);
	home_menu('newdata_class_list');
}

/** 신착자료 끝 ******************************************************************************************** */

/**
 * <h2>◈ EDS 검색 (data_eds_submit)</h2>
 * 
 * @version 2023. 1. 11. 오후 4:48:56 - lyk
 */
function data_eds_submit() {
	var next_frm = get_next_frm();
	var srch_elements = next_frm.find('#data_data_detail');
	
	var search_keyword1 = srch_elements.find('[name=search_keyword1]');
	var search_keyword2 = srch_elements.find('[name=search_keyword2]');
	var search_keyword3 = srch_elements.find('[name=search_keyword3]');
	
	var srchKey = search_keyword1.val() + search_keyword2.val() + search_keyword3.val();
	if(srchKey == '')  { 
		alert('검색어를 입력하십시오.'); 
		document.Search.SrchKey01.focus();
		return false;
	}
	
	//제한검색 리스트 
	var eds_limit_list = "";
	 $('input:checkbox[name="LimitData"]').each(function() {
	      if(this.checked){
	    	  eds_limit_list += this.value+ ":y" + "▒";
	      }
	 });
	 
	 $("#eds_limit_list").val(eds_limit_list);
	 
	//확장자 제한 리스트 
	var eds_expander_list = "";
	 $('input:checkbox[name="ExpanderData"]').each(function() {
	      if(this.checked){
	    	  eds_expander_list += this.value+ "▒";
	      }
	 });
	 $("#eds_expander_list").val(eds_expander_list);
	 
	 //출판년도 제한자
	 var eds_pub_date = "";
	 var start_date = $("#start_datev").val();
	 var end_date = $("#end_datev").val();
	 
	 if((start_date !== null && start_date !== '' && typeof start_date !== 'undefined') && (end_date !== null && end_date !== '' && typeof end_date !== 'undefined')) {
		 eds_pub_date = "DT1:" + start_date + "-01/" + end_date + "-12"
		 $("#eds_pub_date").val(eds_pub_date);
	 }

	$('ul.dropdown-menu').remove();
	home_menu('data_search_eds_list');
}

/**
 * <h2>◈ EDS PF 검색 (data_eds_pf_submit)</h2>
 * 
 * @version 2023. 1. 12. 오후 2:59:03 - lyk
 */
function data_eds_pf_submit(){ 
	var next_frm = get_next_frm();
	var srch_elements = next_frm.find('#data_data_detail');
	
	var search_keyword1 = srch_elements.find('[name=search_keyword1]').val();
	
	if(search_keyword1 == '')  { 
		alert('검색어를 입력하십시오.'); 
		document.Search.SrchKey01.focus();
		return false;
	}
	
	var searchField = $('[name=next_frm] [name=pubiq_search_type1]').val();
	hidden_add(next_frm, 'searchField', searchField);
	
	$('ul.dropdown-menu').remove();
	home_menu('data_search_eds_pf_list');
	
}

/**
 * <h2>◈ 소장위치 img view (data_eds_pf_submit)</h2>
 * 
 * @version 2025. 7. 28. 오전 10:58:41 - ugy
 */
function data_room_locaion_view(img_url){ 
    // 새 창의 크기 설정
    const width = 600;
    const height = 400;

    // 화면 가운데에 위치하도록 좌표 계산
    const left = (window.screen.width / 2) - (width / 2);
    const top = (window.screen.height / 2) - (height / 2);

    // 팝업 창 열기
    const popup = window.open('', '_blank', 'width=' + width + ',height= ' + height + ',left= ' + left + ',top=' + top);

    // 이미지 삽입
    if (popup) {
      popup.document.write('<html><head><title>이미지 보기</title><style> body { margin: 0; display: flex; align-items: center; justify-content: center; } img { max-width: 100%; max-height: 100%; } </style> </head> <body> <img src='+ img_url + ' alt="팝업 이미지"> </body> </html>');
      popup.document.close();
    } else {
      alert("팝업 차단이 되어 있을 수 있습니다. 팝업을 허용해 주세요.");
    }
	
}