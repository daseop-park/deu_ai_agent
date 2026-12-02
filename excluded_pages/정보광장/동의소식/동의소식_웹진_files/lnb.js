// JavaScript Document

const mcheck = 992;

jQuery(document).ready(function ($) {
    $(function () {
        /* Top menu */
        $("#top-menu .navbar-nav > li").mouseover(function () {
            $(".header-bg").addClass("over");
        });
        $("#top-menu .navbar-nav > li").mouseout(function () {
            $(".header-bg").removeClass("over");
        });
        $("#top-menu .navbar-nav > li.m6").mouseover(function () {
            $(".header-bg").removeClass("over");
        });
        $(".navbar-fostrap").click(function () {
            $("#top-menu").toggleClass("visible");
        });

        $(".navbar-close").click(function () {
            $("#top-menu").removeClass("visible");
            $("#mask").removeClass("cover-bg");
            navInit();
        });

        /* Visual */
        $(".pause-btn").click(function () {
            $("#main-visual-item").carousel("pause");
            $(".pause-btn").hide();
            $(".play-btn").show();
        });
        $(".play-btn").click(function () {
            $("#main-visual-item").carousel("cycle");
            $(".play-btn").hide();
            $(".pause-btn").show();
        });

        $(".webzin-list > dt > button").click(function () {
            $(this)
              .parent()
              .next()
              .slideToggle(75);
        });
    });

    function navInit() {
        if (window.innerWidth < mcheck) {
            $("#top-menu li").removeClass("active");
            $("#top-menu").removeClass("visible");

            $("#top-menu .navbar-nav li .depth2").removeAttr("style");
        }
    }

    $(".main-container").click(function (e) {
        navInit();
    });

    $(".sub-container").click(function () {
        navInit();
    });

    $("#top-menu .navbar-nav > li:has(ul)").on("click", function (evt) {

        if (window.innerWidth < mcheck) {

            let isLevel1 = $(this).parent().attr('class') == 'navbar-nav' ? true : false;
            if (isLevel1) {
                $('#top-menu li').removeClass();
                $(this).addClass('active').siblings().removeClass();
            } else {
                $(this).addClass('active').closest('.depth2-inner').siblings().find('li').removeClass();
            }

            $(this).addClass('active');

        }
    });


    // snb
    $(".snb-title a").on("click", function () {
        if (window.innerWidth < mcheck) {
            $(this).toggleClass('on');
            $(".snb-list").slideToggle(75);
        }
    });
});
