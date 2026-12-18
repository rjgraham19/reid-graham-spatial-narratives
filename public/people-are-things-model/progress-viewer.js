(() => {
 const host=document.querySelector('.viewport'),buttons=[...document.querySelectorAll('.step')],slider=document.querySelector('#timeline'),rail=document.querySelector('.scrubber'),status=document.querySelector('#status');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=960;canvas.className='scene';canvas.setAttribute('aria-hidden','true');
 const ctx=canvas.getContext('2d',{alpha:false});
 const duration=24,segment=8,fade=2.4;
 let images=[],time=0,weights=[1,0,0],ready=false,visible=true,last=null,raf=0,scrubbing=false,paused=false,manual=null,current=-1;
 function at(t){const i=Math.min(2,Math.floor(t/segment)),local=t-i*segment,p=Math.max(0,Math.min(1,(local-(segment-fade))/fade)),mix=p*p*(3-2*p);const w=[0,0,0];w[i]=1-mix;w[(i+1)%3]+=mix;return w;}
 function paint(w){
  weights=w;ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,1920,960);ctx.globalCompositeOperation='lighter';
  images.forEach((im,i)=>{if(w[i]>.00001){ctx.globalAlpha=w[i];ctx.drawImage(im,0,0,1920,960);}});ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 }
 function ui(){
  slider.value=String(time);rail.style.setProperty('--progress',`${time/duration*100}%`);
  const part=Math.min(2,Math.floor(time/segment));
  if(part!==current){current=part;buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===part)));host.setAttribute('aria-label',`Part ${part+1} arrangement`);}
  slider.setAttribute('aria-valuetext',`Part ${part+1}, ${Math.round(time/duration*100)} percent`);
 }
 function wake(){if(ready&&!raf&&visible&&!document.hidden&&(manual||(!reduced.matches&&!paused&&!scrubbing))){last=null;raf=requestAnimationFrame(tick);}}
 function tick(now){
  raf=0;if(!visible||document.hidden){last=null;return;}
  const dt=last===null?0:Math.min(now-last,100)/1000;last=now;
  if(!reduced.matches&&!paused&&!scrubbing)time=(time+dt)%duration;
  let next=at(time);
  if(manual){manual.elapsed+=dt;const p=Math.min(1,manual.elapsed/.32),e=p*p*(3-2*p);next=manual.from.map((v,i)=>v*(1-e)+next[i]*e);if(p===1)manual=null;}
  if(next.some((v,i)=>Math.abs(v-weights[i])>.00001))paint(next);
  ui();if(manual||(!reduced.matches&&!paused&&!scrubbing))raf=requestAnimationFrame(tick);
 }
 function seek(t,soft=false){if(!ready)return;time=Math.max(0,Math.min(duration-.001,t));manual=soft&&!reduced.matches?{from:weights.slice(),elapsed:0}:null;if(!manual)paint(at(time));ui();wake();}
 buttons.forEach((b,i)=>b.addEventListener('click',()=>seek(i*segment,true)));
 document.querySelector('.progression').addEventListener('keydown',e=>{const i=buttons.indexOf(document.activeElement),map={ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2};if(!(e.key in map))return;e.preventDefault();buttons[map[e.key]].focus();seek(map[e.key]*segment,true);});
 slider.addEventListener('pointerdown',()=>{scrubbing=true;});
 window.addEventListener('pointerup',()=>{scrubbing=false;wake();});window.addEventListener('pointercancel',()=>{scrubbing=false;wake();});
 slider.addEventListener('input',()=>seek(Number(slider.value)));
 // Space provides keyboard pause without adding permanent interface text.
 host.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();paused=!paused;wake();}});
 document.addEventListener('visibilitychange',()=>{last=null;wake();});
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;last=null;wake();},{threshold:.08}).observe(host);
 reduced.addEventListener('change',()=>{manual=null;if(reduced.matches)seek(Math.floor(time/segment)*segment);else wake();});
 Promise.all([1,2,3].map(async i=>{const im=new Image();im.src=`stage-${i}.webp`;await im.decode();return im;})).then(loaded=>{
  images=loaded;host.append(canvas);ready=true;paint(at(time));buttons.forEach(b=>b.disabled=false);slider.disabled=false;status.textContent='';ui();wake();
 }).catch(()=>{status.textContent='Views could not load. Refresh to retry.';});
 // Embedded: tell the portfolio page how tall this document is, so its frame
 // fits the model plus (on phones) the controls row beneath it.
 if(document.documentElement.classList.contains('embedded')&&parent!==window){
  const study=document.querySelector('.study');let sent=0;
  const post=()=>{const h=Math.ceil(study.getBoundingClientRect().height);if(h&&h!==sent){sent=h;parent.postMessage({type:'pat-model-height',height:h},location.origin);}};
  new ResizeObserver(post).observe(study);post();
 }
})();
