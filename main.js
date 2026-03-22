const { app, BrowserWindow, ipcMain, screen, shell } = require("electron");
const { execSync, exec } = require("child_process");
const path = require("path");
const os = require("os");
const fs = require("fs");

let win;
const EXPANDED_H = 260;
const COLLAPSED_H = 32;

function createWindow() {
  const display = screen.getPrimaryDisplay();
  const menuBarHeight = display.workArea.y;
  const { width } = display.bounds;
  const winWidth = 420;

  win = new BrowserWindow({
    width: winWidth,
    height: EXPANDED_H,
    x: Math.round(width / 2 - winWidth / 2),
    y: menuBarHeight,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    vibrancy: "under-window",
    visualEffectState: "active",
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      partition: "persist:ontop",
    },
  });

  win.loadFile("index.html");
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
}

app.whenReady().then(createWindow);
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });

// ── Minimize / expand ─────────────────────────────────────────────────────────
ipcMain.on("minimize-window", () => win.setSize(420, COLLAPSED_H));
ipcMain.on("expand-window",   () => win.setSize(420, EXPANDED_H));
ipcMain.on("close-window",    () => win.hide());

// ── Spotify AppleScript ───────────────────────────────────────────────────────
ipcMain.handle("spotify-cmd", (_e, cmd) => {
  const scripts = {
    toggle:  `tell application "Spotify" to playpause`,
    next:    `tell application "Spotify" to next track`,
    prev:    `tell application "Spotify" to previous track`,
    track:   `tell application "Spotify" to get name of current track`,
    artist:  `tell application "Spotify" to get artist of current track`,
    state:   `tell application "Spotify" to get player state`,
  };
  try {
    const result = execSync(`osascript -e '${scripts[cmd]}'`).toString().trim();
    return { ok: true, result };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

// ── Save file to Downloads (uses real file path — no base64) ─────────────────
ipcMain.handle("save-to-downloads", (_e, { srcPath, name }) => {
  const dest = path.join(os.homedir(), "Downloads", name);
  fs.renameSync(srcPath, dest);
  shell.showItemInFolder(dest);
  return dest;
});

// ── AirDrop via NSSharingService ──────────────────────────────────────────────
ipcMain.handle("airdrop-file", (_e, { srcPath }) => {
  const script = `
    use framework "Foundation"
    use framework "AppKit"
    set theURL to current application's NSURL's fileURLWithPath:"${srcPath}"
    set svc to current application's NSSharingService's sharingServiceNamed:"com.apple.share.AirDrop.send"
    svc's performWithItems:{theURL}
  `;
  try {
    execSync(`osascript -e '${script.replace(/'/g, "'\\''")}'`);
    return { ok: true };
  } catch (e) {
    // fallback: open share sheet via Finder
    exec(`open -R "${srcPath}"`);
    return { ok: false, error: e.message };
  }
});
