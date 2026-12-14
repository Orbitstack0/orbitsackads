(function(){
  "use strict";
  function start(){
    var forms=Array.prototype.slice.call(document.querySelectorAll("form[data-roque-form], form#email-form, form#growth-plan-form"));
    if(!forms.length)return;
    var whatsapp=document.querySelector(".roque-whatsapp");
    if(!whatsapp||!whatsapp.href)return;
    var bubble=document.createElement("aside");
    bubble.className="roque-form-help";
    bubble.setAttribute("aria-label","Atendimento pelo WhatsApp");
    bubble.innerHTML='<a class="roque-form-help__link" target="_blank" rel="noopener noreferrer"><strong>Prefere um atendimento rápido?</strong>Fale conosco pelo WhatsApp.</a><button class="roque-form-help__close" type="button" aria-label="Fechar sugestão de atendimento">×</button>';
    bubble.querySelector("a").href=whatsapp.href;
    document.body.appendChild(bubble);
    var active=null,started=false,dismissed=false,timer=0,lastActivity=0,frame=0;
    function hide(){bubble.classList.remove("is-visible")}
    function clearTimer(){if(timer){clearTimeout(timer);timer=0}}
    function rect(el){var r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}}
    function intersects(a,b,pad){return a.left<b.right+pad&&a.right>b.left-pad&&a.top<b.bottom+pad&&a.bottom>b.top-pad}
    function visible(form){
      if(!form||!form.isConnected||form.dataset.roqueCompleted==="true")return false;
      if(document.documentElement.classList.contains("rq-menu-open"))return false;
      var popup=form.closest(".multi-step-form");
      if(popup&&!popup.classList.contains("sd-open"))return false;
      if(!popup&&document.querySelector(".multi-step-form.sd-open"))return false;
      var r=rect(form),view=window.visualViewport,top=view?view.offsetTop:0,height=view?view.height:innerHeight;
      return r.bottom>top+80&&r.top<top+height-80&&r.right>0&&r.left<innerWidth;
    }
    function place(){
      if(dismissed||!started)return hide();
      if(!visible(active)){hide();clearTimer();started=false;return}
      if(timer||Date.now()-lastActivity<5000){hide();return}
      var view=window.visualViewport,top=view?view.offsetTop:0,height=view?view.height:innerHeight;
      var w=innerWidth,mobile=w<768;
      if(height<(mobile?460:500)||(view&&innerHeight-height>140)){hide();return}
      var br=bubble.getBoundingClientRect();
      var bw=Math.round(br.width)||(w<480?204:224),bh=Math.round(br.height)||(mobile?52:86);
      var margin=mobile&&w<=360?12:16,form=rect(active);
      var nav=document.querySelector(".navbar-main");
      var navBottom=nav?Math.max(margin,Math.round(nav.getBoundingClientRect().bottom+12)):margin;
      var safeTop=Math.max(top+margin,navBottom);
      var midY=Math.max(safeTop,Math.min(top+Math.round(height*0.5-bh/2),top+height-bh-margin));
      var botY=Math.max(safeTop,top+height-bh-margin);
      var wa=whatsapp.getBoundingClientRect();
      var aboveWaY=Math.max(safeTop,Math.round(wa.top-bh-14));
      var candidates=mobile?[
        {left:margin,top:Math.round(form.bottom+12)},
        {left:margin,top:Math.round(form.top-bh-12)},
        {left:margin,top:botY},
        {left:margin,top:safeTop},
        {left:w-bw-margin,top:safeTop}
      ]:[
        {left:form.right+18,top:Math.max(safeTop,Math.min(form.top+24,botY))},
        {left:form.right+18,top:Math.max(safeTop,Math.min(form.bottom-bh-16,botY))},
        {left:form.left-bw-18,top:Math.max(safeTop,Math.min(form.top+24,botY))},
        {left:form.left-bw-18,top:Math.max(safeTop,Math.min(form.bottom-bh-16,botY))},
        {left:form.left-bw-18,top:midY},
        {left:margin,top:botY},
        {left:w-bw-margin,top:aboveWaY},
        {left:margin,top:midY},
        {left:w-bw-margin,top:safeTop},
        {left:margin,top:safeTop}
      ];
      var popup=active.closest(".multi-step-form");
      var blockers=Array.prototype.slice.call(document.querySelectorAll('h1,h2,h3,h4,p,label,a,button,input,textarea,select,iframe,img,.navbar-main,.roque-whatsapp,.roque-privacy-note,.h-captcha,[role="alert"],[role="status"],.sd-question,.sd-close,.sd-nav,.sd-error,.sd-hint,.sd-progress,.sd-option,.sd-options,.w-checkbox,.w-radio'));
      var occupied=blockers.filter(function(el){
        if(bubble.contains(el))return false;
        if(popup&&popup.classList.contains("sd-open")&&!popup.contains(el))return false;
        var s=getComputedStyle(el),r=rect(el);
        return s.display!=="none"&&s.visibility!=="hidden"&&r.width>0&&r.height>0;
      }).map(rect);
      var pad=mobile?8:12,best=null;
      for(var i=0;i<candidates.length;i++){
        var c=candidates[i],box={left:c.left,right:c.left+bw,top:c.top,bottom:c.top+bh};
        if(box.left<margin||box.right>w-margin||box.top<top+margin||box.bottom>top+height-margin)continue;
        if(intersects(box,form,pad))continue;
        if(occupied.some(function(r){return intersects(box,r,pad)}))continue;
        best=c;break;
      }
      if(!best&&(mobile||popup)){
        var occupiedCore=blockers.filter(function(el){
          if(el.tagName==="IMG"||bubble.contains(el))return false;
          if(popup&&popup.classList.contains("sd-open")&&!popup.contains(el))return false;
          var s=getComputedStyle(el),r=rect(el);
          return s.display!=="none"&&s.visibility!=="hidden"&&r.width>0&&r.height>0;
        }).map(rect);
        var fallback=mobile?[
          {left:margin,top:botY},
          {left:margin,top:safeTop},
          {left:w-bw-margin,top:aboveWaY},
          {left:margin,top:Math.round(form.bottom-bh-8)}
        ]:[
          {left:margin,top:botY},
          {left:w-bw-margin,top:aboveWaY},
          {left:margin,top:safeTop},
          {left:w-bw-margin,top:safeTop}
        ];
        for(var j=0;j<fallback.length;j++){
          var fc=fallback[j],fbox={left:fc.left,right:fc.left+bw,top:fc.top,bottom:fc.top+bh};
          if(fbox.left<margin||fbox.right>w-margin||fbox.top<top+margin||fbox.bottom>top+height-margin)continue;
          if(occupiedCore.some(function(r){return intersects(fbox,r,pad)}))continue;
          best=fc;break;
        }
      }
      if(!best){hide();return}
      bubble.style.left=Math.round(best.left)+"px";
      bubble.style.top=Math.round(best.top)+"px";
      var newlyVisible=!bubble.classList.contains("is-visible");
      bubble.classList.add("is-visible");
      if(newlyVisible){setTimeout(schedule,350);setTimeout(schedule,1000);setTimeout(schedule,2000)}
    }
    function schedule(){if(frame)return;frame=requestAnimationFrame(function(){frame=0;place()})}
    function interact(form){
      if(dismissed||form.dataset.roqueCompleted==="true")return;
      active=form;started=true;lastActivity=Date.now();hide();clearTimer();
      if(visible(form))timer=setTimeout(function(){timer=0;if(Date.now()-lastActivity>=5000)place()},5000);
    }
    forms.forEach(function(form){
      form.addEventListener("input",function(){interact(form)});
      form.addEventListener("change",function(){interact(form)});
      form.addEventListener("keydown",function(){if(started&&active===form)interact(form)});
      form.addEventListener("pointerdown",function(){if(started&&active===form)interact(form)});
      form.addEventListener("roque:success",function(){hide();clearTimer();started=false});
    });
    var homePopup=document.querySelector(".multi-step-form");
    if(homePopup)new MutationObserver(function(){if(!homePopup.classList.contains("sd-open")){hide();clearTimer();started=false}else if(active&&!active.closest(".multi-step-form")){hide();clearTimer();started=false}}).observe(homePopup,{attributes:true,attributeFilter:["class"]});
    new MutationObserver(function(){if(document.documentElement.classList.contains("rq-menu-open"))hide();else schedule()}).observe(document.documentElement,{attributes:true,attributeFilter:["class"]});
    bubble.querySelector("button").addEventListener("click",function(){dismissed=true;hide();clearTimer()});
    window.addEventListener("scroll",schedule,{passive:true});
    window.addEventListener("resize",schedule,{passive:true});
    if(window.visualViewport){visualViewport.addEventListener("resize",schedule,{passive:true});visualViewport.addEventListener("scroll",schedule,{passive:true})}
    document.addEventListener("visibilitychange",function(){if(document.hidden)hide();else schedule()});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
