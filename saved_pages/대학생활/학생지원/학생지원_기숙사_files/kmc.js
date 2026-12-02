//GLOBAL VARIABLE
var global_locgbn = 'DE'; //부산외국어대학교
var g_path = '';

//토글 팝업레이어
function toggleDiv(divId) {
   $("#"+divId).toggle();
}

// 테이블 보여줌
function ShowTable(sty){
	//document.all[sty].style.display='';
	document.getElementById(sty).style.display='';
}
// 테이블 숨김
function HideTable(sty){
	//document.all[sty].style.display='none';
	document.getElementById(sty).style.display='none';
}

// 테이블 보여줌
function Showdiv(sty){
	document.getElementById(sty).style.display='';
}
// 테이블 숨김
function Hidediv(sty){
	document.getElementById(sty).style.display='none';
}

//LEFT MENU 오버 처리
function leftMenuOver(id) {
	var obj = document.getElementById(id);
	var classnm = obj.className;
	obj.className = classnm + ' hover';
}

/**
 * Ajax 공통 펑션
 * sFile : 호출경로
 * jData : 전달값
 * sFunction : 전송성공시 처리할 함수 
 */
function KH_getAjax(sFile, jData, sFunction) {
	$.ajax({ 
        type     : "POST"
    ,   url      : sFile
    ,   dataType : "json"
    ,   data     : jData
    ,   error    : function(data) {
	    	console.log("########### ajax 실패구역 Start #############");
			console.log(data);
			console.log("########### ajax 실패구역 End #############");
	    	
			
			alert("담당자에게 문의하세요.");
			
			//Hidediv('loadingImg');
		}
    ,   success  : function(r) {
            sFunction(r);
        } 
	});
}

//로그인 처리
function getLogin() {
	$("#lf_locgbn").val(global_locgbn);
	$("#locgbn").val(global_locgbn);
	var id = $("#id").val();
	var pw = $("#pw").val();
	
	var c = $("#admin").prop('checked');

	if (c == false) {
		//return false;
		//학생		
		$("#admin_chk").val("N"); 
		
	} else {
		//관리자
		$("#admin_chk").val("Y");
	}
	
	if (id == '') {
		alert("ID를 입력하세요.");
		return false;
	}
	
	if (pw == '') {
		alert("패스워드를 입력하세요.");
		return false;
	}
	//alert($("#chk").val());
	
	//return true;
	loginForm.submit();
}

//로그아웃 처리
function getLogout() {
	location.href="/00/0000_logout.do";
}

/**
 * 앞에 0 붙이는 함수 
 */
function KH_leadingZeros(n, digits) {
  var zero = '';
  n = n.toString();

  if (n.length < digits) {
    for (i = 0; i < digits - n.length; i++)
      zero += '0';
  }
  return zero + n;
}

/**
 * 오늘 날짜 구하는 함수.
 * arg0 : 몇일 전 구하는 함수. -2 면 이틀전 날짜
 */
function KH_getDate(arg0) {
  var d = new Date();
  //alert(d);
  d.setDate( d.getDate() + arg0 );

  var s =
	  KH_leadingZeros(d.getFullYear(), 4) + '-' +
	  KH_leadingZeros(d.getMonth() + 1, 2) + '-' +
	  KH_leadingZeros(d.getDate(), 2);
  
  return s;
}

/**
 * 오늘 날짜 구하는 함수.
 * arg0 : 몇일 전 구하는 함수. -2 면 이틀전 날짜
 */
function KH_getTime(arg0) {
	var d = new Date();
	//alert(d);
	d.setDate( d.getDate() + arg0 );
	
	var s =
		KH_leadingZeros(d.getHours(), 2) + 
		KH_leadingZeros(d.getMinutes() + 2) + 
		KH_leadingZeros(d.getSeconds(), 2);
	
	return s;
}

//json data undefined 처리
function isUndefined(value) {
	if (value == null || value == 'undefined') {
		return "";
	}
	
	return value;
}

//메인 공지사항//
$(function(){
	$("ul.view_box .openli:not("+$(".tab_bo a.selected").attr("href")+")").hide();
	$(".tab_bo a").click(function(){
		$(".tab_bo a").removeClass("selected");
		$(this).addClass("selected");
		$("ul.view_box .openli").fadeOut("fast");
		$($(this).attr("href")).fadeIn("fast");
		return false;
	});
});	


//드롭엔다운 텝메뉴
$(function(){
	$("ul.fpanel .openli:not("+$(".tab a.selected").attr("href")+")").hide();
	$(".tab a").click(function(){
		$(".tab a").removeClass("selected");
		$(this).addClass("selected");
		$("ul.fpanel .openli").slideUp("fast");
		$($(this).attr("href")).slideDown("fast");
		return false;
	});
});	

//FAQ
$(function(){
	$("ul.panel li:not("+$("ul.faqlist li a.selected").attr("href")+")").hide();
	$("ul.faqlist li a").click(function(){
		$("ul.faqlist li a").removeClass("selected");
		$(this).addClass("selected");
		$("ul.panel li").slideUp("fast");
		$($(this).attr("href")).slideDown("fast");
		return false;
	});
});

// 마우스 클릭
$(function () {
	$('.smenu_btn').click(function () {
		if ($(this).next().css('display') != 'block') {
			$('.smenu_box').hide();
			$(this).next().css('display', 'block');
			$('.smenu_btn').removeClass('selected');
			$(this).addClass('selected');
		} else {
			$(this).next().css('display', 'none');
			$(this).removeClass('selected');
		}
	});
//관리자 페이지 admin 체크 유무  / 체크시 학생으로,미체크시 관리자.
	$('#admincheckyn').on('change',function(){
		if($('#admincheckyn').prop('checked')){
			$('#admin_chk').val('N');
			$('#admin').attr('checked', false)
			$('#stud_chk').val('Y');
			$("#id").attr("placeholder", "학생학번 입력");
			$('form[name="loginForm"]').attr('action', '/00/0000_login_sysUser.do');
			//$('#pw').css('display','none');
			//$('#pw').val('1');
		}else{
			$('#admin_chk').val('Y');
			$('#admin').attr('checked', true)
			$('#stud_chk').val('N');
			$("#id").attr("placeholder", "관리자아이디 입력");
			$('form[name="loginForm"]').attr('action', '/00/0000_login.do');
			//$('#pw').css('display','');
			//$('#pw').val('');
		}
		
	})	

});
