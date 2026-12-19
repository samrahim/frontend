import { app, BrowserWindow, Menu, ipcMain, shell } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import os from "node:os";

// Recreate __dirname for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PROTOCOL = "noor-erp";
let mainWindow: BrowserWindow | null;
let pendingDeepLink: string | null = null;

function extractDeepLink(argv: string[]): string | null {
  return argv.find((arg) => arg.startsWith(`${PROTOCOL}://`)) ?? null;
}

function dispatchDeepLink(rawUrl: string) {
  if (!mainWindow || mainWindow.webContents.isLoading()) {
    pendingDeepLink = rawUrl;
    return;
  }

  try {
    const parsed = new URL(rawUrl);
    // Example: noor-erp://reset-password?oobCode=ABC123
    if (parsed.hostname === "login") {
      mainWindow.webContents.executeJavaScript(
        `window.location.hash = "/login";`
      );
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
      return;
    }
    const routePath =
      parsed.hostname === "reset-password" ||
      parsed.pathname.includes("reset-password")
        ? "/reset-password"
        : `/${parsed.hostname}${parsed.pathname}`.replace(/\/+/g, "/");

    const hashTarget = `#${routePath}${parsed.search}`;

    // Safe for both dev (http://localhost:5173) and packaged (file://.../dist/index.html)
    mainWindow.webContents.executeJavaScript(
      `window.location.hash = ${JSON.stringify(hashTarget)};`
    );

    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  } catch (err) {
    console.error("Failed to parse deep link:", rawUrl, err);
  }
}

// Enforce single instance on Windows so deep links reuse the open window
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on("second-instance", (_event, commandLine) => {
    const deepLink = extractDeepLink(commandLine);
    if (deepLink) {
      dispatchDeepLink(deepLink);
    } else if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  // Register custom protocol for Windows
  if (process.defaultApp) {
    if (process.argv.length >= 2) {
      app.setAsDefaultProtocolClient(PROTOCOL, process.execPath, [
        path.resolve(process.argv[1]),
      ]);
    }
  } else {
    app.setAsDefaultProtocolClient(PROTOCOL);
  }

  pendingDeepLink = extractDeepLink(process.argv);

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

    mainWindow.webContents.once("did-finish-load", () => {
      if (pendingDeepLink) {
        const urlToOpen = pendingDeepLink;
        pendingDeepLink = null;
        dispatchDeepLink(urlToOpen);
      }
    });

    mainWindow.on("closed", () => (mainWindow = null));
  }

  ipcMain.handle("print-pdf", async (_event, dataUri: string) => {
    try {
      const base64 = dataUri.split(",")[1];
      const file = path.join(os.tmpdir(), `receipt-${Date.now()}.pdf`);
      fs.writeFileSync(file, Buffer.from(base64, "base64"));

      // Opens the PDF in the user's default viewer; they print with Ctrl+P
      const error = await shell.openPath(file);
      return error === "";
    } catch (err) {
      console.error("print-pdf failed:", err);
      return false;
    }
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
}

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
