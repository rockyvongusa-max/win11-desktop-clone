const desktop = document.getElementById('desktop');
const startBtn = document.querySelector('.start-btn');
const startMenu = document.getElementById('start-menu');
const taskbar = document.getElementById('taskbar');
const runningApps = document.getElementById('running-apps');
const systemTray = document.getElementById('system-tray');

const shortcuts = [
  { icon: '📧', label: 'Mail' },
  { icon: '🌐', label: 'Edge' },
  { icon: '📁', label: 'This PC' },
  { icon: '🎵', label: 'Music' },
  { icon: '🖼️', label: 'Photos' },
  { icon: '📝', label: 'Notepad' },
  { icon: '⚙️', label: 'Settings' },
  { icon: '📊', label: 'Excel' },
  { icon: '📄', label: 'Word' },
  { icon: '🎮', label: 'Games' },
];

shortcuts.forEach((item, index) => {
  const el = document.createElement('div');
  el.className = 'shortcut';
  el.dataset.index = index;
  el.innerHTML = `
    <div class="shortcut-icon">${item.icon}</div>
    <div class="shortcut-label">${item.label}</div>
  `;
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    openWindow(item.label, item.icon);
  });
  desktop.appendChild(el);
});

desktop.addEventListener('click', (e) => {
  document.querySelectorAll('.shortcut').forEach(s => s.classList.remove('selected'));
  if (e.target.closest('.shortcut')) {
    e.target.closest('.shortcut').classList.add('selected');
  }
});

let selectedShortcuts = new Set();

desktop.addEventListener('click', (e) => {
  const shortcut = e.target.closest('.shortcut');
  if (!shortcut) {
    selectedShortcuts.clear();
    updateSelection();
    return;
  }

  if (e.ctrlKey || e.metaKey) {
    const index = parseInt(shortcut.dataset.index, 10);
    if (selectedShortcuts.has(index)) {
      selectedShortcuts.delete(index);
    } else {
      selectedShortcuts.add(index);
    }
  } else if (e.shiftKey && selectedShortcuts.size > 0) {
    const index = parseInt(shortcut.dataset.index, 10);
    const indices = [...selectedShortcuts].sort((a, b) => a - b);
    const min = Math.min(...indices);
    const max = Math.max(...indices);
    selectedShortcuts.clear();
    for (let i = min; i <= max; i++) selectedShortcuts.add(i);
    selectedShortcuts.add(index);
  } else {
    selectedShortcuts.clear();
    selectedShortcuts.add(parseInt(shortcut.dataset.index, 10));
  }

  updateSelection();
});

function updateSelection() {
  document.querySelectorAll('.shortcut').forEach(s => {
    const index = parseInt(s.dataset.index, 10);
    s.classList.toggle('selected', selectedShortcuts.has(index));
  });
}

startBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  startMenu.classList.toggle('hidden');
  startBtn.classList.toggle('open');
});

document.addEventListener('click', (e) => {
  const isStart = !startMenu.contains(e.target) && !startBtn.contains(e.target);
  if (isStart) {
    startMenu.classList.add('hidden');
    startBtn.classList.remove('open');
  }
});

function updateClock() {
  const now = new Date();
  const opts = { hour: 'numeric', minute: '2-digit' };
  systemTray.textContent = now.toLocaleTimeString('en-US', opts);
}
updateClock();
setInterval(updateClock, 1000);

function openWindow(name, icon) {
  const id = 'app-' + name.toLowerCase().replace(/\s+/g, '-');
  const existing = document.getElementById(id);
  if (existing) {
    existing.remove();
    const tab = document.getElementById('tab-' + id);
    if (tab) tab.remove();
  }

  const desktopRect = document.getElementById('desktop').getBoundingClientRect();

  const win = document.createElement('div');
  win.className = 'window';
  win.id = id;
  win.style.left = Math.max(desktopRect.left, 80) + 'px';
  win.style.top = Math.max(desktopRect.top, 40) + 'px';
  win.style.width = '420px';
  win.style.height = '280px';
  win.innerHTML = `
    <div class="titlebar">
      <div class="title">
        <span class="win-icon">${icon}</span>
        <span>${name}</span>
      </div>
      <div class="window-controls">
        <button class="btn-minimize" aria-label="Minimize">−</button>
        <button class="btn-maximize" aria-label="Maximize">□</button>
        <button class="btn-close" aria-label="Close">✕</button>
      </div>
    </div>
    <div class="content">${name} — simulated window content.</div>
    <div class="resize-handle n" data-dir="n"></div>
    <div class="resize-handle s" data-dir="s"></div>
    <div class="resize-handle e" data-dir="e"></div>
    <div class="resize-handle w" data-dir="w"></div>
    <div class="resize-handle ne" data-dir="ne"></div>
    <div class="resize-handle nw" data-dir="nw"></div>
    <div class="resize-handle se" data-dir="se"></div>
    <div class="resize-handle sw" data-dir="sw"></div>
  `;

  document.body.appendChild(win);
  bringToFront(win);

  // Titlebar drag
  const titlebar = win.querySelector('.titlebar');
  titlebar.addEventListener('mousedown', (e) => {
    if (e.target.closest('.window-controls')) return;
    if (win.classList.contains('maximized')) return;

    bringToFront(win);
    const startX = e.clientX;
    const startY = e.clientY;
    const origLeft = win.offsetLeft;
    const origTop = win.offsetTop;

    function move(ev) {
      win.style.left = (origLeft + ev.clientX - startX) + 'px';
      win.style.top = (origTop + ev.clientY - startY) + 'px';
    }
    function stopMove() {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', stopMove);
    }
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', stopMove);
  });

  // Focus any interaction
  win.addEventListener('mousedown', () => bringToFront(win));

  // Window controls
  const btnMin = win.querySelector('.btn-minimize');
  const btnMax = win.querySelector('.btn-maximize');
  const btnClose = win.querySelector('.btn-close');

  btnMin.addEventListener('click', () => {
    win.classList.add('minimized');
  });

  btnMax.addEventListener('click', () => {
    win.classList.toggle('maximized');
  });

  btnClose.addEventListener('click', () => {
    win.remove();
    const tab = document.getElementById('tab-' + id);
    if (tab) tab.remove();
  });

  // Resize behavior
  win.addEventListener('mousedown', (e) => {
    const handle = e.target.closest('.resize-handle');
    if (!handle) return;
    if (win.classList.contains('maximized')) return;

    e.preventDefault();
    bringToFront(win);
    const dir = handle.dataset.dir;
    const startX = e.clientX;
    const startY = e.clientY;
    const rect = win.getBoundingClientRect();
    const startLeft = win.offsetLeft;
    const startTop = win.offsetTop;
    const startWidth = rect.width;
    const startHeight = rect.height;

    function move(ev) {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;

      let newLeft = startLeft;
      let newTop = startTop;
      let newWidth = startWidth;
      let newHeight = startHeight;

      if (dir.includes('e')) newWidth = startWidth + dx;
      if (dir.includes('w')) {
        newWidth = startWidth - dx;
        newLeft = startLeft + dx;
      }
      if (dir.includes('s')) newHeight = startHeight + dy;
      if (dir.includes('n')) {
        newHeight = startHeight - dy;
        newTop = startTop + dy;
      }

      newWidth = Math.max(220, newWidth);
      newHeight = Math.max(120, newHeight);

      win.style.width = newWidth + 'px';
      win.style.height = newHeight + 'px';
      if (dir.includes('w')) win.style.left = newLeft + 'px';
      if (dir.includes('n')) win.style.top = newTop + 'px';
    }
    function stopMove() {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', stopMove);
    }
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', stopMove);
  });

  const tab = document.createElement('button');
  tab.className = 'app-tab active';
  tab.id = 'tab-' + id;
  tab.innerHTML = `${icon} <span>${name}</span>`;
  tab.addEventListener('click', () => {
    const isMin = win.classList.contains('minimized');
    if (isMin) {
      win.classList.remove('minimized');
      win.style.display = '';
      tab.classList.add('active');
      bringToFront(win);
    } else if (win.classList.contains('maximized')) {
      win.classList.remove('maximized');
      tab.classList.remove('active');
    } else {
      win.classList.add('minimized');
      win.style.display = 'none';
      tab.classList.remove('active');
    }
  });
  runningApps.appendChild(tab);
}

function bringToFront(win) {
  const allWindows = document.querySelectorAll('.window');
  let maxZ = 10;
  allWindows.forEach(w => {
    const z = parseInt(w.dataset.zIndex) || 10;
    if (z > maxZ) maxZ = z;
  });
  win.dataset.zIndex = maxZ + 1;
  win.style.zIndex = win.dataset.zIndex;
  allWindows.forEach(w => w.classList.remove('focused'));
  win.classList.add('focused');
}
