const {app,BrowserWindow,dialog}=require('electron');
const http=require('http'),fs=require('fs'),path=require('path');
const {autoUpdater}=require('electron-updater');
const root=path.join(__dirname,'web');
// Set VEYRA_API_ORIGIN to your deployed Cloudflare origin to use its API.
const apiOrigin=process.env.VEYRA_API_ORIGIN || 'https://vyramovie.pages.dev';
let win,server;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.ico':'image/x-icon','.json':'application/json','.webmanifest':'application/manifest+json'};

function showUpdateProgress(progress){
 if(!win || win.isDestroyed())return;
 const payload=JSON.stringify({
  percent:Math.max(0,Math.min(100,Number(progress.percent)||0)),
  transferred:Number(progress.transferred)||0,
  total:Number(progress.total)||0,
  bytesPerSecond:Number(progress.bytesPerSecond)||0
 });
 const script=`(()=>{
  const p=${payload};
  let panel=document.getElementById('veyra-update-progress');
  if(!panel){
   const style=document.createElement('style');
   style.id='veyra-update-progress-style';
   style.textContent='#veyra-update-progress{position:fixed;z-index:999999;right:24px;bottom:24px;width:min(340px,calc(100vw - 32px));padding:17px 18px;background:rgba(17,19,29,.96);border:1px solid rgba(210,193,240,.28);border-radius:12px;box-shadow:0 18px 55px #0009;color:#f7f4fc;font:12px/1.5 "DM Sans",sans-serif;backdrop-filter:blur(18px)}#veyra-update-progress .vup-head{display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:10px}#veyra-update-progress .vup-title{font-weight:700;font-size:13px}#veyra-update-progress .vup-percent{color:#d2c1f0;font-variant-numeric:tabular-nums;font-weight:700}#veyra-update-progress .vup-track{height:6px;border-radius:8px;background:#ffffff18;overflow:hidden}#veyra-update-progress .vup-fill{height:100%;width:0;background:linear-gradient(90deg,#9b83d2,#d2c1f0);border-radius:8px;transition:width .18s ease}#veyra-update-progress .vup-meta{display:flex;justify-content:space-between;gap:10px;margin-top:8px;color:#a9a5b4;font-size:10px}';
   document.head.appendChild(style);
   panel=document.createElement('div');panel.id='veyra-update-progress';
   panel.innerHTML='<div class="vup-head"><span class="vup-title">Downloading VEYRA update</span><span class="vup-percent">0%</span></div><div class="vup-track"><div class="vup-fill"></div></div><div class="vup-meta"><span class="vup-size">Preparing download…</span><span class="vup-speed"></span></div>';
   document.body.appendChild(panel);
  }
  panel.querySelector('.vup-percent').textContent=Math.round(p.percent)+'%';
  panel.querySelector('.vup-fill').style.width=p.percent+'%';
  const mb=n=>(n/1048576).toFixed(1)+' MB';
  panel.querySelector('.vup-size').textContent=p.total?mb(p.transferred)+' / '+mb(p.total):'Downloading…';
  panel.querySelector('.vup-speed').textContent=p.bytesPerSecond?(mb(p.bytesPerSecond)+'/s'):'';
 })()`;
 win.webContents.executeJavaScript(script).catch(error=>console.error('VEYRA progress UI error:',error));
}

function configureAutoUpdates(){
 if(!app.isPackaged || process.env.PORTABLE_EXECUTABLE_FILE!==undefined)return;

 autoUpdater.setFeedURL({provider:'github',owner:'aerosimaddons-cell',repo:'VEYRA'});
 autoUpdater.autoDownload=true;
 autoUpdater.autoInstallOnAppQuit=true;
 autoUpdater.allowDowngrade=false;

 autoUpdater.on('update-available',info=>{
  if(win && !win.isDestroyed()){
   dialog.showMessageBox(win,{
    type:'info',
    buttons:['OK'],
    defaultId:0,
    message:'VEYRA '+info.version+' is available.',
    detail:'The update is downloading automatically in the background. You can keep using VEYRA.'
   }).catch(()=>{});
  }
 });

 autoUpdater.on('download-progress',progress=>{
  showUpdateProgress(progress);
 });

 autoUpdater.on('update-downloaded',async info=>{
  if(!win || win.isDestroyed())return;
  const result=await dialog.showMessageBox(win,{
   type:'info',
   buttons:['Restart and install','Later'],
   defaultId:0,
   cancelId:1,
   message:'VEYRA '+info.version+' is ready to install.',
   detail:'Save your work, then restart VEYRA to finish updating.'
  });
  if(result.response===0)autoUpdater.quitAndInstall();
 });

 autoUpdater.on('error',error=>{
  console.error('VEYRA auto-update error:',error);
 });

 const check=()=>autoUpdater.checkForUpdates().catch(error=>{
  console.error('VEYRA update check failed:',error);
 });
 check();
 // Recheck periodically while VEYRA remains open, without interrupting playback.
 const updateCheckTimer=setInterval(check,6*60*60*1000);
 app.once('before-quit',()=>clearInterval(updateCheckTimer));
}

app.whenReady().then(()=>{
 server=http.createServer(async(req,res)=>{
  try{
   const u=new URL(req.url,'http://127.0.0.1');
   if(u.pathname.startsWith('/api/')){
    if(!apiOrigin){res.writeHead(503,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Set VEYRA_API_ORIGIN to your deployed Cloudflare site.'}));return;}
    const r=await fetch(new URL(u.pathname+u.search,apiOrigin));res.writeHead(r.status,{'Content-Type':r.headers.get('content-type')||'application/json'});res.end(Buffer.from(await r.arrayBuffer()));return;
   }
   const p=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
   if(!p.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
   fs.readFile(p,(err,data)=>{if(err){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream'});res.end(data);});
  }catch{res.writeHead(502);res.end('Request failed');}
 });
 server.listen(38471,'127.0.0.1',()=>{
  win=new BrowserWindow({width:1280,height:800,minWidth:800,minHeight:600,title:'VEYRA',icon:path.join(root,'favicon.ico'),webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true}});
  win.setMenuBarVisibility(false);
  win.loadURL('http://127.0.0.1:'+server.address().port+'/');
  configureAutoUpdates();
 });
});
app.on('window-all-closed',()=>{if(server)server.close();app.quit();});
