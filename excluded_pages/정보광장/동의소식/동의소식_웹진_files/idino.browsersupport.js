//***********************************************************************
// 1. getBrowserinfo 함수
// 2. getBrowserinfo 실행, 리다이렉트(/browsersupport.html)
//***********************************************************************

// 1. getBrowserinfo 함수
var getBrowserinfo = function () {
	var userBrs = navigator.userAgent;
	var userBrs2 = true;
	if (userBrs.indexOf('Swing') != -1) {
		userBrs = 'Swing';
	} else if (userBrs.indexOf('MSIE') != -1 || userBrs.indexOf('Trident') != -1) {
		if (userBrs.indexOf('Mozilla/5.0') != -1) { // HTML5 를 지원하는 브라우저
			if (userBrs.indexOf('rv:11.0') != -1) {
				userBrs = 'Internet Explorer 11';
			} else if (userBrs.indexOf('MSIE 10.0') != -1) {
				userBrs = 'Internet Explorer 10';
			} else if (userBrs.indexOf('MSIE 9.0') != -1) {
				userBrs = 'Internet Explorer 9';
			}
		} else {
			if (userBrs.indexOf('MSIE 8.0') != -1) {
				userBrs = 'Internet Explorer 8';
				userBrs2 = false;
			} else if (userBrs.indexOf('MSIE 7.0') != -1) {
				if (userBrs.indexOf("Trident/7.0") != -1 || (userBrs.indexOf("NT 10.0;") != -1 && userBrs.indexOf("Trident/8.0") != -1)) {
					userBrs = 'Internet Explorer 11 (호환성보기)';
					alert('호환성보기 설정 해제를 권장합니다.');
				} else if (userBrs.indexOf('Trident/6.0') != -1) {
					userBrs = 'Internet Explorer 10 (호환성보기)';
					alert('호환성보기 설정 해제를 권장합니다.');
				} else if (userBrs.indexOf('Trident/5.0') != -1) {
					userBrs = 'Internet Explorer 9 (호환성보기)';
					alert('호환성보기 설정 해제를 권장합니다.');
				} else {
					userBrs = "Internet Explorer 7";
					userBrs2 = false;
				}
			} else if (userBrs.indexOf('MSIE 6.0') != -1) {
				userBrs = 'Internet Explorer 6';
			} else if (userBrs.indexOf("MSIE 5.5") != -1) {
				userBrs = "Internet Explorer 5.5";
			} else if (userBrs.indexOf("MSIE 5.2") != -1) {
				userBrs = "Internet Explorer 5.2";
			} else if (userBrs.indexOf("MSIE 5.1") != -1) {
				userBrs = "Internet Explorer 5.1";
			} else if (userBrs.indexOf("MSIE 5.0") != -1) {
				userBrs = "Internet Explorer 5";
			}
		}
	} else if (userBrs.indexOf('Edge') != -1) {
		userBrs = 'Edge';
	} else if (userBrs.indexOf('Chrome') != -1) {
		userBrs = 'Chrome';
	} else if (userBrs.indexOf('Firefox') != -1) {
		userBrs = 'Firefox';
	} else if (userBrs.indexOf('Safari') != -1) {
		userBrs = 'Safari';
	} else if (userBrs.indexOf('Opera') != -1) {
		userBrs = 'Opera';
	}
	return userBrs2;
}

// 2. getBrowserinfo 실행, 리다이렉트(/browsersupport.html)
if (getBrowserinfo() == false) {
	document.location.href = '/browsersupport.html';
}
