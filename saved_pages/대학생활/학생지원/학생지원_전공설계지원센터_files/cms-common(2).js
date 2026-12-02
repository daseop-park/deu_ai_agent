$(document).ready(function(){
	$('.js-tab .tab-item').click(function(){
		$(this).parent().find('.tab-item').removeClass('on');
		$(this).parent().find('.tab-item').attr('aria-selected',false);
		$(this).parent().parent().find('.tab-con').hide();
		
		$(this).addClass('on');
		$(this).attr('aria-selected', true);
		$(this).parent().parent().find('.tab-con').eq($(this).index()).fadeIn();
	});
	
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
});