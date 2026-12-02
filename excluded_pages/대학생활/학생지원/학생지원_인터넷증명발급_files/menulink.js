﻿﻿﻿﻿﻿	var CTF =false;

	//서비스로 이동합니다.
	function Service(service, mainnum, subnum){
		if("022919" == $("input[name=GIWANNO]").val()){
			var msg = "";
			msg = "[안내]<br/><br/>10월 1일부로 인터넷 제증명 발급 서비스가<br/>종료 되었습니다. 원본확인은 가능합니다.<br/><br/>";
		    csscody.alert('<p style="font-family:dotum,tahoma;font-weight:bold;font-size:13px; margin-top:10px;">'+msg+'</p>');
			return;
		}
//		if(service == "POST"){
//			alert("2024년 2월 15일 ~ 2월 20일 까지 증명서 우편신청 점검으로 신청이 불가합니다.");
//			return;
//		}
		
		
		if(service == "FILE"){
			var d = new Date();
			if(d.getDate()==20 && d.getHours()>=0 && d.getHours()<3 ){
				alert("현재 서비스 점검중입니다.");
				return;
			}
			if(document.getElementById('sSNSGiwanNo').value == "111104"){
				alert("종료된 서비스 입니다.");
				return;
			}else if(document.getElementById('sSNSGiwanNo').value == "021146"){
				alert("서비스 준비 중 입니다.");
				return;
			}else if(document.getElementById('sSNSGiwanNo').value == "024144"){
				var today = new Date();   
				var year = today.getFullYear(); // 년도
				var month = today.getMonth() + 1;  // 월
				var date = today.getDate();  // 날짜
				
				if(year == "2025" && month == "3" && date <= "25"){
					var msg = "";
					msg = "작업 복구(3월 25일) 완료전까지는  \"정부 24\" 를 이용해서 제증명서 발급을 해주시면 감사하겠습니다.<br/> (기타 도움이 필요하시면  경찰대학 학적관리계 041-968-2353 으로 문의 바랍니다.)<br/><br/>";
				    csscody.alert('<p style="font-family:dotum,tahoma;font-weight:bold;font-size:13px; margin-top:10px;">'+msg+'</p>');
					return;	
				}
			}
				
		}
		
		//인터넷, 우편 선택 정보
		document.forms[0].sServiceType.value = service;
		document.forms[0].sLeftNum.value = mainnum;
		document.forms[0].sSubNum.value = subnum;
		document.forms[0].sTop.value = "SERVICE";
		
//		if("021159" == $("input[name=sGiwanNo]").val()){
			if(   ( service == "INTERNET"  &&  mainnum=="1" && subnum=="1"  )     
			   || ( service == "INTERNET"  &&  mainnum=="2" && subnum=="1"  )
			   || ( service == "FILE"  &&  mainnum=="1" && subnum=="M"  )
			   || ( service == "FILE"  &&  mainnum=="2" && subnum=="1"  )            
			    || ( service == "FILE"  &&  mainnum=="4" && subnum=="1"  )
			    || ( service == "INTERNET"  &&  mainnum=="4" && subnum=="1"  ) )
			{
				//한번만 클릭 진행
				if(CTF){
					return;
				}
				CTF = true;
			} 
//		}   
		
		if(service == "INTERNET"){
			if(mainnum == "5"){
				document.forms[0].action ="/index/info.do";
				document.forms[0].sServiceType.value = "INTERNET"; 
			}else if(mainnum == "1"){
	            document.forms[0].action ="/user/jminPut.do";
	            document.forms[0].sCommand.value="CERT";
			}else if(mainnum == "2"){
				document.forms[0].action ="/user/jminPut.do";
				document.forms[0].sCommand.value="BASKET";
			}else if(mainnum == "3"){
				document.forms[0].action ="/index/guide.do";
			}else if(mainnum == "4"){
				document.forms[0].action ="/user/jminPut.do";
				document.forms[0].sCommand.value="BOARDLIST";
			}else{
				document.forms[0].action ="/index/choice.do";
			}
		}else if(service == "TRANSLATION"){
			
			if(mainnum == "5"){
				document.forms[0].action ="/index/info.do";
				document.forms[0].sServiceType.value = "TRANSLATION"; 
			}else if(mainnum == "1"){
				document.forms[0].action ="/user/jminPut.do";
				document.forms[0].sCommand.value="BOARDLIST";
			}else if(mainnum == "2"){
				document.forms[0].action ="/user/jminPut.do";
				document.forms[0].sCommand.value="TRANSBASKETLIST";
//				document.forms[0].action ="/basket/transBasketList.do";
			}else if(mainnum == "3"){
				document.forms[0].action ="/user/jminPut.do";
				document.forms[0].sCommand.value="TRANSBAESONG";
//				document.forms[0].action ="/basket/transBaesongList.do";
//				document.forms[0].sSubNum="3";
//				document.forms[0].sLeftNum.value = "1";
			}else if(mainnum == "4"){
				document.forms[0].action ="/index/guide.do";
			}else if(mainnum == "6"){
				document.forms[0].action ="/user/jminPut.do";
				  document.forms[0].sCommand.value="CERT";
			}else if(mainnum == "7"){
				document.forms[0].action ="/index/info.do";
//				document.forms[0].sLeftNum.value = "7";
//				document.forms[0].sSubNum.value = "3";
			}else{
				document.forms[0].action ="/index/choice.do";
			}
			
		}else if(service == "FILE"){
			if(mainnum == "5"){
				document.forms[0].action ="/index/info.do";
			}else if(mainnum == "1"){
				document.forms[0].sFileType.value = subnum;
        		document.forms[0].sSubNum.value = "1";
        		document.forms[0].sCommand.value="CERT";
				document.forms[0].action ="/user/jminPut.do";
			}else if(mainnum == "2"){
				document.forms[0].action ="/user/jminPut.do";
				document.forms[0].sCommand.value="BASKET";
			}else if(mainnum == "3"){
				document.forms[0].action ="/index/guide.do";
			}else if(mainnum == "4"){
				document.forms[0].action ="/user/jminPut.do";
				document.forms[0].sCommand.value="BOARDLIST";
			}else{
				document.forms[0].action ="/index/choice.do";
			}
		}else if(service == "POST"){
			if(mainnum == "6"){
				document.forms[0].action ="/index/info.do";
			}else if(mainnum == "1"){
				document.forms[0].action ="/user/jminPut.do";
   	 			document.forms[0].sCommand.value="CERT";
   	 			document.forms[0].sLeftNum.value = "1";
			}else if(mainnum == "2"){
				document.forms[0].action ="/user/jminPut.do";
				document.forms[0].sCommand.value="BASKET";
			}else if(mainnum == "3"){
				document.forms[0].action ="/user/jminPut.do";
				document.forms[0].sCommand.value="POSTBAESONGLIST";
//				document.forms[0].sLeftNum.value = "3";
			}else if(mainnum == "4"){
				document.forms[0].action ="/index/guide.do";
			}else if(mainnum == "5"){
				document.forms[0].action ="/user/jminPut.do";
				document.forms[0].sCommand.value="BOARDLIST";
			}else{
				document.forms[0].action ="/index/choice.do";
			}
		}else if(service == "E" || service == "D" || service == "P" || service == "A"){
			if(mainnum == "6"){
				document.forms[0].action ="/index/info.do";
			}else if(mainnum == "1"){
				document.forms[0].action ="/user/jminPut.do";
			}else if(mainnum == "2"){
				document.forms[0].action ="/basket/postBasketList.do";
			}else if(mainnum == "3"){
				document.forms[0].action ="/post/postBaeSongList.do";
			}else if(mainnum == "4"){
				document.forms[0].action ="/index/guide.do";
			}else if(mainnum == "5"){
				document.forms[0].action ="/servlet/WMBULLETIN?COMMAND=POSTBOARDLIST";
			}else{
				document.forms[0].action ="/index/choice.do";
			}
		}
		document.forms[0].target = "_self";
		document.forms[0].submit();
	}
	
	//원본대조를 눌렀을때 
	function certificate(){
		if(document.getElementById('sSNSGiwanNo').value == "121101"){
			document.forms[0].sLeftNum.value = "5";
			document.forms[0].sSubNum.value = "3";
		}else{
			document.forms[0].sLeftNum.value = "1";
			document.forms[0].sSubNum.value = "1";
		}
		
		document.forms[0].sTop.value = "VERIFICATION";
		document.forms[0].action ="/verify/verification.do";
		document.forms[0].target = "_self";
		document.forms[0].submit();	
	}
	
	//1:1상담을 눌렀을때
	function counsel(service){
		
		if("INTERNET" == service) {
			document.forms[0].sLeftNum.value = "4";
			document.forms[0].sServiceType.value = "INTERNET";
		}else {
			document.forms[0].sLeftNum.value = "5";
			document.forms[0].sServiceType.value = "FILE";
		}
		document.forms[0].sSubNum.value = "1";
		document.forms[0].action ="/user/jminPut.do";
		document.forms[0].sCommand.value="BOARDLIST";
		document.forms[0].sTop.value = "COUNSEL";
		
		document.forms[0].target = "_self";
		document.forms[0].submit();	
	}
	
	//FAQ를 눌렀을때 
	function faq(service, subnum){
		//인터넷, 우편 선택 정보
		document.forms[0].sServiceType.value = service;
		var vServiceNum = "";
		if(service == "POST") vServiceNum = "100";
		else vServiceNum = "100";
		
		document.forms[0].sLeftNum.value = vServiceNum;
		document.forms[0].sSubNum.value = subnum;
		document.forms[0].sTop.value = "FAQ";
		
		document.forms[0].action ="/index/faq.do";
		document.forms[0].target = "_self";
		document.forms[0].submit();	

	}
	
	function goUpload(){
		document.forms[0].SERVICE_TYPE.value ="D";
		document.forms[0].action ="/servlet/WMMEMBER?COMMAND=UPLOADFOREIGNER";
		document.forms[0].target = "_self";
		document.forms[0].submit();
	}
	
	function goBasket(giwanno){
		document.forms[0].action ="/servlet/WMMEMBER?COMMAND=BAESONGJMINPUT&SERVICE_TYPE=D&GIWANNO="+giwanno;
		document.forms[0].target = "_self";
		document.forms[0].submit();
	}
	
	function goUploadFile(giwanno){
		document.forms[0].action ="/servlet/WMMEMBER?COMMAND=UPLOADFOREIGNER&SERVICE_TYPE=D&GIWANNO="+giwanno;
		document.forms[0].target = "_self";
		document.forms[0].submit();
	}
	
	//메인페이지
	function home(){
		document.forms[0].target = "_self";
		var service = document.forms[0].sServiceType.value;
		if(service == "E" || service == "D" || service == "P" || service == "A"){
			document.forms[0].action ="/index/choice.do";
			document.forms[0].submit();		
		}else{
//			if(document.forms[0].sLoginGbn.value == "1"){
//				document.forms[0].action ="/servlet/WMINDEX?COMMAND=SSOTYPECHOICE";
//				document.forms[0].submit();	
//			}else{
//				document.forms[0].action ="/index/choice.do";
//				document.forms[0].submit();		
//			}
			
			document.forms[0].action ="/index/choice.do";
			document.forms[0].submit();		
		}
	}
	
	function home_111108(){
		document.forms[0].target = "_self";
		document.forms[0].action ="https://kornft.org";
		document.forms[0].submit();		
	}
	
	//로그인페이지
	function login(){
		if("022919" == $("input[name=sGiwanNo]").val()){
			var msg = "";
			msg = "[안내]<br/><br/>10월 1일부로 인터넷 제증명 발급 서비스가<br/>종료 되었습니다. 원본확인은 가능합니다.<br/><br/>";
		    csscody.alert('<p style="font-family:dotum,tahoma;font-weight:bold;font-size:13px; margin-top:10px;">'+msg+'</p>');
			return;
		}
		document.forms[0].action ="/servlet/WMLOGIN?COMMAND=LOGINMETHOD";
		document.forms[0].target = "_self";
		document.forms[0].submit();	
	}
	//새로운로그인페이지
	function newlogin(){
		document.forms[0].action ="/login/newLogin.do";
		document.forms[0].target = "_self";
		document.forms[0].submit();
	}
	//새로운회원가입페이지
	function newjoin(){
		document.forms[0].action ="/join/newJoin.do";
		document.forms[0].target = "_self";
		document.forms[0].submit();	
	}
	//회원가입페이지
	function join(str){
		if(str=="exception"){
			document.forms[0].result.value="";	
		}
		document.forms[0].COMMAND.value = "JOINTERMS";
		document.forms[0].action ="/servlet/WMJOIN";
		document.forms[0].target = "_self";
		document.forms[0].submit();	
	}
	//회원정보수정
	function useredit(){
		document.forms[0].action ="/login/userPwConfirm.do";
		document.forms[0].target = "_self";
		document.forms[0].submit();	
	}
	//발급 내역
	function usagedetails(){
		document.forms[0].sLeftNum.value = "";
		document.forms[0].sSubNum.value = "";
		document.forms[0].sCommand.value="ISSUANCELIST";
		document.forms[0].sTop.value = "";
		document.forms[0].sServiceType.value = "ISSUANCELIST"; 
		document.forms[0].action ="/user/jminPut.do";
		document.forms[0].target = "_self";
		document.forms[0].submit();	
	}
	//비밀번호 찾기 페이지
	function usersearch(){
		document.forms[0].action ="/login/searchForm.do";
		document.forms[0].target = "_self";
		document.forms[0].submit();	
	}
	//로그아웃
	function logout(){
		document.forms[0].action ="/login/logout.do";
		document.forms[0].target = "_self";
		document.forms[0].submit();	
		if(document.forms[0].sLoginGbn.value == "1" && "021105" == $("input[name=sGiwanNo]").val()){
		}else if(document.forms[0].sLoginGbn.value == "1"){
			self.close();
		}
		
	}
	//로그아웃
	function logoutPost(){
		document.forms[0].action ="/login/logoutPost.do";
		document.forms[0].target = "_self";
		document.forms[0].submit();	
		if(document.forms[0].sLoginGbn.value == "1"){
			self.close();
		}
		
	}
	// 윈도우 세션 설명
	function wininfopop(){ 
		window.open('/wm1.0/jsp/function/etc/session-info.html','','width=700,height=920');    
	}
	// 테스트출력
	function testprint(str,giwanno){ 
		window.open('/servlet/WMETC?COMMAND=TESTPRINT&BROWSER='+str+'&GIWANNO='+giwanno,'','width=822,height=660, scrollbars=yes');    
	}
	//전자문서 보관함
	function attachbasket(){
		document.forms[0].action ="/servlet/WMBASKET?COMMAND=ATTACHINPUT";
		document.forms[0].target = "_self";
		document.forms[0].submit();	
	}
	//전자문서 나의 이용내역
	function attachmylist(){
		document.forms[0].action ="/servlet/WMBASKET?COMMAND=ATTACHMYLIST";
		document.forms[0].target = "_self";
		document.forms[0].submit();	
	}
	var stmnGAP1 = 125;
	var stmnGAP2 = 30;
	var stmnBASE = 100; //
	var stmnActivateSpeed = 1;
	var stmnScrollSpeed = 1;
	var stmnTimer;
  	var stmnStartPoint, stmnEndPoint, stmnRefreshTimer;
  	
	function RefreshStaticMenu() {

	  	var sTemp = document.getElementById('floater').style.top;
	  	var sLength = sTemp.length;
	  	var sNumTemp = sTemp.substring(0, sLength-2);
	  	
	  	var sScroll_1 = document.body.scrollTop;
	  	var sScroll_2 = document.documentElement.scrollTop;
	  	
	  	stmnStartPoint = parseInt(sNumTemp, 10);

	  	if(sScroll_1 > sScroll_2){
	  		stmnEndPoint = sScroll_1 + stmnGAP2;
	  	}else if(sScroll_1 < sScroll_2){
	  		stmnEndPoint = sScroll_2 + stmnGAP2;
	  	}else{
	  		stmnEndPoint = 0 + stmnGAP2;
	  	}
	  	
	  	
	  	if (stmnEndPoint < stmnGAP1){
		  	 stmnEndPoint = stmnGAP1 ;
	  	}
	  	stmnRefreshTimer = stmnActivateSpeed;

	  	if ( stmnStartPoint != stmnEndPoint ) {
		  	//alert(sNumTemp);
		  	
			stmnScrollAmount = Math.ceil( Math.abs( stmnEndPoint - stmnStartPoint ) / 15 );
			document.getElementById('floater').style.top = parseInt(sNumTemp, 10) + ( ( stmnEndPoint<stmnStartPoint ) ? -stmnScrollAmount : stmnScrollAmount ) + "px";
			stmnRefreshTimer = stmnScrollSpeed;
	  	}

	  	stmnTimer = setTimeout ("RefreshStaticMenu();", stmnRefreshTimer);
	}

	function InitializeStaticMenu() {
		//document.getElementById('floater').style.top = document.documentElement.scrollTop + stmnBASE + "px";
		document.getElementById('floater').style.top = document.documentElement.scrollTop + stmnBASE + "px";	
	  	RefreshStaticMenu();
	}

	//////////// Input박스 포커스///////////
	function overInputAll(f){
		f.className = "onInput";
	}
	function outInputAll(f){
		f.className = "offInput";
	}
	////////////Input박스 포커스///////////
	
	function language(str){
		document.forms[0].target="_self";
		document.forms[0].action="/servlet/WMINDEX?COMMAND=ACTIVEX&LA="+str;	
		document.forms[0].submit();
	}