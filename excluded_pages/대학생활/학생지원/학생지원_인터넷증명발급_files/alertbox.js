
$(document).ready(function(){
  csscody.initialize();
});

jQuery.bind = function(object, method){
  var args = Array.prototype.slice.call(arguments, 2);  
  return function() {
    var args2 = [this].concat(args, $.makeArray( arguments ));  
    return method.apply(object, args2);  
  };  
};  

jQuery.fn.delay = function(time,func){
	return this.each(function(){
		setTimeout(func,time);
	});
};


jQuery.fn.extend({
  $chain : [],
  chain: function(fn) {
    this.$chain.push(fn);
    return this;
  },
  callChain: function(context) {
    return (this.$chain.length) ? this.$chain.pop().apply(context, arguments) : false;
  },
  clearChain: function(){
    this.$chain.empty();
    return this;
  }
});

(function($) {

  csscody = {
    getOptions: function() {
      return {
        name            : 'alert',
        zIndex          : 65555,
        onReturn        : false,
        onReturnFunction: function(e) {},
        BoxStyles       : { 'width': 450 },
        OverlayStyles   : { 'backgroundColor': '#000', 'opacity': 0.5 },
        showDuration    : 200,
        closeDuration   : 100,
        moveDuration    : 500,
        onCloseComplete : $.bind(this, function() {
          this.options.onReturnFunction(this.options.onReturn);
        })
      };
    },


    initialize: function(options) {
      this.i=0;
      this.options = $.extend(this.getOptions(), options);
			$('body').append('<div id="BoxOverlay"></div><div id="'+this.options.name+'-Box"><div id="'+this.options.name+'-InBox"><div id="'+this.options.name+'-BoxContent"><div id="'+this.options.name+'-BoxContenedor"></div></div></div></div>');
			
			this.Content    = $('#'+this.options.name+'-BoxContenedor');
			this.Contenedor = $('#'+this.options.name+'-BoxContent');
			this.InBox      = $('#'+this.options.name+'-InBox');
			this.Box        = $('#'+this.options.name+'-Box');
			
			$('#BoxOverlay').css({
        position        : 'absolute',
        top             : 0,
        left            : 0,
				opacity         : this.options.OverlayStyles.opacity,
				backgroundColor : this.options.OverlayStyles.backgroundColor,
				'z-index'       : this.options.zIndex,
        height          : $(document).height(),
				width           : $(document).width()
			}).hide();
			
			this.Box.css({
        display         : 'none',
        position        : 'absolute',
        top             : 0,
        left            : 0,
				'z-index'       : this.options.zIndex + 2,
				width           : this.options.BoxStyles.width + 'px'
			});

      this.preloadImages();

      $(window).bind('resize', $.bind(this, function(){
        if(this.options.display == 1) {
          $('#BoxOverlay').css({
            height          : 0,
            width           : 0
          });
          $('#BoxOverlay').css({
            height          : $(document).height(),
            width           : $(document).width()
          });
          this.replaceBox();
        }
      }));

      this.Box.bind('keydown', $.bind(this, function(obj, event){
        if (event.keyCode == 27){
          this.options.onReturn = false;
          this.display(0);
        }      
      }));

      $(window).bind('scroll', $.bind(this, function(){
        this.replaceBox();
      }));
			
    },

    replaceBox: function() {
      if(this.options.display == 1) {
        
        this.Box.stop();
        
        this.Box.animate({
          left  : ( ($(document).width() - this.options.BoxStyles.width) / 2),
          top   : ( $(document).scrollTop() + ($(window).height() - this.Box.outerHeight()) / 2 )
        },
          this.options.moveDuration,
          'easeOutBack'
        );

        $(this).delay(this.options.moveDuration, $.bind(this, function() {
          
          $('#BoxPromptInput').focus();
          
        }));
      }
    },

    display: function(option,id) {
      if(this.options.display == 0 && option != 0 || option == 1) {

        if (!$.support.maxHeight) { //IE6
          $('embed, object, select').css({ 'visibility' : 'hidden' });
        }


        this.togFlashObjects('hidden');

        this.options.display = 1;


        $('#BoxOverlay').stop();
        $('#BoxOverlay').fadeIn(this.options.showDuration, $.bind(this, function(){
          this.Box.css({
            display         : 'block',
            left            : ( ($(document).width() - this.options.BoxStyles.width) / 2)
          });
          this.replaceBox();
        }));

		$('#BoxOverlay').attr('tabindex','0');
		$('#BoxOverlay').focus();
		

      } else {

        this.Box.css({
          display         : 'none',
          top             : 0
        });

        this.options.display = 0;

        $(this).delay(500, $.bind(this, this.queue));

        $(this.Content).empty();
        this.Content.removeClass();

        if(this.i==1) {
          $('#BoxOverlay').stop();
          $('#BoxOverlay').fadeOut(this.options.closeDuration, $.bind(this, function(){
            $('#BoxOverlay').hide();
   
            if (!$.support.maxHeight) { //IE6
              //$('embed, object, select').css({ 'visibility' : 'hidden' });
            }

            this.togFlashObjects('visible');
			$(id).val('');
			$(id).focus();
            this.options.onCloseComplete.call();
          }));
        }
      }
    },

    messageBox: function(type, message, properties, id) {
        
        $(this).chain(function () {

        properties = $.extend({
          'textBoxBtnOk'        : '',
          'textBoxBtnCancel'    : '',
          'textBoxInputPrompt'  : null,
          'password'            : false,
          'onComplete'          : function(e) {}
        }, properties || {});

        this.options.onReturnFunction = properties.onComplete;

        this.Content.append('<div id="'+this.options.name+'-Buttons"></div>');

		if(type == 'alert' || type == 'error' )
        {
        	var locale = document.forms[0].sLocale.value;
			if(locale == 'ko' || locale == 'null')	$('#'+this.options.name+'-Buttons').append('<input id="BoxAlertBtnOk" type="submit" title="확인"/>');	
			else																	$('#'+this.options.name+'-Buttons').append('<input id="BoxAlertBtnOk" class="en" type="submit" title="Ok"/>');
           
			$('#BoxAlertBtnOk').val(properties.textBoxBtnOk).css({'width':70});
            
            $('#BoxAlertBtnOk').bind('click', $.bind(this, function(){
              this.options.onReturn = true;
              this.display(0,id);
			  $('embed, object, select').css({ 'visibility' : '' });
			  alertflag = true;			
            }));
                      
            if(type == 'alert') {
              clase = 'BoxAlert';
            } else if(type == 'error') {
              clase = 'BoxError';
            }
            
            this.Content.addClass(clase).prepend(message);
            this.display(1,id);

        }else if(type == 'alertSub' )
        {
            $('#'+this.options.name+'-Buttons').append('<input id="BoxAlertBtnOk" type="submit" title="확인" />');
            
            $('#BoxAlertBtnOk').val(properties.textBoxBtnOk).css({'width':70});
            
            $('#BoxAlertBtnOk').bind('click', $.bind(this, function(){
              this.options.onReturn = true;
              this.display(0,id);
              document.forms[0].submit();
            }));
                      
            clase = 'BoxAlert';
            
            this.Content.addClass(clase).prepend(message);
            this.display(1,id);

        }else if(type == 'info' )
        {
            $('#'+this.options.name+'-Buttons').append('<input id="BoxAlertBtnOk" type="submit" title="확인"/> ');
            
            $('#BoxAlertBtnOk').val(properties.textBoxBtnOk).css({'width':70});
            
            $('#BoxAlertBtnOk').bind('click', $.bind(this, function(){
              this.options.onReturn = true;
              this.display(0,id);
              document.forms[0].submit();
            }));
                      
            clase = 'BoxConfirm';
            
            this.Content.addClass(clase).prepend(message);
            this.display(1,id);

        }
        else if(type == 'confirm')
        {
       		var locale = document.forms[0].sLocale.value;
        	if(locale == 'ko' || locale == 'null')	$('#'+this.options.name+'-Buttons').append('<input id="BoxConfirmBtnCancel" type="submit" title="취소"/> <input id="BoxConfirmBtnOk" type="submit" title="확인"/>');
            else																	$('#'+this.options.name+'-Buttons').append('<input id="BoxConfirmBtnCancel" class="en" type="submit" title="Cancel"/> <input id="BoxConfirmBtnOk" class="en" type="submit" title="Ok"/>');
           
        	$('#BoxConfirmBtnOk').val(properties.textBoxBtnOk).css({'width':70});
            $('#BoxConfirmBtnCancel').val(properties.textBoxBtnCancel).css({'width':70});

            $('#BoxConfirmBtnOk').bind('click', $.bind(this, function(){
              this.options.onReturn = true;
              this.display(0,id);
              document.forms[0].submit();
              
            }));

            $('#BoxConfirmBtnCancel').bind('click', $.bind(this, function(){
              this.options.onReturn = false;
              this.display(0,id);
			  $('embed, object, select').css({ 'visibility' : '' });
            }));

            this.Content.addClass('BoxConfirm').prepend(message);
            this.display(1,id);
        }
        else if(type == 'prompt')
        {

            $('#'+this.options.name+'-Buttons').append('<input id="BoxPromptBtnOk" type="submit" value="확인" /> <input id="BoxPromptBtnCancel" type="submit" />');
            $('#BoxPromptBtnOk').val(properties.textBoxBtnOk).css({'width':70});
            $('#BoxPromptBtnCancel').val(properties.textBoxBtnCancel).css({'width':70});
                        
            type = properties.password ? 'password' : 'text';

            this.Content.prepend('<input id="BoxPromptInput" type="'+type+'" />');
            $('#BoxPromptInput').val(properties.input);
            $('#BoxPromptInput').css({'width':250});

            $('#BoxPromptBtnOk').bind('click', $.bind(this, function(){
              this.options.onReturn = $('#BoxPromptInput').val();
              this.display(0,id);
            }));

            $('#BoxPromptBtnCancel').bind('click', $.bind(this, function(){
              this.options.onReturn = false;
              this.display(0,id);
            }));

            this.Content.addClass('BoxPrompt').prepend(message + '<br />');
            this.display(1,id);
        }
        else
        {
            this.options.onReturn = false;
            this.display(0,id);		
        }

      });

      this.i++;

      if(this.i==1) {
        $(this).callChain(this);
      }

      return true;
    },

    queue: function() {
      this.i--;
      $(this).callChain(this);
    },

    chk: function (obj) {
      return !!(obj || obj === 0);
    },

    togFlashObjects: function(state) {
      var hideobj=new Array("embed", "iframe", "object");
      for (y = 0; y < hideobj.length; y++) {
       var objs = document.getElementsByTagName(hideobj[y]);
       for(i = 0; i < objs.length; i++) {
        objs[i].style.visibility = state;
       }
      }
    },

    preloadImages: function() {
      var img = new Array(2);
      img[0] = new Image();img[1] = new Image();img[2] = new Image();
      /*
      img[0].src = this.Box.css('background-image').replace(new RegExp("url\\('?([^']*)'?\\)", 'gi'), "$1").replace(/\"+/gi,"");
      img[1].src = this.InBox.css('background-image').replace(new RegExp("url\\('?([^']*)'?\\)", 'gi'), "$1").replace(/\"+/gi,"");
      img[2].src = this.Contenedor.css('background-image').replace(new RegExp("url\\('?([^']*)'?\\)", 'gi'), "$1").replace(/\"+/gi,"") ;
      */
    },
    

    /*
    Property: alert
      Shortcut for alert // http://www.csscody.com/demo   --  more examples here ----//
      
    Argument:
      properties - see Options in messageBox
    */		
    alert: function(message, properties,id) {

      this.messageBox('alert', message, properties,id);
    },
    
    alert2: function(message, properties,id) {
    	
    	this.messageBox('alert', '<p style="font-family:dotum,tahoma;font-weight:bold;font-size:13px; margin-top:10px;">'+message+'</p>', properties,id);
    },
    
    /*
    Property: alertSub
      Shortcut for alert // http://www.csscody.com/demo   --  more examples here ----//
      
    Argument:
      properties - see Options in messageBox
    */		
    alertSub: function(message, properties,id) {
      this.messageBox('alertSub', message, properties,id);
    },

    /*
    Property: info
      Shortcut for alert info
      
    Argument:
      properties - see Options in messageBox
    */		
    info: function(message, properties,id){
      this.messageBox('info', message, properties,id);
    },

    /*
    Property: error
      Shortcut for alert error
      
    Argument:
      properties - see Options in messageBox
    */		
    error: function(message, properties,id){
      this.messageBox('error', message, properties,id);
    },

    /*
    Property: confirm
      Shortcut for confirm
      
    Argument:
      properties - see Options in messageBox
    */
    confirm: function(message, properties,id){
      this.messageBox('confirm', message, properties,id);
    },

    /*
    Property: prompt
      Shortcut for prompt
      
    Argument:
      properties - see Options in messageBox
    */	
    prompt: function(message, input, properties,id){
      this.messageBox('prompt', message, properties,id);
    }

  };

})(jQuery);