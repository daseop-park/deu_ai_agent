jQuery(function(){
	
	//상단비주얼 슬라이드
	var $mVsSlide = $('.mVisualWrap');
	var $slidContrb1 = $mVsSlide.find('.control');
	var swiper1 = new Swiper('.visualSlide', {
		//effect: 'fade',
		nextButton: '.nextSlide',
		prevButton: '.prevSlide',
		autoplay: 5000,
		speed: 1000,
		autoplayDisableOnInteraction: false,
		loop: true,
		pagination: '.mPage',
		paginationClickable: true,
	});
	$slidContrb1.find( '.startSlide' ).on( 'click', function () {
		swiper1.startAutoplay ();
		$(this).hide().prev().show().focus();
	});
	$slidContrb1.find( '.stopSlide' ).on( 'click', function () {
		swiper1.stopAutoplay ();
		$(this).hide().next().show().focus();
	});
	$( '.visualSlide li' ).focusin( function () {
		swiper1.stopAutoplay ();
		$slidContrb1.find( '.stopSlide' ).hide().next().show();
	});
	
	
	//공지사항
	var swiper2 = new Swiper('.mConSlide1', {
		nextButton: '.nextSlide1',
		prevButton: '.prevSlide1',
		slidesPerView: 3,
		spaceBetween: 0,
		breakpoints: {
			1200: {
				slidesPerView: 2,
				spaceBetween: 20
			},
		},
	});

	//학과겔러리
	var $mGeSlide = $('.mCon2');
	var $slidContrb2 = $mGeSlide.find('.control');
	var swiper3 = new Swiper('.mConSlide2', {
		nextButton: '.nextSlide2',
		prevButton: '.prevSlide2',
		slidesPerView: 4,
		spaceBetween: 32,
		breakpoints: {
			1200: {
				slidesPerView: 3,
				spaceBetween: 20
			},
			640: {
				slidesPerView: 2,
				spaceBetween: 10
			},
		},
	});
	$slidContrb2.find( '.startSlide2' ).on( 'click', function () {
		swiper3.startAutoplay ();
		$(this).hide().prev().show().focus();
	});
	$slidContrb2.find( '.stopSlide2' ).on( 'click', function () {
		swiper3.stopAutoplay ();
		$(this).hide().next().show().focus();
	});
	$( '.mConSlide2 li' ).focusin( function () {
		swiper3.stopAutoplay ();
		$slidContrb2.find( '.stopSlide2' ).hide().next().show();
	});
	
	//sns 탭
	$(".mCon5_2 .mTabM").each(function(){
		$("li a", this).click(function() {
			$(".mCon5_2 .mTabM li").removeClass("on");
			$(this).parent().addClass("on"); 
			
			 if($(this).attr('target') == '_blank'){
				// todo 240508 eun 새창이동 링크 추가시 hide되는 문제 제거
			 }else{
				$(".snsTabCon").hide(); 
				var activeTab = $(this).attr("href");
				$(activeTab).show(); 
				return false;				
			}
		});
	});
	
	//학사일정
	var swiper4 = new Swiper('.mConSlide3', {
		slidesPerView: 5,
		spaceBetween: 26,
		scrollbar: '.swiper-scrollbar',
		scrollbarHide: false,
		grabCursor: true,
		breakpoints: {
			1200: {
				slidesPerView: 3,
				spaceBetween: 26,
				scrollbarHide: true,
			},
			640: {
				slidesPerView: 2,
				spaceBetween: 26,
				
			},
		},
	});
	
	//sns슬라이드
	var swiper5 = new Swiper('.mConSlide4', {
		nextButton: '.nextSlide3',
		prevButton: '.prevSlide3',
		slidesPerView: 3,
		slidesPerColumn: 2,
		spaceBetween: 17,
		observer: true,
		observeParents: true,
		breakpoints: {
			640: {
				slidesPerView: 2,
				slidesPerColumn: 1,
				spaceBetween: 15
			},
		},
		
	});

});


                                                                                             