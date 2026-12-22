const API="/api/tmdb",IMG="https://image.tmdb.org/t/p/",$=s=>document.querySelector(s);
const state={watchlist:readList(),searchTimer:null,featured:null,genres:[],genre: null,browseType:"movie",browsePage:1,browseTotal:1,browseItems:[],recent:readRecent(),vidProgress:readVidProgress(),activeWatch:null};
function readVidProgress(){try{return JSON.parse(localStorage.getItem("vidLinkProgress")||"{}")}catch{return{}}}
function saveVidProgress(){localStorage.setItem("vidLinkProgress",JSON.stringify(state.vidProgress))}
function readRecent(){try{return JSON.parse(localStorage.getItem("vyra-recent-v1")||"[]")}catch{return[]}}
function saveRecent(){localStorage.setItem("vyra-recent-v1",JSON.stringify(state.recent.slice(0,24)))}
function readList(){try{return JSON.parse(localStorage.getItem("vyra-watchlist-v2")||"[]")}catch{return[]}}
function saveList(){localStorage.setItem("vyra-watchlist-v2",JSON.stringify(state.watchlist))}
function titleOf(x){return x.title||x.name||"Untitled"}function yearOf(x){const d=x.release_date||x.first_air_date||"";return d?d.slice(0,4):"Release date unknown"}function image(p,s="w500"){return p?IMG+s+p:""}
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
const reqs=new Map();function tmdb(path,params={}){const k=path+JSON.stringify(params),h=reqs.get(k);if(h&&Date.now()-h.t<3e5)return h.p;const p=fetchTmdb(path,params);reqs.set(k,{t:Date.now(),p});p.catch(()=>reqs.delete(k));return p}
async function fetchTmdb(path,params={}){const q=new URLSearchParams({path,...params}),r=await fetch(`${API}?${q}`);if(!r.ok){let m="Could not load catalogue";try{m=(await r.json()).error||m}catch{}throw Error(m)}return r.json()}
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),1800)}
function toggleList(x,type){const i=state.watchlist.findIndex(a=>a.id===x.id&&a.type===type);if(i>=0){state.watchlist.splice(i,1);toast("Removed from your list")}else{state.watchlist.unshift({id:x.id,type,title:titleOf(x),poster_path:x.poster_path,release_date:x.release_date||x.first_air_date,vote_average:x.vote_average});toast("Added to your list")}saveList();renderWatchlist()}
function titleProgress(id,type){let all={};try{all=JSON.parse(localStorage.getItem("vyra-provider-progress-v1")||"{}")}catch{}const entries=Object.entries(all).filter(([k,v])=>k.startsWith(":")===false&&k.includes(`:${id}:${type==='tv'?'s':'movie'}`)&&Number(v?.duration)>0&&Number(v?.watched)>0);if(!entries.length)return null;entries.sort((a,b)=>(b[1].updatedAt||0)-(a[1].updatedAt||0));return entries[0][1]}
function card(x,type){const mt=x.media_type||x.type||type,el=document.createElement("article"),saved=state.watchlist.some(a=>a.id===x.id&&a.type===mt),src=image(x.poster_path,"w342"),progress=titleProgress(x.id,mt),pct=progress?Math.min(100,Math.max(0,progress.watched/progress.duration*100)):0;el.className="movie-card";el.innerHTML=`<div class="poster-wrap">${src?`<img loading="lazy" decoding="async" src="${src}" alt="${escapeHtml(titleOf(x))} poster">`:`<div class="poster-fallback">${escapeHtml(titleOf(x))}</div>`}<span class="rating">★ ${Number(x.vote_average||0).toFixed(1)}</span><button class="card-add" aria-label="${saved?"Remove from":"Add to"} list">${saved?"✓":"+"}</button>${progress?`<div class="card-progress"><span style="width:${pct}%"></span></div>`:""}</div><h3 class="card-title">${escapeHtml(titleOf(x))}</h3><p class="card-sub">${escapeHtml(yearOf(x))} · ${mt==="tv"?"Series":"Movie"}</p>`;el.querySelector(".poster-wrap").addEventListener("click",e=>{if(!e.target.closest("button"))showDetails(x.id,mt)});el.querySelector(".card-add").onclick=e=>{e.stopPropagation();toggleList(x,mt);el.querySelector(".card-add").textContent=state.watchlist.some(a=>a.id===x.id&&a.type===mt)?"✓":"+"};return el}
function renderRail(sel,items,type){const r=$(sel);if(!r)return;r.innerHTML="";if(!items?.length){r.innerHTML='<p class="empty-state">No titles available right now.</p>';return}items.forEach(x=>r.append(card(x,type)))}
function renderWatchlist(){renderRail("#watchlistRail",state.watchlist,"movie")}
function renderRecent(){renderRail("#continueRail",state.recent,"movie")}
async function loadHome(){try{const [trend,tv,pop,top,up]=await Promise.all([tmdb("/trending/all/day"),tmdb("/tv/popular"),tmdb("/movie/popular"),tmdb("/movie/top_rated"),tmdb("/movie/upcoming")]);renderRail("#trendingRail",(trend.results||[]).filter(x=>x.media_type==='movie'||x.media_type==='tv'),"movie");renderRail("#tvRail",tv.results,"tv");renderRail("#popularRail",pop.results,"movie");renderRail("#topRail",top.results,"movie");renderRail("#upcomingRail",up.results,"movie");const featuredPool=(trend.results||[]).filter(x=>x.media_type==='movie'||x.media_type==='tv');const f=featuredPool.find(x=>x.backdrop_path)||featuredPool[0];if(f&&state.spot)loadForYou(f);else if(f){state.featured=f;loadForYou(f)}}catch(e){document.querySelectorAll(".rail").forEach(r=>r.innerHTML=`<p class="empty-state">${escapeHtml(e.message)}</p>`)}}
async function loadForYou(seed){const note=$("#forYouNote"),rail=$("#forYouRail");if(!seed)return;try{const kind=seed.media_type||seed.type||"movie",d=await tmdb(`/${kind}/${seed.id}/similar`);if(d.results?.length){if(note)note.textContent=`Because you explored ${titleOf(seed)}`;renderRail("#forYouRail",d.results.slice(0,18),kind)}}catch{}}
async function showDetails(id,type){const dialog=$("#detailDialog"),body=$("#detailContent");try{const old=state.recent.findIndex(x=>x.id===id&&x.type===type);if(old>=0)state.recent.splice(old,1);state.recent.unshift({id,type,title:"Loading…",poster_path:"",release_date:""});state.recent=state.recent.slice(0,24);saveRecent();renderRecent()}catch{}body.innerHTML='<div class="empty-state" style="padding:45px">Loading title details…</div>';dialog.showModal();try{const d=await tmdb(`/${type}/${id}`,{append_to_response:"credits,videos,similar"}),bg=image(d.backdrop_path,"w1280"),genres=(d.genres||[]).map(g=>g.name).join(" · "),cast=(d.credits?.cast||[]).slice(0,8),trailer=(d.videos?.results||[]).find(v=>v.site==="YouTube"&&v.type==="Trailer")||(d.videos?.results||[]).find(v=>v.site==="YouTube");loadForYou(d);const saved=state.watchlist.some(x=>x.id===id&&x.type===type);const recent=state.recent.find(x=>x.id===id&&x.type===type);if(recent){recent.title=titleOf(d);recent.poster_path=d.poster_path;recent.release_date=d.release_date||d.first_air_date;saveRecent();renderRecent()}body.innerHTML=`<div class="detail-backdrop" style="${bg?`background-image:url('${bg}')`:""}"></div><div class="detail-body"><div class="detail-meta detail-overline">${type==="tv"?"SERIES":"FEATURE FILM"} · ${escapeHtml(yearOf(d))} · ★ ${Number(d.vote_average||0).toFixed(1)}${d.runtime?` · ${d.runtime} MIN`:""}</div><h2>${escapeHtml(titleOf(d))}</h2><div class="detail-meta">${escapeHtml(genres)}</div><p>${escapeHtml(d.overview||"No description available.")}</p><div class="hero-buttons"><button class="btn btn-light" id="detailWatch">▶ Watch</button><button class="btn btn-glass" id="detailList">${saved?"✓ In my list":"＋ Add to my list"}</button>${trailer?`<a class="btn btn-glass" href="https://www.youtube-nocookie.com/embed/${encodeURIComponent(trailer.key)}" target="_blank" rel="noopener">▶ Watch trailer</a>`:""}</div>${type==="tv"?`<div class="season-launch"><h3 class="detail-subhead">Episodes</h3><label>Season <select id="seasonSelect">${Array.from({length:Math.max(1,d.number_of_seasons||1)},(_,i)=>`<option value="${i+1}">Season ${i+1}</option>`).join("")}</select></label><div id="episodeList" class="episode-list"><p class="empty-state">Choose a season to load episodes.</p></div></div>`:""}${cast.length?`<h3 class="detail-subhead">Cast</h3><div class="cast-grid">${cast.map(c=>`<div class="cast-person">${c.profile_path?`<img src="${image(c.profile_path,"w185")}" alt="">`:``}<strong>${escapeHtml(c.name)}</strong><small>${escapeHtml(c.character||"")}</small></div>`).join("")}</div>`:""}<h3 class="detail-subhead">More like this</h3><div class="rail detail-related" id="similarRail"></div></div>`;$("#detailWatch").onclick=()=>openWatch(d,type);if(type==="tv"){const ss=$("#seasonSelect");ss.onchange=()=>loadSeason(id,Number(ss.value));loadSeason(id,1)}$("#detailList").onclick=()=>{toggleList(d,type);$("#detailList").textContent=state.watchlist.some(x=>x.id===id&&x.type===type)?"✓ In my list":"＋ Add to my list"};renderRail("#similarRail",d.similar?.results||[],type)}catch(e){body.innerHTML=`<div class="detail-body"><h2>Couldn't load this title</h2><p>${escapeHtml(e.message)}</p></div>`}}
function openSearch(){$("#searchDialog").showModal();setTimeout(()=>$("#searchInput").focus(),80)}
async function runSearch(q){const out=$("#searchResults");if(!q.trim()){out.innerHTML='<p class="empty-state">Start typing to explore the catalogue.</p>';return}out.innerHTML='<p class="empty-state">Searching…</p>';try{const d=await tmdb("/search/multi",{query:q,include_adult:"false"}),results=(d.results||[]).filter(x=>["movie","tv"].includes(x.media_type)).slice(0,20);out.innerHTML="";if(!results.length){out.innerHTML='<p class="empty-state">No matching titles found.</p>';return}results.forEach(x=>{const row=document.createElement("div"),src=image(x.poster_path,"w92");row.className="result-row";row.innerHTML=`${src?`<img src="${src}" alt="">`:`<div style="width:42px;height:60px;background:#252532"></div>`}<div><strong>${escapeHtml(titleOf(x))}</strong><small>${x.media_type==="tv"?"TV series":"Movie"} · ${escapeHtml(yearOf(x))}</small></div>`;row.onclick=()=>{$("#searchDialog").close();showDetails(x.id,x.media_type)};out.append(row)})}catch(e){out.innerHTML=`<p class="empty-state">${escapeHtml(e.message)}</p>`}}
$("#searchOpen").onclick=openSearch;$("#dockSearch")?.addEventListener("click",openSearch);$("#searchClose").onclick=()=>$("#searchDialog").close();$("#detailClose").onclick=()=>$("#detailDialog").close();$("#searchInput").addEventListener("input",e=>{clearTimeout(state.searchTimer);const q=e.target.value;state.searchTimer=setTimeout(()=>runSearch(q),300)});
const PROVIDERS=[
 {id:"vidlink",name:"VidLink",origin:"https://vidlink.pro",movie:(id)=>`https://vidlink.pro/movie/${id}`,tv:(id,s,e)=>`https://vidlink.pro/tv/${id}/${s}/${e}`},
 {id:"vidy",name:"Vidy",origin:"https://www.vidy.st",movie:(id)=>`https://www.vidy.st/movie/${id}`,tv:(id,s,e)=>`https://www.vidy.st/tv/${id}/${s}/${e}`},
 {id:"cinesrc",name:"CineSRC",origin:"https://cinesrc.st",movie:(id)=>`https://cinesrc.st/embed/movie/${id}`,tv:(id,s,e)=>`https://cinesrc.st/embed/tv/${id}?s=${s}&e=${e}`},
 {id:"vidrift",name:"VidRift",origin:"https://embed.vidrift.net",movie:(id)=>`https://embed.vidrift.net/embed/movie/${id}`,tv:(id,s,e)=>`https://embed.vidrift.net/embed/tv/${id}/${s}/${e}`},
 {id:"vidfast",name:"VidFast",origin:"https://player.vidfast.vc",movie:(id)=>`https://player.vidfast.vc/movie/${id}`},
 {id:"vidcore",name:"VidCore",origin:"https://vidcore.io",movie:(id)=>`https://vidcore.io/movie/${id}`,tv:(id,s,e)=>`https://vidcore.io/tv/${id}/${s}/${e}`},
 {id:"vsembed",name:"VSEmbed / VidSrc",origin:"https://vsembed.ru",movie:(id)=>`https://vsembed.ru/embed/movie/${id}`,tv:(id,s,e)=>`https://vsembed.ru/embed/tv/${id}/${s}/${e}`},
 {id:"cinemaos",name:"CinemaOS",origin:"https://cinemaos.tech",movie:(id)=>`https://cinemaos.tech/player/${id}`,tv:(id,s,e)=>`https://cinemaos.tech/player/${id}/${s}/${e}`}
];
function progressKey(provider,w){return `${provider}:${w.id}:${w.type==='tv'?`s${w.season}e${w.episode}`:'movie'}`}
function readProviderProgress(provider,w){try{return JSON.parse(localStorage.getItem('vyra-provider-progress-v1')||'{}')[progressKey(provider,w)]||{}}catch{return{}}}
function saveProviderProgress(provider,w,watched,duration){if(!Number.isFinite(watched)||!Number.isFinite(duration)||duration<=0||watched<0||watched>duration+5)return;let all={};try{all=JSON.parse(localStorage.getItem('vyra-provider-progress-v1')||'{}')}catch{}all[progressKey(provider,w)]={watched,duration,updatedAt:Date.now()};localStorage.setItem('vyra-provider-progress-v1',JSON.stringify(all));}
function clearProviderProgress(provider,w){let all={};try{all=JSON.parse(localStorage.getItem('vyra-provider-progress-v1')||'{}')}catch{}delete all[progressKey(provider,w)];localStorage.setItem('vyra-provider-progress-v1',JSON.stringify(all));}
function acceptProgress(provider,w,payload,timeKey='currentTime',durationKey='duration'){const x=payload&&typeof payload==='object'?(payload.data&&typeof payload.data==='object'?payload.data:payload):{};const t=Number(x[timeKey]),d=Number(x[durationKey]);if(Number.isFinite(t)&&Number.isFinite(d))saveProviderProgress(provider,w,t,d);}
function providerUrl(provider,w,startAt=0){let url=(w.type==='tv'?provider.tv:provider.movie)?.(w.id,w.season,w.episode);if(!url)return null;const q=new URLSearchParams();
 if(provider.id==='vidlink'){Object.entries({primaryColor:'BFA6F3',secondaryColor:'30283D',iconColor:'FFFFFF',icons:'default',player:'default',title:'true',poster:'true',autoplay:'false',nextbutton:w.type==='tv'?'true':'false'}).forEach(([k,v])=>q.set(k,v));if(startAt>5)q.set('startAt',String(Math.floor(startAt)));}
 if(provider.id==='vidy'){q.set('color','BFA6F3');if(startAt>5)q.set('progress',String(Math.floor(startAt)));if(w.type==='tv'){q.set('nextEpisode','true');q.set('episodeSelector','true');}}
 if(provider.id==='cinesrc'){q.set('autoplay','false');q.set('muted','false');q.set('color','#BFA6F3');q.set('autonext',w.type==='tv'?'true':'false');if(startAt>5)q.set('t',String(Math.floor(startAt)));}
 if(provider.id==='vidrift'){q.set('brandColor','BFA6F3');q.set('autoplay','0');q.set('autonext',w.type==='tv'?'1':'0');if(startAt>5)q.set('startAt',String(Math.floor(startAt)));}
 if(provider.id==='vidfast'){q.set('theme','bfa6f3');q.set('autoPlay','false');}
 if(provider.id==='vidcore'){q.set('theme','BFA6F3');q.set('autoPlay','false');q.set('title','true');q.set('poster','true');q.set('nextButton',w.type==='tv'?'true':'false');if(startAt>5)q.set('startAt',String(Math.floor(startAt)));}
 if(provider.id==='vsembed'){q.set('autoplay','0');q.set('autonext',w.type==='tv'?'1':'0');if(startAt>5)q.set('startAt',String(Math.floor(startAt)));}
 if(provider.id==='cinemaos')q.set('theme','bfa6f3');
 return url+(q.toString()?'?'+q.toString():'');}
function validFrameMessage(event){const frame=$('#providerIframe');return !!frame&&event.source===frame.contentWindow;}
function providerAllow(provider){if(['vidlink','vidy'].includes(provider.id))return 'encrypted-media; autoplay *; fullscreen *';if(provider.id==='cinesrc')return 'autoplay; fullscreen; picture-in-picture';if(provider.id==='vidrift')return 'autoplay; fullscreen';if(provider.id==='vidfast')return 'autoplay; fullscreen; encrypted-media; picture-in-picture';if(provider.id==='vidcore'||provider.id==='cinemaos')return 'encrypted-media';return 'autoplay; fullscreen; encrypted-media; picture-in-picture';}
function syncEpisodeFromMessage(w,data){if(!data||typeof data!=='object')return;const s=Number(data.season??data.player_info?.season),e=Number(data.episode??data.player_info?.episode);if(Number.isInteger(s)&&s>0)w.season=s;if(Number.isInteger(e)&&e>0)w.episode=e;}
function onProviderMessage(event){
 const w=state.activeWatch;if(!w||!validFrameMessage(event))return;
 const provider=PROVIDERS.find(p=>p.origin===event.origin);if(!provider)return;
 let d=event.data;
 if(provider.id==='vidy'){
  if(typeof d!=='string')return;try{d=JSON.parse(d)}catch{return;}
  if(d.event==='timeupdate')acceptProgress(provider.id,w,d);
  if(d.event==='ended')clearProviderProgress(provider.id,w);
  return;
 }
 if(!d||typeof d!=='object')return;
 // Only auto-fallback on explicit documented provider failure events. An iframe load
 // event alone does not prove that a title has a playable stream.
 const failure=(d.type||d.event||'').toString().toLowerCase();
 const failed=(provider.id==='cinesrc' && ['error','cinesrc:error'].includes(failure)) ||
  (provider.id==='vidrift' && ['vidrift:wont-play','vidrift:unreleased','vidrift:command-error'].includes(failure));
 if(failed){if(typeof state.tryNextProvider==='function')state.tryNextProvider(`${provider.name} reported that playback is unavailable.`);return;}
 if(provider.id==='vidlink'){
  if(d.type==='PLAYER_EVENT'&&d.data){syncEpisodeFromMessage(w,d.data);acceptProgress(provider.id,w,d.data);if(d.data.event==='ended'||d.data.type==='ended')clearProviderProgress(provider.id,w);}
  if(d.type==='MEDIA_DATA'&&d.data&&typeof d.data==='object'){
   const x=d.data;const watched=Number(x.watched??x.currentTime??x.progress?.watched),duration=Number(x.duration??x.progress?.duration);
   if(Number.isFinite(watched)&&Number.isFinite(duration))saveProviderProgress(provider.id,w,watched,duration);
  }
  return;
 }
 if(provider.id==='cinesrc'){
  const type=d.type||d.event;if(type==='nextepisode'&&d.internalNavigation===true)syncEpisodeFromMessage(w,d);if(type==='timeupdate'||type==='cinesrc:timeupdate')acceptProgress(provider.id,w,d);
  if(type==='ended'||type==='cinesrc:ended')clearProviderProgress(provider.id,w);
  return;
 }
 if(provider.id==='vidrift'){
  if(d.type==='vidrift:episode')syncEpisodeFromMessage(w,d);
  if(d.type==='vidrift:progress')acceptProgress(provider.id,w,d);
  if(d.type==='vidrift:ended'||d.type==='ended')clearProviderProgress(provider.id,w);
  return;
 }
 if(provider.id==='vsembed'&&d.type==='PLAYER_EVENT'&&d.data){
  const x=d.data;syncEpisodeFromMessage(w,x);if(Number.isFinite(Number(x.player_progress))&&Number.isFinite(Number(x.player_duration)))saveProviderProgress(provider.id,w,Number(x.player_progress),Number(x.player_duration));
  if(x.player_status==='completed')clearProviderProgress(provider.id,w);
 }
}
window.addEventListener('message',onProviderMessage);
async function openWatch(d,type,season=1,episode=1){const dlg=$('#watchDialog'),out=$('#watchContent');state.activeWatch={id:d.id,type,title:titleOf(d),poster_path:d.poster_path,season,episode};if(!dlg.open)dlg.showModal();const w=state.activeWatch;
 const available=PROVIDERS.filter(p=>(type==='tv'?typeof p.tv==='function':typeof p.movie==='function'));
 const savedLegacy=state.vidProgress[String(d.id)]||{};const legacyEp=type==='tv'?savedLegacy.show_progress?.[`s${season}e${episode}`]?.progress:null;const legacyResume=Number(legacyEp?.watched??savedLegacy.progress?.watched??0);
 out.innerHTML=`<div class="watch-layout watch-layout-player"><div class="watch-main"><div class="watch-player-frame" id="providerFrame"><div class="watch-screen"><div class="watch-symbol">V</div><p>Choose a streaming source</p><small>Playback is provided by the selected external service.</small></div></div><div class="watch-player-actions"><span class="watch-resume-label" id="providerResumeLabel">Select a source to see saved progress.</span><button class="btn btn-glass" id="watchResume">Resume</button><button class="btn btn-glass" id="watchRestart">Restart</button><button class="btn btn-glass" id="watchNextSource">Try next source</button></div><div class="provider-picker"><label for="providerSelect">Streaming source</label><select id="providerSelect">${available.map((p,i)=>`<option value="${p.id}" ${i===0?'selected':''}>${escapeHtml(p.name)}</option>`).join('')}</select><span class="provider-status" id="providerStatus" role="status" aria-live="polite">Connecting to source…</span></div></div><div class="watch-info"><p class="eyebrow">${type==='tv'?`SERIES · S${season} E${episode}`:'MOVIE'}</p><h2>${escapeHtml(titleOf(d))}</h2><p>${escapeHtml(d.overview||'')}</p><p class="provider-region">Choose one of the available embedded players. Playback and availability are controlled by each provider.</p><div id="providerOptions"><p class="empty-state">Checking official streaming availability…</p></div>${type==='tv'?`<div class="watch-episode-controls"><label>Season <select id="watchSeason">${Array.from({length:Math.max(1,d.number_of_seasons||1)},(_,i)=>`<option value="${i+1}" ${i+1===season?'selected':''}>Season ${i+1}</option>`).join('')}</select></label><label>Episode <select id="watchEpisode"><option value="${episode}">${episode}</option></select></label></div><button class="btn btn-light" id="playSelectedEpisode">Play selected episode</button>`:''}</div></div>`;
 let selected=available[0],sourceIndex=0;
 function setSourceStatus(message){const el=$('#providerStatus');if(el)el.textContent=message;}
 function mount(startAt=0){const frame=$('#providerFrame');const url=providerUrl(selected,w,startAt);if(!url){frame.innerHTML='<div class="watch-screen"><p>This provider has no documented URL for this format.</p></div>';setSourceStatus('This source does not support this title format.');return;}setSourceStatus(`Connecting to ${selected.name}…`);frame.innerHTML=`<iframe id="providerIframe" src="${escapeHtml(url)}" title="${escapeHtml(titleOf(d))} — ${escapeHtml(selected.name)}" allow="${providerAllow(selected)}" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" loading="eager"></iframe>`;const iframe=$('#providerIframe');iframe.addEventListener('load',()=>setSourceStatus(`${selected.name} opened. Press play inside the player. If it reports no source, try the next provider.`));iframe.addEventListener('error',()=>setSourceStatus(`${selected.name} could not be loaded. Try the next source.`));state.activeWatch={...w,provider:selected.id};const p=readProviderProgress(selected.id,w);const legacy=selected.id==='vidlink'?legacyResume:0;const at=Number(p.watched||legacy||0);$('#providerResumeLabel').textContent=at>5&&p.duration?`Saved progress · ${Math.floor(at/60)}:${String(Math.floor(at%60)).padStart(2,'0')}`:at>5?`Saved progress · ${Math.floor(at/60)}:${String(at%60).padStart(2,'0')}`:'No saved progress for this source yet.';$('#watchResume').textContent=at>5?'Resume':'Start watching';$('#watchResume').onclick=()=>mount(at);$('#watchRestart').onclick=()=>mount(0);}
 function chooseSource(index){sourceIndex=(index+available.length)%available.length;selected=available[sourceIndex];$('#providerSelect').value=selected.id;mount(0);}
 state.tryNextProvider=(reason='Trying the next configured provider…')=>{setSourceStatus(reason);if(available.length<2){setSourceStatus(`${reason} No other configured source is available for this format.`);return;}chooseSource(sourceIndex+1);};
 $('#providerSelect').onchange=()=>{sourceIndex=Math.max(0,available.findIndex(p=>p.id===$('#providerSelect').value));selected=available[sourceIndex]||available[0];mount(0)};
 $('#watchNextSource').onclick=()=>state.tryNextProvider();mount(0);
 // TMDB's watch/providers endpoint is informational only. Its lack of an Egypt listing
 // must never prevent the user from opening one of the configured player sources above.
 let providerData={};try{providerData=await tmdb(`/${type}/${d.id}/watch/providers`)}catch{}const regions=providerData.results||{};const region=regions.EG||null;const groups=[...(region?.flatrate||[]),...(region?.free||[]),...(region?.ads||[]),...(region?.rent||[]),...(region?.buy||[])];const unique=[...new Map(groups.map(x=>[x.provider_id,x])).values()];const po=$('#providerOptions');po.innerHTML=region?.link?`<a class="btn btn-light provider-link" href="${escapeHtml(region.link)}" target="_blank" rel="noopener">View official streaming options in Egypt ↗</a><p class="provider-region">Official availability data supplied by TMDB / JustWatch. External player sources are selected separately above.</p>`:'<p class="provider-region">TMDB has no official streaming-service listing for this title in Egypt. This does not affect the player: choose a source from the Streaming source selector.</p>';if(unique.length)po.innerHTML+=`<div class="provider-list">${unique.map(x=>`<span class="provider-chip">${escapeHtml(x.provider_name)}</span>`).join('')}</div>`;
 if(type==='tv'){const ss=$('#watchSeason'),es=$('#watchEpisode');async function fillEpisodes(){const data=await tmdb(`/tv/${d.id}/season/${ss.value}`);es.innerHTML=(data.episodes||[]).map(ep=>`<option value="${ep.episode_number}" ${Number(ss.value)===season&&ep.episode_number===episode?'selected':''}>${ep.episode_number}. ${escapeHtml(ep.name)}</option>`).join('');}ss.onchange=fillEpisodes;await fillEpisodes();$('#playSelectedEpisode').onclick=()=>openWatch(d,'tv',Number(ss.value),Number(es.value));}
}

async function loadSeason(id,season){const out=$("#episodeList");if(!out)return;out.innerHTML='<p class="empty-state">Loading episodes…</p>';try{const d=await tmdb(`/tv/${id}/season/${season}`);out.innerHTML=(d.episodes||[]).map(ep=>`<button class="episode-row" data-ep="${ep.episode_number}"><span class="episode-number">${String(ep.episode_number).padStart(2,"0")}</span><span class="episode-copy"><strong>${escapeHtml(ep.name)}</strong><small>${ep.runtime?ep.runtime+" min · ":""}${escapeHtml(ep.overview||"No episode description available.")}</small></span><span>▶</span></button>`).join("")||'<p class="empty-state">No episodes listed.</p>';out.querySelectorAll("[data-ep]").forEach(b=>b.onclick=()=>openWatch({id,title:titleOf({name:$("#detailContent h2")?.textContent}),overview:"",number_of_seasons:Number($("#seasonSelect").value)},"tv",season,Number(b.dataset.ep)));}catch(e){out.innerHTML=`<p class="empty-state">${escapeHtml(e.message)}</p>`}}
async function loadGenres(){try{const d=await tmdb(`/${state.browseType}/genre/list`);state.genres=d.genres||[];state.genre=state.genres[0]?.id||null;renderGenres();await loadBrowse(true)}catch(e){$("#genreTabs").innerHTML=`<p class="empty-state">${escapeHtml(e.message)}</p>`}}
function renderGenres(){const box=$("#genreTabs");box.innerHTML="";state.genres.forEach(g=>{const b=document.createElement("button");b.className="genre-chip"+(g.id===state.genre?" active":"");b.textContent=g.name;b.onclick=()=>{state.genre=g.id;renderGenres();loadBrowse(true)};box.append(b)})}
async function loadBrowse(reset=false){if(reset){state.browsePage=1;state.browseItems=[]}const sort=$("#browseSort").value;try{const d=await tmdb(`/discover/${state.browseType}`,{with_genres:state.genre||"",sort_by:sort,page:String(state.browsePage),include_adult:"false"});state.browseTotal=d.total_pages||1;state.browseItems=reset?(d.results||[]):state.browseItems.concat(d.results||[]);renderRail("#genreRail",state.browseItems,state.browseType);$("#loadMore").hidden=state.browsePage>=state.browseTotal}catch(e){$("#genreRail").innerHTML=`<p class="empty-state">${escapeHtml(e.message)}</p>`}}
// Regional streaming-service catalogue and dedicated provider hub pages.
const SERVICE_PRIORITY=["Netflix","Shahid","Disney+","Apple TV+","Amazon Prime Video","OSN+","STARZPLAY","WATCH IT","TOD","MUBI","Crunchyroll"];
let activeService="Netflix", serviceProviderIds={}, serviceDirectory=[], activeServiceType="movie";
function normalizeServiceName(s){return String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"")}
function renderServiceDirectory(){
 const grid=$("#serviceGrid"); if(!grid)return; grid.innerHTML="";
 if(!serviceDirectory.length){grid.innerHTML='<p class="empty-state">No streaming services are currently listed for Egypt.</p>';return}
 serviceDirectory.forEach(provider=>{
  const card=document.createElement("button");card.type="button";card.className="service-card";card.dataset.service=provider.provider_name;
  const logo=provider.logo_path?`https://image.tmdb.org/t/p/w185${provider.logo_path}`:"";
  card.innerHTML=`<span class="service-card-logo">${logo?`<img src="${logo}" alt="">`:`<span>${escapeHtml(provider.provider_name.slice(0,1))}</span>`}</span><strong>${escapeHtml(provider.provider_name)}</strong><small>Explore catalogue <span>↗</span></small>`;
  card.addEventListener("click",()=>openServiceHub(provider));grid.append(card);
 });
}
async function initServices(){
 const grid=$("#serviceGrid");if(!grid)return;
 try{
  const d=await tmdb("/watch/providers/movie",{watch_region:"EG",language:"en-US"});
  serviceDirectory=(d.results||[]).filter(x=>x.provider_id&&x.provider_name).sort((a,b)=>{const ai=SERVICE_PRIORITY.findIndex(n=>normalizeServiceName(n)===normalizeServiceName(a.provider_name));const bi=SERVICE_PRIORITY.findIndex(n=>normalizeServiceName(n)===normalizeServiceName(b.provider_name));return (ai<0?999:ai)-(bi<0?999:bi)||a.provider_name.localeCompare(b.provider_name)});
  serviceProviderIds={};serviceDirectory.forEach(p=>serviceProviderIds[p.provider_name]=p.provider_id);renderServiceDirectory();
 }catch(e){grid.innerHTML=`<p class="empty-state">Could not load streaming services. ${escapeHtml(e.message)}</p>`}
}
function openServiceHub(provider){
 activeService=provider.provider_name;activeServiceType="movie";
 $("#providerHubTitle").textContent=activeService;$("#providerHubKicker").textContent=`STREAMING ON ${activeService.toUpperCase()}`;
 $("#providerHubDescription").textContent=`Explore movies and TV shows listed on ${activeService} in Egypt.`;
 const bg=provider.logo_path?`https://image.tmdb.org/t/p/w500${provider.logo_path}`:"";
 const brandLogo=$("#providerBrandLogo"),brandFallback=$("#providerBrandFallback");
 if(brandLogo){brandLogo.src=bg;brandLogo.alt=`${activeService} logo`;brandLogo.hidden=!bg;}
 if(brandFallback){brandFallback.textContent=activeService.slice(0,1).toUpperCase();brandFallback.hidden=!!bg;}
 $("#providerHubHero").style.setProperty("--provider-logo",bg?`url('${bg}')`:"none");
 $("#providerPopularTitle").textContent=`Trending on ${activeService}`;
 document.querySelectorAll(".provider-type").forEach(b=>b.classList.toggle("active",b.dataset.kind==="movie"));
 if(window.showVeyraScreen)window.showVeyraScreen("providerHub");else location.hash="#providerHub";
 loadProviderHub();
}
async function loadProviderHub(){
 const id=serviceProviderIds[activeService],type=activeServiceType;
 const titles={movie:{popular:"Trending movies",top:"Top rated movies",fresh:"New releases"},tv:{popular:"Trending series",top:"Top rated series",fresh:"Recently added series"}}[type];
 $("#providerPopularTitle").textContent=`Trending on ${activeService}`;$("#providerTopTitle").textContent=titles.top;$("#providerNewTitle").textContent=titles.fresh;
 ["#providerPopularRail","#providerTopRail","#providerNewRail"].forEach(sel=>$(sel).innerHTML='<p class="empty-state">Loading titles…</p>');
 if(!id){$("#providerPopularRail").innerHTML=`<p class="empty-state">${escapeHtml(activeService)} is not listed in the Egypt catalogue.</p>`;return}
 const base={with_watch_providers:String(id),watch_region:"EG",with_watch_monetization_types:"flatrate",include_adult:"false"};
 const dateKey=type==="movie"?"primary_release_date":"first_air_date";
 try{
  const [popular,top,fresh]=await Promise.all([
   tmdb(`/discover/${type}`,{...base,sort_by:"popularity.desc",page:"1"}),
   tmdb(`/discover/${type}`,{...base,sort_by:"vote_average.desc",vote_count_gte:"80",page:"1"}),
   tmdb(`/discover/${type}`,{...base,sort_by:`${dateKey}.desc`,page:"1"})
  ]);
  const featured=(popular.results||[]).find(x=>x.backdrop_path)||(popular.results||[])[0];
  if(featured){const bg=image(featured.backdrop_path,"w1280");$("#providerHubHero").style.backgroundImage=bg?`linear-gradient(90deg,#07090df2 0%,#07090d9c 48%,#07090d45 100%),linear-gradient(0deg,#07090d 0%,transparent 60%),url('${bg}')`:"";$("#providerHubDescription").textContent=`${titleOf(featured)} and more — explore the ${activeService} catalogue.`;}
  renderRail("#providerPopularRail",popular.results||[],type);renderRail("#providerTopRail",top.results||[],type);renderRail("#providerNewRail",fresh.results||[],type);
 }catch(e){$("#providerPopularRail").innerHTML=`<p class="empty-state">Could not load ${escapeHtml(activeService)} titles. ${escapeHtml(e.message)}</p>`}
}
$("#providerBack").onclick=()=>window.showVeyraScreen?window.showVeyraScreen("services"):location.hash="#services";
document.querySelectorAll(".provider-type").forEach(b=>b.addEventListener("click",()=>{activeServiceType=b.dataset.kind;document.querySelectorAll(".provider-type").forEach(x=>x.classList.toggle("active",x===b));loadProviderHub()}));
$("#browseType").onchange=()=>{state.browseType=$("#browseType").value;loadGenres()};$("#browseSort").onchange=()=>loadBrowse(true);$("#loadMore").onclick=()=>{if(state.browsePage<state.browseTotal){state.browsePage++;loadBrowse(false)}};$("#watchClose").onclick=()=>$("#watchDialog").close();$("#watchDialog").addEventListener("close",()=>{$("#watchContent").innerHTML="";});$("#watchDialog").addEventListener("click",e=>{if(e.target===$("#watchDialog"))$("#watchDialog").close()});renderWatchlist();renderRecent();loadHome();loadGenres();initServices();
