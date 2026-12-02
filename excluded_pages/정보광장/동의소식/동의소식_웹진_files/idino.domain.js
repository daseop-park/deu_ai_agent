//***********************************************************************
// 1. 도메인에 따른 주소 리다이렉트
//***********************************************************************

// HTTP프로토콜 HTTPS로 변경
var Protocol = location.protocol;
var IsProtocolChange = false;
if (Protocol == 'http:') {
    Protocol = 'https:';
    IsProtocolChange = true;
}

var Host = location.hostname;
if (Host == 'deu.ac.kr') {
    location.href = location.href.replace(location.protocol, Protocol).replace(Host, 'www.' + Host);
}
else if (Host == 'm.deu.ac.kr') {
    location.href = location.href.replace(location.protocol, Protocol).replace(Host, 'www.' + Host.replace('m.', ''));
}
else {

    var DomainCode = DomainCode();
    var Port = location.port;
    var MoveUrl = '';
    if (Port != '' && Port != '80' && Port != '443') {
        Port = ':' + Port;
    }
    else {
        Port = '';
    }

    Host = Host + Port;

    var arrMoveUrl = new Array();
    arrMoveUrl[0] = new Array(); arrMoveUrl[0][0] = "www.deu.ac.kr"; arrMoveUrl[0][1] = "www";
    arrMoveUrl[1] = new Array(); arrMoveUrl[1][0] = "grd.deu.ac.kr"; arrMoveUrl[1][1] = "grd";
    arrMoveUrl[2] = new Array(); arrMoveUrl[2][0] = "webzine.deu.ac.kr"; arrMoveUrl[2][1] = "webzine";
    arrMoveUrl[3] = new Array(); arrMoveUrl[3][0] = "public.deu.ac.kr"; arrMoveUrl[3][1] = "public";
    arrMoveUrl[4] = new Array(); arrMoveUrl[4][0] = "biz.deu.ac.kr"; arrMoveUrl[4][1] = "biz";
    arrMoveUrl[5] = new Array(); arrMoveUrl[5][0] = "industry.deu.ac.kr"; arrMoveUrl[5][1] = "industry";
    arrMoveUrl[6] = new Array(); arrMoveUrl[6][0] = "education.deu.ac.kr"; arrMoveUrl[6][1] = "education";
    arrMoveUrl[7] = new Array(); arrMoveUrl[7][0] = "safety.deu.ac.kr"; arrMoveUrl[7][1] = "safety";
    arrMoveUrl[8] = new Array(); arrMoveUrl[8][0] = "realestate.deu.ac.kr"; arrMoveUrl[8][1] = "realestate";
    arrMoveUrl[9] = new Array(); arrMoveUrl[9][0] = "eng.deu.ac.kr"; arrMoveUrl[9][1] = "eng";
    arrMoveUrl[10] = new Array(); arrMoveUrl[10][0] = "teacher.deu.ac.kr"; arrMoveUrl[10][1] = "teacher";
    arrMoveUrl[11] = new Array(); arrMoveUrl[11][0] = "urban.deu.ac.kr"; arrMoveUrl[11][1] = "urban";
    arrMoveUrl[12] = new Array(); arrMoveUrl[12][0] = "biotech.deu.ac.kr"; arrMoveUrl[12][1] = "biotech";
    arrMoveUrl[13] = new Array(); arrMoveUrl[13][0] = "leisure.deu.ac.kr"; arrMoveUrl[13][1] = "leisure";
    arrMoveUrl[14] = new Array(); arrMoveUrl[14][0] = "ic.deu.ac.kr"; arrMoveUrl[14][1] = "icee";
    arrMoveUrl[15] = new Array(); arrMoveUrl[15][0] = "www.deu.ac.kr"; arrMoveUrl[15][1] = "cinema";
    arrMoveUrl[16] = new Array(); arrMoveUrl[16][0] = "www.deu.ac.kr"; arrMoveUrl[16][1] = "elec";

    var IsPathCheck = false;
    if (DomainCode == "") { IsPathCheck = true; }
    else {
        for (var i = 0; i < arrMoveUrl.length; i++) {
            if (DomainCode == arrMoveUrl[i][1]) {
                IsPathCheck = true;
                break;
            }
        }
    }

    if (IsPathCheck) {
        if (DomainCode == "") {
            //도메인코드가 없을시 도메인 기준으로 도메인코드를 찾아준다.
            for (var i = 0; i < arrMoveUrl.length; i++) {
                if (Host.indexOf(arrMoveUrl[i][0]) != -1 && DomainCode != arrMoveUrl[i][1]) {
                    MoveUrl = location.href.replace(Host + '/' + DomainCode, arrMoveUrl[i][0] + Port + '/' + arrMoveUrl[i][1]).replace(location.protocol, Protocol);
                    break;
                }
            }
        }
        else {
            //도메인코드가 있을시 도메인코드 기준으로 도메인을 찾아준다.
            for (var i = 0; i < arrMoveUrl.length; i++) {
                if (DomainCode == arrMoveUrl[i][1] && Host.indexOf(arrMoveUrl[i][0]) == -1) {
                    MoveUrl = location.href.replace(Host + '/' + DomainCode, arrMoveUrl[i][0] + Port + '/' + arrMoveUrl[i][1]).replace(location.protocol, Protocol);
                    break;
                }
            }
        }

        if (MoveUrl != '') {
            location.href = MoveUrl;
        }
        else {
            if (IsProtocolChange == true) {
                location.href = location.href.replace(location.protocol, Protocol);
            }
        }
    }
}

function DomainCode() {
    var code;
    code = location.href;
    code = code.split("/");

    if (code.length >= 4) {
        if (code[3].indexOf('?') != -1) {
            code = code[3].split("?")[0];
        }
        else {
            code = code[3];
        }
    }
    else {
        code = '';
    }

    return code;
}