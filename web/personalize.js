/* VEYRA V12 — local appearance preferences */
(()=>{
const defaults={glass:true,blur:18,background:'cinema',accent:'violet',motion:true};
let prefs={...defaults};try{prefs={...defaults,...JSON.parse(localStorage.getItem('veyra-appearance-v1')||'{}')}}catch{}
const root=document.documentElement;
const backgrounds={cinema:'radial-gradient(ellipse at 75% 15%,#242344 0%,#101326 38%,#08090d 75%)',midnight:'linear-gradient(145deg,#0b1830,#050912 65%,#08090d)',graphite:'linear-gradient(145deg,#292b30,#101114 60%,#08090d)',aurora:'radial-gradient(ellipse at 10% 15%,#16423e,transparent 50%),radial-gradient(ellipse at 90% 35%,#39275c,transparent 60%),#08090d',black:'#08090d'};
const accents={violet:'#cbb7f4',blue:'#8ebcff',mint:'#82e4c5',rose:'#f2a8c6',amber:'#f2c680'};
const panel=document.createElement('dialog');panel.id='appearanceDialog';panel.className='appearance-dialog';
panel.innerHTML=`<div class="appearance-head"><div><small>VEYRA SETTINGS</small><h2>Appearance</h2></div><button type="button" class="icon-button" id="appearanceClose" aria-label="Close appearance">×</button></div>
<div class="appearance-body"><label class="appearance-switch"><span><b>Liquid Glass</b><small>Translucent surfaces with a frosted finish</small></span><input id="glassToggle" type="checkbox"></label>
<label class="appearance-range"><span>Glass blur <output id="blurValue"></output></span><input id="glassBlur" type="range" min="0" max="36" step="2"></label>
<h3>Background</h3><div class="appearance-options" id="bgOptions"></div>
<h3>Accent colour</h3><div class="appearance-options" id="accentOptions"></div>
<label class="appearance-switch"><span><b>Interface motion</b><small>Enable decorative transitions and animations</small></span><input id="motionToggle" type="checkbox"></label>
<button class="btn btn-glass" id="appearanceReset" type="button">Restore defaults</button></div>`;
document.body.append(panel);
const menu=document.getElementById('featureMenu'), trigger=document.createElement('button');trigger.type='button';trigger.className='appearance-menu';trigger.textContent='Appearance settings';menu.append(trigger);
// Dedicated quick-access settings control beside Search, matching the reference navigation.
const topbar=document.querySelector('.veyra-topbar');
const quickSettings=document.createElement('button');quickSettings.type='button';quickSettings.className='appearance-open';quickSettings.setAttribute('aria-label','Appearance settings');quickSettings.setAttribute('title','Appearance settings');
quickSettings.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Z"/><path d="m19.4 13.5 1.1.9-1.1 1.9-1.4-.5a7.8 7.8 0 0 1-1.4.8l-.2 1.5h-2.2l-.4-1.4a7.8 7.8 0 0 1-1.6 0l-.8 1.2-1.9-1.1.5-1.4a7.8 7.8 0 0 1-.8-1.4l-1.5-.2v-2.2l1.4-.4a7.8 7.8 0 0 1 0-1.6L7.9 8.8 9 6.9l1.4.5a7.8 7.8 0 0 1 1.4-.8l.2-1.5h2.2l.4 1.4a7.8 7.8 0 0 1 1.6 0l.8-1.2 1.9 1.1-.5 1.4a7.8 7.8 0 0 1 .8 1.4l1.5.2v2.2l-1.4.4a7.8 7.8 0 0 1 0 1.6Z"/></svg>';
const searchButton=document.getElementById('searchOpen');if(topbar&&searchButton)searchButton.insertAdjacentElement('afterend',quickSettings);
const $=id=>document.getElementById(id);
function apply(){
root.dataset.bg=prefs.background;root.dataset.glass=prefs.glass?'on':'off';root.dataset.motion=prefs.motion?'on':'off';
root.style.setProperty('--appearance-bg',backgrounds[prefs.background]||backgrounds.cinema);
root.style.setProperty('--glass-blur',Math.max(0,Math.min(36,Number(prefs.blur)||0))+'px');
root.style.setProperty('--lilac',accents[prefs.accent]||accents.violet);
try{localStorage.setItem('veyra-appearance-v1',JSON.stringify(prefs))}catch{}
$('glassToggle').checked=!!prefs.glass;$('motionToggle').checked=!!prefs.motion;$('glassBlur').value=prefs.blur;$('glassBlur').disabled=!prefs.glass;$('blurValue').textContent=prefs.blur+'px';
for(const b of panel.querySelectorAll('[data-pref]')){const on=prefs[b.dataset.pref]===b.dataset.value;b.classList.toggle('chosen',on);b.setAttribute('aria-pressed',String(on))}
}
for(const [key,values,id] of [['background',backgrounds,'bgOptions'],['accent',accents,'accentOptions']]){
for(const [name,colour] of Object.entries(values)){
const b=document.createElement('button');b.type='button';b.dataset.pref=key;b.dataset.value=name;b.className='appearance-option';b.style.setProperty('--swatch',colour);b.textContent=name[0].toUpperCase()+name.slice(1);b.onclick=()=>{prefs[key]=name;apply()};$(id).append(b);
}}
const openAppearance=()=>{menu.hidden=true;document.getElementById('featureTrigger').setAttribute('aria-expanded','false');panel.showModal()};
trigger.onclick=openAppearance;quickSettings.onclick=openAppearance;
$('appearanceClose').onclick=()=>panel.close();panel.addEventListener('click',e=>{if(e.target===panel)panel.close()});
$('glassToggle').onchange=e=>{prefs.glass=e.target.checked;apply()};
$('motionToggle').onchange=e=>{prefs.motion=e.target.checked;apply()};
$('glassBlur').oninput=e=>{prefs.blur=Number(e.target.value);apply()};
$('appearanceReset').onclick=()=>{prefs={...defaults};apply()};
apply();
})();
