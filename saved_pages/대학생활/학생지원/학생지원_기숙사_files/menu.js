const g_depth1 = [
	{route: '10', name: '생활관소개'},
	{route: '20', name: '시설안내'},
	{route: '30', name: '입사/퇴사안내'},
	{route: '40', name: '생활안내'},
	{route: '50', name: '효민자치회'},
	{route: '60', name: '커뮤니티'},
	{route: '70', name: '마이페이지'},
	{route: '80', name: '관리자'},
	{route: '90', name: '회원광장'}
];

const g_depth2 = {
	// 10 기숙사 소개
	10: [
		{route: '10', name: '설립목적'},
		{route: '20', name: '생활관연혁'},
		{route: '30', name: '조직도'},
		{route: '40', name: '연락처'},
		{route: '50', name: '오시는길'}
	],
	// 20 시설안내
	20: [
		{route: '10', name: '층별안내도'},
		{route: '20', name: '관생실 내부'},
		{route: '30', name: '편의시설'}
	],
	// 30 입사/퇴사안내
	30: [
		{route: '10', name: '입사안내'},
		{route: '20', name: '퇴사안내'},
		{route: '30', name: '입사신청'},
		{route: '40', name: '납부/재관증명서'},
		{route: '50', name: '합격자 이용안내'},
		{route: '60', name: '오류시 대처방법'}
	],
	// 40 생활안내
	40: [
		{route: '10', name: '관생수칙'},
		{route: '20', name: '상벌규정'},
		{route: '30', name: '생활안내'},
		{route: '40', name: '외박신청안내'},
		{route: '50', name: '기타안내'},
		{route: '60', name: '행사일정'}

	],
	// 50 자치회/교육
	50: [
		{route: '10', name: '자치회 소개'},
		{route: '20', name: '자치회 게시판'},
		{route: '30', name: '자치회 일정'}
		
	],
	// 60 알림/문의
	60: [
		{route: '10', name: '공지사항'},
		{route: '20', name: 'FAQ'},
		{route: '30', name: 'Q&A'},
		{route: '40', name: '시설고장신고'},
		{route: '50', name: '주간식단표'},
		{route: '60', name: '서식자료실'}
		// {route: '70', name: '분실물확인'},
		// {route: '80', name: '카드뉴스'}

	],
	// 70 마이페이지
	70: [
		{route: '10', name: '입사정보'},
		{route: '20', name: '외박신청'},
		{route: '30', name: '상벌점확인'},
		{route: '40', name: '회원정보변경'}
	],
	// 80 관리자
	80: [
		{route: '10', name: '팝업게시판'},
		{route: '20', name: '수정요청게시판'}
	],
	// 90 회원광장
	90: [
		{route: '10', name: '개인정보처리방침'},
		{route: '20', name: '홈페이지이용약관'},
		{route: '30', name: '이메일무단수집거부'},
		{route: '40', name: '합격자조회'},
		{route: '50', name: '입사생 로그인'},
		{route: '60', name: '누적 상벌점조회'}
	]
};


const quickMenu = [
	{route: '3010', img: '/resources/images/micon_bg01.png', name: '입사안내'},
	{route: '7020', img: '/resources/images/micon_bg02.png', name: '외박신청'},
	{route: '4010', img: '/resources/images/micon_bg03.png', name: '관생수칙'},
	{route: '4020', img: '/resources/images/micon_bg04.png', name: '상벌규정'},
	{route: '6040', img: '/resources/images/micon_bg05.png', name: '시설고장신고'},
	{route: '6060', img: '/resources/images/micon_bg06.png', name: '서식자료실'}
];

function quickServiceMenu() {
	const qservice_area = document.querySelector('.qservice_area');
	const area_title = document.createElement('h1');
	area_title.className = 'area_title';
	area_title.innerText = '주요 서비스';
	qservice_area.appendChild(area_title);

	const m_qs_ul = document.createElement('div');
	m_qs_ul.className = 'm_qs_ul';

	const icon_ul = document.createElement('ul');
	icon_ul.className = 'icon_ul';
	for (i = 0; i < quickMenu.length; i++) {
		const li = document.createElement('li');
		const a = document.createElement('a');
		a.href = `/${quickMenu[i].route.substring(0, 2)}/${quickMenu[i].route}.do`;

		const ico_btn = document.createElement('div');
		ico_btn.className = 'ico_btn';

		const img = document.createElement('img');
		img.src = quickMenu[i].img;
		img.alt = quickMenu[i].name;
		ico_btn.appendChild(img);
		a.appendChild(ico_btn);

		const span = document.createElement('span');
		span.innerText = quickMenu[i].name;
		a.appendChild(span);

		li.appendChild(a);
		icon_ul.appendChild(li);
	}
	m_qs_ul.appendChild(icon_ul);
	qservice_area.appendChild(m_qs_ul);
}

function navi() {
	mainNavi();
	subNavi();
	copyrightArea();
}

function mainNavi() {
	const navi_con = document.querySelector('#navi_con');
	const m_menu = document.createElement('div');
	m_menu.className = 'm_menu';
	const ul = document.createElement('ul');

	for (i = 0; i < 6; i++) {
		// 세부 메뉴 - li / a tag
		const li = document.createElement('li');
		li.className = 'mm_li';
		const a = document.createElement('a');
		a.href = `/${g_depth1[i].route}/${g_depth1[i].route}10.do`;
		a.innerText = g_depth1[i].name;
		a.className = 'mm_s';
		li.appendChild(a);
		ul.appendChild(li);
	}
	m_menu.appendChild(ul);
	navi_con.appendChild(m_menu);
}

function subNavi() {
	const navi_con = document.querySelector('#navi_con');
	const s_menu = document.createElement('div');
	s_menu.className = 's_menu';

	const sm_area = document.createElement('div');
	sm_area.className = 'sm_area';

	const sm_ul = document.createElement('ul');
	sm_ul.className = 'sm_ul';

	for (j = 0; j < 6; j++) {
		const d1 = g_depth1[j];

		const s_group = document.createElement('li');
		s_group.className = 's_group';

		const h3 = document.createElement('h3');
		h3.className = 'blind';
		h3.innerText = g_depth1[j].name;
		s_group.appendChild(h3);

		const ul = document.createElement('ul');
		ul.classList.add('left_line', 'right_line');
		for (i = 0; i < g_depth2[d1.route].length; i++) {
			const li = document.createElement('li');
			const a = document.createElement('a');
			a.className = 'sm_s';
			a.innerText = g_depth2[d1.route][i].name;
			a.href = `/${d1.route}/${d1.route}${g_depth2[d1.route][i].route}.do`;

			li.appendChild(a);
			ul.appendChild(li);
		}

		s_group.appendChild(ul);

		sm_ul.appendChild(s_group);

		sm_area.appendChild(sm_ul);
	}

	const imgDiv = document.createElement('div');
	imgDiv.classList.add('sm_img_fx', 'right_line');

	const smenu_img = document.createElement('img');
	smenu_img.src = '';
	smenu_img.alt = '';

	imgDiv.appendChild(smenu_img);
	sm_area.appendChild(imgDiv);
	s_menu.appendChild(sm_area);

	const s_menu_bg = document.createElement('div');
	s_menu_bg.className = 's_menu_bg';
	s_menu.appendChild(s_menu_bg);

	navi_con.appendChild(s_menu);
}

function copyrightArea() {
	const copyright_area = document.querySelector('.copyright_area');
	const copyright_box = document.createElement('div');
	copyright_box.className = 'copyright_box';

	const btn_box = document.createElement('div');
	btn_box.className = 'btn_box';

	const bot_button = document.createElement('ul');
	bot_button.className = 'bot_button';

	for (i = 0; i < g_depth2[90].length; i++) {
		const li = document.createElement('li');
		const a = document.createElement('a');
		a.href = `/90/90${g_depth2[90][i].route}.do`;
		a.className = 'b_btn';
		a.innerText = g_depth2[90][i].name;
		li.appendChild(a);
		bot_button.appendChild(li);
	}

	btn_box.appendChild(bot_button);
	copyright_box.appendChild(btn_box);

	const copyright = document.createElement('div');
	copyright.className = 'copyright';

	const copyright1 = document.createElement('span');
	copyright1.innerText = 'COPYRIGHTⓒ Dong-eui University. Hyomin Residence Hall. ';
	const copyright2 = document.createElement('span');
	copyright2.innerText = ' All Rights Reserved ';

	copyright.append(copyright1, copyright2);

	const a = document.createElement('a');
	a.href = 'https://www.luccasoft.co.kr/';
	a.target = '_blank';
	a.innerText = 'product by LUCCASOFT';

	copyright.appendChild(a);
	copyright_box.appendChild(copyright);
	copyright_area.appendChild(copyright_box);
}

function fullDepth(depth1, depth2, depth3 = null) {
	const d1 = g_depth1[depth1 - 1];
	const d2 = g_depth2[d1.route][depth2 - 1];

	subHead();
	depth('1', null, d1.name, g_depth1);
	depth('2', d1.route, d2.name, g_depth2[d1.route]);
	if (depth3 != null) {
		depth('3', d1.route, g_depth3[d1.route + d2.route][depth3 - 1].name, g_depth3[d1.route + d2.route]);
	}
}

function subHead() {
	const sub_head = document.querySelector('.sub_head');

	const root_box = document.createElement('div');
	root_box.className = 'root_box';

	const root_menu = document.createElement('ul');
	root_menu.className = 'root_menu';

	const home_li = document.createElement('li');
	home_li.className = 'home_li';

	const menu_home = document.createElement('a');
	menu_home.className = 'menu_home';
	menu_home.href = '/00/0000.do';

	const span = document.createElement('span');
	span.className = 'blind';
	span.innerText = '홈으로';

	menu_home.appendChild(span);
	home_li.appendChild(menu_home);
	root_menu.appendChild(home_li);
	root_box.appendChild(root_menu);
	sub_head.appendChild(root_box);
}

// depth 메뉴 생성 function
function depth(depthNum, route, depthText, sub_menu) {
	const rootMenu = document.querySelector('.root_menu');
	// depth 메뉴
	const depth = document.createElement('li');
	depth.className = 'menu_li';

	// a tag start
	const a = document.createElement('a');
	a.href = '#';
	a.className = 'smenu_btn';
	// 구분선
	const a_span_l_line = document.createElement('span');
	a_span_l_line.className = 'l_line';
	// 텍스트
	a.innerText = depthText;
	// 역삼각형 버튼
	const a_span_root_arrow = document.createElement('span');
	a_span_root_arrow.className = 'root_arrow';
	// a tag에 span 추가
	a.appendChild(a_span_l_line);
	a.appendChild(a_span_root_arrow);
	depth.appendChild(a);
	// a tag end

	const div_smenu = document.createElement('div');
	div_smenu.className = 'smenu_box';
	const div_depth_01 = document.createElement('div');
	div_depth_01.className = 'depth01';

	// 세부 메뉴 - ul tag
	const ul = document.createElement('ul');
	if (depthNum == '1') {
		for (i = 0; i < 6; i++) {
			// 세부 메뉴 - li / a tag
			const li = document.createElement('ul');
			li.className = 'depth_li';
			const a = document.createElement('a');
			a.href = `/${sub_menu[i].route}/${sub_menu[i].route}10.do`;
			a.innerText = sub_menu[i].name;
			li.appendChild(a);
			ul.appendChild(li);
		}
	} else {
		for (i = 0; i < sub_menu.length; i++) {
			// 세부 메뉴 - li / a tag
			const li = document.createElement('ul');
			li.className = 'depth_li';
			const a = document.createElement('a');
			a.href = `/${route}/${route}${sub_menu[i].route}.do`;
			a.innerText = sub_menu[i].name;
			li.appendChild(a);
			ul.appendChild(li);
		}
	}
	div_depth_01.appendChild(ul);
	div_smenu.appendChild(div_depth_01);
	depth.appendChild(div_smenu);
	rootMenu.appendChild(depth);
}

function subTitle(depth1, depth2, depth3 = null) {
	const d1 = g_depth1[depth1 - 1];
	const d2 = g_depth2[d1.route][depth2 - 1];
	let subTitleText = ' ';
	if (depth3 != null) {
		subTitleText = g_depth3[d1.route + d2.route][depth3 - 1].name;
	} else {
		subTitleText = d2.name;
	}

	const subTitle = document.querySelector('.sub_title');
	subTitle.innerHTML = subTitleText;
}

/* Mobile Menu */
function navOpen() {
	var navPanel = $('.navPanel');
	if (navPanel.hasClass('open')) {
		navPanel.removeClass('open');
	} else {
		navPanel.addClass('open');
	}
}
function navClose() {
	var navPanel = $('.navPanel');
	if (navPanel.hasClass('open')) {
		navPanel.removeClass('open');
	} else {
		navPanel.removeClass('open');
	}
}
$(function () {
	$('.navMobile .menuList ul.depth01_lists li.active').addClass('open').children('ul').show();
	$('.navMobile .menuList ul.depth01_lists li.hasSub > a').on('click', function () {
		$(this).removeAttr('href');
		var element = $(this).parent('li');
		if (element.hasClass('open')) {
			element.removeClass('open');
			element.find('li').removeClass('open');
			element.find('ul').slideUp(200);
		} else {
			element.addClass('open');
			element.children('ul').slideDown(200);
			element.siblings('li').children('ul').slideUp(200);
			element.siblings('li').removeClass('open');
			element.siblings('li').find('li').removeClass('open');
			element.siblings('li').find('ul').slideUp(200);
		}
	});
});
