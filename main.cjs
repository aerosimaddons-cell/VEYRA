
const { app, BrowserWindow, dialog } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { autoUpdater } = require('electron-updater');

const root = path.join(__dirname, 'web');
const apiOrigin = process.env.VEYRA_API_ORIGIN || 'https://vyramovie.pages.dev';

let win;
let server;
let updateProgressWin;

const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json'
};

function showUpdateProgress(progress) {
  if (!win || win.isDestroyed()) return;

  if (!updateProgressWin || updateProgressWin.isDestroyed()) {
    updateProgressWin = new BrowserWindow({
      width: 380,
      height: 154,
      parent: win,
      modal: false,
      show: false,
      resizable: false,
      minimizable: false,
      maximizable: false,
      title: 'VEYRA Update',
      backgroundColor: '#10131b',
      autoHideMenuBar: true,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true
      }
    });

    updateProgressWin.setMenuBarVisibility(false);

    const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
* { box-sizing: border-box; }
body {
  margin: 0;
  background: #10131b;
  color: #f4f6fb;
  font: 14px Segoe UI, Arial, sans-serif;
  padding: 22px;
}
.top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}
.title { font-size: 15px; font-weight: 600; }
.percent {
  font-size: 22px;
  font-weight: 700;
  color: #8bb8ff;
}
.track {
  height: 7px;
  border-radius: 8px;
  background: #293142;
  overflow: hidden;
}
#bar {
  height: 100%;
  width: 0%;
  background: #5797ff;
  border-radius: 8px;
  transition: width .18s ease;
}
#detail {
  margin-top: 12px;
  color: #aab4c5;
  font-size: 12px;
}
</style>
</head>
<body>
  <div class="top">
    <div class="title">Downloading VEYRA update</div>
    <div class="percent" id="percent">0%</div>
  </div>
  <div class="track"><div id="bar"></div></div>
  <div id="detail">Preparing download…</div>

  <script>
    window.updateProgress = (p) => {
      const n = Math.max(0, Math.min(100, Number(p.percent) || 0));

      document.getElementById('percent').textContent =
        Math.round(n) + '%';

      document.getElementById('bar').style.width = n + '%';

      const mb = v =>
        (Math.max(0, Number(v) || 0) / 1048576).toFixed(1);

      document.getElementById('detail').textContent =
        mb(p.transferred) + ' MB of ' +
        mb(p.total) + ' MB · ' +
        mb(p.bytesPerSecond) + ' MB/s';
    };
  </script>
</body>
</html>`;

    updateProgressWin.loadURL(
      'data:text/html;charset=utf-8,' + encodeURIComponent(html)
    );

    updateProgressWin.once('ready-to-show', () => {
      if (updateProgressWin && !updateProgressWin.isDestroyed()) {
        updateProgressWin.show();
      }
    });

    updateProgressWin.on('closed', () => {
      updateProgressWin = null;
    });
  }

  const sendProgress = () => {
    if (!updateProgressWin || updateProgressWin.isDestroyed()) return;

    const safe = {
      percent: Number(progress.percent) || 0,
      transferred: Number(progress.transferred) || 0,
      total: Number(progress.total) || 0,
      bytesPerSecond: Number(progress.bytesPerSecond) || 0
    };

    updateProgressWin.webContents
      .executeJavaScript(
        'window.updateProgress(' + JSON.stringify(safe) + ')'
      )
      .catch(() => {});
  };

  if (updateProgressWin.webContents.isLoading()) {
    updateProgressWin.webContents.once('did-finish-load', sendProgress);
  } else {
    sendProgress();
  }
}

function closeUpdateProgress() {
  if (updateProgressWin && !updateProgressWin.isDestroyed()) {
    updateProgressWin.close();
  }

  updateProgressWin = null;
}

function configureAutoUpdates() {
  if (!app.isPackaged || process.env.PORTABLE_EXECUTABLE_FILE !== undefined) {
    return;
  }

  autoUpdater.setFeedURL({
    provider: 'github',
    owner: 'aerosimaddons-cell',
    repo: 'VEYRA'
  });

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowDowngrade = false;

  autoUpdater.on('checking-for-update', () => {
    console.log('Checking for VEYRA updates...');
  });

  autoUpdater.on('update-available', info => {
    console.log('VEYRA update available:', info.version);

    if (win && !win.isDestroyed()) {
      dialog.showMessageBox(win, {
        type: 'info',
        buttons: ['OK'],
        defaultId: 0,
        message: 'VEYRA ' + info.version + ' is available.',
        detail:
          'The update is downloading automatically in the background. You can keep using VEYRA.'
      }).catch(() => {});
    }
  });

  // Display download percentage in the VEYRA update popup.
  autoUpdater.on('download-progress', progress => {
    console.log(
      'VEYRA download progress:',
      Math.round(progress.percent) + '%'
    );

    showUpdateProgress(progress);
  });

  autoUpdater.on('update-downloaded', async info => {
    closeUpdateProgress();

    if (!win || win.isDestroyed()) return;

    const result = await dialog.showMessageBox(win, {
      type: 'info',
      buttons: ['Restart and install', 'Later'],
      defaultId: 0,
      cancelId: 1,
      message: 'VEYRA ' + info.version + ' is ready to install.',
      detail: 'Save your work, then restart VEYRA to finish updating.'
    });

    if (result.response === 0) {
      autoUpdater.quitAndInstall();
    }
  });

  autoUpdater.on('update-not-available', info => {
    console.log('VEYRA is up to date:', info.version);
  });

  autoUpdater.on('error', error => {
    closeUpdateProgress();
    console.error('VEYRA auto-update error:', error);
  });

  const check = () => {
    autoUpdater.checkForUpdates().catch(error => {
      console.error('VEYRA update check failed:', error);
    });
  };

  check();

  // Check again every six hours while VEYRA is open.
  const updateCheckTimer = setInterval(check, 6 * 60 * 60 * 1000);

  app.once('before-quit', () => {
    clearInterval(updateCheckTimer);
    closeUpdateProgress();
  });
}

app.whenReady().then(() => {
  server = http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url, 'http://127.0.0.1');

      if (u.pathname.startsWith('/api/')) {
        if (!apiOrigin) {
          res.writeHead(503, {
            'Content-Type': 'application/json'
          });

          res.end(JSON.stringify({
            error: 'Set VEYRA_API_ORIGIN to your deployed Cloudflare site.'
          }));

          return;
        }

        const r = await fetch(new URL(u.pathname + u.search, apiOrigin));

        res.writeHead(r.status, {
          'Content-Type': r.headers.get('content-type') || 'application/json'
        });

        res.end(Buffer.from(await r.arrayBuffer()));
        return;
      }

      const p = path.resolve(
        root,
        '.' + decodeURIComponent(
          u.pathname === '/' ? '/index.html' : u.pathname
        )
      );

      if (!p.startsWith(root + path.sep)) {
        res.writeHead(403);
        res.end();
        return;
      }

      fs.readFile(p, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end();
          return;
        }

        res.writeHead(200, {
          'Content-Type':
            types[path.extname(p)] || 'application/octet-stream'
        });

        res.end(data);
      });
    } catch (error) {
      console.error('VEYRA server error:', error);
      res.writeHead(502);
      res.end('Request failed');
    }
  });

  server.listen(38471, '127.0.0.1', () => {
    win = new BrowserWindow({
      width: 1280,
      height: 800,
      minWidth: 800,
      minHeight: 600,
      title: 'VEYRA',
      icon: path.join(root, 'favicon.ico'),
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true
      }
    });

    win.setMenuBarVisibility(false);

    win.loadURL(
      'http://127.0.0.1:' + server.address().port + '/'
    );

    win.on('closed', () => {
      win = null;
    });

    configureAutoUpdates();
  });
});

app.on('window-all-closed', () => {
  if (server) {
    server.close();
    server = null;
  }

  app.quit();
});
