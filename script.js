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
    toggleApp(item.label, item.icon);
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

function toggleApp(name, icon) {
  const id = 'app-' + name.toLowerCase().replace(/\s+/g, '-');
  const existing = document.getElementById(id);
  if (existing) {
    existing.remove();
    const tab = document.getElementById('tab-' + id);
    if (tab) tab.remove();
    return;
  }

  const win = document.createElement('div');
  win.className = 'window';
  win.id = id;
  win.innerHTML = `
    <div class="titlebar">
      <span><span class="win-icon">${icon}</span> ${name}</span>
      <div class="controls">
        <span>−</span><span>□</span><span class="close">✕</span>
      </div>
    </div>
    <div class="content">${name} — simulated window content.<br/><br/>Resize and move me with your mouse.</div>
  `;

  const titlebar = win.querySelector('.titlebar');
  win.style.left = '40px';
  win.style.top = '30px';
  win.style.width = '420px';
  win.style.height = '280px';
  win.style.backgroundColor = 'rgba(30,30,30,0.92)';
  win.style.border = '1px solid rgba(255,255,255,0.14)';
  win.style.borderRadius = '6px';
  win.style.boxShadow = '0 24px 50px rgba(0,0,0,0.55)';
  win.style.position = 'absolute';
  win.style.display = 'flex';
  win.style.flexDirection = 'column';
  win.style.zIndex = '10';
  win.style.backdropFilter = 'blur(30px)';
  win.style.overflow = 'hidden';
  win.dataset.zIndex = 10;

  document.body.appendChild(win);
  bringToFront(win);

  const closeBtn = win.querySelector('.close');
  closeBtn.addEventListener('click', () => {
    win.remove();
    const tab = document.getElementById('tab-' + id);
    if (tab) tab.remove();
  });

  titlebar.addEventListener('mousedown', startMove);
  win.addEventListener('mousedown', () => bringToFront(win));

  function startMove(e) {
    if (e.target.classList.contains('close')) return;
    const offsetX = e.clientX - win.offsetLeft;
    const offsetY = e.clientY - win.offsetTop;
    function move(e) {
      win.style.left = (e.clientX - offsetX) + 'px';
      win.style.top = (e.clientY - offsetY) + 'px';
    }
    function stopMove() {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', stopMove);
    }
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', stopMove);
  }

  const tab = document.createElement('button');
  tab.className = 'app-tab active';
  tab.id = 'tab-' + id;
  tab.innerHTML = `${icon} <span>${name}</span>`;
  tab.addEventListener('click', () => {
    if (win.style.display === 'none') {
      win.style.display = 'flex';
      tab.classList.toggle('active');
    } else {
      win.style.display = 'none';
      tab.classList.toggle('active');
    }
  });
  runningApps.appendChild(tab);
  bringToFront(win);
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
