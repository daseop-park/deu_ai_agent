/* Mirtech Co */

// 일반검색
function data_search_submit() {
	var next_frm = get_next_frm();
	var srch_elements = next_frm.find('#data_data');
	var srch_key = srch_elements.find('[name=search_keyword1]').val();
	
	// 영어오타를 한글로 변환처리 (e2k)
	//srch_elements.find('[name=search_keyword1]').val(e2k(srch_key));
	srch_elements.find('[name=search_keyword1]').val(srch_key);

	if (srch_key == "")  { 
		alert("검색어를 입력하십시오."); 
		srch_elements.find('[name=search_keyword1]').focus();
		return false;
	}	
	
	hidden_add(get_next_frm(),"search_new","Y");
	
	$('ul.dropdown-menu').remove();	
	home_menu('data_search_list');			
}

//고급검색
function data_search_detail_submit() {
	var next_frm = get_next_frm();
	var srch_elements = next_frm.find('#data_data_detail');
	
	var search_keyword1 = srch_elements.find('[name=search_keyword1]');
	var search_keyword2 = srch_elements.find('[name=search_keyword2]');
	var search_keyword3 = srch_elements.find('[name=search_keyword3]');
	
	// 영어오타를 한글로 변환처리 (e2k)
	//search_keyword1.val(e2k(search_keyword1.val()));
	//search_keyword2.val(e2k(search_keyword2.val()));
	//search_keyword3.val(e2k(search_keyword3.val()));	
	
	var srchKey = search_keyword1.val() + search_keyword2.val() + search_keyword3.val();
	if(srchKey == '')  { 
		alert('검색어를 입력하십시오.'); 
		document.Search.SrchKey01.focus();
		return false;
	}
	
	// 자료유형(scope_code) 체크 및 셋팅 
	if ($('#scope_chk_scope [name=check_scope_code]').length > 0) {
		set_scope_code_value();
	}
	// 중자료유형(type_code) 체크 및 셋팅 
	if ($('#type_chk_scope [name=check_type_code]').length > 0) {
		set_type_code_value();
	}
	
	$('ul.dropdown-menu').remove();	
	home_menu('data_search_list');			
}

//소장자료 페이지 이동
function go_data_search_page(page_no){
	var next_frm = get_next_frm();
	next_frm.find(':hidden[name=page_num]').val(page_no);
	home_menu('data_search_list');
}

/**
 * <h2>◈ OpenApis 검색 (LoadOpenApis)</h2> 
 * 
 * @version 2018. 1. 3. 오후 4:21:24 - LYC
 */
function load_open_apis(library, type, search_keyword) {
	var params = new Object();
	params["keyword"] = search_keyword;
	params["type"] = type;
	$.ajax({
		type : "POST",
		url : get_home_action("data_search_openapi_"+library),
		data : params,
		error : function(xhr, textStatus) {
			//alert(textStatus);
		},
		success : function(text) {
			$("#"+library+"_"+type).html(text);
		}
	});
}

/**
 * <h2>◈ EDS 검색 (LoadOpenApis)</h2> 
 * 
 * @version 2019. 7. 3. 오후 6:39:50 - 연동은
 */
function load_open_eds(search_keyword) {
	var params = new Object();
	params["keyword"] = search_keyword;
	$.ajax({
		type : "POST",
		url : get_home_action("data_search_eds"),
		data : params,
		beforeSend : function(xmlHttpRequest) {
			xmlHttpRequest.setRequestHeader("AJAX", "true"); 
			loading("show");
		},
		complete : function() {
			loading("hide"); 
		},
		error : function(xhr, textStatus) {
			//alert(textStatus);
		},
		success : function(text) {
			$("#eds_list").html(text);
		}
	});
}

/**
 * <h2>◈ EDS PF 검색 (load_open_eds_pf)</h2>
 * 
 * @version 2023. 2. 6. 오전 9:30:40 - lyk
 */
function load_open_eds_pf(search_keyword) {
	var params = new Object();
	params["keyword"] = search_keyword;
	$.ajax({
		type : "POST",
		url : get_home_action("data_search_eds_pf"),
		data : params,
		beforeSend : function(xmlHttpRequest) {
			xmlHttpRequest.setRequestHeader("AJAX", "true"); 
			loading("show");
		},
		complete : function() {
			loading("hide"); 
		},
		error : function(xhr, textStatus) {
			alert(textStatus);
		},
		success : function(text) {
			$("#eds_list_pf").html(text);
		}
	});
}

/**
 * <h2>◈ openapi ndsl 더보기 (go_search_openapi_ndsl_more)</h2> 
 * 
 * @version 2018. 2. 5. 오후 2:24:33 - LYC
 */
function go_search_openapi_ndsl_more(keyword) {
	window.open(get_home_action('data_search_openapi_ndsl_more')+"?ndslType=scholar&ndslSearch="+keyword);
}