$(document).ready(function () {

	getBbsList();

	getFoodList();

	getPopupList();

	getKMCPopupList();

	// checkCookie();

});

// 공지사항 6개
function getBbsList() {
	var parameters = "&bbs_locgbn=" + global_locgbn + "&notice_bbs_id=notice&notice_endNum=4";

	KH_getAjax(g_path + "/bbs/indexBbsNoticeList.do", parameters, resultGetBbsList);
}

function resultGetBbsList(data) {
	$('#board_notice_1').empty();

	var sebu_gubun = '';

	var context = '';
	var content ='';
	var context2 ='';

	if (data.root[0].notice.length == 0) {
		context += '<li>※등록된 공지사항이 없습니다.</li>'
	} else {
		$.each(data.root[0].notice, function (index, key) {
			sebu_gubun = key.sebu_gubun;

			if (key.sebu_gubun == 'common') {
				//공통게시물
				context2 = '<span class="mcate cate01 mr10">공통</span>'; //기존 클래스 mr05
			} else if (key.sebu_gubun == 'hyomin') {
				//효민생활관
				context2 = '<span class="mcate cate02 mr10">효민</span>';
			} else if (key.sebu_gubun == 'happy') {
				//행복기숙사
				context2 = '<span class="mcate cate03 mr10">행복</span>';
			} else {
				context2 = '';
			}
			
			if(index ==0){}
			var gibon_parameters = '&seq=' + key.seq + '&bbs_locgbn=' + global_locgbn + '&bbs_id=' + key.bbsid;
			if (key.file_view_flag1 == 'Y' || key.file_view_flag2 == 'Y' || key.file_view_flag3 == 'Y' || key.file_view_flag4 == 'Y') {
					if (key.file_view_flag1 == 'Y' && typeof key.file_name1 != 'undefined') {
						var file = key.file_name1;
						if (file.toUpperCase().indexOf('.GIF') > 0 || file.toUpperCase().indexOf('.JPG') > 0 || file.toUpperCase().indexOf('.PNG') > 0) {
							content = '<img src="' + g_path + '/bbs/file_Download.do?fileseq=1' + gibon_parameters + '" style="width:100%"/>';
						}
					} else if (key.file_view_flag2 == 'Y' && typeof key.file_name2 != 'undefined') {
						var file = key.file_name2;
						if (file.toUpperCase().indexOf('.GIF') > 0 || file.toUpperCase().indexOf('.JPG') > 0 || file.toUpperCase().indexOf('.PNG') > 0) {
							content = '<img src="' + g_path + '/bbs/file_Download.do?fileseq=2' + gibon_parameters + '" style="width:100%"/>';
						}
					} else if (key.file_view_flag3 == 'Y' && typeof key.file_name3 != 'undefined') {
						var file = key.file_name3;
						if (file.toUpperCase().indexOf('.GIF') > 0 || file.toUpperCase().indexOf('.JPG') > 0 || file.toUpperCase().indexOf('.PNG') > 0) {
							content = '<img src="' + g_path + '/bbs/file_Download.do?fileseq=3' + gibon_parameters + '" style="width:100%"/>';
						}
					} else if (key.file_view_flag4 == 'Y' && typeof key.file_name4 != 'undefined') {
						var file = key.file_name4;
						if (file.toUpperCase().indexOf('.GIF') > 0 || file.toUpperCase().indexOf('.JPG') > 0 || file.toUpperCase().indexOf('.PNG') > 0) {
							content = '<img src="' + g_path + '/bbs/file_Download.do?fileseq=4' + gibon_parameters + '" style="width:100%"/>';
						}
					} else {
						content = '텍스트가 존재하지 않는 컨텐츠입니다.';
					}
			
			context += '<li class="noti_li"><a href="#" onclick="getBbs(\'' + key.seq + '\',\'notice\',\'' + key.regid + '\',\'' + key.viewpass + '\')">' + '<div class="noti_box">' + '<h3 class="noti_tit">' + context2 + key.subject + '</h3>'
				    + '<div class="noti_date">' + key.regdate + '</div>' 
					+ '<div class="noti_con">' + content + '<div></div></a></li>'
				}else if (key.contents.search('<img')) {
					var img_tag = /<IMG(.*?)>/gi;
					content = key.contents.replace(img_tag, '');

					if (content == '') {
						content = '텍스트가 존재하지 않는 컨텐츠입니다.';
					}
			context += '<li class="noti_li"><a href="#" onclick="getBbs(\'' + key.seq + '\',\'notice\',\'' + key.regid + '\',\'' + key.viewpass + '\')">' + '<div class="noti_box">' + '<h3 class="noti_tit">' + context2 + key.subject + '</h3>'
				    + '<div class="noti_date">' + key.regdate + '</div>' 
					+ '<div class="noti_con">' + content + '<div></div></a></li>'
				} else {
			context += '<li class="noti_li"><a href="#" onclick="getBbs(\'' + key.seq + '\',\'notice\',\'' + key.regid + '\',\'' + key.viewpass + '\')">' + '<div class="noti_box">' + '<h3 class="noti_tit">' + context2 + key.subject + '</h3>'
				    + '<div class="noti_date">' + key.regdate + '</div>' 
					+ '<div class="noti_con">' + key.contents + '<div></div></a></li>'
				}
		});
	}

	$('#board_notice_1').append(context);

	// qna
	$('#board_notice_2').empty();
/*
	context = '';
	if (data.root[0].notice2.length == 0) {
		context += '<li>※등록된 공지사항이 없습니다.</li>'
	} else {
		$.each(data.root[0].notice2, function (index, key) {
			if(index ==0){}
			var gibon_parameters = '&seq=' + key.seq + '&bbs_locgbn=' + global_locgbn + '&bbs_id=' + key.bbsid;
			if (key.file_view_flag1 == 'Y' || key.file_view_flag2 == 'Y' || key.file_view_flag3 == 'Y' || key.file_view_flag4 == 'Y') {
					if (key.file_view_flag1 == 'Y' && typeof key.file_name1 != 'undefined') {
						var file = key.file_name1;
						if (file.toUpperCase().indexOf('.GIF') > 0 || file.toUpperCase().indexOf('.JPG') > 0 || file.toUpperCase().indexOf('.PNG') > 0) {
							content = '<img src="' + g_path + '/bbs/file_Download.do?fileseq=1' + gibon_parameters + '" style="width:100%"/>';
						}
					} else if (key.file_view_flag2 == 'Y' && typeof key.file_name2 != 'undefined') {
						var file = key.file_name2;
						if (file.toUpperCase().indexOf('.GIF') > 0 || file.toUpperCase().indexOf('.JPG') > 0 || file.toUpperCase().indexOf('.PNG') > 0) {
							content = '<img src="' + g_path + '/bbs/file_Download.do?fileseq=2' + gibon_parameters + '" style="width:100%"/>';
						}
					} else if (key.file_view_flag3 == 'Y' && typeof key.file_name3 != 'undefined') {
						var file = key.file_name3;
						if (file.toUpperCase().indexOf('.GIF') > 0 || file.toUpperCase().indexOf('.JPG') > 0 || file.toUpperCase().indexOf('.PNG') > 0) {
							content = '<img src="' + g_path + '/bbs/file_Download.do?fileseq=3' + gibon_parameters + '" style="width:100%"/>';
						}
					} else if (key.file_view_flag4 == 'Y' && typeof key.file_name4 != 'undefined') {
						var file = key.file_name4;
						if (file.toUpperCase().indexOf('.GIF') > 0 || file.toUpperCase().indexOf('.JPG') > 0 || file.toUpperCase().indexOf('.PNG') > 0) {
							content = '<img src="' + g_path + '/bbs/file_Download.do?fileseq=4' + gibon_parameters + '" style="width:100%"/>';
						}
					} else {
						content = '텍스트가 존재하지 않는 컨텐츠입니다.';
					}
			
			context += '<li class="noti_li"><a href="#" onclick="getBbs(\'' + key.seq + '\',\'notice\',\'' + key.regid + '\',\'' + key.viewpass + '\')">' + '<div class="noti_box">' + '<h3 class="noti_tit">' + key.subject + '</h3>'
				    + '<div class="noti_date">' + key.regdate + '</div>' 
					+ '<div class="noti_con">' + content + '<div></div></a></li>'
				}else if (key.contents.search('<img')) {
					var img_tag = /<IMG(.*?)>/gi;
					content = key.contents.replace(img_tag, '');

					if (content == '') {
						content = '텍스트가 존재하지 않는 컨텐츠입니다.';
					}
			context += '<li class="noti_li"><a href="#" onclick="getBbs(\'' + key.seq + '\',\'notice\',\'' + key.regid + '\',\'' + key.viewpass + '\')">' + '<div class="noti_box">' + '<h3 class="noti_tit">' + key.subject + '</h3>'
				    + '<div class="noti_date">' + key.regdate + '</div>' 
					+ '<div class="noti_con">' + content + '<div></div></a></li>'
				} else {
			context += '<li class="noti_li"><a href="#" onclick="getBbs(\'' + key.seq + '\',\'notice\',\'' + key.regid + '\',\'' + key.viewpass + '\')">' + '<div class="noti_box">' + '<h3 class="noti_tit">' + key.subject + '</h3>'
				    + '<div class="noti_date">' + key.regdate + '</div>' 
					+ '<div class="noti_con">' + key.contents + '<div></div></a></li>'
				}
		});
		
	}
*/
	$('#board_notice_2').append(context);
}

// 공지사항 로드
function getBbs(seq, mode, regid, viewpass) {
	if (mode == 'notice') {
		var parameters = "bbs_locgbn=" + global_locgbn + "&bbs_id=notice" + '&seq=' + seq;
		location.href = g_path + '/bbs/getBbsWriteView.do?' + parameters;
	} else if (mode == 'qna') {
		if (login_roles == "SUPER" || login_roles == "MANAGER") {
			// 보이기
			var parameters = "bbs_locgbn=" + global_locgbn + "&bbs_id=qna" + '&seq=' + seq;
			location.href = g_path + '/bbs/getBbsWriteView.do?' + parameters;
		} else {
			if (viewpass == "OP") {
				if (login_id == '') {
					alert("로그인이 필요합니다.");
				} else {
					// 진행
					var parameters = "bbs_locgbn=" + global_locgbn + "&bbs_id=qna" + '&seq=' + seq;
					location.href = g_path + '/bbs/getBbsWriteView.do?' + parameters;
				}
			} else if (viewpass == "SC") {
				if (login_id == '') {
					alert("로그인이 필요합니다.");
				} else if (login_id == regid) {
					// 본인 맞음 진행
					var parameters = "bbs_locgbn=" + global_locgbn + "&bbs_id=qna" + '&seq=' + seq;
					location.href = g_path + '/bbs/getBbsWriteView.do?' + parameters;
				} else {
					alert("비공개 글은 본인만 확인가능합니다.");
				}
			}
		}
	}
}

function getPopupList() {
	var parameters = "&popup_locgbn=" + global_locgbn;

	KH_getAjax(g_path + "/popup/getIndexPopupList.do", parameters, resultGetPopupList);
}

function getKMCPopupList() {
	var parameters = "&popup_locgbn=" + global_locgbn + "&target=Main";

	KH_getAjax(g_path + "/popup/getKMCPopupList.do", parameters, resultGetPopupList);
}

function resultGetPopupList(data) {
	var jump_width = 0;
	var options = '';
	$.each(data.root, function (index, key) {
		options = "top=0, width=" + key.po_width + ", height=" + key.po_height + ", left=" + jump_width;
		jump_width = jump_width + parseInt(key.po_width);

		if (getCookie("hyomin_popup_" + key.seq) != "done") {
			window.open(g_path + "/popup/showPopupView.do?seq=" + key.seq + "&popup_locgbn=" + global_locgbn, 'seq' + key.seq, options);
		}
	});
}

function getCookie(strName) {
	var strArg = new String(strName + "=");
	var nArgLen, nCookieLen, nEnd;
	var i = 0, j;

	nArgLen = strArg.length;
	nCookieLen = document.cookie.length;

	if (nCookieLen > 0) {

		while (i < nCookieLen) {

			j = i + nArgLen;

			if (document.cookie.substring(i, j) == strArg) {

				nEnd = document.cookie.indexOf(";", j);

				if (nEnd == -1)
					nEnd = document.cookie.length;

				return unescape(document.cookie.substring(j, nEnd));

			}

			i = document.cookie.indexOf(" ", i) + 1;
			if (i == 0)
				break;
		}
	}

	return ("");
}

function closeWin(popName, expiredays) {
	// 함수를 호출하면 cookie 값에 현재 페이지를 열었다는 정보를 넣는다
	setCookie("bufs_popup_" + popName, "done", expiredays);

	$("#pop_notice").hide();
}

function setCookie(name, value, expiredays) {
	var todayDate = new Date();

	todayDate.setDate(todayDate.getDate() + expiredays);
	document.cookie = name + "=" + escape(value) + "; path=/; expires=" + todayDate.toGMTString() + ";"
}

function checkCookie() {
	if (getCookie("bufs_popup_div_laypopup") == "done")
		$("#pop_notice").hide();
	else
		$("#pop_notice").show();
}

// 메인페이지 식단
function getFoodList() {
	var parameters = "&locgbn=" + global_locgbn;
	KH_getAjax(g_path + "/food/indexFoodList.do", parameters, resultGetFoodList);
}

function resultGetFoodList(data) {
	$('#food').empty();

	var context = '';
	$.each(data.root[0].hyomin_list , function (index, key) {

		for (var i = 1; i < 8; i++) {
			if (key.today == eval("key.fo_date" + i)) {

				var tDate = eval("key.fo_date" + i);
				var tyyyy = tDate.substring(0, 4);
				var tmm = tDate.substring(5, 7);
				var tdd = tDate.substring(8, 10);

				$("#food_date").html(tyyyy + '.' + tmm + '.' + tdd + '.')

				if (typeof (eval("key.fo_menu_mor" + i)) == 'undefined' && typeof (eval("key.fo_menu_lun" + i)) == 'undefined' && typeof (eval("key.fo_menu_eve" + i)) == 'undefined') {
					context += '<tr><td colspan="3" style="font-size:15px; color:#c8c8c8;">※등록된 식단이 없습니다.</td></tr>';
				} else {
					context += '<tr><td class="te_left pl15">';

					if (typeof (eval("key.fo_menu_mor" + i)) != 'undefined') {
						var fo_menu_mor = eval("key.fo_menu_mor" + i).split(",");
						for (var j = 0; j < fo_menu_mor.length; j++) {
							// 메인페이지 식단 메뉴 6개까지 표시
							if (j <= 5) {
								context +=  fo_menu_mor[j].replace('/','<br>')+' ' ;
							}
						}
					}
					context += '</td>';
					context += '<td class="te_left pl15">';
					if (typeof (eval("key.fo_menu_lun" + i)) != 'undefined') {
						var fo_menu_lun = eval("key.fo_menu_lun" + i).split(",");
						for (var j = 0; j < fo_menu_lun.length; j++) {
							if (j <= 5) {
								context += fo_menu_lun[j].replace('/','<br>')+' ';
							}
						}
					}
					context += '</td>';
					context += '<td class="te_left pl15">';
					if (typeof (eval("key.fo_menu_eve" + i)) != 'undefined') {
						var fo_menu_eve = eval("key.fo_menu_eve" + i).split(",");
						for (var j = 0; j < fo_menu_eve.length; j++) {
							if (j <= 5) {
								context += fo_menu_eve[j].replace('/','<br>')+' ';
							}
						}
					}
					context += '</td></tr>';
					// context += '<td class="te_left pl15">';
					// if (typeof (eval("key.fo_sub_menu" + i)) != 'undefined') {
					// 	var fo_sub_menu = eval("key.fo_sub_menu" + i).split(",");
					// 	for (var j = 0; j < fo_sub_menu.length; j++) {
					// 		if (j <= 5) {
					// 			context += fo_sub_menu[j];
					// 		}
					// 	}
					// }
					// context += '</td></tr>';
				}
				break;
			}
		}
	});

	if (typeof (data.root[0].hyomin_list) == 'undefined') {
		context += '<ul><li style="font-size:13px; color:#c8c8c8;">※등록된 식단이 없습니다.</li></ul>';
	}	
	$('#food').append(context);
	var context = '';
	$.each(data.root[0].happy_list , function (index, key) {

		for (var i = 1; i < 8; i++) {
			if (key.today == eval("key.fo_date" + i)) {

				var tDate = eval("key.fo_date" + i);
				var tyyyy = tDate.substring(0, 4);
				var tmm = tDate.substring(5, 7);
				var tdd = tDate.substring(8, 10);

				$("#food_date").html(tyyyy + '.' + tmm + '.' + tdd + '.')

				if (typeof (eval("key.fo_menu_mor" + i)) == 'undefined' && typeof (eval("key.fo_menu_lun" + i)) == 'undefined' && typeof (eval("key.fo_menu_eve" + i)) == 'undefined') {
					context += '<tr><td colspan="3" style="font-size:15px; color:#c8c8c8;">※등록된 식단이 없습니다.</td></tr>';
				} else {
					context += '<tr><td class="te_left pl15">';

					if (typeof (eval("key.fo_menu_mor" + i)) != 'undefined') {
						var fo_menu_mor = eval("key.fo_menu_mor" + i).split(",");
						for (var j = 0; j < fo_menu_mor.length; j++) {
							// 메인페이지 식단 메뉴 6개까지 표시
							if (j <= 5) {
								context +=  fo_menu_mor[j].replace('/','<br>')+' ' ;
							}
						}
					}
					context += '</td>';
					context += '<td class="te_left pl15">';
					if (typeof (eval("key.fo_menu_lun" + i)) != 'undefined') {
						var fo_menu_lun = eval("key.fo_menu_lun" + i).split(",");
						for (var j = 0; j < fo_menu_lun.length; j++) {
							if (j <= 5) {
								context += fo_menu_lun[j].replace('/','<br>')+' ';
							}
						}
					}
					context += '</td>';
					context += '<td class="te_left pl15">';
					if (typeof (eval("key.fo_menu_eve" + i)) != 'undefined') {
						var fo_menu_eve = eval("key.fo_menu_eve" + i).split(",");
						for (var j = 0; j < fo_menu_eve.length; j++) {
							if (j <= 5) {
								context += fo_menu_eve[j].replace('/','<br>')+' ';
							}
						}
					}
					context += '</td></tr>';
					// context += '<td class="te_left pl15">';
					// if (typeof (eval("key.fo_sub_menu" + i)) != 'undefined') {
					// 	var fo_sub_menu = eval("key.fo_sub_menu" + i).split(",");
					// 	for (var j = 0; j < fo_sub_menu.length; j++) {
					// 		if (j <= 5) {
					// 			context += fo_sub_menu[j];
					// 		}
					// 	}
					// }
					// context += '</td></tr>';
				}
				break;
			}
		}
	});

	if (typeof (data.root[0].happy_list) == 'undefined') {
		context += '<ul><li style="font-size:13px; color:#c8c8c8;">※등록된 식단이 없습니다.</li></ul>';
	}

	$('#food2').append(context);
}