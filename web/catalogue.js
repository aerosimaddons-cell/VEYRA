/* Home catalogue, category pages, title pages, official playback */
(()=>{
const d_=(path,p={})=>({path,p});
const ROWS=[['trending','Trending Now',d_('/trending/all/day')],['popular-movies','Popular Movies',d_('/movie/popular'),'movie'],['latest','Latest Releases',d_('/movie/now_playing'),'movie'],['top','Top Rated',d_('/movie/top_rated'),'movie'],['popular-tv','Popular TV Shows',d_('/tv/popular'),'tv'],['top-tv','Top Rated TV Shows',d_('/tv/top_rated'),'tv'],
 ...[['Action',28],['Comedy',35],['Horror',27],['Sci-Fi',878],['Animation',16],['Drama',18]].map(([n,g])=>[n.toLowerCase(),n,d_('/discover/movie',{with_genres:g,sort_by:'popularity.desc','vote_count.gte':100}),'movie'])];
const usable=(list,type)=>(list||[]).filter(x=>x.poster_path&&(x.release_date||x.first_air_date)&&x.vote_count!==0&&(type||['movie','tv'].includes(x.media_type)));
const get=async(r,page)=>{const j=await tmdb(r[2].path,{...r[2].p,page});return{items:usable(j.results,r[3]),pages:Math.min(j.total_pages||1,500)}};
const host=$('#homeRows');
async function fill(r,rail){rail.innerHTML='<p class="empty-state">Loading…</p>';
 try{const [a,b]=await Promise.all([get(r,1),get(r,2)]);const seen=new Set();renderRail('#'+rail.id,[...a.items,...b.items].filter(x=>!seen.has(x.id)&&seen.add(x.id)),r[3])}
 catch(e){rail.innerHTML=`<p class="empty-state">${escapeHtml(e.message)} <button class="btn btn-glass">Try again</button></p>`;rail.querySelector('button').onclick=()=>fill(r,rail)}}
ROWS.forEach(r=>{const s=document.createElement('section');s.className='content-section';
 s.innerHTML=`<div class="section-top"><h2>${r[1]}</h2><div class="arrows"><button class="btn btn-glass see">See all</button><button class="icon-button" data-d="-1" aria-label="Scroll ${r[1]} left">‹</button><button class="icon-button" data-d="1" aria-label="Scroll ${r[1]} right">›</button></div></div><div class="rail" id="home-${r[0]}"></div>`;
 const rail=s.querySelector('.rail');s.querySelector('.arrows').onclick=e=>{if(e.target.matches('.see'))return openCategory(r[0]);const d=e.target.dataset.d;if(d)rail.scrollBy({left:d*rail.clientWidth*.85,behavior:'smooth'})};
 host.append(s);new IntersectionObserver((e,o)=>{if(e.some(x=>x.isIntersecting)){o.disconnect();fill(r,rail)}},{rootMargin:'500px'}).observe(s)});

let cat,page=1,run=0;
function openCategory(key){sessionStorage.setItem('vyra-cat',key);loadCategory(true);location.hash='category'}
async function loadCategory(reset){cat=ROWS.find(r=>r[0]===sessionStorage.getItem('vyra-cat'))||ROWS[0];const grid=$('#categoryGrid'),more=$('#categoryMore'),mine=reset?++run:run;
 if(reset){page=1;grid.innerHTML='';$('#categoryTitle').textContent=cat[1]}
 more.disabled=true;
 try{const r=await get(cat,page);if(mine!==run)return;grid.querySelector('.empty-state')?.remove();r.items.forEach(x=>grid.append(card(x,cat[3])));more.hidden=page>=r.pages;page++}
 catch(e){toast(e.message)}
 more.disabled=false}
$('#categoryMore').onclick=()=>loadCategory(false);location.hash==='#category'&&loadCategory(true);

/* Each title has its own address: ?title=movie-123 */
const dialog=$('#detailDialog'),base=showDetails;
showDetails=async(id,type)=>{const q=`?title=${type}-${id}`;if(location.search!==q)history.pushState({title:1},'',q+location.hash);if(dialog.open)dialog.close('swap');dialog.returnValue='';await base(id,type);
 const link=$('#detailContent a[href*="youtube-nocookie"]');if(link){const src=link.href;link.href='#';link.removeAttribute('target');link.onclick=e=>{e.preventDefault();let f=$('#trailerFrame');if(!f){f=document.createElement('iframe');f.id='trailerFrame';f.className='trailer';f.allow='encrypted-media; fullscreen; autoplay';f.referrerPolicy='strict-origin-when-cross-origin';f.title='Trailer';link.parentElement.after(f)}f.src=src+'?autoplay=1';f.scrollIntoView({behavior:'smooth',block:'center'})}}};
const fromUrl=()=>{const m=/title=(movie|tv)-(\d+)/.exec(location.search);if(m)showDetails(+m[2],m[1]);else if(dialog.open)dialog.close('pop')};
dialog.addEventListener('close',()=>{if(dialog.open)return;$('#trailerFrame')?.remove();if(dialog.returnValue!=='pop'&&location.search){history.state?.title?history.back():history.replaceState(null,'',location.pathname+location.hash)}});
addEventListener('popstate',fromUrl);fromUrl();
})();

/* Official regional availability is displayed inside the restored provider player.
   Do not define openWatch here: app.js owns the eight-source playback flow. */
