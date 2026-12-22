(()=>{
 const root=document.documentElement, host=document.querySelector('.holiday-snow'), bar=document.querySelector('.veyra-topbar');
 if(!host||!bar)return;
 host.replaceChildren();
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');host.appendChild(canvas);
 const ctx=canvas.getContext('2d');
 const btn=document.createElement('button');btn.className='holiday-toggle';btn.type='button';btn.textContent='❄';btn.title='Toggle snowfall';btn.setAttribute('aria-label','Toggle snowfall');bar.appendChild(btn);
 let enabled=true;try{enabled=localStorage.getItem('veyraSnow')!=='off'}catch(e){}
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 let w=0,h=0,particles=[],frame=0,last=0;
 function resize(){w=innerWidth;h=innerHeight;const d=1;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);canvas.style.width=w+'px';canvas.style.height=h+'px';if(ctx)ctx.setTransform(d,0,0,d,0,0);particles=Array.from({length:Math.min(55,Math.max(20,Math.round(w*h/30000)))},()=>({x:Math.random()*w,y:Math.random()*h,r:1+Math.random()*2.4,s:16+Math.random()*34,phase:Math.random()*6.28,alpha:.35+Math.random()*.55}));}
 function draw(t){if(!enabled||reduced.matches||root.dataset.motion==='off'||document.hidden){frame=0;last=0;return}if(last&&t-last<32){frame=requestAnimationFrame(draw);return}const dt=last?Math.min((t-last)/1000,.05):0;last=t;ctx.clearRect(0,0,w,h);for(const p of particles){p.y+=p.s*dt;p.x+=Math.sin(t/1800+p.phase)*9*dt;if(p.y>h+5){p.y=-5;p.x=Math.random()*w}if(p.x< -5)p.x=w+5;if(p.x>w+5)p.x=-5;ctx.beginPath();ctx.fillStyle=`rgba(255,255,255,${p.alpha})`;ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()}frame=requestAnimationFrame(draw)}
 function apply(){root.dataset.snow=enabled?'on':'off';btn.setAttribute('aria-pressed',String(enabled));btn.title=enabled?'Turn snow off':'Turn snow on';btn.setAttribute('aria-label',btn.title);if(frame)cancelAnimationFrame(frame);frame=0;last=0;if(ctx)ctx.clearRect(0,0,w,h);if(ctx&&enabled&&!reduced.matches&&root.dataset.motion!=='off'&&!document.hidden)frame=requestAnimationFrame(draw);}
 btn.addEventListener('click',()=>{enabled=!enabled;try{localStorage.setItem('veyraSnow',enabled?'on':'off')}catch(e){}apply()});
 addEventListener('resize',()=>{resize();apply()});document.addEventListener('visibilitychange',apply);reduced.addEventListener('change',apply);new MutationObserver(apply).observe(root,{attributes:true,attributeFilter:['data-motion']});resize();apply();
})();
