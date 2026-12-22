(()=>{
const D=document,L=localStorage,APP=D.documentElement.dataset.app||'';
const J=(k,d)=>{try{return JSON.parse(L.getItem(k))??d}catch{return d}},W=(k,v)=>{try{L.setItem(k,JSON.stringify(v));return true}catch{toast('Device storage is full');return false}};
const el=(h)=>{const t=D.createElement('template');t.innerHTML=h;return t.content.firstChild};
const NAMES={'':'VEYRA',tv:'VEYRA TV',shahid:'Shahid',netflix:'Netflix',appletv:'Apple TV',disney:'Disney+',osn:'OSN+'};
// accounts: the live keys belong to the active profile; others are parked
const KEYS=['vidLinkProgress','vyra-provider-progress-v1','vyra-recent-v1','vyra-watchlist-v2','veyra-appearance-v1','veyra-watched','veyra-ratings'];
const db=J('veyra18-accounts',{users:{},user:null,owner:'guest'});
const save=()=>W('veyra18-accounts',db);
function use(id){if(id!==db.owner){const snap={};KEYS.forEach(k=>snap[k]=L.getItem(k));if(!W('veyra18-p:'+db.owner,snap))return;const n=J('veyra18-p:'+id,{});KEYS.forEach(k=>n[k]==null?L.removeItem(k):L.setItem(k,n[k]));db.owner=id}save();location.reload()}
const hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');
const dlg=el('<dialog class="v18-account"></dialog>');D.body.append(dlg);
const me=()=>db.users[db.user],cur=()=>me()?.profiles.find(p=>p.id===db.owner);
const pic=p=>p?.pic?`<img src="${p.pic}" alt="">`:`<i>${escapeHtml((p?.name||'?')[0])}</i>`;
function draw(){const u=me();
dlg.innerHTML='<button class="x" aria-label="Close">×</button>'+(u?`<h2>Who’s watching?</h2><div class="v18-profiles">${u.profiles.map(p=>`<button data-id="${p.id}" class="${p.id===db.owner?'on':''}">${pic(p)}${escapeHtml(p.name)}</button>`).join('')}<button data-new><i>+</i>Add profile</button></div>${cur()?'<label>Profile name<input id="pn" maxlength="24"></label><label>Profile picture<input id="pp" type="file" accept="image/*"></label>':''}${u.local?'':'<button id="out">Log out</button>'}`:`<h2>Your VEYRA account</h2><p>Stored only on this device. Don’t reuse an important password.</p><input id="un" placeholder="Username" autocomplete="username"><input id="pw" type="password" placeholder="Password" autocomplete="current-password"><button id="in">Log in</button><button id="up">Sign up</button>`);
const q=s=>dlg.querySelector(s);q('.x').onclick=()=>dlg.close();
if(!u){const go=async create=>{const n=q('#un').value.trim().toLowerCase(),p=q('#pw').value;if(!n||p.length<4)return toast('Enter a username and 4+ character password');let a=db.users[n];if(create){if(a)return toast('Username is taken');const salt=crypto.randomUUID(),id=crypto.randomUUID();const first=!Object.keys(db.users).length;a=db.users[n]={salt,hash:await hash(salt+p),profiles:[{id,name:n}]};db.user=n;if(first){db.owner=id;save();location.reload()}else use(id)}else{if(!a||a.hash!==await hash(a.salt+p))return toast('Wrong username or password');db.user=n;use(a.profiles[0].id)}};q('#in').onclick=()=>go(false);q('#up').onclick=()=>go(true);return}
dlg.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>use(b.dataset.id));
q('[data-new]').onclick=()=>{const id=crypto.randomUUID();u.profiles.push({id,name:'Profile '+(u.profiles.length+1)});use(id)};
if(q('#out'))q('#out').onclick=()=>{db.user=null;use('guest')};
const c=cur();if(c){q('#pn').value=c.name;q('#pn').onchange=e=>{c.name=e.target.value.trim()||c.name;save();draw();label()};
q('#pp').onchange=async e=>{try{const b=await createImageBitmap(e.target.files[0]),v=D.createElement('canvas'),s=Math.min(b.width,b.height);v.width=v.height=128;v.getContext('2d').drawImage(b,(b.width-s)/2,(b.height-s)/2,s,s,0,0,128,128);c.pic=v.toDataURL('image/jpeg',.8);save();draw();label()}catch{toast('Could not read that image')}}}}
// profile button
const me_=el('<button class="v18-me" aria-label="Profile"></button>');D.body.append(me_);
function label(){me_.innerHTML=pic(cur())}label();
me_.onclick=()=>{draw();dlg.showModal()};
function nav(h){history.pushState(null,'','#'+h);dispatchEvent(new PopStateEvent('popstate'))}
// request cache (5 min) and age ratings
const base=tmdb,cache=new Map();
tmdb=(path,params={})=>{const detail=/^\/(movie|tv)\/\d+$/.test(path)&&params.append_to_response;if(detail)params={...params,append_to_response:params.append_to_response+(path[1]==='m'?',release_dates':',content_ratings')};
const k=path+JSON.stringify(params),h=cache.get(k);if(h&&Date.now()-h.t<3e5)return h.p;const p=base(path,params);cache.set(k,{t:Date.now(),p});p.then(d=>{if(!detail)return;const us=(d.release_dates||d.content_ratings)?.results?.find(r=>r.iso_3166_1==='US'),age=us?.rating||us?.release_dates?.find(x=>x.certification)?.certification;if(age)setTimeout(()=>D.querySelector('.detail-overline')?.append(` · Rated ${age}`),50)},()=>cache.delete(k));return p};
// offline
const off=el('<div class="v18-offline" role="status">You’re offline. Saved pages still open; streaming needs a connection.</div>');D.body.append(off);const net=()=>off.hidden=navigator.onLine;addEventListener('online',net);addEventListener('offline',net);net();
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js');
// dedicated app start
if(APP&&!location.hash){nav(APP==='tv'?'live-tv':'services');if(APP!=='tv'){const want=NAMES[APP].toLowerCase().replace(/\W/g,'');let n=0;const t=setInterval(()=>{const b=[...D.querySelectorAll('#services button,#services article')].find(x=>x.textContent.toLowerCase().replace(/\W/g,'').includes(want));if(b)b.click();if(b||++n>40)clearInterval(t)},250)}}
// first visit: create a profile (existing data stays with it)
function welcome(){if(Object.keys(db.users).length)return;
const w=el('<dialog class="v18-account v18-welcome"><form><img src="/assets/intro-mark.png" alt=""><h2>Create your profile</h2><p>It’s saved on this device only.</p><label class="av"><i>+</i><span>Add a photo (optional)</span><input type="file" accept="image/*" hidden></label><input name="n" maxlength="24" placeholder="Your name" required><button>Start watching</button></form></dialog>');
let photo='';D.body.append(w);w.addEventListener('cancel',e=>e.preventDefault());w.showModal();
w.querySelector('[type=file]').onchange=async e=>{try{const b=await createImageBitmap(e.target.files[0]),v=D.createElement('canvas'),z=Math.min(b.width,b.height);v.width=v.height=128;v.getContext('2d').drawImage(b,(b.width-z)/2,(b.height-z)/2,z,z,0,0,128,128);photo=v.toDataURL('image/jpeg',.8);w.querySelector('.av i').innerHTML=`<img src="${photo}" alt="">`}catch{toast('Could not read that image')}};
w.querySelector('form').onsubmit=e=>{e.preventDefault();const name=e.target.n.value.trim();if(!name)return;const id=Date.now().toString(36);db.users.device={local:true,profiles:[{id,name,pic:photo}]};db.user='device';db.owner=id;if(save()){label();w.close();w.remove()}}}
const intro=D.getElementById('v18intro');
if(intro){const done=()=>{if(intro.isConnected){intro.remove();welcome()}};intro.onclick=done;setTimeout(done,1600)}else welcome();
})();
