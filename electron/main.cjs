const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
  process.exit(0);
}

let mainWindow = null;

function createWindow() {
  const en = !app.getLocale().toLowerCase().startsWith('tr');
  const L = (enText, trText) => (en ? enText : trText);

  mainWindow = new BrowserWindow({
    width: 1460,
    height: 920,
    minWidth: 1080,
    minHeight: 720,
    backgroundColor: '#07090E',
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    title: L('AstroChroma — FITS & Deep-Sky Image Processing Studio', 'AstroChroma — FITS & Derin Uzay Görüntü İşleme Stüdyosu'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      webSecurity: true,
    },
  });

  // Minimal clean desktop menu (toggleable with Alt)
  const menuTemplate = [
    {
      label: L('File', 'Dosya'),
      submenu: [
        { label: L('Reload', 'Yeniden Yükle'), role: 'reload' },
        { type: 'separator' },
        { label: L('Quit', 'Çıkış'), role: 'quit' },
      ],
    },
    {
      label: L('View', 'Görünüm'),
      submenu: [
        { label: L('Full Screen', 'Tam Ekran'), role: 'togglefullscreen' },
        { label: L('Zoom In', 'Yakınlaştır'), role: 'zoomIn' },
        { label: L('Zoom Out', 'Uzaklaştır'), role: 'zoomOut' },
        { label: L('Reset Zoom', 'Sıfırla'), role: 'resetZoom' },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(menuTemplate));

  mainWindow.once('ready-to-show', () => {
    if (mainWindow) {
      mainWindow.show();
    }
  });

  // Open external links (such as Own.pl) safely in the system default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
