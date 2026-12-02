$(document).ready(function () {
	faqListToggle01(); //slideDown FAQ(아코디언 형식 아님)
	function faqListToggle01() {
		$(".bn-list-faq01 .b-title-box").find("a").click(function () {
			if ($(this).parents("li").find(".b-ans-box").is(":hidden")) {
				$(this).parents("li").find(".b-ans-box").slideDown(100);
				$(this).parents(".b-quest-box").addClass("faq-close");
			} else if ($(this).parents("li").find(".b-ans-box").is(":visible")) {
				$(this).parents("li").find(".b-ans-box").slideUp(100);
				$(this).parents(".b-quest-box").removeClass("faq-close");
			}
		});

	}

	faqListToggle02(); //show, hide FAQ(아코디언 형식)
	function faqListToggle02() {
		$(".bn-list-faq02 .b-title-box").find("a").click(function () {
			if ($(this).parents(".b-quest-box").next(".b-ans-box").is(":hidden")) {
				$(".bn-list-faq02").find(".b-ans-box").hide();
				$(this).parents(".b-quest-box").next(".b-ans-box").show();
				$(".b-quest-box").removeClass("active");
				$(this).parents(".b-quest-box").addClass("active");
			} else if ($(this).parents(".b-quest-box").next(".b-ans-box").is(":visible")) {
				$(this).parents(".b-quest-box").next(".b-ans-box").hide();
				$(this).parents(".b-quest-box").removeClass("active");
			}

		});
	}
});