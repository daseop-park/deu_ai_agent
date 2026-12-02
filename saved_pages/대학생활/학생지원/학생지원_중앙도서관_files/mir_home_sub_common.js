// 다국어입력
function common_langtrans_modal() {
	home_modal('common_langtrans_modal','s900');
}

/**
 * <h2>◈ Date 객체를 날짜 string으로 변경하기 초기화 (ex : date.format("yyyy-MM-dd")) (get_date_by_date_num_init)</h2> 
 * 
 * @version 2018. 7. 6. 오후 2:01:27 - LYC
 */
function get_date_by_date_num_init() {
	
	// 날짜 포멧 (ex : date.format("yyyy-MM-dd"))
	Date.prototype.format = function(f) {
	    if (!this.valueOf()) return " ";
	 
	    var weekName = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
	    var d = this;
	     
	    return f.replace(/(yyyy|yy|MM|dd|E|hh|mm|ss|a\/p)/gi, function($1) {
	        switch ($1) {
	            case "yyyy": return d.getFullYear();
	            case "yy": return (d.getFullYear() % 1000).zf(2);
	            case "MM": return (d.getMonth() + 1).zf(2);
	            case "dd": return d.getDate().zf(2);
	            case "E": return weekName[d.getDay()];
	            case "HH": return d.getHours().zf(2);
	            case "hh": return ((h = d.getHours() % 12) ? h : 12).zf(2);
	            case "mm": return d.getMinutes().zf(2);
	            case "ss": return d.getSeconds().zf(2);
	            case "a/p": return d.getHours() < 12 ? "오전" : "오후";
	            default: return $1;
	        }
	    });
	};
	 
	String.prototype.string = function(len){var s = '', i = 0; while (i++ < len) { s += this; } return s;};
	String.prototype.zf = function(len){return "0".string(len - this.length) + this;};
	Number.prototype.zf = function(len){return this.toString().zf(len);};
}

/**
 * <h2>◈ 현재 날짜로 부터 몇일(date_num) 전 날짜 추출 (get_date_by_date_num)</h2> 
 * 
 * @version 2018. 7. 6. 오후 1:31:38 - LYC
 */
function get_pre_date_by_date_num(date_num) {
	
	get_date_by_date_num_init();
	var date_object = new Date();
	return new Date(Date.parse(date_object) - date_num * 1000 * 60 * 60 * 24).format("yyyy-MM-dd");
}

/**
 * <h2>◈ 현재 날짜로 부터 몇일(date_num) 후 날짜 추출 (get_next_date_by_date_num)</h2> 
 * 
 * @version 2018. 7. 6. 오후 1:35:59 - LYC
 */
function get_next_date_by_date_num(date_num) {
	
	get_date_by_date_num_init();
	var date_object = new Date();
	return new Date(Date.parse(date_object) + date_num * 1000 * 60 * 60 * 24).format("yyyy-MM-dd");
}

/**
 * <h2>◈ 시작 날짜 구간 변경 값 셋팅 (set_start_change_date)</h2> 
 * 
 * @version 2018. 7. 6. 오전 11:49:04 - LYC
 */
function set_start_change_date(date_num, element) {
	
	var next_frm = get_next_frm();
	//next_frm.find(element).val(get_pre_date_by_date_num(date_num));
	$(element).val(get_pre_date_by_date_num(date_num));
}

/**
 * <h2>◈ 종료 날짜 구간 변경 값 셋팅 (set_end_change_date)</h2> 
 * 
 * @version 2018. 7. 6. 오전 11:49:47 - LYC
 */
function set_end_change_date(date_num, element) {
	
	var next_frm = get_next_frm();
	//next_frm.find(element).val(get_next_date_by_date_num(date_num));
	$(element).val(get_next_date_by_date_num(date_num));
}

/**
 * <h2>◈ 포멧 별 현재 날짜들 추출 (get_date_by_date_num_init() 함수를 참고) (get_current_date_by_format)</h2> 
 * 
 * @version 2018. 11. 20. 오후 6:25:20 - 이영찬
 */
function get_current_date_by_format(format) {
	
	get_date_by_date_num_init();
	var date_object = new Date();
	return new Date(Date.parse(date_object)).format(format);
}

/**
 * <h2>◈ 서지이미지 리스트 추출 (get_book_image_list)</h2> 
 * 
 * <pre>
 *  - 서지이미지 리스트만을 따로 추출 하기 위함 (이유는, 검색을 빨리 하게 하기 위해서)
 * </pre>
 * 
 * @version 2017. 12. 12. 오후 5:33:18 - 이영찬
 */
function get_book_image_list(rnoList, isbnList) {
	$.ajax({
		type : "POST",
		url : get_home_action("home_catalogue_api_contents_info"),
		data : {"rnoList" : rnoList, "isbnList" : isbnList},
		dataType : "json",
		error : function(xhr, textStatus) {
			//alert(textStatus);
		},
		success : function(text) {										
			$('.book_image').each(function(i){
				$('.data_search_list_img_loading').css('display','none');
				$(this).find('>img').css('display','block').attr('src',text[i]);
			});
		}
	});
}

/**
 * <h2>◈ 독서토론동아리 관련 접근 제어 (get_book_image_list)</h2> 
 *
*/
function access_nav_fi(){
	$.ajax({
		type : "POST",
		url : get_home_action('readingclub_user_check'),
		beforeSend : function(){
		},
		error : function(xhr, textStatus) {
			alert("데이터가 정상적으로 로딩이 되지 않았습니다");
		},
		success : function(result) {
			console.log(result);
			if (result == 'Y'){
				$('#nav_fi_1').show();
				$('#nav_fi_2').show();
			}
			else {
				$('#nav_fi_1').hide();
				$('#nav_fi_2').hide();
			}
		}
	});
}