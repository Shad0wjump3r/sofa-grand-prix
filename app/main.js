// The desktop app: starts the server for the phones and shows the game in fullscreen.
import { randomBytes } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import path from 'node:path';
import { app, BrowserWindow, Menu, dialog, powerSaveBlocker, session } from 'electron';
import { createServer, listen } from '../server/index.js';

const PORT = Number(process.env.PORT) || 7064;

async function start() {
  const hostKey = randomBytes(16).toString('hex');
  // Tells why a phone was lost. Starts empty with each launch.
  const file = createWriteStream(path.join(app.getPath('userData'), 'connections.log'));
  file.on('error', () => {}); // the game works without the log
  const log = (line) => file.write(`${new Date().toLocaleTimeString('en-GB')} ${line}\n`);
  // A TV wants to watch: the page records itself. It may only start that on a user action.
  let win = null;
  const onTv = () => win?.webContents.executeJavaScript('game.tv.capture()', true).catch((err) => log(`TV picture failed: ${err.message}`));
  const { server } = createServer({ hostKey, log, onTv });
  const port = await listen(server, PORT);

  Menu.setApplicationMenu(null);
  // Phones do not count as input to Windows, so the screen would switch off mid-race.
  powerSaveBlocker.start('prevent-display-sleep');

  session.defaultSession.setDisplayMediaRequestHandler((request, use) => use({ video: request.frame }));
  win = new BrowserWindow({
    fullscreen: !process.argv.includes('--window'),
    width: 1280,
    height: 720,
    title: 'Sofa Grand Prix',
    backgroundColor: '#1b2350',
    webPreferences: { backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' },
  });
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      e.preventDefault();
    }
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  app.on('second-instance', () => {
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  await win.loadURL(`http://127.0.0.1:${port}/host?key=${hostKey}`);
}

// TVs must get the PC's real address to receive the picture, not a made-up name.
app.commandLine.appendSwitch('disable-features', 'WebRtcHideLocalIpsWithMdns');
// The first connection to a phone or TV waits until Windows has listed the video chip's encoders.
// That froze the game for 0.7 to 6 seconds, and the picture is encoded in software anyway.
app.commandLine.appendSwitch('disable-accelerated-video-encode');

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(start).catch((err) => {
    dialog.showErrorBox('Sofa Grand Prix could not start', String(err?.message ?? err));
    app.quit();
  });
}
