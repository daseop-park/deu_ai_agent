
$(document).ready(function(){
	
/*	currentMenu();*/
	currentMenu2();
	currentMenu3();
	
	$(".mNav li").mouseover(function(){
		
		var idx = $(this).index();
		motionMenu(idx);
	});
	
	$(".mNav li").keyup(function(){
		
		var idx = $(this).index();
		motionMenu(idx);
	});
	
	$(".mNav2 li").mouseover(function(){
		
		var idx = $(this).index();
		motionMenu2(idx);
	});
	
	$(".mNav2 li").keyup(function(){
		
		var idx = $(this).index();
		motionMenu2(idx);
	});
	
	$(".mNav3 li").mouseover(function(){
		
		var idx = $(this).index();
		motionMenu3(idx);
	});
	
	$(".mNav3 li").keyup(function(){
		
		var idx = $(this).index();
		motionMenu3(idx);
	});

});

/*function motionMenu(idx){
	
	$(".mNav li").each(function(){
			
		var curIdx = $(this).index();
		if(curIdx == idx){

			$(this).stop()
				   .animate({width:619},10,"")
				   .children()
				   .addClass("current");
				   
		}else{
			
			$(this).stop()
				   .animate({width:90},10,"")
				   .children()
				   .removeClass("current");
		}
	});
	
	currentMenu();
}

function currentMenu(){
	
	$(".mNav li a").each(function(){
		
		if($(this).hasClass("current")){
			
			$(this).stop()
			       .animate({left:-90},200,"");
			
		}else{
			
			$(this).stop()
			       .animate({left:0},200,"");
		}
	});
}*/

function motionMenu2(idx){
	
	$(".mNav2 li").each(function(){
			
		var curIdx = $(this).index();
		if(curIdx == idx){

			$(this).stop()
				   .animate({width:641},10,"")
				   .children()
				   .addClass("current");
				   
		}else{
			
			$(this).stop()
				   .animate({width:110},10,"")
				   .children()
				   .removeClass("current");
		}
	});
	
	currentMenu2();
}

function currentMenu2(){
	
	$(".mNav2 li a").each(function(){
		
		if($(this).hasClass("current")){
			
			$(this).stop()
			       .animate({left:-110},200,"");
			
		}else{
			
			$(this).stop()
			       .animate({left:0},200,"");
		}
	});
}

function motionMenu3(idx){
	
	$(".mNav3 li").each(function(){
			
		var curIdx = $(this).index();
		if(curIdx == idx){

			$(this).stop()
				   .animate({width:691},10,"")
				   .children()
				   .addClass("current");
				   
		}else{
			
			$(this).stop()
				   .animate({width:140},10,"")
				   .children()
				   .removeClass("current");
		}
	});
	
	currentMenu3();
}

function currentMenu3(){
	
	$(".mNav3 li a").each(function(){
		
		if($(this).hasClass("current")){
			
			$(this).stop()
			       .animate({left:-140},200,"");
			
		}else{
			
			$(this).stop()
			       .animate({left:0},200,"");
		}
	});
}
