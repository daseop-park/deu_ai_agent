$(document).ready(function(){
	let main_today_swiper;
	// aside
	if($(window).width() > 720){
		var floatPosition = parseInt($("#aside").css('top'));
		$(window).scroll(function() {
			var scrollTop = $(window).scrollTop();
			var newPosition = scrollTop + floatPosition + "px";

			$("#aside").stop().animate({
				"top" : newPosition
			}, 500);

		}).scroll();
	}
	
	$(document).on("click", "#aside .aside-subject",function(e){
		$('#aside').toggleClass('on');
	});
	
	document.querySelectorAll('.scrolling-wrapper').forEach(startScrolling);
	
	// main - 공지사항 방향키 추가 acessivility
	const $tabs = $('.main-board-notice .tab-wrap [role="tab"]');
	const $panels = $('.main-board-notice .tab-con-wrap [role="tabpanel"]');

	function activateTab($newTab) {
		 console.log('isActive');

		const targetId = $newTab.attr('aria-controls');

		// 모든 탭 초기화
		$tabs.removeClass('on')
			.attr('aria-selected', 'false')
			.attr('tabindex', '-1');

		$newTab.addClass('on')
			.attr('aria-selected', 'true')
			.attr('tabindex', '0')
			.focus();

		// 패널 표시 전환
		$panels.each(function() {
			const $panel = $(this);
			const panelId = $panel.attr('aria-labelledby');
			$panel.toggle('tab_'+panelId === targetId);
		});
	}

	// 초기 설정
	/*$tabs.each(function() {
		const $tab = $(this);
		const isActive = $tab.hasClass('on');
		$tab.attr('tabindex', isActive ? '0' : '-1');
	
		if (isActive) activateTab($tab);
	});*/

	// 키보드 방향키 이벤트
	$tabs.on('keydown', function(e) {
		const key = e.which || e.keyCode;
		const idx = $tabs.index(this);
		let newIdx = idx;

		if (key === 37) { // ← 왼쪽
			newIdx = (idx - 1 + $tabs.length) % $tabs.length;
		} else if (key === 39) { // → 오른쪽
			newIdx = (idx + 1) % $tabs.length;
		} else {
			return;
		}

		e.preventDefault();
		activateTab($tabs.eq(newIdx));
	});
	
	window.getCookie = function(name) {
		var nameOfCookie = name + "=";
		var x = 0;
		while (x <= document.cookie.length) {
			var y = (x + nameOfCookie.length);
			if (document.cookie.substring(x, y) == nameOfCookie) {
				if ((endOfCookie = document.cookie.indexOf(";", y)) == -1)
					endOfCookie = document.cookie.length;
				return unescape(document.cookie.substring(y, endOfCookie));
			}
			x = document.cookie.indexOf(" ", x) + 1;
			if (x == 0) break;
		}
		return "";
	};
	
	// expiredays 후의 클릭한 시간까지 쿠키 설정
	window.setCookie24 = function(name, value, expiredays) {
		var todayDate = new Date();
		todayDate.setDate(todayDate.getDate() + expiredays);
		document.cookie = name + "=" + escape(value) + "; path=/; expires=" + todayDate.toGMTString() + ";";
	};
	
	// 00:00 시 기준 쿠키 설정하기 // expiredays 의 새벽 00:00:00 까지 쿠키 설정 
	window.setCookie00 = function(name, value, expiredays) {
		var todayDate = new Date(); todayDate = new Date(parseInt(todayDate.getTime() / 86400000) * 86400000 + 54000000);
		if (todayDate > new Date()) {
			expiredays = expiredays - 1;
		}
		todayDate.setDate(todayDate.getDate() + expiredays);
		document.cookie = name + "=" + escape(value) + "; path=/; expires=" + todayDate.toGMTString() + ";";
	};
	
	$(document).on("click", ".btn-top-close",function(e){
		setCookie00('popup11', "done", 1);
		//$(this).closest('.top-banner-wrap').hide();
		$('.top-banner-wrap').removeClass('on')
	});
	
	// 팝업창에 주어진 이름을 변수로 던져 저장된 쿠키가 있는지 확인 
	var popup1 = getCookie('popup11');
	// 변수가 없을경우 팝업 출력 
	if (!popup1) {
		$('.top-banner-wrap').addClass('on');
	} else {
		$('.top-banner-wrap').removeClass('on');
	}
});

/* 텍스트 무한으로 흘러가는 js */
 function startScrolling(wrapper) {
      const textWrapper = wrapper.querySelector('.scrolling-text');
      const direction = wrapper.classList.contains('vertical') ? 'vertical' : 'horizontal';
      const wrapperSize = direction === 'horizontal' ? wrapper.offsetWidth : wrapper.offsetHeight;

      // 텍스트 복제하여 무한 스크롤 구현
      textWrapper.innerHTML += textWrapper.innerHTML;

      let position = 0;
      const speed = 1; // 스크롤 속도

      function animate() {
        position -= speed;

        if (direction === 'horizontal') {
          const textWidth = textWrapper.offsetWidth / 2;
          if (Math.abs(position) >= textWidth) position = 0;
          textWrapper.style.transform = `translateX(${position}px)`;
        } else if (direction === 'vertical') {
          const textHeight = textWrapper.offsetHeight / 2;
          if (Math.abs(position) >= textHeight) position = 0;
          textWrapper.style.transform = `translateY(${position}px)`;
        }

        requestAnimationFrame(animate);
      }

      // 텍스트 복제가 완료된 후 애니메이션 시작
      setTimeout(animate, 0);
    }