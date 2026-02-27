const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let cartWindow;

// --- Create Main Window (Product Search Page) ---
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  mainWindow.loadFile('renderer/index.html');
}

// --- Create Cart Window ---
function createCartWindow() {
  cartWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  cartWindow.loadFile('renderer/cart.html');
}

// --- IPC: Open Cart Window ---
ipcMain.on('open-cart-window', () => {
  createCartWindow();
});

// --- Helper: Get file path ---
function getDataFilePath() {
  return path.join(__dirname, 'data', 'recommendations.json');
}

// --- IPC: CREATE (Add product to cart) ---
ipcMain.on('save-recommendation', (event, product) => {
  const filePath = getDataFilePath();
  let data = [];

  if (fs.existsSync(filePath)) {
    data = JSON.parse(fs.readFileSync(filePath));
  }

  // Avoid duplicate: same product id
  const existing = data.find(item => item.id === product.id);
  if (existing) {
    existing.quantity += product.quantity; // increase quantity
  } else {
    data.push(product);
  }

  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
});

// --- IPC: READ (Load saved products) ---
ipcMain.handle('load-recommendations', () => {
  const filePath = getDataFilePath();

  if (fs.existsSync(filePath)) {
    return JSON.parse(fs.readFileSync(filePath));
  } else {
    return [];
  }
});

// --- IPC: UPDATE (Update product quantity) ---
ipcMain.handle('update-recommendation', (event, updatedProduct) => {
  const filePath = getDataFilePath();
  if (!fs.existsSync(filePath)) return [];

  let data = JSON.parse(fs.readFileSync(filePath));

  data = data.map(item => {
    if (item.id === updatedProduct.id) {
      return { ...item, quantity: updatedProduct.quantity };
    }
    return item;
  });

  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  return data;
});

// --- IPC: DELETE (Remove product) ---
ipcMain.handle('delete-recommendation', (event, id) => {
  const filePath = getDataFilePath();
  if (!fs.existsSync(filePath)) return [];

  let data = JSON.parse(fs.readFileSync(filePath));
  data = data.filter(item => item.id !== id);

  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  return data;
});

// --- App Ready ---
app.whenReady().then(createMainWindow);
