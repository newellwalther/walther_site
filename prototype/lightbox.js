/* Prototype lightbox: progressive enhancement over the plain grid. */
(function(){
  var links=[].slice.call(document.querySelectorAll('#grid a')); if(!links.length)return;
  var items=links.map(function(a){var im=a.querySelector('img');var s=im.srcset.split(',').pop().trim().split(' ')[0];
    return{href:a.getAttribute('href'),id:a.getAttribute('href').replace(/\/$/,''),src:s,title:a.querySelector('em').textContent,cap:a.querySelector('.cap').textContent.replace(a.querySelector('em').textContent,'').trim()}});
  var lb=document.createElement('div');lb.className='lb';lb.hidden=true;lb.setAttribute('role','dialog');lb.setAttribute('aria-modal','true');lb.setAttribute('aria-label','Image viewer');
  lb.innerHTML='<div class="lb-stage"><img alt=""></div><div class="lb-bar"><div><em></em><br><span class="c"></span></div><nav><span class="lb-count"></span><button data-p aria-label="Previous">&larr;</button><button data-n aria-label="Next">&rarr;</button><a class="more" href="#">More information / share</a><button data-x aria-label="Close">Close</button></nav></div>';
  document.body.appendChild(lb);
  var img=lb.querySelector('img'),stage=lb.querySelector('.lb-stage'),cur=-1,last;
  function pre(i){var it=items[(i+items.length)%items.length];var p=new Image();p.src=it.src}
  function show(i,push){cur=(i+items.length)%items.length;var it=items[cur];img.src=it.src;img.alt=it.title;
    lb.querySelector('em').textContent=it.title;lb.querySelector('.c').textContent=it.cap;lb.querySelector('.lb-count').textContent=(cur+1)+' / '+items.length;
    lb.querySelector('.more').href=it.href;lb.classList.remove('zoom');pre(cur+1);pre(cur-1);
    /* real build: history.pushState to the work URL; prototype uses the hash */
    if(push!==false)history[lb.hidden?'pushState':'replaceState'](null,'','#'+it.id);}
  function open(i){last=document.activeElement;lb.hidden=false;document.body.style.overflow='hidden';show(i);lb.querySelector('[data-x]').focus()}
  function close(push){lb.hidden=true;document.body.style.overflow='';if(push!==false&&location.hash)history.pushState(null,'',location.pathname);if(last)last.focus()}
  links.forEach(function(a,i){a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();open(i)})});
  lb.querySelector('[data-p]').onclick=function(){show(cur-1)};lb.querySelector('[data-n]').onclick=function(){show(cur+1)};lb.querySelector('[data-x]').onclick=function(){close()};
  document.addEventListener('keydown',function(e){if(lb.hidden)return;if(e.key==='Escape')close();else if(e.key==='ArrowRight')show(cur+1);else if(e.key==='ArrowLeft')show(cur-1)});
  stage.addEventListener('click',function(e){lb.classList.toggle('zoom')});
  var x0,y0;stage.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
  stage.addEventListener('touchend',function(e){if(lb.classList.contains('zoom'))return;var dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)){show(cur+(dx<0?1:-1));e.preventDefault()}});
  function fromHash(){var h=location.hash.slice(1);var i=items.findIndex(function(t){return t.id===h});if(i>=0){lb.hidden=false;document.body.style.overflow='hidden';show(i,false)}else if(!lb.hidden)close(false)}
  window.addEventListener('popstate',fromHash);fromHash();
})();
