
$(document).ready(function(){
  reportx.initialize();
});

(function($) {
	reportx = {
		id:"reportx_",
		prefix:"dzreportx:",
			
		/*
		 * 아이프레임삽입 가상
		 */
		initialize:function(){
//			var ver			= navigator.appVersion.toLowerCase();
//			var isEdge		= ver.match("edge");
//			var isChrome	= typeof chrome != "undefined";
//
//			if(isEdge) browser = "edge";
//			else if(isChrome) browser = "chrome";
//			else browser = "default";
			
			
			var ver			= navigator.appVersion.toLowerCase();
			var agent = navigator.userAgent.toLowerCase(); // Browser 비교
			var isEdge = agent.match("edg"); //Edge
			var isIE = agent.match("trident"); //IE
			var isFF = agent.match("firefox"); //FireFox
			var isChrome = agent.match("chrome"); // Chrome
			var isSafari = agent.match("applewebKit/") && !isChrome; // Safari
			var isOpera = agent.match("opr"); // Opera
			var isWhale = agent.match("whale"); // Naver Whale
			
			if(isEdge) browser = "edge";
			else if(isWhale) browser = "whale";
			else if(isOpera) browser = "opera";
			else if(isIE) browser = "ie";
			else if(isFF) browser = "ff";
			else if(isChrome) browser = "chrome";
			else if(isSafari) browser = "safari";
			else browser = "default";

			if (browser == "chrome"){
				if(ver.substring(ver.indexOf("chrome/")+7,ver.indexOf("chrome/")+9) > 57){
					reportx.prefix = "http://127.0.0.1:65432/SSO?PARAM=" + reportx.prefix;
				}else{	
					reportx.prefix = "http://127.0.0.1:65432/SSO?PARAM=" + reportx.prefix;
				}
			}else if (browser == "ff" || browser == "edge" || browser == "whale" || browser=="opera"){
				reportx.prefix = "http://127.0.0.1:65432/SSO?PARAM=" + reportx.prefix;
			}else{
				reportx.prefix = "https://127.0.0.1:65433/SSO?PARAM=" + reportx.prefix;
			}
			
			$("<iframe />").attr("id", reportx.id).css({display:"none"}).appendTo($("body"));
		},
		
		/*
		 * 테스트 페이지 고정 값
		 */
		testPrint:function(koryn){
			var winHeight = document.body.clientHeight;	// 현재창의 높이
			var winWidth = document.body.clientWidth;	// 현재창의 너비
			var winY = window.screenTop;				// 현재창의 y좌표
			var winX = window.screenLeft;				// 현재창의 x좌표

			var popX = Math.round(winX + (winWidth - 750)/2);
			var popY = Math.round(winY + (winHeight - 600)/2);
			
			if(navigator.userAgent.match("Firefox/")) {
				popX = Math.round((screen.width - 750)/2);
				popY = Math.round((screen.height - 600)/2);
			}
			//reportx.showReport("XUh+mUpmB32m8MotTABEt0fK+Z7OuM+Ta3NHbuqMysXIx8eJ5S7pREoj+kKXAtvgqgWahduOFXum60YE/OJggETijh3TIyO92s36vG5D6mVtdLs0BB6PohIFMFnaTjRMQwgDibm2V3ETWbnjMqyBBaP/fDhUJ4uI1YVL8LnjyNr1JKUCifwwkp3hiXDuPkq7hIhFQyWHVqYRb9130yq6YKQz8ZNqFd2vKfYqGrThT1QAX2MAdLCawFOvsGv1IMaAuUMPhEgD6sUI/oEf+Uji7jzjlEE/GFMg/vi9hJUWkKYnN1HXQut+Yn1vv13Mo8GNydxGoEDhSzUwY5k+/vaiTBBUxPBPdccYfgSjN4vSdikSdXTueQE/IgFLiuwjtbtFV9InlzUEAhwkjfRG2XU3fgP+vzXGZwipGw+IWIYMaop1Mz5Nt148W8jqL7vg71dfLL6Y9aibCPaIqKLycQV97Lb9rKw0wNpX4C0vrwwrH/iJhoI32Inas3bzKuqQSVKoDVrWqX2w/AK8/KDftmrnWrLO524+383QKfcIsugXtNOa3EfbL6C4iF/Axkuq3S+qF8ule1gKLdad91uZVavHeQcOzbghT06VTS0uYpoq1TfPocobO/uHrSQ/X0AZ8xGvjjJkllQrLBu5QZTsyDzEN6OpMiHJdMXAOD9irfb2OiMpMMSHIReVLdJyV8n2ciAT");

			if (koryn == "ko_KR")	koryn = "Y";
			else if(koryn == "")	koryn = "Y";
			else if(koryn == "ko")	koryn = "Y";
			else					koryn = "N";
	
			var x = {
					"sTop" : popY,
					"sLeft": popX,
					"sKorYn": koryn,
					"sCommand" : "testPreView"
					}
					
			$.post("/verify/testPreview.do", x, function(d){
					reportx.showReport(d.res);
				});

		},
		
		/*
		 * 증명서 미리보기 호출
		 */
		showReport:function(reportxvalue){
			
			var x = $("#"+reportx.id);
			if(x.length==0) $("body").append($("<iframe />").attr("id", reportx.id));
			
			$("#"+reportx.id).attr("src",reportx.prefix+reportxvalue);
		},
		
		/*
		 * 보관함 증명서 호출
		 */
		direct:function(type,jobne,minno,tpid,mincnt,remincnt,koryn,printgb,printable,rectype){
			reportx.preview(type,jobne,minno,tpid,mincnt,remincnt,koryn,"2",printable,rectype);
		},
		
		/*
		 * 보관함 증명서 호출
		 */
		select:function(type,jobne,minno,tpid,mincnt,remincnt,koryn,printgb,printable,rectype){
			reportx.preview(type,jobne,minno,tpid,mincnt,remincnt,koryn,"1",printable,rectype);
		},
		
		/*
		 * 보관함 증명서 호출
		 */
		preview:function(type,jobne,minno,tpid,mincnt,remincnt,koryn,printgb,printable,rectype,receiver,use){
			
			var winHeight = document.body.clientHeight;	// 현재창의 높이
			var winWidth = document.body.clientWidth;	// 현재창의 너비
			var winY = window.screenTop;				// 현재창의 y좌표
			var winX = window.screenLeft;				// 현재창의 x좌표

			var popX = Math.round(winX + (winWidth - 750)/2);
			var popY = Math.round(winY + (winHeight - 600)/2);
			
			if(navigator.userAgent.match("Firefox/")) {
				popX = Math.round((screen.width - 750)/2);
				popY = Math.round((screen.height - 600)/2);
			}
			
			if (koryn == "ko_KR" || koryn == ""|| koryn == "null" || koryn == "Y")		koryn = "Y";
			else					koryn = "N";

			var x = {
					"sTop" : popY,
					"sLeft": popX,
					"sType" : type,
					"sJobName" : jobne,
					"sMinNo" : minno,
					"sCnt" : mincnt,
					"sReceiCnt" : remincnt,
					"sKorYN" : koryn,
					"sGiwanNo":reportx.getGiwanNo(),
					"sTpid": tpid,
					"sPrintGB" : printgb,
					"sRecType" : rectype,
					"sPrintable": printable,
					"sReceiver": receiver,
					"sUse": use
			}
			
			if(printable == "N"){
				$.post("/verify/previewEnc.do", x, function(d){
//					console.log(d);
					reportx.showReport(d.res);
				});
			}
			else{
				$.post("/basket/previewEnc.do", x, function(d){
//					console.log(d);
					reportx.showReport(d.res);
				});
			}
		},
		
		/*
		 * 첨부 증명서 미리보기 호출
		 */
		attachpreview:function(type,jobne,minno,tpid,mincnt,remincnt,koryn,printgb,printable,rectype,receiver,use){
			var winHeight = document.body.clientHeight;	// 현재창의 높이
			var winWidth = document.body.clientWidth;	// 현재창의 너비
			var winY = window.screenTop;				// 현재창의 y좌표
			var winX = window.screenLeft;				// 현재창의 x좌표

			var popX = Math.round(winX + (winWidth - 750)/2);
			var popY = Math.round(winY + (winHeight - 600)/2);
			
			if(navigator.userAgent.match("Firefox/")) {
				popX = Math.round((screen.width - 750)/2);
				popY = Math.round((screen.height - 600)/2);
			}
			
			if (koryn == "ko_KR" || koryn == ""|| koryn == "null" || koryn == "Y")		koryn = "Y";
			else					koryn = "N";
				
			var x = {
					"TOP" : popY,
					"LEFT": popX,
					"TYPE" : type,
					"JOBNE" : jobne,
					"MINNO" : minno,
					"CNT" : mincnt,
					"RECEICNT" : remincnt,
					"KORYN" : koryn,
					"GIWANNO":reportx.getGiwanNo(),
					"TPID": tpid,
					"PRINTGB" : printgb,
					"RECTYPE" : rectype,
					"PRINTABLE": printable,
					"RECEIVER": receiver,
					"USE": use
			}
			
			console.log(x);
			
			$.post("/attachPay/attachPreviewEnc.do", x, function(d){
//				console.log(d);
				reportx.showReport(d.res);
			});
		},
		
		/*
		 * pino 증명서 미리보기 호출
		 */
		pinopreview:function(type,jobne,minno,tpid,mincnt,remincnt,koryn,printgb,printable,rectype,receiver,use){
			
			var winHeight = document.body.clientHeight;	// 현재창의 높이
			var winWidth = document.body.clientWidth;	// 현재창의 너비
			var winY = window.screenTop;				// 현재창의 y좌표
			var winX = window.screenLeft;				// 현재창의 x좌표

			var popX = Math.round(winX + (winWidth - 750)/2);
			var popY = Math.round(winY + (winHeight - 600)/2);
			
			if(navigator.userAgent.match("Firefox/")) {
				popX = Math.round((screen.width - 750)/2);
				popY = Math.round((screen.height - 600)/2);
			}
			
			if (koryn == "ko_KR" || koryn == ""|| koryn == "null" || koryn == "Y")		koryn = "Y";
			else					koryn = "N";

			var x = {
					"sTop" : popY,
					"sLeft": popX,
					"sType" : type,
					"sJobName" : jobne,
					"sMinNo" : minno,
					"sCnt" : mincnt,
					"sReceiCnt" : remincnt,
					"sKorYn" : koryn,
					"sGiwanNo":reportx.getGiwanNo(),
					"sTpid": tpid,
					"sCommand":"PREVIEWENC",
					"sPrintGB" : printgb,
					"sRecType" : rectype,
					"sPrintable": printable,
					"sReceiver": receiver,
					"sUse": use
			}
			
			$.post("/pinoBasket/pinoPreviewEnc.do", x, function(d){
				console.log(d);
				reportx.showReport(d.res);
			});
		},
		
		getGiwanNo : function() {
			var sGiwanNo = $("input[name=sGiwanNo]").val();
			
			if(sGiwanNo == "" || sGiwanNo == null){
				sGiwanNo = $("input[name=GIWANNO]").val();
			}
			return sGiwanNo;
		}
		
		
		
	}
	
})(jQuery)



