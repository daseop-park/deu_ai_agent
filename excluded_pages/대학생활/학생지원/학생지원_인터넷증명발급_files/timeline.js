//전역변수.
var RemainTime;

function showCountdown(ExpireTime,temp,sessionLocale){
	//지역변수.
	var min, sec, mod;
	var CountText;
	var temp;
	
	var msg;
			
	RemainTime = ExpireTime - 1;

	CountText = "";
	    
    // 남은시간이 1초보다 클때만 보이게 하자.
    if (RemainTime >= 0){
 
    	// 남은분
        min = Math.floor(RemainTime / 60);  // 8분 59초에서 59초 절삭.
        mod = RemainTime % 60;  // 나머지 59
 
        // 남은초
        sec = mod % 60; // 59초
        if (sec < 10) {	// 10초보다 미만일때 0 붙여줌
        	sec = "0"+sec;
        }
 
        // 보여줄 글자를 셋팅
        CountText = (min > 0) ? CountText + min + ":" : (CountText.length > 0) ? CountText + min + ":" : CountText;
        if (CountText < 1) {	// 0분일때 0:붙여줌
        	CountText = "0:"+CountText;
        }
        CountText = CountText + sec;
    }
 
    // 목표시간에 도달하게 되면...
    if (( sec <= 0 && CountText == "0:00" ) || ( CountText == "" )){
    	CountText = "0:00";
    	if(sessionLocale == 'en'){
    		msg = "You have been automatically logged out to protect your privacy.\n\nPlease login again.";
    	}else if(sessionLocale == 'zh_CN'){
    		msg = "它已被自动注销隐私。请重新登录。";
    	}else if(sessionLocale == 'ja_JP'){
    		msg = "個人情報保護のため、自動ログアウトされました。\n\n再度ログインしてください。";
    	}else{
    		msg = "개인정보보호를 위해 자동로그아웃 되었습니다.\n\n다시 로그인 해 주십시오.";
    	}
    	alert(msg);
		logout();
		
    }

	
    // 화면에 값 뿌려주기...
    window.document.getElementById('Countdown').value = CountText ;
	
	if (CountText == "2:00"){
		
		if(sessionLocale == 'en'){
    		msg = "You will be logged out automatically after 2 minutes.\nDo you want to extend?";
    	}else if(sessionLocale == 'zh_CN'){
    		msg = "两分钟后，您会自动注销。你确定要延长？";
    	}else if(sessionLocale == 'ja_JP'){
    		msg = "2分後に自動的にログアウトになります。\n延長しますか？";
    	}else{
    		msg = "2분뒤에 자동로그아웃이 됩니다. \n연장하시겠습니까?";
    	}
		
		var chk	= confirm(msg);
		if(chk){
			showCountdown('600','delay',sessionLocale);
		}	
		
    }

    // 1초마다 남은시간을 보여주자.
    if (CountText != "0:00"){
    	if (temp != "delay"){
    		setTimeout(function(){ showCountdown(RemainTime,'',sessionLocale) }, 1000);
    	}
    }

}


