// 마우스 클릭
$(function () {
	$('.smenu_btn').click(function () {
		if ($(this).next().css('display') != 'block') {
			$('.smenu_box').hide();
			$(this).next().css('display', 'block');
			$('.smenu_btn').removeClass('selected');
			$(this).addClass('selected');
		} else {
			$(this).next().css('display', 'none');
			$(this).removeClass('selected');
		}
	});	

});