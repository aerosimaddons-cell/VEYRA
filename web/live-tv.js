(()=>{
const $=id=>document.getElementById(id);
let matches=[], busy=false, next=0, active=false, timer;
const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
function url(v){try{const u=new URL(v);return u.protocol==="https:"&&u.hostname==="offside.st"&&u.pathname.startsWith("/embed/")?u.href:""}catch{return ""}}
function close(){ $("liveFrame").replaceChildren();$("livePlayer").hidden=true; }
function play(m){close();$("liveTitle").textContent=m.title;$("livePlayer").hidden=false;
 const sources=(m.sources||[]).filter(s=>url(s.embed_url));if(!sources.length&&url(m.embed_url))sources.push({name:"Main",embed_url:m.embed_url});
 function load(src){const f=document.createElement("iframe");f.src=url(src);f.allow="autoplay; fullscreen; picture-in-picture; encrypted-media";f.allowFullscreen=true;f.referrerPolicy="strict-origin-when-cross-origin";$("liveFrame").replaceChildren(f)}
 $("liveSources").replaceChildren();sources.forEach((s,i)=>{const b=el("button",s.name||`Source ${i+1}`);b.onclick=()=>load(s.embed_url);$("liveSources").append(b)});
 if(sources.length)load(sources[0].embed_url);$("livePlayer").scrollIntoView({behavior:"smooth",block:"start"});
}
const $$=(cls,...kids)=>{const n=document.createElement("div");n.className=cls;n.append(...kids);return n};
const btn=(text,cls,fn)=>{const b=el("button",text);b.type="button";b.className=cls;b.onclick=fn;return b};
const page=$("live-tv");
page.replaceChildren(...["lvHero","lvTiles","lvMsg","livePlayer","lvRows"].map(id=>{const n=$$("");n.id=id;return n}));
$("livePlayer").hidden=true;
const title=el("h2",""),sources=$$("lv-sources"),frame=$$("");title.id="liveTitle";sources.id="liveSources";frame.id="liveFrame";
$("livePlayer").append(btn("Close player","lv-more",close),title,sources,frame);
const playable=m=>!!(m.has_stream&&url(m.embed_url)),live=m=>m.status==="live";
// Locally bundled outline sport icons, drawn on a 24px grid.
const paths={
all:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
live:'<circle cx="12" cy="12" r="2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4m8.4-8.4a6 6 0 0 1 0 8.4M4.5 4.5a10.6 10.6 0 0 0 0 15m15-15a10.6 10.6 0 0 1 0 15"/>',
football:'<circle cx="12" cy="12" r="9"/><path d="m12 8 4 3-1.5 4.5h-5L8 11zM12 8V3m4 8 4.5-2M14.5 15.5l3 4m-8-4-3 4M8 11 3.5 9"/>',
basketball:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.5 5.5c7 4 7 9 0 13m13-13c-7 4-7 9 0 13"/>',
"american football":'<path d="M3 21C1 9 9 1 21 3c2 12-6 20-18 18zM7 17 17 7m-8 6 2 2m0-4 2 2m0-4 2 2M4 15l5 5M15 4l5 5"/>',
darts:'<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="4"/><path d="m11 13 8-8m-2 0 2-3 1 2 2 1-3 2"/>',
hockey:'<path d="m5 3 11 15 4-1 1 3-6 1L3 5m16-2L8 18l-4-1-1 3 6 1L21 5"/>',
"ice hockey":'<path d="m5 3 11 15 4-1 1 3-6 1L3 5m16-2L8 18l-4-1-1 3 6 1L21 5"/>',
mma:'<path d="M6 13V8a2 2 0 0 1 3-1V5a2 2 0 0 1 3 0 2 2 0 0 1 3 1 2 2 0 0 1 3 2v5c0 4-2 6-4 7H9c-2-2-4-4-5-6s1-4 3-2l2 2m0-7v4m3-6v6m3-5v5M8 20h7"/>',
boxing:'<path d="M6 13V8a2 2 0 0 1 3-1V5a2 2 0 0 1 3 0 2 2 0 0 1 3 1 2 2 0 0 1 3 2v5c0 4-2 6-4 7H9c-2-2-4-4-5-6s1-4 3-2l2 2M8 20h7"/>',
tennis:'<circle cx="12" cy="12" r="9"/><path d="M5.5 5.5c8 1 12 5 13 13m-13 0c1-8 5-12 13-13"/>',
baseball:'<circle cx="12" cy="12" r="9"/><path d="M5 6c7 2 7 10 0 12m14-12c-7 2-7 10 0 12"/>',
motorsport:'<path d="M5 21V3m0 1c5-3 9 3 15 0v10c-6 3-10-3-15 0"/>'
};
const icon=s=>{const k=String(s||"").toLowerCase();return `<svg class="lv-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[k]||paths.all}</svg>`};
const cap=s=>s.replace(/\b\w/g,c=>c.toUpperCase());
const teams=m=>String(m.title||"Match").split(/\s+(?:vs?\.?)\s+/i);
const when=m=>{const d=new Date(m.starts_at);return isNaN(d)?"":d.toLocaleString([],{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})};
function crest(v){const i=document.createElement("img");i.alt="";i.loading="lazy";try{const u=new URL(v);if(u.protocol!=="https:")throw 0;i.src=u.href;i.onerror=()=>i.hidden=true}catch{i.hidden=true}return i}
function art(node,m){for(const v of [m.poster,m.image,m.thumbnail]){try{const u=new URL(v);if(u.protocol!=="https:")continue;node.style.setProperty("--art",`url("${u.href}")`);return}catch{}}}
let filter="",slide=0,drawn="";
function hero(){const box=$("lvHero"),top=matches.filter(m=>(!filter||filter==="live"||m.sport===filter)&&(filter!=="live"||live(m))).sort((a,b)=>(live(b)&&playable(b))-(live(a)&&playable(a))||(Date.parse(a.starts_at)||0)-(Date.parse(b.starts_at)||0)).slice(0,5);
 box.replaceChildren();if(!top.length)return;slide=(slide+top.length)%top.length;const m=top[slide],names=teams(m),s=$$("lv-slide");s.dataset.sport=m.sport||"";art(s,m);
 const lines=names.map((n,i)=>$$("lv-team",crest(i?m.away_logo:m.home_logo),el("h1",n+(i===0&&names.length>1?" v":""))));
 const meta=$$("lv-meta");if(live(m)){const tag=el("span","LIVE");tag.className="lv-live";meta.append(tag)}meta.append(el("strong",when(m)));
 const watch=btn(playable(m)?"▶ Watch":"Stream not ready","lv-watch",()=>play(m));watch.disabled=!playable(m);
 const more=btn("More","lv-more",()=>pick(m.sport||""));
 s.append($$("lv-match",$$("lv-sport",icon(m.sport)),$$("",...lines)),meta,el("p",m.league||m.sport||""),$$("lv-actions",watch,more));
 const dots=$$("lv-dots",...top.map((_,i)=>{const d=btn("",i===slide?"on":"",()=>{slide=i;hero()});d.setAttribute("aria-label",`Featured match ${i+1}`);return d}));
 const prev=btn("‹","lv-arrow prev",()=>{slide--;hero()}),next=btn("›","lv-arrow next",()=>{slide++;hero()});prev.setAttribute("aria-label","Previous");next.setAttribute("aria-label","Next");
 box.append(s,prev,next,dots)}
function card(m){const playOk=playable(m),c=btn("","lv-card",()=>play(m));c.disabled=!playOk;c.dataset.sport=m.sport||"";art(c,m);
 const tag=el("span",live(m)?"LIVE":when(m));tag.className=live(m)?"lv-live":"lv-time";const badge=icon(m.sport);badge.className="lv-badge";
 c.append(tag,$$("lv-crests",crest(m.home_logo),crest(m.away_logo)),el("b",teams(m).join(" v ")),el("small",[when(m),m.league||m.sport,playOk?"":"Not ready"].filter(Boolean).join(" • ")),badge);return c}
function row(name,list){const rail=$$("lv-rail",...list.map(card)),go=d=>rail.scrollBy({left:d*rail.clientWidth*.8,behavior:"smooth"});
 const a=btn("‹","lv-arrow prev",()=>go(-1)),b=btn("›","lv-arrow next",()=>go(1));a.setAttribute("aria-label",`Scroll ${name} left`);b.setAttribute("aria-label",`Scroll ${name} right`);
 return $$("lv-row",el("h2",name),$$("lv-wrap",rail,a,b))}
function pick(v){filter=v;slide=0;drawn="";render()}
function render(){const sig=filter+JSON.stringify(matches);if(sig===drawn)return;drawn=sig;hero();
 const sports=[...new Set(matches.map(m=>m.sport).filter(Boolean))];
 const tile=(v,ic,name,n)=>{const b=btn("",filter===v?"on":"",()=>pick(v));const glyph=document.createElement("span");glyph.innerHTML=ic;b.append(glyph,el("b",name),el("small",n));return b};
 $("lvTiles").replaceChildren(tile("",icon("all"),"All",matches.length),tile("live",icon("live"),"Live now",matches.filter(live).length),...sports.map(s=>tile(s,icon(s),cap(s),matches.filter(m=>m.sport===s).length)));
 const rows=[],now=matches.filter(m=>live(m)&&(!filter||filter==="live"||m.sport===filter));if(now.length)rows.push(row("Live Now",now));
 if(filter!=="live")for(const s of sports.filter(s=>!filter||s===filter)){const l=matches.filter(m=>m.sport===s&&!live(m));if(l.length)rows.push(row(cap(s),l))}
 $("lvRows").replaceChildren(...(rows.length?rows:[el("p","No matches right now. Choose another category.")]))}
setInterval(()=>{const r=document.documentElement;if(active&&!document.hidden&&r.dataset.motion!=="off"&&!matchMedia("(prefers-reduced-motion:reduce)").matches&&$("livePlayer").hidden&&!$("lvHero").matches(":hover,:focus-within")){slide++;hero()}},8000);
async function refresh(){if(busy||Date.now()<next)return;busy=true;$("lvMsg").textContent="Loading matches…";
 try{const r=await fetch("/api/live-matches");const data=await r.json();next=Date.now()+Math.max(30,data.retry_after||0)*1000;if(!r.ok)throw Error(data.error||"Feed unavailable");matches=data.matches||[];render();$("lvMsg").textContent=data.error?"Showing last available matches; feed temporarily unavailable.":data.stale?"Showing cached matches.":"Schedule updated."}
 catch(e){next=Math.max(next,Date.now()+30000);$("lvMsg").textContent=e.message||"Feed unavailable";}finally{busy=false;}}
function route(){const now=location.hash==="#live-tv";if(now&&!active){refresh();timer=setInterval(()=>{if(!document.hidden)refresh()},30000)}if(!now&&active){clearInterval(timer);close()}active=now}
document.addEventListener("click",e=>{if(e.target.closest('a[href="#live-tv"]')){setTimeout(route,0)}else if(e.target.closest("a[href^='#']"))setTimeout(route,0)});
addEventListener("hashchange",route);addEventListener("popstate",route);route();
})();
