import { app, BrowserWindow, Menu } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";

import fs from "node:fs";
import os from "node:os";
import isDev from "electron-is-dev";
import { ipcMain } from "electron/main";

// Recreate __dirname for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow: BrowserWindow | null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"), // note .cjs
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (!app.isPackaged) {
    mainWindow.loadURL("http://localhost:5173");
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }
  mainWindow.on("closed", () => (mainWindow = null));
}
ipcMain.handle("print-pdf", async (_event, dataUri: string) => {
  const base64 = dataUri.split(",")[1];
  const file = path.join(os.tmpdir(), `receipt-${Date.now()}.pdf`);
  fs.writeFileSync(file, Buffer.from(base64, "base64"));

  const win = new BrowserWindow({
    show: false,
    webPreferences: { plugins: true },
  });

  await win.loadFile(file);
  // give the PDF viewer a moment to render before printing
  await new Promise((r) => setTimeout(r, 500));

  return new Promise<boolean>((resolve) => {
    win.webContents.print(
      { silent: false, printBackground: true },
      (success) => {
        win.close();
        fs.unlink(file, () => {});
        resolve(success);
      }
    );
  });
});

app.whenReady().then(() => {
  createWindow();
});
app.on("window-all-closed", () => {
  // process.platform is fully typed when @types/node is active
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (mainWindow === null) {
    createWindow();
  }
});

// Menu
const template = [
  {
    label: "File",
    submenu: [
      {
        label: "Exit",
        accelerator: "CmdOrCtrl+Q",
        click: () => {
          app.quit();
        },
      },
    ],
  },
  {
    label: "Edit",
    submenu: [
      { role: "undo" },
      { role: "redo" },
      { type: "separator" },
      { role: "cut" },
      { role: "copy" },
      { role: "paste" },
    ],
  },
  {
    label: "View",
    submenu: [{ role: "reload" }, { role: "toggleDevTools" }],
  },
];

const menu = Menu.buildFromTemplate(template as any);
Menu.setApplicationMenu(menu);
