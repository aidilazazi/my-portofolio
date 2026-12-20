// AIDIL.SEC — Part 2 (Fase A): Procedural Three.js 3D Mechanical Keyboard Prototype
// Renders a beveled dark navy aluminum casing, recessed switch plate, and sculpted
// Cherry-profile keycaps with electric blue / cyan accents and crisp CanvasTexture legends.
// Automatically falls back to the CSS 75% ANSI keyboard if WebGL is unavailable.

(async function initMechKeyboard3D() {
  const root = document.getElementById('mech-keyboard');
  const stage = document.getElementById('mech-keyboard-stage');
  if (!root || !stage) return;

  // Respect reduced-motion or missing WebGL
  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function hasWebGL() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (_) {
      return false;
    }
  }
  if (!hasWebGL()) return;

  let THREE;
  try {
    THREE = await import('https://unpkg.com/three@0.160.0/build/three.module.js');
  } catch (err) {
    console.warn('[mk-3d] Three.js failed to load, keeping CSS fallback:', err);
    return;
  }

  // Create overlay container for 3D canvas inside .mech-keyboard
  const host = document.createElement('div');
  host.className = 'mech-keyboard__3d';
  host.setAttribute('aria-hidden', 'true');
  root.insertBefore(host, stage);

  const scene = new THREE.Scene();

  // Camera: front-top 3D perspective showing casing thickness & sculpted keycap walls
  const width = Math.max(320, root.clientWidth || 680);
  const height = Math.round(width * 0.48);
  const camera = new THREE.PerspectiveCamera(28, width / height, 0.1, 100);
  camera.position.set(0, 8.6, 15.2);
  camera.lookAt(0, -0.1, 0);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  host.appendChild(renderer.domElement);

  // Keyboard root group with subtle ergonomic typing tilt
  const kb = new THREE.Group();
  kb.rotation.x = 0.08;
  scene.add(kb);

  // Palette (AIDIL.SEC)
  const PALETTE = {
    caseNavy: 0x111c2e,
    caseDark: 0x0b1220,
    plate: 0x070c16,
    border: 0x26364d,
    keyCharcoal: 0x162235,
    keyMod: 0x0f1a2b,
    accentBlue: 0x3b82f6,
    accentCyan: 0x38bdf8,
    legend: '#E2E8F0',
    legendMuted: '#CBD5E1',
  };

  // --- Lighting (lightweight 3-point + hemisphere, no expensive shadow maps) ---
  const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0b1220, 0.9);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.8);
  keyLight.position.set(-6, 14, 10);
  scene.add(keyLight);

  const rimBlue = new THREE.DirectionalLight(0x3b82f6, 1.35);
  rimBlue.position.set(10, 6, -8);
  scene.add(rimBlue);

  const fillCyan = new THREE.PointLight(0x38bdf8, 1.2, 22, 1.6);
  fillCyan.position.set(0, 3.2, 6.5);
  scene.add(fillCyan);

  // --- Dimensions (1u = 0.84 scene units, 16u wide 75% ANSI) ---
  const U = 0.84;
  const GAP = 0.08;
  const COLS = 16;
  const ROWS = 6;
  const innerW = COLS * U + (COLS - 1) * GAP;
  const innerD = ROWS * U + (ROWS - 1) * GAP;
  const wallX = 0.42;
  const wallZ = 0.42;
  const caseW = innerW + wallX * 2;
  const caseD = innerD + wallZ * 2;
  const caseH = 0.72;
  const cornerR = 0.28;

  // Helper: rounded rectangle shape
  function roundedRectShape(w, d, r) {
    const s = new THREE.Shape();
    const x = -w / 2;
    const y = -d / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + d - r);
    s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d);
    s.quadraticCurveTo(x, y + d, x, y + d - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  // --- 1. Beveled Aluminum Casing ---
  const outerShape = roundedRectShape(caseW, caseD, cornerR);
  const wellHole = roundedRectShape(innerW + 0.14, innerD + 0.14, 0.12);
  outerShape.holes.push(wellHole);

  const bezelGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 3,
    curveSegments: 10,
  });
  bezelGeo.rotateX(Math.PI / 2);

  const caseMat = new THREE.MeshStandardMaterial({
    color: PALETTE.caseNavy,
    metalness: 0.72,
    roughness: 0.32,
  });

  const bezelMesh = new THREE.Mesh(bezelGeo, caseMat);
  bezelMesh.position.y = 0.18;
  kb.add(bezelMesh);

  // Solid lower chassis base
  const baseShape = roundedRectShape(caseW + 0.04, caseD + 0.04, cornerR);
  const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
    depth: caseH - 0.18,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 8,
  });
  baseGeo.rotateX(Math.PI / 2);
  const baseMesh = new THREE.Mesh(
    baseGeo,
    new THREE.MeshStandardMaterial({
      color: PALETTE.caseDark,
      metalness: 0.65,
      roughness: 0.42,
    })
  );
  baseMesh.position.y = -0.14;
  kb.add(baseMesh);

  // Recessed switch plate
  const plateGeo = new THREE.PlaneGeometry(innerW + 0.16, innerD + 0.16);
  plateGeo.rotateX(-Math.PI / 2);
  const plateMesh = new THREE.Mesh(
    plateGeo,
    new THREE.MeshStandardMaterial({
      color: PALETTE.plate,
      metalness: 0.4,
      roughness: 0.65,
    })
  );
  plateMesh.position.y = -0.12;
  kb.add(plateMesh);

  // Front bezel engraved badge plate matching reference image:
  // ">_ AIDIL.SEC   /// CYBERSECURITY • NETWORK • LINUX"
  const badgeCanvas = document.createElement('canvas');
  badgeCanvas.width = 1024;
  badgeCanvas.height = 96;
  const bctx = badgeCanvas.getContext('2d');
  bctx.fillStyle = '#0D1524';
  bctx.fillRect(0, 0, 1024, 96);

  // Subtle top highlight line
  bctx.fillStyle = 'rgba(59, 130, 246, 0.55)';
  bctx.fillRect(0, 0, 1024, 3);

  bctx.textBaseline = 'middle';
  // Left: >_ AIDIL.SEC
  bctx.textAlign = 'left';
  bctx.font = '700 32px "IBM Plex Mono", monospace';
  bctx.fillStyle = '#38BDF8';
  bctx.fillText('>_', 36, 50);
  bctx.fillStyle = '#F8FAFC';
  bctx.fillText('AIDIL.SEC', 90, 50);

  // Right: /// CYBERSECURITY • NETWORK • LINUX
  bctx.textAlign = 'right';
  bctx.font = '600 24px "IBM Plex Mono", monospace';
  bctx.fillStyle = '#94A3B8';
  bctx.fillText('CYBERSECURITY • NETWORK • LINUX', 988, 50);
  bctx.fillStyle = '#3B82F6';
  bctx.fillText('///', 515, 50);

  const badgeTex = new THREE.CanvasTexture(badgeCanvas);
  badgeTex.colorSpace = THREE.SRGBColorSpace;
  badgeTex.anisotropy = 4;

  const badgeMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(caseW * 0.92, 0.44),
    new THREE.MeshBasicMaterial({ map: badgeTex })
  );
  badgeMesh.position.set(0, -0.34, caseD / 2 + 0.085);
  kb.add(badgeMesh);

  // Subtle front accent strip (electric blue rim on front chamfer)
  const stripGeo = new THREE.BoxGeometry(caseW * 0.92, 0.022, 0.02);
  const stripMesh = new THREE.Mesh(
    stripGeo,
    new THREE.MeshBasicMaterial({ color: PALETTE.accentBlue, transparent: true, opacity: 0.75 })
  );
  stripMesh.position.set(0, -0.11, caseD / 2 + 0.085);
  kb.add(stripMesh);

  // Soft grounded shadow plane (fake AO, zero GPU shadow map cost)
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d');
  const grad = sctx.createRadialGradient(128, 64, 16, 128, 64, 118);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 256, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(caseW + 3.2, caseD + 2.8),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -0.82;
  kb.add(shadowPlane);

  // --- 2. Sculpted Cherry-profile Keycap Factory ---
  function makeLegendTexture(label, bgHex, textColor) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 128, 128);

    // Subtle top-surface concave sheen
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(255,255,255,0.10)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.0)');
    g.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);

    if (label) {
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const fontSize = label.length > 3 ? 24 : label.length > 2 ? 28 : label.length === 1 ? 48 : 34;
      ctx.font = `600 ${fontSize}px "IBM Plex Mono", monospace`;
      ctx.fillText(label, 64, 62);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function createKeycapMesh({ w = 1, label = '', color = PALETTE.keyCharcoal, bgHex = '#162235', row = 2, dataKey = '' }) {
    const keyW = w * U + (w - 1) * GAP;
    const keyD = U * 0.96;
    const keyH = 0.44 + (row === 0 ? 0.06 : row === 5 ? -0.02 : (3 - row) * 0.018);

    // Tapered frustum-like box for sculpted keycap sides
    const geo = new THREE.BoxGeometry(keyW, keyH, keyD, 1, 1, 1);
    const pos = geo.attributes.position;
    const taper = 0.14;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y > 0) {
        pos.setX(i, pos.getX(i) * (1 - taper / Math.max(1, w * 0.65)));
        pos.setZ(i, pos.getZ(i) * (1 - taper));
        // Subtle Cherry-profile tilt across rows
        const z = pos.getZ(i);
        const tilt = (row - 2.2) * 0.035;
        pos.setY(i, y + z * tilt);
      }
    }
    geo.computeVertexNormals();

    const sideMat = new THREE.MeshStandardMaterial({
      color,
      metalness: 0.25,
      roughness: 0.48,
    });
    const topMat = new THREE.MeshStandardMaterial({
      map: makeLegendTexture(label, bgHex, PALETTE.legend),
      metalness: 0.2,
      roughness: 0.42,
    });

    const mesh = new THREE.Mesh(geo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
    mesh.userData = {
      baseY: -0.1 + keyH / 2 + 0.08,
      dataKey,
      pressed: false,
    };
    mesh.position.y = mesh.userData.baseY;
    return mesh;
  }

  // --- 3. Complete 84-key 75% ANSI Layout (16u per row) ---
  const mod = { color: PALETTE.keyMod, bgHex: '#0F1A2B' };
  const acc = { color: PALETTE.accentBlue, bgHex: '#3B82F6' };
  const cyn = { color: PALETTE.accentCyan, bgHex: '#38BDF8' };

  const protoKeys = [
    // Row 0: Function row (16 keys, 16u)
    { row: 0, col: 0, w: 1, label: 'ESC', ...acc, dataKey: 'Escape' },
    { row: 0, col: 1, w: 1, label: 'F1', ...mod, dataKey: 'F1' },
    { row: 0, col: 2, w: 1, label: 'F2', ...mod, dataKey: 'F2' },
    { row: 0, col: 3, w: 1, label: 'F3', ...mod, dataKey: 'F3' },
    { row: 0, col: 4, w: 1, label: 'F4', ...mod, dataKey: 'F4' },
    { row: 0, col: 5, w: 1, label: 'F5', ...mod, dataKey: 'F5' },
    { row: 0, col: 6, w: 1, label: 'F6', ...mod, dataKey: 'F6' },
    { row: 0, col: 7, w: 1, label: 'F7', ...mod, dataKey: 'F7' },
    { row: 0, col: 8, w: 1, label: 'F8', ...mod, dataKey: 'F8' },
    { row: 0, col: 9, w: 1, label: 'F9', ...mod, dataKey: 'F9' },
    { row: 0, col: 10, w: 1, label: 'F10', ...mod, dataKey: 'F10' },
    { row: 0, col: 11, w: 1, label: 'F11', ...mod, dataKey: 'F11' },
    { row: 0, col: 12, w: 1, label: 'F12', ...mod, dataKey: 'F12' },
    { row: 0, col: 13, w: 1, label: 'PRT', ...mod, dataKey: 'PrintScreen' },
    { row: 0, col: 14, w: 1, label: 'INS', ...mod, dataKey: 'Insert' },
    { row: 0, col: 15, w: 1, label: 'DEL', ...mod, dataKey: 'Delete' },

    // Row 1: Number row (15 keys, 16u)
    { row: 1, col: 0, w: 1, label: '`', ...mod, dataKey: '`' },
    { row: 1, col: 1, w: 1, label: '1', dataKey: '1' },
    { row: 1, col: 2, w: 1, label: '2', dataKey: '2' },
    { row: 1, col: 3, w: 1, label: '3', dataKey: '3' },
    { row: 1, col: 4, w: 1, label: '4', dataKey: '4' },
    { row: 1, col: 5, w: 1, label: '5', dataKey: '5' },
    { row: 1, col: 6, w: 1, label: '6', dataKey: '6' },
    { row: 1, col: 7, w: 1, label: '7', dataKey: '7' },
    { row: 1, col: 8, w: 1, label: '8', dataKey: '8' },
    { row: 1, col: 9, w: 1, label: '9', dataKey: '9' },
    { row: 1, col: 10, w: 1, label: '0', dataKey: '0' },
    { row: 1, col: 11, w: 1, label: '-', dataKey: '-' },
    { row: 1, col: 12, w: 1, label: '=', dataKey: '=' },
    { row: 1, col: 13, w: 2, label: '⌫', ...mod, dataKey: 'Backspace' },
    { row: 1, col: 15, w: 1, label: 'HOME', ...mod, dataKey: 'Home' },

    // Row 2: QWERTY row (15 keys, 16u)
    { row: 2, col: 0, w: 1.5, label: 'TAB', ...mod, dataKey: 'Tab' },
    { row: 2, col: 1.5, w: 1, label: 'Q', dataKey: 'q' },
    { row: 2, col: 2.5, w: 1, label: 'W', dataKey: 'w' },
    { row: 2, col: 3.5, w: 1, label: 'E', dataKey: 'e' },
    { row: 2, col: 4.5, w: 1, label: 'R', dataKey: 'r' },
    { row: 2, col: 5.5, w: 1, label: 'T', dataKey: 't' },
    { row: 2, col: 6.5, w: 1, label: 'Y', dataKey: 'y' },
    { row: 2, col: 7.5, w: 1, label: 'U', dataKey: 'u' },
    { row: 2, col: 8.5, w: 1, label: 'I', dataKey: 'i' },
    { row: 2, col: 9.5, w: 1, label: 'O', dataKey: 'o' },
    { row: 2, col: 10.5, w: 1, label: 'P', dataKey: 'p' },
    { row: 2, col: 11.5, w: 1, label: '[', dataKey: '[' },
    { row: 2, col: 12.5, w: 1, label: ']', dataKey: ']' },
    { row: 2, col: 13.5, w: 1.5, label: '\\', ...mod, dataKey: '\\' },
    { row: 2, col: 15, w: 1, label: 'PGUP', ...mod, dataKey: 'PageUp' },

    // Row 3: Home row (14 keys, 16u)
    { row: 3, col: 0, w: 1.75, label: 'CAPS', ...mod, dataKey: 'CapsLock' },
    { row: 3, col: 1.75, w: 1, label: 'A', dataKey: 'a' },
    { row: 3, col: 2.75, w: 1, label: 'S', dataKey: 's' },
    { row: 3, col: 3.75, w: 1, label: 'D', dataKey: 'd' },
    { row: 3, col: 4.75, w: 1, label: 'F', dataKey: 'f' },
    { row: 3, col: 5.75, w: 1, label: 'G', dataKey: 'g' },
    { row: 3, col: 6.75, w: 1, label: 'H', dataKey: 'h' },
    { row: 3, col: 7.75, w: 1, label: 'J', dataKey: 'j' },
    { row: 3, col: 8.75, w: 1, label: 'K', dataKey: 'k' },
    { row: 3, col: 9.75, w: 1, label: 'L', dataKey: 'l' },
    { row: 3, col: 10.75, w: 1, label: ';', dataKey: ';' },
    { row: 3, col: 11.75, w: 1, label: "'", dataKey: "'" },
    { row: 3, col: 12.75, w: 2.25, label: 'ENTER', ...acc, dataKey: 'Enter' },
    { row: 3, col: 15, w: 1, label: 'PGDN', ...mod, dataKey: 'PageDown' },

    // Row 4: Shift row (14 keys, 16u)
    { row: 4, col: 0, w: 2.25, label: 'SHIFT', ...mod, dataKey: 'Shift' },
    { row: 4, col: 2.25, w: 1, label: 'Z', dataKey: 'z' },
    { row: 4, col: 3.25, w: 1, label: 'X', dataKey: 'x' },
    { row: 4, col: 4.25, w: 1, label: 'C', dataKey: 'c' },
    { row: 4, col: 5.25, w: 1, label: 'V', dataKey: 'v' },
    { row: 4, col: 6.25, w: 1, label: 'B', dataKey: 'b' },
    { row: 4, col: 7.25, w: 1, label: 'N', dataKey: 'n' },
    { row: 4, col: 8.25, w: 1, label: 'M', dataKey: 'm' },
    { row: 4, col: 9.25, w: 1, label: ',', dataKey: ',' },
    { row: 4, col: 10.25, w: 1, label: '.', dataKey: '.' },
    { row: 4, col: 11.25, w: 1, label: '/', dataKey: '/' },
    { row: 4, col: 12.25, w: 1.75, label: 'SHIFT', ...mod, dataKey: 'Shift' },
    { row: 4, col: 14, w: 1, label: '↑', ...acc, dataKey: 'ArrowUp' },
    { row: 4, col: 15, w: 1, label: 'END', ...mod, dataKey: 'End' },

    // Row 5: Bottom row (10 keys, 16u)
    { row: 5, col: 0, w: 1.25, label: 'CTRL', ...mod, dataKey: 'Control' },
    { row: 5, col: 1.25, w: 1.25, label: 'WIN', ...mod, dataKey: 'Meta' },
    { row: 5, col: 2.5, w: 1.25, label: 'ALT', ...mod, dataKey: 'Alt' },
    { row: 5, col: 3.75, w: 6.25, label: 'AIDIL.SEC', ...cyn, dataKey: ' ' },
    { row: 5, col: 10, w: 1, label: 'ALT', ...mod, dataKey: 'Alt' },
    { row: 5, col: 11, w: 1, label: 'FN', ...mod, dataKey: 'Fn' },
    { row: 5, col: 12, w: 1, label: 'CTRL', ...mod, dataKey: 'Control' },
    { row: 5, col: 13, w: 1, label: '←', ...acc, dataKey: 'ArrowLeft' },
    { row: 5, col: 14, w: 1, label: '↓', ...acc, dataKey: 'ArrowDown' },
    { row: 5, col: 15, w: 1, label: '→', ...acc, dataKey: 'ArrowRight' },
  ];

  const keyMeshes = [];
  const keyMap = new Map();

  for (const spec of protoKeys) {
    const mesh = createKeycapMesh(spec);
    const keyW = spec.w * U + (spec.w - 1) * GAP;
    const x = -innerW / 2 + spec.col * (U + GAP) + keyW / 2;
    const z = -innerD / 2 + spec.row * (U + GAP) + U / 2;
    mesh.position.x = x;
    mesh.position.z = z;
    kb.add(mesh);
    keyMeshes.push(mesh);
    if (spec.dataKey) keyMap.set(spec.dataKey.toLowerCase(), mesh);
  }

  // Mark CSS keyboard as enhanced (hide flat CSS case while keeping DOM & aria accessible)
  root.classList.add('is-3d-ready');

  // --- Interaction: physical keys + pointer hover/click ---
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-99, -99);
  let targetRotY = 0;
  let targetRotX = 0.08;

  renderer.domElement.addEventListener('pointermove', (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    if (!prefersReduced) {
      targetRotY = pointer.x * 0.08;
      targetRotX = 0.08 - pointer.y * 0.05;
    }
  });

  renderer.domElement.addEventListener('pointerleave', () => {
    targetRotY = 0;
    targetRotX = 0.08;
  });

  renderer.domElement.addEventListener('pointerdown', () => {
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(keyMeshes, false);
    if (hits.length > 0) {
      const mesh = hits[0].object;
      mesh.userData.pressed = true;
      setTimeout(() => { mesh.userData.pressed = false; }, 130);
      const dk = mesh.userData.dataKey;
      if (dk) {
        const btn = root.querySelector(`.mk-key[data-key="${CSS.escape(dk)}"]`);
        if (btn) btn.click();
      }
    }
  });

  window.addEventListener('keydown', (e) => {
    const m = keyMap.get(e.key.toLowerCase());
    if (m) m.userData.pressed = true;
  });

  window.addEventListener('keyup', (e) => {
    const m = keyMap.get(e.key.toLowerCase());
    if (m) m.userData.pressed = false;
  });

  // Resize observer
  const ro = new ResizeObserver(() => {
    const w = Math.max(300, root.clientWidth || 680);
    const h = Math.round(w * 0.48);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  ro.observe(root);

  // Render loop
  function animate() {
    requestAnimationFrame(animate);
    kb.rotation.y += (targetRotY - kb.rotation.y) * 0.08;
    kb.rotation.x += (targetRotX - kb.rotation.x) * 0.08;
    for (const m of keyMeshes) {
      const goalY = m.userData.baseY - (m.userData.pressed ? 0.14 : 0);
      m.position.y += (goalY - m.position.y) * 0.35;
    }
    renderer.render(scene, camera);
  }
  animate();
})();
