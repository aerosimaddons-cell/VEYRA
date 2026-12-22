/* VEYRA service hubs. Loads last; player code in app.js is untouched. */
(()=>{
const root=$('#providerHub'),make=(c,h='')=>{const e=document.createElement('div');e.className=c;e.innerHTML=h;return e};
const COLORS={netflix:'#e50914',shahid:'#19d3a2',shahidvip:'#19d3a2',disneyplus:'#2f7bff',appletv:'#d9dde6',appletvplus:'#d9dde6',amazonprimevideo:'#1aa9ff',osn:'#b45cff',osnplus:'#b45cff',crunchyroll:'#ff7a1a',mubi:'#4a6bff',starzplay:'#22c7c7',tod:'#c6f432',watchit:'#ffb020'};
const ROWS=[['trend','Trending','Popular releases from the past year'],['popular','Popular','Most voted on TMDB'],['top','Top rated','At least 100 votes'],['fresh','Recently added','Newest releases; services don’t publish the date a title was added']];
let svc,kind='movie',genre='',run=0,page=1,q='',timer;
const dk=()=>kind==='movie'?'primary_release_date':'first_air_date';
const day=n=>new Date(Date.now()-n*864e5).toISOString().slice(0,10);
const base=(extra={})=>({watch_region:'EG',with_watch_providers:String(svc.provider_id),with_watch_monetization_types:'flatrate',include_adult:'false',...(genre&&{with_genres:genre}),...extra});
const params=k=>base({trend:{sort_by:'popularity.desc',[dk()+'.gte']:day(365),[dk()+'.lte']:day(0)},popular:{sort_by:'vote_count.desc'},top:{sort_by:'vote_average.desc','vote_count.gte':'100'},fresh:{sort_by:dk()+'.desc',[dk()+'.lte']:day(0)}}[k]);
async function play(id,type){try{openWatch(await tmdb(`/${type}/${id}`),type)}catch(e){toast(e.message)}}
const prevCard=card;
card=(x,type)=>{const el=prevCard(x,type),t=x.media_type||x.type||type,w=el.querySelector('.poster-wrap');
 if(w){const a=make('vx-actions','<button aria-label="Play">▶</button><button aria-label="More info">ⓘ</button>');a.children[0].onclick=()=>play(x.id,t);a.children[1].onclick=()=>showDetails(x.id,t);w.append(a)}return el};
const fail=(box,e,retry)=>{box.innerHTML=`<p class="empty-state">${escapeHtml(e.message)} <button class="btn btn-glass">Try again</button></p>`;box.querySelector('button').onclick=retry};
function shell(){
 const logo=p=>p.logo_path?`<img src="${IMG}w154${p.logo_path}" alt="${escapeHtml(p.provider_name)} logo">`:escapeHtml(p.provider_name);
 root.innerHTML=`<div class="hub-head"><button class="btn btn-glass hub-back">‹ All services</button><div class="hub-logo">${logo(svc)}</div><h1>${escapeHtml(svc.provider_name)}</h1></div>
<nav class="hub-switch" aria-label="Switch service">${serviceDirectory.map(p=>`<button data-id="${p.provider_id}" class="${p===svc?'on':''}" title="${escapeHtml(p.provider_name)}">${logo(p)}</button>`).join('')}</nav>
<div class="hub-hero"></div>
<div class="hub-bar"><button data-kind="movie">Movies</button><button data-kind="tv">TV Shows</button><input type="search" placeholder="Search ${escapeHtml(svc.provider_name)}" aria-label="Search this service"><button class="hub-all">Browse all</button></div>
<div class="hub-genres"></div><div class="hub-body"></div>`;
 root.querySelector('.hub-back').onclick=()=>location.hash='services';
 root.querySelector('.hub-switch').onclick=e=>{const b=e.target.closest('button');if(b)openServiceHub(serviceDirectory.find(p=>p.provider_id==b.dataset.id))};
 root.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{kind=b.dataset.kind;genre='';q='';root.querySelector('input').value='';load()});
 root.querySelector('input').oninput=e=>{clearTimeout(timer);timer=setTimeout(()=>{q=e.target.value.trim();q?search():rows()},400)};
 root.querySelector('.hub-all').onclick=()=>browse();
 const on=root.querySelector('.hub-switch .on');if(on)on.parentElement.scrollLeft=on.offsetLeft-80;
}
function load(){root.querySelectorAll('[data-kind]').forEach(b=>b.classList.toggle('on',b.dataset.kind===kind));genres();hero();rows()}
async function genres(){const box=root.querySelector('.hub-genres'),k=kind;try{const d=await tmdb(`/${k}/genre/list`);if(k!==kind)return;
 box.innerHTML=[{id:'',name:'All genres'},...d.genres].map(g=>`<button class="genre-chip${String(g.id)===genre?' active':''}" data-g="${g.id}">${escapeHtml(g.name)}</button>`).join('');
 box.onclick=e=>{const b=e.target.closest('button');if(!b)return;genre=b.dataset.g;q='';root.querySelector('input').value='';[...box.children].forEach(c=>c.classList.toggle('active',c===b));hero();rows()}}catch(e){fail(box,e,genres)}}
let heroRun=0;
async function hero(){const box=root.querySelector('.hub-hero'),mine=++heroRun,t=kind;box.innerHTML='';box.style.backgroundImage='';box.hidden=false;
 try{const d=await tmdb(`/discover/${t}`,params('trend'));if(mine!==heroRun)return;const x=d.results.find(r=>r.backdrop_path);if(!x){box.hidden=true;return}
 box.style.backgroundImage=`url('${image(x.backdrop_path,'w1280')}')`;
 box.innerHTML=`<div><h2>${escapeHtml(titleOf(x))}</h2><p>${escapeHtml(x.overview||'')}</p><button class="btn btn-light">▶ Play</button> <button class="btn btn-glass">ⓘ More info</button></div>`;
 const [a,b]=box.querySelectorAll('button');a.onclick=()=>play(x.id,t);b.onclick=()=>showDetails(x.id,t)}catch(e){fail(box,e,hero)}}
function rows(){const mine=++run,body=root.querySelector('.hub-body'),t=kind;body.innerHTML='';
 ROWS.forEach(([k,name,note])=>{const s=make('hub-row',`<div class="section-top"><div><h2>${name}</h2><small>${note}</small></div><div class="arrows"><button class="icon-button" data-d="-1" aria-label="Scroll left">‹</button><button class="icon-button" data-d="1" aria-label="Scroll right">›</button><button class="btn btn-glass">Browse all</button></div></div><div class="rail" id="hub-${k}"><div class="hub-skel"></div></div>`);
  body.append(s);const rail=s.querySelector('.rail');
  s.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>rail.scrollBy({left:b.dataset.d*rail.clientWidth*.85,behavior:'smooth'}));
  s.querySelector('.btn').onclick=()=>browse(k);
  const get=async()=>{try{const d=await tmdb(`/discover/${t}`,params(k));if(mine===run)renderRail('#hub-'+k,d.results,t)}catch(e){if(mine===run)fail(rail,e,get)}};get()})}
function browse(sort='popular'){const mine=++run,body=root.querySelector('.hub-body'),t=kind;page=1;q='';
 body.innerHTML=`<div class="section-top"><h2>All ${t==='tv'?'TV shows':'movies'}</h2><div class="arrows"><select aria-label="Sort">${ROWS.map(r=>`<option value="${r[0]}"${r[0]===sort?' selected':''}>${r[1]}</option>`).join('')}</select><button class="btn btn-glass">Back to rows</button></div></div><div class="hub-grid"></div><button class="btn btn-glass hub-more">Load more</button>`;
 const grid=body.querySelector('.hub-grid'),more=body.querySelector('.hub-more');
 body.querySelector('select').onchange=e=>browse(e.target.value);body.querySelector('.arrows button').onclick=rows;
 const next=async()=>{more.disabled=true;try{const d=await tmdb(`/discover/${t}`,{...params(sort),page:String(page)});if(mine!==run)return;d.results.forEach(x=>grid.append(card(x,t)));if(!grid.children.length)grid.innerHTML='<p class="empty-state">No titles match. Choose another genre.</p>';more.hidden=page>=Math.min(d.total_pages,500);page++}catch(e){toast(e.message)}more.disabled=false};
 more.onclick=next;next()}
/* TMDB search has no service filter, so check each match's Egypt availability */
async function search(){const mine=++run,body=root.querySelector('.hub-body'),t=kind,term=q;body.innerHTML='<p class="empty-state">Searching…</p>';
 try{const d=await tmdb('/search/multi',{query:term,include_adult:'false'});
 const found=await Promise.all(d.results.filter(x=>x.media_type===t).map(async x=>{try{const p=await tmdb(`/${t}/${x.id}/watch/providers`);return p.results?.EG?.flatrate?.some(f=>f.provider_id===svc.provider_id)&&x}catch{return false}}));
 if(mine!==run)return;const hits=found.filter(Boolean);body.innerHTML=hits.length?'<div class="hub-grid"></div>':`<p class="empty-state">No matches for “${escapeHtml(term)}” in the top results on ${escapeHtml(svc.provider_name)}. Try a fuller title.</p>`;
 hits.forEach(x=>body.firstChild.append(card(x,t)))}catch(e){if(mine===run)fail(body,e,search)}}
openServiceHub=p=>{svc=p;kind='movie';genre='';q='';sessionStorage.setItem('veyra-svc',p.provider_id);
 const key=normalizeServiceName(p.provider_name);let h=0;for(const c of key)h=(h*31+c.charCodeAt(0))%360;
 root.style.setProperty('--hub',COLORS[key]||`hsl(${h} 75% 60%)`);
 shell();load();root.classList.remove('hub-in');void root.offsetWidth;root.classList.add('hub-in');
 if(location.hash!=='#providerHub')location.hash='providerHub';else scrollTo(0,0)};
root.innerHTML='<p class="empty-state">Choose a service from Streaming services.</p>';
new MutationObserver((_,o)=>{if(!serviceDirectory.length)return;o.disconnect();const p=serviceDirectory.find(p=>p.provider_id==sessionStorage.getItem('veyra-svc'));if(p&&location.hash==='#providerHub')openServiceHub(p)}).observe($('#serviceGrid'),{childList:true});
/* Include services TMDB lists only for TV, and keep Shahid near the front */
const prevDir=renderServiceDirectory;let merged=false;
async function addTvServices(){if(merged||!serviceDirectory.length)return;merged=true;
 try{const d=await tmdb('/watch/providers/tv',{watch_region:'EG',language:'en-US'});
 (d.results||[]).forEach(p=>{if(!serviceDirectory.some(s=>s.provider_id===p.provider_id)){serviceDirectory.push(p);serviceProviderIds[p.provider_name]=p.provider_id}})}catch{}
 const i=serviceDirectory.findIndex(p=>/shahid/i.test(p.provider_name));if(i>1)serviceDirectory.splice(1,0,...serviceDirectory.splice(i,1));
 prevDir()}
new MutationObserver((_,o)=>{if(serviceDirectory.length){o.disconnect();addTvServices()}}).observe($('#serviceGrid'),{childList:true});
addTvServices();
})();
