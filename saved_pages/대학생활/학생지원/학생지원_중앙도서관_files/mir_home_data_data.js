//공통으로 호출하는 스크립트 모음. ( 현재 사이트별 JS에서 공통으로 호출하는 부분으로 수정이 필요할때마다 이파일에서 처리하도록 요망.)

// 상세서지 화면으로 이동
function do_search_report(rno, hloc_code, all_hloc_code, serial_hloc_code) {
	
	if(rno == '0'){
		alert('서지정보가 없습니다.');
		return false;
	}
	
	$("[name=rno]").remove();
	$("[name=hloc_code]").remove();
	$("[name=all_hloc_code]").remove();
	$("[name=serial_hloc_code]").remove();
	
	hidden_add(get_next_frm(), 'rno', rno);
	hidden_add(get_next_frm(), 'hloc_code', hloc_code); // 등록번호를 가지고 있는 소장기관 (ex:MIRL)
	hidden_add(get_next_frm(), 'all_hloc_code', all_hloc_code); // 등록번호를 가지고 있는 모든 소장기관 (ex:MIRL▒MIRL2)
	hidden_add(get_next_frm(), 'serial_hloc_code', serial_hloc_code); // 연속간행물 체크인 리스트 출력 기관 (ex:MIRL)
	home_menu('data_view');
}

// 정렬 순서(오름차순, 내림차순) 변경
function on_change_sort_order_new(value, menu_code) {
	var next_frm = get_next_frm();
	next_frm.find(':hidden[name=current_sort_order]').val(value);
	if (menu_code != "") {
		home_menu(menu_code);
	}
}

// 정렬 타입 변경
function on_change_sort(value, menu_code) {
	var next_frm = get_next_frm();
	next_frm.find(':hidden[name=current_sort_type]').val(value);
	if (menu_code != "") {
		home_menu(menu_code);
	}
}

// 출력 방식 변경
function on_change_list(value, menu_code) {
	var next_frm = get_next_frm();
	next_frm.find(':hidden[name=basic_list]').val(value);
	if (menu_code != "") {
		home_menu(menu_code);
	}
}

// 리스트 출력 갯수 변경
function on_change_num(value, menu_code) {
	var next_frm = get_next_frm();
	next_frm.find(':hidden[name=current_per_page_num]').val(value);
	if (menu_code != "") {
		home_menu(menu_code);
	}
}

// 최대 검색 제한 수 변경
function on_change_maxi(value) {
	var next_frm = get_next_frm();
	next_frm.find(':hidden[name=MAXI]').val(value);
}

// 정렬 방식 (오름차순, 내림차순) 변경 ( thead의 컬럼으로 정렬하기 위한 용도 )
function on_change_sort_order(menu_code) {
	var next_frm = get_next_frm();
	var current_sort_order_element = next_frm.find(':hidden[name=current_sort_order]');
	var sort_order_val = next_frm.find(':hidden[name=current_sort_order]').val();
	var sort_order_method = "";

	if (sort_order_val == "asc") {
		sort_order_method = "desc";
	}
	else if (sort_order_val == "desc") {
		sort_order_method = "asc";
	}
	else {
	}

	current_sort_order_element.val(sort_order_method);
	if (menu_code != "") {
		home_menu(menu_code);
	}
}

/**
 * <h2>◈ 간략서지  호출 (data_data_list_view)</h2>
 * @version 2022. 3. 24. 오후 2:33:39 - 최시준
 */
function show_inner_html_layer(id, hloc_code, all_hloc_code) {

	$('#loading_' + id).css('display', 'block');
	var layerid = document.getElementById(id);

	if (layerid.style.display == 'block') {

		layerid.style.display = 'none';
		var small_view_html = $('#small_view' + id).html().replace('간략닫기', '간략보기');
		$('#small_view' + id).html(small_view_html);

		var reportdata = "";
		layerid.innerHTML = reportdata;
	}
	else {

		layerid.style.display = 'block';
		var small_view_html = $('#small_view' + id).html().replace('간략보기', '간략닫기');
		$('#small_view' + id).html(small_view_html);

		var params = new Object();
		params["rno"] = id;
		params["hloc_code"] = hloc_code;
		params["all_hloc_code"] = all_hloc_code;

		$.ajax({
			type : "POST",
			url : get_home_action("data_data_list_view"),
			data : params,
			error : function(xhr, textStatus) {
				alert(textStatus);
			},
			success : function(text) {
				layerid.innerHTML = text;
			}
		});
	}
}

/**
 * <h2>◈ 타기관 소장사항 리스트 호출 (data_data_list_view)</h2>
 * @version 2022. 3. 24. 오후 2:33:39 - 최시준
 */
function data_data_list_view(id, hloc_code, all_hloc_code) {

	var layerid = document.getElementById(id);

	var params = new Object();
	params["rno"] = id;
	params["hloc_code"] = hloc_code;
	params["all_hloc_code"] = all_hloc_code;

	$.ajax({
		type : "POST",
		url : get_home_action("data_data_list_view"),
		data : params,
		error : function(xhr, textStatus) {
			alert(textStatus);
		},
		success : function(text) {
			layerid.innerHTML = text;
		}
	});

}

/**문자열 빈값 체크 */
function isEmpty(str){
    
    if(typeof str == "undefined" || str == null || str == "")
        return true;
    else
        return false ;
}

/**
 * <h2>◈ 검색지인쇄 (data_search_z_print)</h2>
 * @version 2018. 7. 28. 오후 2:33:39 - 이영찬
 * @version 2019. 12. 11. 오후 2:06:30 - 연동은
 */
function data_search_z_print(rno, mloc_code , regno) {

	var params = new Object();
	params["rno"] = rno;
	params["mloc_code"] = mloc_code;
	
	if(!isEmpty(regno)){
		params["reg_no"] = regno;
	}

	$.ajax({
		type : "POST",
		url : get_home_action('data_search_z_print'),
		data : params,
		beforeSend : function() {

			loading('show');
		},
		complete : function() {
			loading("hide");
		},
		success : function(text) {
			var mywindow = window.open('', 'my div', 'height=500,width=450');
			mywindow.document.write(text);
			mywindow.document.close(); // IE >= 10에 필요
			mywindow.focus(); // necessary for IE >= 10
			mywindow.print();
			mywindow.close();
			return false;
		},
		error : function(xhr, status, error) {
			ajax_error_process(xhr, status, error);
		}
	});
}

/**
 * <h2>◈ 서재담기 (data_to_knowledge)</h2>
 * @version 2017. 9. 8. 오후 2:28:30 - 연동은
 */
function data_to_knowledge(menu_code, mloc_code, rno, image, type) {
	var params = new Object();
	params["mloc_code"] = mloc_code;
	params["rno"] = rno;
	params["image"] = $("#BookImage img").attr("src");
	params["type"] = type;
	home_modal(menu_code, 's600', params);
}

/**
 * <h2>◈ 상세서지 SMS 모달창 (data_view_sms)</h2>
 * @version 2018. 9. 10. 오전 10:31:41 - 이영찬
 */
function data_view_sms(rno) {
	var params = new Object();
	params["rno"] = rno;
	common_modal(get_home_action('data_view_sms'), params);
}

/**
 * <h2>◈ 상세서지 SMS 전송처리 (data_view_sms_prss)</h2>
 * @version 2018. 9. 10. 오전 10:39:01 - 이영찬
 */
function data_view_sms_prss(rno) {

	$.ajax({
		type : "POST",
		url : get_home_action("data_view_sms_prss"),
		data : {
			"rno" : rno
		},
		dataType : "json",
		error : function(xhr, textStatus) {

		},
		success : function(data) {
			if (data.result == 'Y') {
				alert('처리되었습니다');
			}
			else {
				alert('관리자에게 문의 바랍니다');
			}
		}
	});
}

/**
 * <h2>◈ EDS 검색 - (data_eds_submit)</h2> 
 * 
 * @version 2022. 3. 7. 오후 4:36:11 - 최시준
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
	home_menu('data_async_search_list');
	// home_menu('data_search_eds_list'); -> 동기식 검색일 경우 site.[mloc].home > mir_home_sub_data_data.js 에 data_async_search_list 대신 data_search_eds_list 을 넣어 함수를 통째로 덮어씌운다! (FI 최초적용)
}

/**
 * <h2>◈ 콘텐츠 파일 접근 (contents_file_contents_download)</h2>
 * @version 2021. 05. 10. 오후 4:17:20 - 최시준
 */
function file_contents_access(contents_regno) {
	window.open(get_home_action('file_contents_access') + "?contents_regno=" + contents_regno);
}

/**
 * <h2>◈ 청구기호 브라우징 ajax (data_data_callno) </h2>
 * @version 2022. 11. 03. 오전 10:54:20 - 유성근
 */
function data_data_callno(mloc_code, callno) {
	
	var params = new Object();
	params["mloc_code"] = mloc_code;
	params["callno"] = callno;
	
	$.ajax({
		type : "POST",
		url : get_home_action('data_view_callno'),
		data : params,
		error : function(xhr, textStatus) {
			//alert(textStatus);
		},
		success : function(text) {
			$('#data_callno_list').html(text);
		}
	});
}
/** --------------------------통합검색 -------------------------------------------------------------------*/
/**
 * <h2>◈ 통합검색 - 목차 리스트 (go_search_openapi_ndsl_more)</h2> 
 * 
 * @version 2020. 6. 4. 오후 3:30:31 - 연동은
 */
function load_open_contents(search_keyword) {
	var params = new Object();
	params["srch_type"] = "text";
	params["search_keyword1"] = search_keyword;
	params["data_per_page_num"] = 3;
	$.ajax({
		type : "POST",
		url : get_home_action("data_search_contents_list"),
		data : params,
		error : function(xhr, textStatus) {
		},
		success : function(text) {
			$("#contents_list").html(text);
		}
	});
}
/** --------------------------상세서지 MoDal형 ----------------------------------------------------------------*/
function do_search_report_modal(rno, hloc_code, all_hloc_code, serial_hloc_code){
	
	var params = new Object();
	params["rno"] = rno;
	params["hloc_code"] = hloc_code;
	params["all_hloc_code"] = all_hloc_code;
	params["serial_hloc_code"] = serial_hloc_code;
	
	var menu_code = "data_view_modal";
	home_modal(menu_code, 's1000', params);
}