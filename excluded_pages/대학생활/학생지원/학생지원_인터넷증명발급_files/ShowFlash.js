function ShowFlash(url, width, height, flashVars){
        document.write('<object classid="clsid:D27CDB6E-AE6D-11cf-96B8-444553540000" codebase="https://download.macromedia.com/pub/shockwave/cabs/flash/swflash.cab#version=7,0,19,0" width="' + width + '" height="' + height + '" VIEWASTEXT>');
        document.write('<param name="movie" value="' + url + '">');
		document.write('<param name="FlashVars" value="' + flashVars + '">');
        document.write('<param name="quality" value="high">');
        document.write('<param name="wmode" VALUE="transparent">');
        document.write('<embed src="' + url + '" FlashVars="' + flashVars + '" quality="high" pluginspage="https://www.macromedia.com/go/getflashplayer" type="application/x-shockwave-flash" width="' + width + '" height="' + height + '"></embed>');
        document.write('</object>');
}

