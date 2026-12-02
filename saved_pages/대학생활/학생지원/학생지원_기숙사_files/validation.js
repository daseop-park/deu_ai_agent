//자바스크립트로 만든 Validation 체크

//날짜 체크 (날짜가 정상적인 형태인지 체크 입력형식은 yyyy-mm-dd 만 체크 가능.)
function validationDate(confirmText) {
	var txtYear, txtMonth, txtDay, txtLastDay;
	
	if (confirmText.length != 10) {return false;}
	
	try {
		var sDate = confirmText.split("-");
		var cDate = new Date(sDate[0],sDate[1] - 1, sDate[2]);
		if (cDate == "NaN") {return false;}
		
		txtYear = "0000" + cDate.getFullYear().toString();
		txtMonth = "00" + (cDate.getMonth() + 1).toString();
		txtDay = "00" + cDate.getDate().toString();
		txtYear = txtYear.substr(txtYear.length-4,4);
		txtMonth = txtMonth.substr(txtMonth.length-2,2);
		txtDay = txtDay.substr(txtDay.length-2,2);
		
		txtLastDay = getEndOfMonthDay (txtYear, txtMonth).toString();
		txtLastDay = txtLastDay.substr(txtLastDay.length-2,2);
		
		if (txtDay > txtLastDay) {return false;}
		
		if (confirmText != txtYear + "-" + txtMonth + "-" + txtDay) {return false;}
		
		return true;
		
	} catch (e) {
		return false;
	}
}

//날짜 체크 월의  계산
function getEndOfMonthDay (yy, mm) {
	var max_day = 0;
	if (mm == 1) max_day = 31;
	else if (mm == 2) {
		//if (((yy % 4 == 0)&&(yy % 100 == 0)) || (yy % 400 == 0)) max_day = 29;
		//else max_day = 28;
		//max_day = 29;
		
		if (((yy % 4 == 0)&&(yy % 100 != 0)) || (yy % 400 == 0)) max_day = 29;
		else max_day = 28;
	} 
	else if (mm == 3) max_day = 31;
	else if (mm == 4) max_day = 30;
	else if (mm == 5) max_day = 31;
	else if (mm == 6) max_day = 30;
	else if (mm == 7) max_day = 31;
	else if (mm == 8) max_day = 31;
	else if (mm == 9) max_day = 30;
	else if (mm == 10) max_day = 31;
	else if (mm == 11) max_day = 30;
	else if (mm == 12) max_day = 31;
	else return '';
	
	return max_day;
}


/**
 * @group   : String 기능 확장
 * @ver     : 2012.01.20
 * @by      : KMC
 * @---------------------------------------------------
 * @desc    : 숫자만으로 작성되어 있는지 체크하는 함수<br>
 * @exam    : isNum = "01aa24".cfIsOnlyNumber();
 * @param   : N/A
 * @return  : true/false
 * @---------------------------------------------------
 */
String.prototype.cfIsOnlyNumber = function() {
    return /^\d+$/.test(this);
}

/**
 * @group   : String 기능 확장
 * @ver     : 2012.01.18
 * @by      : KMC
 * @---------------------------------------------------
 * @desc    : 모든 공백을 제외한 문자열을 리턴한다.<br>
 * @exam    : value = " 가나 다라 ".cfTrimAll();
 * @param   : N/A
 * @return  : 모든 공백을 제외한 문자열
 * @---------------------------------------------------
 */
String.prototype.cfTrimAll = function() {
    return this.replace(/\s/g,"");
}

//천단위에 콤마(,)찍기
Number.prototype.format = function(){
    if(this==0) return 0;
 
    var reg = /(^[+-]?\d+)(\d{3})/;
    var n = (this + '');
 
    while (reg.test(n)) n = n.replace(reg, '$1' + ',' + '$2');
 
    return n;
}
 
// 문자열 타입에서 쓸 수 있도록 format() 함수 추가-천단위에 콤마(,)찍기
String.prototype.format = function(){
    var num = parseFloat(this);
    if( isNaN(num) ) return "0";
 
    return num.format();
}

/**
 * @group   : 기타 함수
 * @ver     : 2012.01.27
 * @by      : 김선영
 * @---------------------------------------------------
 * @desc    : 유효한 날짜인지 체크<br>
 * @exam    : isDate = cfIsValidDate("20120118");<br>
 * @param   : pDateString - 날짜 문자열
 * @return  : true/false
 * @---------------------------------------------------
 */
function cfIsValidDate(pDateString) {
    var dt = pDateString.cfToDate('YYYYMMDD').cfToString('YYYYMMDD');
    return (pDateString == dt);
}

/**
 * @group   : String 기능 확장
 * @ver     : 2012.01.18
 * @by      : 김선영
 * @---------------------------------------------------
 * @desc    : 문자열 날짜를 Date 타입으로 변환하여 반환<br>
 * @exam    : date = "2012-01-18".cfToDate("YYYY-MM-DD");
 * @param   : pPattern - Date를 표현하고 있는 현재의 String을 pattern으로 표현한다.<br>
 * <pre>
 *     # syntex
 *
 *       YYYY : year(4자리)
 *       YY   : year(2자리)
 *       MM   : month in year(number)
 *       DD   : day in month
 *       hh   : hour in day (0~23)
 *       mm   : minute in hour
 *       ss   : second in minute
 *       SS   : millisecond in second
 *
 *     <font color=red>주의)</font> 이 중에서 YYYY(YY), MM, DD 는 반드시 있어야 한다.
 * </pre>
 * @return  : 변환된 Date Object.
 * @---------------------------------------------------
 */
String.prototype.cfToDate   = function(pPattern) {
    var index = -1;
    var year;
    var month;
    var day;
    var hour = 0;
    var min  = 0;
    var sec  = 0;
    var ms   = 0;

    if ((index = pPattern.indexOf("YYYY")) == -1 ) {
        index = pPattern.indexOf("YY");
        year = "20" + this.substr(index, 2);
    } else {
        year = this.substr(index, 4);
    }

    index = pPattern.indexOf("MM");
    month = this.substr(index, 2);

    index = pPattern.indexOf("DD");
    day = this.substr(index, 2);

    if ((index = pPattern.indexOf("hh")) != -1 ) {
        hour = this.substr(index, 2);
    }

    if ((index = pPattern.indexOf("mm")) != -1 ) {
        min = this.substr(index, 2);
    }

    if ((index = pPattern.indexOf("ss")) != -1 ) {
        sec = this.substr(index, 2);
    }

    if ((index = pPattern.indexOf("SS")) != -1 ) {
        ms = this.substr(index, 2);
    }

    return new Date(year, month - 1, day, hour, min, sec, ms);
}

/**
 * @group   : Date 기능 확장
 * @ver     : 2012.01.18
 * @by      : 김선영
 * @---------------------------------------------------
 * @desc    : Date type을 포맷팅된 문자열로 바꿔서 반환. (default pattern은 "YYYYMMDD")<br>
 * @exam    : sToday = today.cfToString();<br>
 *               sToday = today.cfToString("YYYY/MM/DD");
 * @param   : pPattern - syntex 참조
 * <pre>
 *    # syntex
 *
 *       YYYY       : hour in am/pm (1~12)
 *       MM     : month in year(number)
 *       MON        : month in year(text)  예) "January"
 *       DD     : day in month
 *       DAY        : day in week  예) "Sunday"
 *       HH     : hour in am/pm (1~12)
 *       hh     : hour in day (0~23)
 *       mm     : minute in hour
 *       ss         : second in minute
 *       SS     : millisecond in second
 *       a          : am/pm  예) "AM"
 * </pre>
 * @return  : Pattern 형태의 문자열
 * @---------------------------------------------------
 */
Date.prototype.cfToString = function(pPattern) {
    var GLB_MONTH_IN_YEAR = new Array("January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December");
    var GLB_DAY_IN_WEEK   = new Array("Sunday", "Monday", "Tuesday", "Wednesday","Thursday", "Friday", "Saturday");

    var year      = this.getFullYear();
    var month     = this.getMonth() + 1;
    var day       = this.getDate();
    var dayInWeek = this.getDay();
    var hour24    = this.getHours();
    var ampm      = (hour24 < 12) ? 0 : 1;
    var hour12    = (hour24 > 12) ? (hour24 - 12) : hour24;
    var min       = this.getMinutes();
    var sec       = this.getSeconds();
    var YYYY = "" + year;
    var YY   = YYYY.substr(2);
    var MM   = (("" + month).length == 1) ? "0" + month : "" + month;
    var MON  = GLB_MONTH_IN_YEAR[month-1];
    var DD   = (("" + day).length == 1) ? "0" + day : "" + day;
    var DAY  = GLB_DAY_IN_WEEK[dayInWeek];
    var HH   = (("" + hour12).length == 1) ? "0" + hour12 : "" + hour12;
    var hh   = (("" + hour24).length == 1) ? "0" + hour24 : "" + hour24;
    var mm   = (("" + min).length == 1) ? "0" + min : "" + min;
    var ss   = (("" + sec).length == 1) ? "0" + sec : "" + sec;
    var SS   = "" + this.getMilliseconds();
    var a    = (a == 0) ? "AM" : "PM";

    var dateStr;
    var index = -1;

    if (typeof(pPattern) == "undefined") {
        dateStr = "YYYYMMDD";
    } else {
        dateStr = pPattern;
    }

    dateStr = dateStr.replace(/a/g,    a);
    dateStr = dateStr.replace(/YYYY/g, YYYY);
    dateStr = dateStr.replace(/YY/g,   YY);
    dateStr = dateStr.replace(/MM/g,   MM);
    dateStr = dateStr.replace(/MON/g,  MON);
    dateStr = dateStr.replace(/DD/g,   DD);
    dateStr = dateStr.replace(/DAY/g,  DAY);
    dateStr = dateStr.replace(/hh/g,   hh);
    dateStr = dateStr.replace(/HH/g,   HH);
    dateStr = dateStr.replace(/mm/g,   mm);
    dateStr = dateStr.replace(/ss/g,   ss);

    return dateStr;
}

/**
 * @group   : String 기능 확장
 * @ver     : 2012.01.20
 * @by      : KMC
 * @---------------------------------------------------
 * @desc    : 한글포함 문자열 여부 체크<br>
 * @exam    : isKor = "abc한글1234".cfIsKor();
 * @param   : N/A
 * @return  : true/false
 * @---------------------------------------------------
 */
String.prototype.cfIsKor = function(){
    var cnt = 0;
    for(var i = 0; i < this.length; i++)
    {
        var strKor = this.charCodeAt(i);
        
        if(strKor > 128)
        {
        	//console.log(strKor);
            cnt++;
        }
    }
    if(cnt >0)
    {
        return false;
    }
    return true;
}
