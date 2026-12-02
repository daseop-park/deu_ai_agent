	//=============================================//
	//  다음포커스 이동                                                                               //
	//=============================================//

	$(document).ready(function(){
	
		$("input").on("focus",function(){
			
			$(this).css("border-color","#008ae4");
		});

		$("input").on("blur",function(){
			
			$(this).css("border-color","#e6e6e6");
		});
		
	});


	function nextFocus (arg, len, nextName) {

    	if (arg.value.length == len){ 
	        nextName.focus();
	        return;
    	}
	}
	
	//=============================================//
	//  Enter 로그인 실행                                                                         //
	//=============================================//
	function executeCommand(event){
	    if (event.keyCode == 13){
	    	form_submit();
	    }else{
	        return ;
	    }
	}
	
	//==============================================//
	//  Enter키로 포커스 이동하는 팁 - 시작                                  //
	//  enterkey=13								    //
	//==============================================//
	//onKeyDown
	function enterFocus (event, next) {
	
		if (event.keyCode == 13)
			next.focus();

		return;
	}
	
	//==============================================//
	//  공백제거
	//==============================================//

	function gapdel (str) {
	
		var vTemp = "";
		vTemp = str.replace(" ","");
		while(vTemp != str){
			str = vTemp;
			vTemp = str.replace(" ", "");
		}

		return str;
	}
	
	//==============================================//
	//            숫자만 입력가능                                                      //
	//==============================================//
	function validateonlynum(event)  {  
		// Tab, BackSpace, Delete, →↑←↓
		if(  event.keyCode == 9 || event.keyCode == 8  || event.keyCode == 46 || (event.keyCode >= 37 && event.keyCode <= 40) ){
			return;
		}
		//오른쪽 숫자
		if(	event.keyCode == 96 || event.keyCode == 97 || event.keyCode == 98  || event.keyCode == 99 || event.keyCode == 100 ||
			event.keyCode == 101 || event.keyCode == 102 || event.keyCode == 103  || event.keyCode == 104 || event.keyCode == 105 ){
			return;
		}
		if(	(event.keyCode<48) || (event.keyCode>57) || event.shiftKey){
			var browser = navigator.appName;
		    if (browser == "Netscape") {
		    	event.preventDefault();
		    }else{
		    	event.returnValue = false;
		    }
		  	return;
		}else{
			return;
		}
		
	}
	
	//==============================================//
	// Shift키 기능 X									//
	//==============================================//
	function ShiftDel(event)  {  
		// Tab, BackSpace, Delete, →↑←↓
		if(  event.keyCode == 9 || event.keyCode == 8  || event.keyCode == 46 || (event.keyCode >= 37 && event.keyCode <= 40) ){
			return;
		}
		//오른쪽 숫자
		if(	event.keyCode == 96 || event.keyCode == 97 || event.keyCode == 98  || event.keyCode == 99 || event.keyCode == 100 ||
			event.keyCode == 101 || event.keyCode == 102 || event.keyCode == 103  || event.keyCode == 104 || event.keyCode == 105 ){
			return;
		}
		if( event.shiftKey){
			event.returnValue = false;
			return;
		}else{
			return;
		}
		
	}
	
	function namekey(str){
		var SpecialChar = "`-=\[];',.//*-+.~!@#$%^&*()_+|<>?:}{0123456789";
		var chknum = 0;
		for(i=0; i<str.length; i++){
			for(j=0; j<SpecialChar.length; j++){
				if(str.charAt(i) == SpecialChar.charAt(j)){
					chknum++;
				}
			}
		}
		
		if(chknum > 0){
			return false;
		}else{
			return true;
		}
	}
	
	function specialkey(str){
		var SpecialChar = "`=\[];',//*+~#$%^&*()+|<>:}{";
		var chknum = 0;
		for(i=0; i<str.length; i++){
			for(j=0; j<SpecialChar.length; j++){
				if(str.charAt(i) == SpecialChar.charAt(j)){
					chknum++;
				}
			}
		}
		
		if(chknum > 0){
			return false;
		}else{
			return true;
		}
	}
	
	function specialkeyQna(str){
		var SpecialChar = "`;'";
		var chknum = 0;
		for(i=0; i<str.length; i++){
			for(j=0; j<SpecialChar.length; j++){
				if(str.charAt(i) == SpecialChar.charAt(j)){
					chknum++;
				}
			}
		}
		
		if(chknum > 0){
			return false;
		}else{
			return true;
		}
	}
	
	function specialkeyPWD(str){
		var SpecialChar = "\"`~!@#$%^&*()_-+=|\{}[];':,./<>?";
		var chknum = 0;
		for(i=0; i<str.length; i++){
			for(j=0; j<SpecialChar.length; j++){
				if(str.charAt(i) == SpecialChar.charAt(j)){
					chknum++;
				}
			}
		}
		
		if(chknum > 0){
			return false;
		}else{
			return true;
		}
	}
	
	function isContinuedValue(str){
		var intCnt1 = 0;
		var intCnt2 = 0;
		var temp0 = "";
		var temp1 = "";
		var temp2 = "";
		var temp3 = "";
 
        for (var i = 0; i < str.length-3; i++) {
            temp0 = str.charAt(i);
            temp1 = str.charAt(i + 1);
            temp2 = str.charAt(i + 2);
            temp3 = str.charAt(i + 3);
 
            if (temp0.charCodeAt(0) - temp1.charCodeAt(0) == 1
                    && temp1.charCodeAt(0) - temp2.charCodeAt(0) == 1
                    && temp2.charCodeAt(0) - temp3.charCodeAt(0) == 1) {
                intCnt1 = intCnt1 + 1;
            }
 
            if (temp0.charCodeAt(0) - temp1.charCodeAt(0) == -1
                    && temp1.charCodeAt(0) - temp2.charCodeAt(0) == -1
                    && temp2.charCodeAt(0) - temp3.charCodeAt(0) == -1) {
                intCnt2 = intCnt2 + 1;
            }
        }
 
        console.log(intCnt1 > 0 || intCnt2 > 0);
        return (intCnt1 > 0 || intCnt2 > 0);
	}
	
	function specialkeyADDR(str){
		var SpecialChar = "~!@#$%^&*_=|\{}[];':/<>?";
		var chknum = 0;
		for(i=0; i<str.length; i++){
			for(j=0; j<SpecialChar.length; j++){
				if(str.charAt(i) == SpecialChar.charAt(j)){
					alert(str.charAt(i));
					chknum++;
				}
			}
		}
		
		if(chknum > 0){
			return false;
		}else{
			return true;
		}
	}
	
	function specialkeyMAIL(str){
		var SpecialChar = "`~!#$%^&@*()+=|\{}[];':,/<>?";
		var chknum = 0;
		for(i=0; i<str.length; i++){
			for(j=0; j<SpecialChar.length; j++){
				if(str.charAt(i) == SpecialChar.charAt(j)){
					chknum++;
				}
			}
		}
		
		if(chknum > 0){
			return false;
		}else{
			return true;
		}
	}
	function isSSN(front, back) {
		var NotJumin = front + "" +back;
		if(NotJumin == "6110251395212" || NotJumin == "7006252018834" || NotJumin == "6705161029746"){
		}else{
			var hap = 0;
			var temp;
			 
			for (var i=0; i < 6; i++) {
				var temp = front.charAt(i) * (i+2);
				hap += temp;
			}
			var n1 = back.charAt(0);
			var n2 = back.charAt(1);
			var n3 = back.charAt(2);
			var n4 = back.charAt(3);
			var n5 = back.charAt(4);
			var n6 = back.charAt(5);
			var n7 = back.charAt(6);

			hap += n1*8+n2*9+n3*2+n4*3+n5*4+n6*5;
			hap %= 11;
			hap = 11 - hap;
			hap %= 10;

			if(hap != n7){
				csscody.alert('<p style="font-family:dotum,tahoma;font-weight:bold;font-size:14px; margin-top:10px;">주민등록번호 형식이 일치하지 않습니다.</p><p style="font-family:dotum,tahoma;font-size:13px;">확인후 다시시도해주세요</p>','','#JUMINNO2');return false;
				return ;
			}
		}
		return true;
	}
	
	function EngNumChk(str){
		var SpecialChar = "1234567890";
		var chknum = 0;
		for(i=0; i<str.length; i++){
			for(j=0; j<SpecialChar.length; j++){
				if(str.charAt(i) == SpecialChar.charAt(j)){
					chknum++;
				}		
			}
		}
		var SpecialChar2 = "abcdefghijklmnopqrstuvwxyz";
		var chknum2 = 0;
		for(i=0; i<str.length; i++){
			for(j=0; j<SpecialChar2.length; j++){
				if(str.charAt(i) == SpecialChar2.charAt(j)){
					chknum2++;
				}		
			}
		}
		
		if(chknum > 0 && chknum2 > 0){
			return true;
		}else{		
			return false;
		}
	}

function menu(cnt, service){
	
	var idx = cnt;

	if(service == "INTERNET") {

		if(idx == 1) idx = 0;
		else if(idx == 2) idx = 1;
		else if(idx == 5) idx = 2;
		else if(idx == 4) idx = 5;
		else if(idx == 99) cnt = 2;
		else if(idx == 100) idx = 4;
		else if(idx == 101) idx = 3;
		
	} else if(service == "FILE") {

		if(idx == 1) idx = 0;
		else if(idx == 2) idx = 1;
		else if(idx == 5) idx = 2;
		else if(idx == 4) idx = 5;
		else if(idx == 99) cnt = 2;
		else if(idx == 100) idx = 4;
		else if(idx == 101) idx = 3;
		
	} else if(service == "POST") {
		
		if(idx == 1) idx = 0;
		else if(idx == 2) idx = 1;
		else if(idx == 3) idx = 2;
		else if(idx == 6) idx = 3;
		else if(idx == 5) idx = 6;
		else if(idx == 99) cnt = 3;
		else if(idx == 100) idx = 5;
		
	} else if(service == "TRANSLATION") {
		
		if(idx == 1) idx = 6;
		else if(idx == 2) idx = 1;
		else if(idx == 3) idx = 2;
		else if(idx == 7) idx = 3;
		else if(idx == 5) idx = 0;
		else if(idx == 6) idx = 0;
		else if(idx == 99) cnt = 3;
		else if(idx == 100) idx = 5;

	} else if(service == "E" || service == "D" || service == "A" || service == "P") {
		
		if(idx == 1) idx = 1;
		else if(idx == 2) idx = 2;
		else if(idx == 3) idx = 3;
		else if(idx == 6) idx = 4;
		else if(idx == 4) idx = 5;
		else if(idx == 100) idx = 6;

	} else {
		
		if(idx == 0) idx = 0;
		else if(idx == 1) idx = 1;
	}

	$(".lnb li").each(function(){
		if(idx == 99) $(".lnb li").children().eq(cnt).css("background-position","");
		else if($(this).index() == idx) $(this).children().css("background-position","0 -24px");
	});
}

function tmenu(cnt){
	
	var idx = cnt;

	$(".gnb li").each(function(){
		
		
		if($(this).index() == idx){
			
			$(this).children()
			       .css("background-position","0 -69px");
		}
	});
}

function langmenu(idx){
	
	$(".lang_btn a").each(function(){
	
		if($(this).index() == idx){

			$(this).css("background-position","0 -19px");
		}
	});

}

/**
 * FUNCTION		:	getIEVersion
 * DESCRIPTION	:	IE버전 체크
 */
function getIEVersion() {
	
	var word;
	var version;
	var agent	=	navigator.userAgent.toLowerCase();
	var name	=	navigator.appName.toUpperCase();
	
	if ( name == "MICROSOFT INTERNET EXPLORER" ) {
		word = "msie ";
	} else {
		
		if ( agent.indexOf("trident") > -1 ) {	//IE 11
			word = "trident/.*tv:";
		} else if ( agent.indexOf("edge/") > -1 ) {	//IE Edge
			word = "edge/";
		}
		
	}
	
	var reg = new RegExp( word + "([0-9]{1,})(\\.{0,}[0-9]{0,1})" );
	
	if ( reg.exec(agent) != null ) {
		version = RegExp.$1 + RegExp.$2;
	}
	
	return version;
	
}