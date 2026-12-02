(function(){

    var kica_notice_popupHtml = `
    <style>
	
		#kica_notice_gon_wrap,
		#kica_notice_gon_wrap * {
		    font-family: inherit !important;
		}
		
    #kica_notice_gon_wrap{
		align-self:anchor-center;
		width:100% !important;
		position:absolute !important;
		z-index:20150212 !important;
		height: 100%;
		top: 0;
		align-content: center;
	}

	#kica_notice_gon_dim{
		display:block !important;
		top: 0px !important;
		left: 0px !important;
		width: 100% !important;
		height: 100% !important;
		position: fixed !important;
		background: rgb(0, 0, 0) !important;
		z-index: 11112 !important;
		opacity: 0.5 !important;
	}

	#kica_notice_gon_box{
		width:500px !important;
		margin:0px auto !important;
		position: relative !important;
		z-index:20150212 !important;
		border-radius: 5px 5px 0 0 !important;
		background-color : white;
	}

	#kica_notice_gon_img{
		position: relative !important;
		width: 500px !important;
		border-radius: 5px 5px 0 0 !important;
	}

	.kica_notice_gon_btn_left{
		float: left;
		width: 50% !important;
		background-color: #adadad !important;
		border-radius: 0 0 0px 5px !important;
	}

	.kica_notice_gon_btn_left:hover { background-color: #858585 !important; }

	.kica_notice_gon_btn_right{
		float: right;
		width: 50% !important;
		border-radius: 0 0 5px 0px !important;
		background-color: #161616 !important;
	}

	.kica_notice_gon_btn_right:hover { background-color: #4a4a4b !important; }

	.kica_notice_gon_btn{
		height: 40px !important;
		margin: 0 auto !important;
		font-size: 15px !important;
		font-weight: 500 !important;
		color: #fff !important;
		line-height: 40px !important;
		text-align: center !important;
		cursor: pointer !important;
	}

	/* 화면 너비가 700px 이하일 때 */
	@media screen and (max-width: 600px) {
		#kica_notice_gon_box{
			width:90% !important;
		}

		#kica_notice_gon_img{
			width: 100% !important;
		}
	}
    </style>

    <div id="kica_notice_gon_wrap" style="display:none;">
        <div id="kica_notice_gon_dim"></div>
        <div id="kica_notice_gon_box">
            <img id="kica_notice_gon_img"
                 src="https://unc.doculink.co.kr/resources/images/gongji/gongji_20260923.png" />
            <button name="notice_img"
                    class="kica_notice_gon_btn kica_notice_gon_btn_left"
                    type="button"
                    onclick="img_popClose2()">오늘 하루 보지 않기</button>
            <button class="kica_notice_gon_btn kica_notice_gon_btn_right"
                    type="button"
                    onclick="img_popClose()">닫기</button>
        </div>
    </div>
    `;

    document.addEventListener("DOMContentLoaded", function(){
        var container = document.createElement("div");
        container.innerHTML = kica_notice_popupHtml;
        document.body.prepend(container);
        kica_noteice_initNoticePopup();
    });

    var coockieChk = false;

    function kica_noteice_initNoticePopup(){

    	var NOTICE_START_DATE = new Date(2026, 8, 23, 9, 0, 0);
    	var NOTICE_END_DATE   = new Date(2026, 8, 27, 23, 59, 59);

    	var now = new Date();
    	console.log(now.getTime());
    	console.log(NOTICE_START_DATE.getTime());
    	console.log(NOTICE_END_DATE.getTime());
    	// getTime()을 사용해 밀리초 숫자로 명확하게 대소 비교
    	if (now.getTime() < NOTICE_START_DATE.getTime() || now.getTime() > NOTICE_END_DATE.getTime()) {
    	    return;
    	}

        var cookie = document.cookie;
        if(cookie){
            var cookie_array = cookie.split("; ");
            for(var i=0;i<cookie_array.length;i++){
                var c = cookie_array[i].split("=");
                if(c[0] === "notice_img"){
                    coockieChk = (c[1] === "Y");
                }
            }
        }

		if(coockieChk){
		    document.getElementById("kica_notice_gon_wrap")
		        .style.setProperty("display", "none", "important");
		} else {
		    document.getElementById("kica_notice_gon_wrap")
		        .style.setProperty("display", "block", "important");
		}

    }

    window.img_popClose2 = function(){
        setCookie("notice_img","Y");
        document.getElementById("kica_notice_gon_wrap").style.display = "none";
    };

    window.img_popClose = function(){
        document.getElementById("kica_notice_gon_wrap").style.display = "none";
    };

    function setCookie(name,value){
        var todayDate = new Date();
        todayDate.setDate(todayDate.getDate()+1);
        document.cookie =
            name + "=" + escape(value) +
            "; path=/; expires=" + todayDate.toGMTString() + ";";
    }

})();
