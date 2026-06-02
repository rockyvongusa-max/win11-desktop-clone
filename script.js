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
  { icon: '🎨', label: 'Paint' },
  { icon: '🧊', label: '3D Game' },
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
   win.style.width = '520px';
   win.style.height = '380px';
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
     <div class="content" id="${id}-content"></div>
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
   bindWindowControls(win, id, icon, name);

   const content = win.querySelector(`#${id}-content`);
   if (name === 'Paint') initPaintApp(content);
   else if (name === '3D Game') init3DGameApp(content, win);
   else content.textContent = `${name} — simulated window content.`;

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

function bindWindowControls(win, id, icon, name) {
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

  win.addEventListener('mousedown', () => bringToFront(win));

  const btnMin = win.querySelector('.btn-minimize');
  const btnMax = win.querySelector('.btn-maximize');
  const btnClose = win.querySelector('.btn-close');

  btnMin.addEventListener('click', () => win.classList.add('minimized'));

  btnMax.addEventListener('click', () => win.classList.toggle('maximized'));

  btnClose.addEventListener('click', () => {
    win.remove();
    const tab = document.getElementById('tab-' + id);
    if (tab) tab.remove();
  });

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

function initPaintApp(root) {
  root.innerHTML = `
    <div class="paint-toolbar">
      <button class="paint-tool active" data-tool="draw">✏️ Draw</button>
      <button class="paint-tool" data-tool="erase">🧽 Erase</button>
      <input type="color" value="#60cdff" id="paint-color" />
      <button id="paint-clear">🗑 Clear</button>
    </div>
    <canvas id="paint-canvas"></canvas>
  `;

  const canvas = root.querySelector('#paint-canvas');
  const colorInput = root.querySelector('#paint-color');
  const clearBtn = root.querySelector('#paint-clear');
  const tools = root.querySelectorAll('.paint-tool');

  function resizeCanvas() {
    const rect = root.getBoundingClientRect();
    canvas.width = Math.max(200, rect.width);
    canvas.height = Math.max(120, rect.height - 40);
  }
  resizeCanvas();

  const ctx = canvas.getContext('2d');
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  let drawing = false;
  let tool = 'draw';
  let lastX = 0;
  let lastY = 0;

  tools.forEach(btn => {
    btn.addEventListener('click', () => {
      tools.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      tool = btn.dataset.tool;
    });
  });

  colorInput.addEventListener('input', () => {
    tool = 'draw';
    tools.forEach(b => {
      b.classList.toggle('active', b.dataset.tool === 'draw');
    });
  });

  clearBtn.addEventListener('click', () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  });

  canvas.addEventListener('pointerdown', (e) => {
    drawing = true;
    lastX = e.offsetX;
    lastY = e.offsetY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(e.offsetX, e.offsetY);
    ctx.strokeStyle = tool === 'erase' ? '#1e1e1e' : colorInput.value;
    ctx.lineWidth = tool === 'erase' ? 18 : 3;
    ctx.stroke();
    lastX = e.offsetX;
    lastY = e.offsetY;
  });

  canvas.addEventListener('pointerup', (e) => {
    drawing = false;
    canvas.releasePointerCapture(e.pointerId);
  });

  new ResizeObserver(resizeCanvas).observe(root);
}

function init3DGameApp(root, win) {
  root.innerHTML = `
    <div id="game-container"></div>
    <div class="game-hud">Press SPACE or Tap to jump</div>
  `;

  const script = document.createElement('script');
  script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  script.onload = () => bootGame(root, win);
  script.onerror = () => {
    root.innerHTML += '<div style="color:#ff6b6b">Failed to load Three.js. Please refresh.</div>';
  };
  document.head.appendChild(script);
}

function bootGame(root, win) {
  const container = root.querySelector('#game-container');
  container.style.flex = '1';
  container.style.position = 'relative';

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1020);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
  camera.position.set(0, 3, 6);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const ambient = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambient);
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.6);
  dirLight.position.set(5, 10, 5);
  scene.add(dirLight);

  // Floor
  const floorGeo = new THREE.PlaneGeometry(60, 60);
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x141820, roughness: 1 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1;
  scene.add(floor);

  // Grid
  const grid = new THREE.GridHelper(60, 60, 0x2c3344, 0x1d222d);
  grid.position.y = -0.99;
  scene.add(grid);

  // Player cube
  const playerGeo = new THREE.BoxGeometry(1, 1, 1);
  const playerMat = new THREE.MeshStandardMaterial({ color: 0x60cdff });
  const player = new THREE.Mesh(playerGeo, playerMat);
  player.position.set(0, 0, 0);
  scene.add(player);

  let velocityY = 0;
  let onGround = true;
  const gravity = -0.025;
  const jumpStrength = 0.45;

  function jump() {
    if (onGround) {
      velocityY = jumpStrength;
      onGround = false;
    }
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      jump();
    }
  });
  container.addEventListener('pointerdown', jump);

  const obstacles = [];
  const obstacleGeo = new THREE.BoxGeometry(1, 1, 1);

  function spawnObstacle() {
    const mat = new THREE.MeshStandardMaterial({ color: 0xff5577 });
    const mesh = new THREE.Mesh(obstacleGeo, mat);
    mesh.position.set((Math.random() - 0.5) * 4, 0, -40);
    scene.add(mesh);
    obstacles.push(mesh);
  }

  let spawnTimer = 0;
  let score = 0;
  const hud = root.querySelector('.game-hud');

  function resize() {
    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
  }

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  let lastTime = performance.now();
  function animate(time) {
    const dt = Math.min((time - lastTime) / 16.67, 3);
    lastTime = time;

    // Physics
    velocityY += gravity * dt;
    player.position.y += velocityY * dt;

    if (player.position.y <= 0) {
      player.position.y = 0;
      velocityY = 0;
      onGround = true;
    }

    // Player slight lean
    player.rotation.x = -velocityY * 0.7;

    // Move camera/floor/grid with world
    const speed = 0.18 * dt;
    floor.position.z += speed;
    floor.position.z %= 60;
    grid.position.z = floor.position.z - 0.01;

    // Obstacles
    spawnTimer += dt;
    if (spawnTimer > 70 + Math.random() * 40) {
      spawnTimer = 0;
      spawnObstacle();
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const ob = obstacles[i];
      ob.position.z += speed;
      ob.rotation.y += 0.01 * dt;

      if (ob.position.z > 8) {
        scene.remove(ob);
        obstacles.splice(i, 1);
        score += 1;
      }

      // Collision
      const dx = Math.abs(player.position.x - ob.position.x);
      const dz = Math.abs(player.position.z - ob.position.z);
      if (dx < 0.85 && dz < 0.85 && player.position.y < 0.85) {
        hud.textContent = `Collision! Score: ${score}`;
        hud.style.color = '#ff6b6b';
      } else {
        hud.textContent = `Score: ${score} | SPACE/Tap to jump`;
        hud.style.color = 'rgba(255,255,255,0.75)';
      }
    }

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
}
