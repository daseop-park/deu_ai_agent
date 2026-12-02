$(document).ready(function(){
	//부설연구기관
	$('.item-thumb-list .btn-more').click(function(){
		$(this).next().toggle();
		$(this).attr('title', function(_, current) {
			return current === '내용 펼쳐서 보기' ? '내용 접기' : '내용 펼쳐서 보기';
		});
	});

	//campus map
	$(".campus-list-con .nav-link").on("click", function() {
		$(".campus-list").attr("aria-selected", "false");
		$(".campus-list").removeClass("active");

		$(".campus-info .tab-panel").removeClass('active'); 
		$($(this).attr("href")).addClass('active');

		var nm = $(this).attr("href").split("#campus-list");

		nm = ("0" + nm[1]).slice(-2);
		$("span[class*='pin']").hide();
		$(".pin" + nm).show();

		// 클릭 이벤트
		var h = $(".campus-map").offset().top;

		if(is_mobile) h -= $('#hd').height();

		$("html, body").animate({ scrollTop:h  }, "smooth");

		//mobile
		$('.campus-wrap').addClass('on');
		if(is_mobile){
			//$(window).scrollTop(0);
		}
		$('.btn-campus-close').click(function(){
			$('.campus-wrap').removeClass('on');
		});
	});
});
