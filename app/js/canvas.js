(function () {
  'use strict';
  try {
    var MF = window.MF = window.MF || {};
    function rounded(ctx, x, y, w, h, r) { try { ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); } catch (e) {} }
    function periodo(ctx,c,d){
      var L=function(t,px,x,y,col){ctx.font='900 '+px+'px "Inter Display", Inter, sans-serif';if('letterSpacing' in ctx)ctx.letterSpacing=(-px*.045)+'px';if('wordSpacing' in ctx)ctx.wordSpacing=(px*.07)+'px';ctx.fillStyle=col||'#F3F1EC';ctx.fillText(t,x,y);return ctx.measureText(t).width;};
      ctx.textBaseline='alphabetic';L(d.titulo+',',88,90,420);
      var px=230;ctx.font='900 '+px+'px "Inter Display", Inter, sans-serif';while(px>90&&ctx.measureText(d.cifra).width>940){px-=8;ctx.font='900 '+px+'px "Inter Display", Inter, sans-serif';}
      L(d.cifra,px,82,470+px);var y=470+px+150,w;L('para',104,90,y);ctx.font='900 104px "Inter Display", Inter, sans-serif';var x=90+ctx.measureText('para ').width;w=ctx.measureText('mí.').width;ctx.fillStyle='#F3F1EC';rounded(ctx,x+8,y-98,w+60,134,26);ctx.fill();L('mí.',104,x+38,y,'#141312');
      for(var i=0;i<Math.min(31,d.dias);i++){ctx.fillStyle='#E9C894';rounded(ctx,90+(i%16)*56,y+130+Math.floor(i/16)*56,40,40,11);ctx.fill();}
      if('letterSpacing' in ctx)ctx.letterSpacing='0px';if('wordSpacing' in ctx)ctx.wordSpacing='0px';ctx.fillStyle='#F3F1EC';ctx.font='400 38px Inter, sans-serif';ctx.fillText(d.dias+(d.dias===1?' día encendido':' días encendidos')+' · estimación',90,y+130+(d.dias>16?112:d.dias?56:0)+60);
      ctx.font='600 38px Inter, sans-serif';ctx.fillText('modo foco',90,1700);return c;
    }
    // Este generador recibe solo métricas elegidas; excluye porqué, carta y momentos de riesgo.
    function makeCanvas(data, symbol, fondo) {
      try {
        var c=document.createElement('canvas'), ctx=c.getContext('2d'); if(!ctx) throw new Error('canvas'); c.width=1080;c.height=1920;
        // el mismo mundo de los reels: casi negro, con el amanecer asomando abajo
        ctx.fillStyle='#0D0C0B';ctx.fillRect(0,0,c.width,c.height);
        if(fondo){ctx.globalAlpha=.8;ctx.drawImage(fondo,0,760,1080,1920);ctx.globalAlpha=1;var g=ctx.createLinearGradient(0,760,0,1920);g.addColorStop(0,'#0D0C0B');g.addColorStop(.45,'rgba(13,12,11,.55)');g.addColorStop(1,'rgba(13,12,11,.35)');ctx.fillStyle=g;ctx.fillRect(0,750,1080,1170);}
        if(data.kind==='periodo')return periodo(ctx,c,data);
        ctx.textBaseline='top';ctx.textAlign='left';ctx.fillStyle='#BDB8B0';ctx.font='600 55px "Inter Display", Inter, sans-serif';ctx.fillText('modo',145,128);ctx.fillStyle='#F3F1EC';ctx.fillText('foco',300,128);
        // Símbolo vectorial de respaldo: mantiene la composición aunque file:// bloquee la imagen SVG.
        ctx.strokeStyle='#BDB8B0';ctx.lineWidth=7;ctx.beginPath();ctx.arc(103,157,24,-1.15,1.15);ctx.stroke();ctx.beginPath();ctx.arc(103,157,14,-1.15,1.15);ctx.stroke();ctx.fillStyle='#F3F1EC';ctx.beginPath();ctx.arc(103,157,5,0,Math.PI*2);ctx.fill();
        try { if(symbol&&location.protocol!=='file:')ctx.drawImage(symbol,68,122,70,70); } catch(e){}
        ctx.fillStyle='#BDB8B0';ctx.font='600 28px "Inter", sans-serif';ctx.fillText(data.kind==='reto30'?'reto completado':'mi reto de 3 días',145,330);
        ctx.fillStyle='#F3F1EC';ctx.font='900 84px "Inter Display", Inter, sans-serif';
        var lines=data.headline||'he recuperado '+data.hours+' h';var chunks=lines.split('\n');chunks.forEach(function(line,j){ctx.fillText(line,145,470+j*108,{maxWidth:790});});
        ctx.font='600 34px "Inter", sans-serif';ctx.fillStyle='#F3F1EC';ctx.fillText('estimación',145,Math.min(770,490+chunks.length*108));
        ctx.fillStyle='#BDB8B0';ctx.font='500 43px "Inter", sans-serif';ctx.fillText(data.days+' días hechos',145,900);
        ctx.fillStyle='#141312';rounded(ctx,145,1010,10,470,5);ctx.fill();
        var rows=data.rows||[];ctx.fillStyle='#BDB8B0';ctx.font='500 30px "Inter", sans-serif';rows.slice(0,4).forEach(function(row,i){ctx.fillText(row.label,190,1060+i*105);ctx.fillStyle='#F3F1EC';ctx.font='600 38px "Inter Display", Inter, sans-serif';ctx.fillText(row.value,190,1096+i*105);ctx.fillStyle='#BDB8B0';ctx.font='500 30px "Inter", sans-serif';});
        ctx.fillStyle='#BDB8B0';ctx.font='500 25px "Inter", sans-serif';ctx.fillText('modo foco · tus datos se quedan en tu móvil',145,1690);
        return c;
      } catch(e) { throw e; }
    }
    MF.CanvasCard={
      create:function(data){try{return Promise.resolve(document.fonts&&document.fonts.ready).then(function(){return new Promise(function(resolve){try{var symbol=new Image();symbol.onload=function(){resolve(symbol);};symbol.onerror=function(){resolve(null);};symbol.src='img/simbolo.svg';if(symbol.complete&&symbol.naturalWidth)resolve(symbol);}catch(e){resolve(null);}});}).then(function(symbol){return new Promise(function(ok){var f=new Image();f.onload=function(){ok(f);};f.onerror=function(){ok(null);};f.src='/video/horizonte-v.jpg';}).then(function(f){return makeCanvas(data,symbol,f);});}).then(function(c){return new Promise(function(resolve,reject){try{c.toBlob(function(b){if(b)resolve({blob:b,canvas:c});else reject(new Error('png'));},'image/png');}catch(e){reject(e);}});});}catch(e){return Promise.reject(e);}},
      show:function(data){try{return this.create(data).then(function(result){try{var url=URL.createObjectURL(result.blob), box=document.createElement('div');box.className='share-card-modal';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.innerHTML='<div class="share-card-content"><button type="button" class="btn" data-card-close>cerrar</button><img alt="Tarjeta de Modo Foco" src="'+url+'"><div class="actions"><button type="button" class="btn primary" data-card-share>compartir</button><a class="btn" download="modo-foco-tarjeta.png" href="'+url+'">descargar</a></div><p class="muted" role="status" data-card-status></p></div>';box.addEventListener('click',function(ev){try{if(ev.target===box||ev.target.closest('[data-card-close]')){URL.revokeObjectURL(url);box.remove();return;}if(ev.target.closest('[data-card-share]')){var file=new File([result.blob],'modo-foco-tarjeta.png',{type:'image/png'});if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]}))navigator.share({files:[file],title:'Modo Foco'}).catch(function(){});else if(navigator.share)navigator.share({title:'Modo Foco',url:url}).catch(function(){});else{var status=box.querySelector('[data-card-status]');status.textContent='La imagen está lista. Usa el botón descargar para guardarla.';}}}catch(e){var s=box.querySelector('[data-card-status]');if(s)s.textContent='No se ha podido compartir la tarjeta. Puedes descargarla.';}});document.body.appendChild(box);}catch(e){throw e;}});}catch(e){return Promise.reject(e);}}
    };
  } catch (e) { try { window.MF=window.MF||{};window.MF.CanvasCard={show:function(){return Promise.reject(e);}}; } catch(ignore){} }
})();
