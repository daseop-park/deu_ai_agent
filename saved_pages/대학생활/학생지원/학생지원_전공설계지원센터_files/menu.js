$(function(){
	//PC 상단 메뉴
	/*$(".gnb").each(function(){
		$("> li", this).on("mouseenter focusin",function(){
			$(this).addClass("hv");
			//$('.pc_fix_Bg').addClass("on");
			$(this).has('ul').parents('#header').find(".pc_fix_Bg").addClass('on');
		}).on("mouseleave focusout",function(){
			$(this).removeClass("hv");
			$('.pc_fix_Bg').removeClass("on");
		});
	});*/
	
	$('#gnb').on("mouseenter", function(){
		$('#gnb .gnb-2box').show();
		var el_h = $('#gnb').height();
		$('#header').css('height',el_h + 'px');
		$('#gnb .gnb-2box').css('visibility', 'visible');
    });

    $('.mode-pc-size #header').on("mouseleave", function(){
		$('#gnb .gnb-2box').css('visibility', 'hidden');
		$('#gnb .gnb-2box').hide();
		$('#header').css('height','100px');
    });
	
	//메뉴 좌측에서 우측으로 이동
	$(".btnMenu").click(function(){
		$(".fix_bg").show();
		$("#mGnb").addClass('on');
		$("#wrapper").addClass("wra_box");
		$("#mGnb .btnMenuClose").show();
		$("#mGnb .btnMenuClose, .fix_bg").click(function(){
			$("#mGnb").removeClass("on");
			$("#wrapper").removeClass("wra_box");
			$(".fix_bg").hide();
			$("#mGnb .btnMenuClose").hide();
			return false;
		});
		return false;
	});

	//모바일메뉴
	$('#mGnb li.has-sub > a').on('click', function(){
		//$(this).removeAttr('href');
		var element = $(this).parent('li');
		if (element.hasClass('open')) {
			element.removeClass('open');
			element.find('li').removeClass('open');
			element.children('ul').slideUp('fast');
		}
		else {
			element.addClass('open');
			element.children('ul').slideDown('fast');
			element.siblings('li').children('ul').slideUp('fast');
			element.siblings('li').removeClass('open');
			element.siblings('li').find('li').removeClass('open');
			element.siblings('li').children('ul').slideUp('fast');
		}
		return false;
	});


})