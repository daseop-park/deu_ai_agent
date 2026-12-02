// PC OR Mobile 
let is_mobile = false;
$(document).ready(function(){
	if($(document).width() < 1025)
		is_mobile = true;
	// resize 처리
	$(window).resize(function(){
		if($(document).width() < 1025)
			is_mobile = true;
		else 
			is_mobile = false;
	});

	$(document).on("click", "a[href='#nohref']",function(e){
		e.preventDefault();
	});

	$('.js-tab .tab-item').click(function(){
		$(this).parent().find('.tab-item').removeClass('on');
		$(this).parent().find('.tab-item').attr('aria-selected',false);
		$(this).parent().parent().find('.tab-con').hide();

		$(this).addClass('on');
		$(this).attr('aria-selected', true);
		$(this).parent().parent().find('.tab-con').eq($(this).index()).fadeIn();
	});

	//top button view
	var jbOffset = $("header").offset();
	$( window ).scroll( function() {
		if ( $( document ).scrollTop() > jbOffset.top )
			$('.js-btn-top').fadeIn();
		else
			$('.js-btn-top').hide();
	});

	// top button
	$(document).on('click', '.js-btn-top', function () {
		$('html, body').animate({
			scrollTop: 0
		}, 400);

		return false;
	});

	$(document).on('mouseenter focusin', '.gnb-1item', function () {
		if(!is_mobile){
			$('.gnb-1item').removeClass('on');

			$(this).addClass('on');
			$('#hd').addClass('on');

			$(document).on('mouseleave', '.gnb-2wrap', function () {
				$('.gnb-1item').removeClass('on');
				$('#hd').removeClass('on');
			});

			$(document).on('focusin', '.language-wrap, .logo a', function () {
				$('.gnb-1item').removeClass('on');
				$('#hd').removeClass('on');
			});	
		}
	});	

	// Mobile 1Depth click
	$(document).on('click', '.gnb-1item', function (e) {
		if(is_mobile && $(this).attr('target') != '_blank'){
			e.preventDefault();
			$('.gnb-1item').removeClass('on');
			$(this).addClass('on');
		}
	});

	// Mobile 2Depth Click
	$(document).on('click', '.gnb2-bg', function () {
		$(this).next().slideToggle('fast');
		$(this).toggleClass('on');
	});

	$(document).on('click', '#hd .btn-menu', function () {
		$('#hd').toggleClass('menu-open');

		if($('#hd').hasClass('menu-open'))
			$('.gnb-1li').first().find('.gnb-1item').addClass('on');
		else
			$('.gnb-1item').removeClass('on');
	});

	$(document).on('click', '#hd .btn-search', function () {
		$('#hd .search-wrap').slideDown('fast');
		$('.js-close').click(function(){
			$('#hd .search-wrap').hide();
		});
		$('#hd .btn-global').on('focus',function(){
			$('#hd .search-wrap').hide();
		});
	});

	$('.sub-1item').click(function(){
		if($(this).hasClass('on')){
			$('.sub-2ul').hide();	
			$('.sub-1item').removeClass('on');
			$(this).attr('title',$(this).data('idx')+' depth 메뉴 펼치기');
		}else{
			$('.sub-2ul').hide();	
			$('.sub-1item').removeClass('on');

			$(this).addClass('on');
			$(this).next().show();		
				
			$(this).attr('title',$(this).data('idx')+' depth 메뉴 접기');
		}
	});

	// sub visual
	sub_visual_set();

	// sub nav - sns button
	$('.sns-share-wrap .btn-share').click(function(){
		$(this).toggleClass('on');
	});

	//scroll 되지않도록 
	/*document.querySelector('.no-scroll-area').addEventListener('mouseenter', function() {
	  document.body.classList.add('no-scroll');
	});

	document.querySelector('.no-scroll-area').addEventListener('mouseleave', function() {
	  document.body.classList.remove('no-scroll');
	});*/

	$('#aside .item').click(function(){
		$('#aside .aside-info-wrap').hide();	
		$(this).next().show();	

		$('#aside .js-aside-close').click(function(){
			$(this).parent().hide();
		});
	});

	//popup - 부속기관
	$('.js-comm-popup-show').click(function(){
		$(this).next().show();
		$('body').addClass('no-scroll');

		$('.js-btn-close').click(function(){
			$(this).closest('.js-comm-popup-bg').hide();
			$('body').removeClass('no-scroll');
		});
	});

	const top_banner_swiper = new Swiper(".top-banner-swiper", {
		a11y: {
			prevSlideMessage: '이전 슬라이드',
			nextSlideMessage: '다음 슬라이드',
			paginationBulletMessage: '총 {{slidesLength}}장의 슬라이드 중 {{index}}번 슬라이드 입니다.',
		},
		slidesPerView: 3,
		spaceBetween: 20,
		speed:500,
		navigation: {
			nextEl: ".top-banner-swiper .swiper-next",
			prevEl: ".top-banner-swiper .swiper-prev",
		},
		pagination: {
			el: ".top-banner-swiper .swiper-page",
			clickable: true,
		},
		autoplay: {
			delay: 2500,
			disableOnInteraction: false,
		},
		breakpoints: {
			320: {
				slidesPerView: 1,
			},
			1024: {
				slidesPerView: 3,
				spaceBetween: 20,
			},
		},
		//loop:true
	});

	const main_visual_swiper = new Swiper(".main-visual-swiper", {
		a11y: {
			prevSlideMessage: '이전 슬라이드',
			nextSlideMessage: '다음 슬라이드',
			paginationBulletMessage: '총 {{slidesLength}}장의 슬라이드 중 {{index}}번 슬라이드 입니다.',
		},
		speed:1000,
		navigation: {
			nextEl: ".main-visual-swiper .swiper-next",
			prevEl: ".main-visual-swiper .swiper-prev",
		},
		pagination: {
			el: ".main-visual-swiper .swiper-page",
			clickable: true,
		},
		simulateTouch: false,
		autoplay: {
			delay: 5000,
			disableOnInteraction: false,
		},
		loop:true,
		/*on: {
			slideChangeTransitionStart: function () {
			  	let currentSlide = this.slides[this.activeIndex];
			  	let delay = currentSlide.getAttribute('data-delay') || 2500; 
			  	this.params.autoplay.delay = delay;
			  	this.autoplay.start();
			},
		},*/
	});
	
	const main_thumb_swiper = new Swiper(".thumb-slide .swiper", {
		spaceBetween: 10,
		slidesPerView: 2,
		freeMode: true,
		watchSlidesProgress: true,
		pagination: {
			el: ".thumb-slide .swiper-page",
			clickable: true,
		},
		a11y: {
			prevSlideMessage: '이전 슬라이드',
			nextSlideMessage: '다음 슬라이드',
		},
	});

	const main_today_swiper = new Swiper(".today-org .swiper", {
		autoplay: {
			delay: 3000,
			disableOnInteraction: false,
		},
		speed:1000,
		spaceBetween: 10,
		navigation: {
			nextEl: ".today-org .swiper-next",
			prevEl: ".today-org .swiper-prev",
		},
		pagination: {
			el: ".today-org .swiper-page",
			clickable: true,
		},
		thumbs: {
			swiper: main_thumb_swiper,
		},
		a11y: {
			prevSlideMessage: '이전 슬라이드',
			nextSlideMessage: '다음 슬라이드',
			paginationBulletMessage: '총 {{slidesLength}}장의 슬라이드 중 {{index}}번 슬라이드 입니다.',
		},
	});
	
	const main_sch_swiper = new Swiper(".sch-wrap .swiper", {
    	slidesPerView: 1,
      	grid: {
        	rows: 5,
      	},
		navigation: {
            nextEl: ".sch-wrap .swiper-next",
            prevEl: ".sch-wrap .swiper-prev",
      	},
      	a11y: {
			prevSlideMessage: '이전 슬라이드',
			nextSlideMessage: '다음 슬라이드',
		},
    });
	const swiperWrapper = document.querySelector('.sch-wrap .swiper-wrapper');
	if(swiperWrapper !== null){
		// 현재 슬라이드 인덱스를 추적해서 비교할 준비
		let lastFocusedSlideIndex = -1;
		
		swiperWrapper.addEventListener('focusin', (e) => {
		const slideEl = e.target.closest('.swiper-slide');
		if (!slideEl) return;

		const slides = Array.from(swiperWrapper.querySelectorAll('.swiper-slide'));
		const currentIndex = slides.indexOf(slideEl);

		if (lastFocusedSlideIndex === -1) {
			// 최초 포커스 진입
			lastFocusedSlideIndex = currentIndex;
			return;
		}

		// 다음 슬라이드로의 자연스러운 탭 이동이라면 허용
		const isForward = currentIndex > lastFocusedSlideIndex;
		const isBackward = currentIndex < lastFocusedSlideIndex;

		// Swiper가 자동으로 슬라이드를 넘기는 걸 막는다
		main_sch_swiper.allowSlideNext = false;
		main_sch_swiper.allowSlidePrev = false;

		// 단, 실제로 5번째 → 6번째 슬라이드로 이동이라면 허용
		if (
			main_sch_swiper.activeIndex === 0 &&
			currentIndex === 5 &&
			isForward
		) {
			main_sch_swiper.allowSlideNext = true;
		}

		// 필요시 이전 슬라이드 이동 허용 조건도 추가 가능
		lastFocusedSlideIndex = currentIndex;

		setTimeout(() => {
			main_sch_swiper.allowSlideNext = true;
			main_sch_swiper.allowSlidePrev = true;
		}, 30);
	})
	}
	
	
	const main_news_swiper = new Swiper(".main-news-rss", {
		navigation: {
            nextEl: ".main-news-rss .swiper-next",
            prevEl: ".main-news-rss .swiper-prev",
      	},
		speed:1000,
      	a11y: {
			prevSlideMessage: '이전 슬라이드',
			nextSlideMessage: '다음 슬라이드',
		},
		autoplay: {
            delay: 3000,
            disableOnInteraction: false,
			stopOnLastSlide: true
        },
    });
	
	// focus accessibility
	document.querySelectorAll('.swiper').forEach((swiperEl) => {
		let wasPlayingBeforeFocus = true;

		swiperEl.addEventListener('focusin', (e) => {
			if (e.target.closest('.swiper-slide')){
				let playBtn = null;

				// 1. 구조: swier > swiper-control > js-swiper-play
				playBtn = swiperEl.querySelector('.js-swiper-play');

				// 2. 구조: swier (형제) + swiper-control > js-swiper-play
				if (!playBtn) {
					const siblingControl = swiperEl.nextElementSibling;
					if (
						siblingControl?.classList.contains('swiper-control') &&
						siblingControl.querySelector('.js-swiper-play')
					) {
						playBtn = siblingControl.querySelector('.js-swiper-play');
					}
				}

				// 상태 확인 후 트리거
				const labelEl = playBtn?.querySelector('.sound-only');
				const stateText = labelEl?.textContent.trim() || '';

				if (stateText.includes('일시정지')) {
					$(playBtn).trigger('click');
				}
				//$(swiperEl.querySelector('.js-swiper-play')).trigger('click');
			}
		});
	});

	// 재생, 멈춤 공통
	$('.js-swiper-play').click(function(){
		var $obj = eval($(this).data('name'));
		if($(this).find('i').hasClass('xi-pause')){
			$obj.autoplay.stop();

			$(this).find('.sound-only').text('슬라이드 재생');
			$(this).find('i').removeClass();
			$(this).find('i').addClass('xi-play');
			$(this).find('.swiper-wrapper').attr('aria-live', 'polite');
		}else{
			$obj.autoplay.start();
			$(this).find('.sound-only').text('슬라이드 일시정지');
			$(this).find('i').removeClass();
			$(this).find('i').addClass('xi-pause');
			$(this).find('.swiper-wrapper').attr('aria-live', 'off');
		}
	});
});
// iframe 크기 자동으로 맞추기
function resizeIframe(iframe) {
	try {
		iframe.style.height = iframe.contentWindow.document.body.scrollHeight + "px";
	} catch (e) {
		console.error("Cross-origin restriction: Unable to access iframe content.");
	}
}

function sub_visual_set(){
	var sub_num;
	$('.sub-2li').each(function(idx){
		if($(this).find('a').hasClass('active')){
			sub_num = idx;

			return false;
		}
	});
	$('.sub-v').addClass('s0'+ sub_num);

	var cur_path = window.location.pathname;
	$(".hd-nav").find("a").each(function(){
		if($(this).attr('href') == cur_path) {
			$(this).closest('.gnb1-li').find('a').addClass('on');
		}
	});
}