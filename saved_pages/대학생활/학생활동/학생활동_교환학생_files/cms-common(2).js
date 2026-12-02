jQuery(function(){
	// 서브비주얼 이미지 대입 function	 210701
	let theme = document.querySelector(':root');
	let styles = getComputedStyle(theme);
	for(var i = 1; i < 9; i++){
		theme.style.setProperty("--bg" + i, "url('/_res/deu/" + CMS.siteId + "/img/sub_skin" + i + ".jpg')");
	}
});                                                                                             