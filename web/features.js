/* VEYRA features layer. Loads after app.js; playback code is untouched. */
(()=>{
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const make=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e};
const playable=x=>x.media_type==='movie'||x.media_type==='tv';
const watched=new Set(read('veyra-watched',[])),ratings=read('veyra-ratings',{});
const keyOf=(id,type)=>`${type}:${id}`;
let listFilter='all';

/* Sharper artwork: ask TMDB for larger files */
const baseImage=image;
image=(p,s='w500')=>baseImage(p,s);

/* Cards: hover synopsis, watched badge, live saved state */
const baseCard=card;
card=(x,type)=>{const el=baseCard(x,type),t=x.media_type||x.type||type;el.dataset.key=keyOf(x.id,t);el.tabIndex=0;
 const wrap=el.querySelector('.poster-wrap'),pic=wrap?.querySelector('img');
 if(!wrap)return el;
 if(pic&&x.backdrop_path)pic.src=baseImage(x.backdrop_path,'w500');
 if(x.overview)wrap.append(make('p','peek',escapeHtml(x.overview)));
 if(watched.has(el.dataset.key))wrap.append(make('span','seen','Watched'));
 el.onkeydown=e=>{if(e.key==='Enter'&&e.target===el)showDetails(x.id,t)};return el};
const baseToggle=toggleList;
toggleList=(x,type)=>{baseToggle(x,type);const on=state.watchlist.some(a=>a.id===x.id&&a.type===type);
 document.querySelectorAll(`[data-key="${keyOf(x.id,type)}"] .card-add`).forEach(b=>{b.textContent=on?'✓':'+';b.setAttribute('aria-label',on?'Remove from list':'Add to list')});fromList()};

/* Watchlist filters */
const tools=make('div','chips',[['all','All'],['movie','Movies'],['tv','Series'],['unseen','Not watched'],['seen','Watched']].map(([v,l])=>`<button class="genre-chip${v==='all'?' active':''}" data-f="${v}">${l}</button>`).join(''));
$('#watchlistRail').before(tools);
renderWatchlist=()=>renderRail('#watchlistRail',state.watchlist.filter(a=>{const s=watched.has(keyOf(a.id,a.type));return listFilter==='all'||(listFilter==='seen'?s:listFilter==='unseen'?!s:a.type===listFilter)}),'movie');
tools.onclick=e=>{const b=e.target.closest('button');if(!b)return;listFilter=b.dataset.f;[...tools.children].forEach(c=>c.classList.toggle('active',c===b));renderWatchlist()};

/* New shelves */
function shelf(id,title,before){const s=make('section','content-section compact',`<div class="section-top"><h2>${title}</h2></div><div class="rail" id="${id}"></div>`);$(before).before(s);return s}
const moods=[['Make me laugh','35'],['Edge of my seat','53'],['Bend my mind','878,9648'],['Family night','10751'],['True stories','99']];
const mood=shelf('moodRail','What are you in the mood for?','#genres');
const moodBar=make('div','chips',moods.map((m,i)=>`<button class="genre-chip" data-i="${i}">${m[0]}</button>`).join('')+'<button class="btn btn-light" data-i="surprise">Surprise me</button>');
$('#moodRail').before(moodBar);
let moodRun=0;
async function loadMood(i){const run=++moodRun;[...moodBar.children].forEach(c=>c.classList.toggle('active',c.dataset.i===String(i)));
 try{const d=await tmdb('/discover/movie',{with_genres:moods[i][1],sort_by:'popularity.desc','vote_count.gte':'300'});if(run===moodRun)renderRail('#moodRail',d.results,'movie')}catch(e){toast(e.message)}}
moodBar.onclick=async e=>{const i=e.target.closest('button')?.dataset.i;if(i===undefined)return;if(i!=='surprise')return loadMood(+i);
 try{const d=await tmdb('/discover/movie',{sort_by:'vote_average.desc','vote_count.gte':'1500',page:String(1+Math.random()*10|0)});const pool=d.results.filter(m=>!watched.has(keyOf(m.id,'movie')));const pick=pool[Math.random()*pool.length|0];if(pick)showDetails(pick.id,'movie')}catch(e){toast(e.message)}};

const saved=shelf('savedRail','From your list','#genres');saved.hidden=true;
async function fromList(){const seed=state.watchlist[0];saved.hidden=!seed;if(!seed)return;
 try{const d=await tmdb(`/${seed.type}/${seed.id}/similar`);saved.querySelector('h2').textContent=`Because you saved ${seed.title}`;renderRail('#savedRail',d.results,seed.type)}catch{saved.hidden=true}}

/* Browse filters */
const year=new Date().getFullYear();
const opt=(a)=>a.map(([v,l])=>`<option value="${v}">${l}</option>`).join('');
$('.browse-tools').insertAdjacentHTML('beforeend',`<select id="fYear" aria-label="Release year">${opt([['','Any year'],...Array.from({length:40},(_,i)=>[year-i,year-i])])}</select><select id="fRating" aria-label="Minimum rating">${opt([['','Any rating'],[6,'6 and up'],[7,'7 and up'],[8,'8 and up']])}</select><select id="fLang" aria-label="Original language">${opt([['','Any language'],['en','English'],['ar','Arabic'],['ko','Korean'],['ja','Japanese'],['fr','French'],['es','Spanish']])}</select>`);
let browseRun=0;
loadBrowse=async(reset=false)=>{if(reset){state.browsePage=1;state.browseItems=[]}const run=++browseRun,tv=state.browseType==='tv';let sort=$('#browseSort').value;if(tv)sort=sort.replace('primary_release_date','first_air_date');
 const q={with_genres:state.genre||'',sort_by:sort,page:String(state.browsePage),include_adult:'false'};
 if($('#fYear').value)q[tv?'first_air_date_year':'primary_release_year']=$('#fYear').value;
 if($('#fRating').value)q['vote_average.gte']=$('#fRating').value;
 if($('#fLang').value)q.with_original_language=$('#fLang').value;
 if($('#fRating').value||sort.startsWith('vote'))q['vote_count.gte']='100';
 try{const d=await tmdb(`/discover/${state.browseType}`,q);if(run!==browseRun)return;state.browseTotal=d.total_pages||1;state.browseItems=reset?d.results:state.browseItems.concat(d.results);renderRail('#genreRail',state.browseItems,state.browseType);$('#loadMore').hidden=state.browsePage>=state.browseTotal}catch(e){toast(e.message)}};
['#fYear','#fRating','#fLang'].forEach(s=>$(s).onchange=()=>loadBrowse(true));

/* Richer details: legal availability, credits, your rating, watched, share */
const baseDetails=showDetails;let opened='';
showDetails=async(id,type)=>{const key=opened=keyOf(id,type);await baseDetails(id,type);
 state.recent=state.recent.filter(r=>r.title!=='Loading…');saveRecent();renderRecent();
 const host=$('#detailContent .detail-body .hero-buttons');if(!host||opened!==key)return;
 const box=make('div','extra',`<button class="genre-chip" data-a="seen"></button><button class="genre-chip" data-a="share">Copy TMDB link</button><span class="stars">Your rating ${[1,2,3,4,5].map(n=>`<button data-n="${n}" aria-label="${n} stars">★</button>`).join('')}</span><div class="facts"></div>`);
 host.after(box);
 const paint=()=>{box.querySelector('[data-a=seen]').textContent=watched.has(key)?'✓ Watched':'Mark as watched';box.querySelectorAll('[data-n]').forEach(b=>b.classList.toggle('on',+b.dataset.n<=(ratings[key]||0)))};paint();
 box.onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.n){ratings[key]=+b.dataset.n;write('veyra-ratings',ratings)}
  else if(b.dataset.a==='seen'){watched.has(key)?watched.delete(key):watched.add(key);write('veyra-watched',[...watched]);renderWatchlist()}
  else{try{await navigator.clipboard.writeText(`https://www.themoviedb.org/${type}/${id}`);toast('Link copied')}catch{toast('Could not copy the link')}}
  paint()};
 try{const [d,p]=await Promise.all([tmdb(`/${type}/${id}`,{append_to_response:'credits'}),tmdb(`/${type}/${id}/watch/providers`)]);
  const region=(navigator.language.split('-')[1]||'US').toUpperCase(),here=p.results?.[region];
  const names=[...new Set([...(here?.flatrate||[]),...(here?.rent||[]),...(here?.buy||[])].map(x=>x.provider_name))];
  const by=type==='tv'?(d.created_by||[]).map(c=>c.name):(d.credits?.crew||[]).filter(c=>c.job==='Director').map(c=>c.name);
  const rows=[['Tagline',d.tagline],[type==='tv'?'Created by':'Directed by',by.join(', ')],['Status',d.status],['Language',d.spoken_languages?.map(l=>l.english_name).join(', ')],[`Official services (${region})`,names.join(', ')||'None listed by TMDB']];
  box.querySelector('.facts').innerHTML=rows.filter(r=>r[1]).map(r=>`<p><b>${escapeHtml(r[0])}</b> ${escapeHtml(r[1])}</p>`).join('')+(names.length?'<small>Availability data from JustWatch</small>':'')}catch{}};

/* Cinematic featured carousel */
async function spotlight(){try{const d=await tmdb('/trending/all/day'),list=d.results.filter(x=>playable(x)&&x.backdrop_path).slice(0,8);if(!list.length)return;
 const hero=$('#home'),content=$('.hero-content'),stage=$('#heroBackdrop'),still=matchMedia('(prefers-reduced-motion:reduce)');
 const meta=make('div','meta'),bar=make('div','spots',`<button class="step" data-s="-1" aria-label="Previous title">‹</button><div class="dots">${list.map((x,i)=>`<button data-i="${i}" aria-label="Show ${escapeHtml(titleOf(x))}"><i></i></button>`).join('')}</div><button class="step" data-s="1" aria-label="Next title">›</button><button class="step pause" aria-label="Pause rotation">❚❚</button>`);
 $('#heroOverview').before(meta);content.append(bar);
 stage.innerHTML='<div class="slide"></div><div class="slide"></div>';
 const dots=[...bar.querySelectorAll('[data-i]')],cache={},wait=ms=>new Promise(r=>setTimeout(r,ms));
 let n=0,token=0,layer=0,user=false,hover=false,inView=true;
 const sync=()=>hero.classList.toggle('held',user||hover||!inView||document.hidden||!hero.classList.contains('active')||!!document.querySelector('dialog[open]')||!!content.querySelector(':focus-visible'));
 const extra=(f)=>cache[f.id]||(cache[f.id]=tmdb(`/${f.media_type}/${f.id}`,{append_to_response:'images'}).catch(()=>{delete cache[f.id]}));
 const show=async i=>{const mine=++token;n=(i+list.length)%list.length;const f=list[n],t=f.media_type,score=(f.vote_average||0)/2,src=image(f.backdrop_path,'w1280');
  dots.forEach((b,j)=>{b.classList.remove('on');b.classList.toggle('past',j<n);b.removeAttribute('aria-current')});void bar.offsetWidth;dots[n].setAttribute('aria-current','true');
  content.classList.add('leaving');
  const img=new Image();img.src=src;
  const [x]=await Promise.all([Promise.race([extra(f),wait(900)]),Promise.race([img.decode().catch(()=>{}),wait(1500)]),wait(still.matches?0:260)]);
  if(mine!==token)return;
  layer^=1;[...stage.children].forEach((s,j)=>{if(j===layer)s.style.backgroundImage=`url("${src}")`;s.classList.toggle('on',j===layer)});
  state.featured=f;
  $('#heroTitle').textContent=titleOf(f);$('#heroOverview').textContent=f.overview||'';$('#heroKicker').textContent=`#${n+1} trending ${t==='tv'?'series':'film'}, ${yearOf(f)}`;
  const logo=x?.images?.logos?.find(l=>l.iso_639_1==='en');
  if(logo)$('#heroTitle').innerHTML=`<img src="${baseImage(logo.file_path,'w500')}" alt="${escapeHtml(titleOf(f))}">`;
  meta.innerHTML=`<b>${'★'.repeat(Math.round(score))}${'☆'.repeat(5-Math.round(score))}</b> <strong>${Math.round(score*20)}%</strong>`+(x?.genres||[]).slice(0,3).map(g=>`<span>${escapeHtml(g.name)}</span>`).join('');
  $('#heroDetails').onclick=()=>showDetails(f.id,t);$('#heroWatch').onclick=()=>openWatch(f,t);$('#heroAdd').onclick=()=>toggleList(f,t);
  content.classList.remove('leaving');dots[n].classList.add('on');sync();extra(list[(n+1)%list.length])};
 bar.onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.i)show(+b.dataset.i);else if(b.dataset.s)show(n+ +b.dataset.s);else{user=!user;b.textContent=user?'▶':'❚❚';b.setAttribute('aria-label',user?'Resume rotation':'Pause rotation');sync()}};
 bar.addEventListener('animationend',()=>{if(!still.matches)show(n+1)});
 content.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;sync()}});content.addEventListener('pointerleave',()=>{hover=false;sync()});
 content.addEventListener('focusin',sync);content.addEventListener('focusout',()=>setTimeout(sync));
 document.addEventListener('visibilitychange',sync);
 const watch=new MutationObserver(sync);[hero,...document.querySelectorAll('dialog')].forEach(el=>watch.observe(el,{attributes:true,attributeFilter:['class','open']}));
 new IntersectionObserver(([e])=>{inView=e.intersectionRatio>.35;sync()},{threshold:[0,.35,.6]}).observe(hero);
 addEventListener('keydown',e=>{if(!hero.classList.contains('active')||document.querySelector('dialog[open]')||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='ArrowRight')show(n+1);if(e.key==='ArrowLeft')show(n-1)});
 let start=null;hero.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
 hero.addEventListener('touchend',e=>{if(!start)return;const end=e.changedTouches[0],dx=end.clientX-start.clientX;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(end.clientY-start.clientY)*1.5)show(n+(dx<0?1:-1));start=null},{passive:true});
 state.spot=true;show(0)}catch{}}

/* Rail arrows and search shortcut */
document.querySelectorAll('main .content-section').forEach(s=>{const rail=s.querySelector('.rail'),top=s.querySelector('.section-top');if(!rail||!top)return;const nav=make('div','arrows','<button class="icon-button" data-d="-1" aria-label="Scroll left">‹</button><button class="icon-button" data-d="1" aria-label="Scroll right">›</button>');nav.onclick=e=>{const d=e.target.dataset.d;if(d)rail.scrollBy({left:d*rail.clientWidth*.85,behavior:'smooth'})};top.append(nav)});
addEventListener('keydown',e=>{if(e.key==='/'&&!document.querySelector('dialog[open]')&&!/INPUT|SELECT/.test(e.target.tagName)){e.preventDefault();openSearch()}});

renderWatchlist();renderRecent();fromList();loadMood(0);spotlight();
})();
