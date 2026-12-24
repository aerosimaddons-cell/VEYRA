const {app,BrowserWindow,dialog}=require('electron');
const http=require('http'),fs=require('fs'),path=require('path');
const {autoUpdater}=require('electron-updater');
const root=path.join(__dirname,'web');
// Set VEYRA_API_ORIGIN to your deployed Cloudflare origin to use its API.
const apiOrigin=process.env.VEYRA_API_ORIGIN || 'https://vyramovie.pages.dev';
let win,server;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.ico':'image/x-icon','.json':'application/json','.webmanifest':'application/manifest+json'};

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
