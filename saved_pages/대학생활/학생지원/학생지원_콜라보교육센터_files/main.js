	$(document).ready(function(){
		var swipers = new Swiper('.nt_textbox', {
			navigation: {
			  nextEl: ".nt_button .next_btn",
			  prevEl: ".nt_button .prev_btn",
			},
			slidesPerView: 3,
			spaceBetween: 50,
			breakpoints: {
			  200: {
				slidesPerView: 1,
				spaceBetween: 20,
			  },
			  640: {
				slidesPerView: 1,
				spaceBetween: 20,
			  },
			  1024: {
				slidesPerView: 2,
				spaceBetween: 30,
			  },
			  1200: {
				slidesPerView: 2,
				spaceBetween: 50,
			  },
			  1400: {
				slidesPerView: 3,
				spaceBetween: 50,
			  },
			},
		});
	
		new Swiper('.logoslide_box', {
			navigation: {
			  nextEl: ".slide_button .next_btn",
			  prevEl: ".slide_button .prev_btn",
			},
			loop:true,
			slidesPerView: 5,
			spaceBetween: 15,
			breakpoints: {
			  200: {
				slidesPerView: 1,
				spaceBetween: 0,
			  },
			  640: {
				slidesPerView: 2,
				spaceBetween: 5,
			  },
			  1200: {
				slidesPerView: 4,
				spaceBetween: 15,
			  },
			  1400: {
				slidesPerView: 5,
				spaceBetween: 15,
			  },
			},
		});

		if($(document).width() < 1200) 
			$('#wrapper').addClass('mode-mobile-size');
		else
			$('#wrapper').addClass('mode-pc-size');
		
		$(window).resize( function() {
			$('#wrapper').removeClass();
			
			if($(document).width() < 1200) 
				$('#wrapper').addClass('mode-mobile-size');
			else
				$('#wrapper').addClass('mode-pc-size');
		});
	});
	$(function(){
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
			$('#header').css('height','120px');
		});
		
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

		/*$('#mGnb li.has-sub > a').on('click', function(){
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
		});*/

	})