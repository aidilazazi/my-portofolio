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

  // Camera: front-top 3D perspective with padded canvas so jumps, sparks & shockwaves never clip
  const PAD_X = 1.7;
  const PAD_Y = 2.0;
  const BASE_FOV = 28;
  const MATCHED_FOV = (2 * Math.atan(Math.tan((BASE_FOV * Math.PI) / 360) * PAD_Y) * 180) / Math.PI;

  const width = Math.max(320, root.clientWidth || 680);
  const height = Math.round(width * 0.48);
  host.style.height = `${height}px`;

  const canvasW = Math.round(width * PAD_X);
  const canvasH = Math.round(height * PAD_Y);
  const camera = new THREE.PerspectiveCamera(MATCHED_FOV, canvasW / canvasH, 0.1, 100);
  camera.position.set(0, 8.6, 15.2);
  camera.lookAt(0, -0.1, 0);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(canvasW, canvasH);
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
    { row: 4, col: 0, w: 2.25, label: 'SHIFT', ...mod, dataKey: 'ShiftLeft' },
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
    { row: 4, col: 12.25, w: 1.75, label: 'SHIFT', ...mod, dataKey: 'ShiftRight' },
    { row: 4, col: 14, w: 1, label: '↑', ...acc, dataKey: 'ArrowUp' },
    { row: 4, col: 15, w: 1, label: 'END', ...mod, dataKey: 'End' },

    // Row 5: Bottom row (10 keys, 16u)
    { row: 5, col: 0, w: 1.25, label: 'CTRL', ...mod, dataKey: 'ControlLeft' },
    { row: 5, col: 1.25, w: 1.25, label: 'WIN', ...mod, dataKey: 'Meta' },
    { row: 5, col: 2.5, w: 1.25, label: 'ALT', ...mod, dataKey: 'AltLeft' },
    { row: 5, col: 3.75, w: 6.25, label: 'AIDIL.SEC', ...cyn, dataKey: ' ' },
    { row: 5, col: 10, w: 1, label: 'ALT', ...mod, dataKey: 'AltRight' },
    { row: 5, col: 11, w: 1, label: 'FN', ...mod, dataKey: 'Fn' },
    { row: 5, col: 12, w: 1, label: 'CTRL', ...mod, dataKey: 'ControlRight' },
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

  // --- PART 4: Advanced Mechanical Interaction System ---
  // Initialize per-key spring physics state
  for (const m of keyMeshes) {
    m.userData.yOffset = 0;
    m.userData.yVel = 0;
    m.userData.waveOffset = 0;
    m.userData.waveDecay = 0;
    m.userData.glow = 0;
  }

  // 1) Cyber Energy Burst: Shockwave Rings + Electric Spark Particles + Lightning Arcs
  const ripplePool = [];
  const rippleGeo = new THREE.RingGeometry(0.18, 0.36, 28);
  rippleGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? PALETTE.accentCyan : PALETTE.accentBlue,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(rippleGeo, mat);
    ring.position.y = -0.09;
    ring.visible = false;
    ring.userData = { active: false, life: 0, maxLife: 0.42, maxScale: 3.0 };
    kb.add(ring);
    ripplePool.push(ring);
  }
  let rippleIdx = 0;

  // Pooled electric spark particles (zero DOM nodes, single draw call)
  const MAX_SPARKS = 96;
  const sparkPos = new Float32Array(MAX_SPARKS * 3);
  const sparkVel = new Float32Array(MAX_SPARKS * 3);
  const sparkLife = new Float32Array(MAX_SPARKS);
  const sparkMaxLife = new Float32Array(MAX_SPARKS);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  for (let i = 0; i < MAX_SPARKS; i++) sparkPos[i * 3 + 1] = -999;
  const sparkMat = new THREE.PointsMaterial({
    color: PALETTE.accentCyan,
    size: 0.14,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  kb.add(sparks);
  let sparkCursor = 0;

  function emitSparks(x, z, count, speed, life) {
    for (let i = 0; i < count; i++) {
      const idx = sparkCursor % MAX_SPARKS;
      sparkCursor++;
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.45 + Math.random() * 0.75);
      sparkPos[idx * 3] = x + (Math.random() - 0.5) * 0.25;
      sparkPos[idx * 3 + 1] = 0.22 + Math.random() * 0.15;
      sparkPos[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.25;
      sparkVel[idx * 3] = Math.cos(angle) * spd;
      sparkVel[idx * 3 + 1] = 1.6 + Math.random() * (speed * 0.85);
      sparkVel[idx * 3 + 2] = Math.sin(angle) * spd;
      sparkLife[idx] = life * (0.7 + Math.random() * 0.45);
      sparkMaxLife[idx] = sparkLife[idx];
    }
    sparkGeo.attributes.position.needsUpdate = true;
  }

  // Pooled jagged lightning arcs (bright white-cyan / electric blue)
  const arcPool = [];
  const ARC_SEGS = 10;
  for (let i = 0; i < 10; i++) {
    const pts = new Float32Array((ARC_SEGS + 1) * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({
      color: i % 3 === 0 ? 0xe0f2fe : i % 3 === 1 ? 0x38bdf8 : PALETTE.accentBlue,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    });
    const line = new THREE.Line(geo, mat);
    line.visible = false;
    line.userData = { active: false, life: 0, maxLife: 0.24 };
    kb.add(line);
    arcPool.push(line);
  }
  let arcCursor = 0;

  // Full-viewport 2D canvas overlay for thick, glowing, branching lightning bolts (front: above keys, back: underneath keyboard)
  const fxCanvas = document.createElement('canvas');
  fxCanvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:40;';
  fxCanvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(fxCanvas);
  const fxCtx = fxCanvas.getContext('2d');

  // Back-layer canvas anchored inside .mech-keyboard behind .mech-keyboard__3d so landing bolts sit underneath the casing
  const fxBackCanvas = document.createElement('canvas');
  fxBackCanvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:0;';
  fxBackCanvas.setAttribute('aria-hidden', 'true');
  root.insertBefore(fxBackCanvas, host);
  host.style.zIndex = '2';
  const fxBackCtx = fxBackCanvas.getContext('2d');

  let fxW = 0;
  let fxH = 0;
  function resizeFx() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxW = window.innerWidth;
    fxH = window.innerHeight;
    fxCanvas.width = Math.round(fxW * dpr);
    fxCanvas.height = Math.round(fxH * dpr);
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fxBackCanvas.width = Math.round(fxW * dpr);
    fxBackCanvas.height = Math.round(fxH * dpr);
    fxBackCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeFx();
  window.addEventListener('resize', resizeFx);

  const screenBolts = [];
  let screenFlash = 0;
  const _proj = new THREE.Vector3();

  function projectToScreen(x, y, z) {
    kb.updateMatrixWorld(true);
    _proj.set(x, y, z).applyMatrix4(kb.matrixWorld).project(camera);
    const rect = renderer.domElement.getBoundingClientRect();
    return {
      x: rect.left + (_proj.x * 0.5 + 0.5) * rect.width,
      y: rect.top + (-_proj.y * 0.5 + 0.5) * rect.height,
    };
  }

  function buildBoltPath(x1, y1, x2, y2, segs, jitter) {
    const pts = [{ x: x1, y: y1 }];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const offset = (Math.random() - 0.5) * 2 * jitter * Math.sin(t * Math.PI);
      pts.push({ x: x1 + dx * t + nx * offset, y: y1 + dy * t + ny * offset });
    }
    pts.push({ x: x2, y: y2 });
    return pts;
  }

  function spawnScreenBolt(anchorX, anchorY, anchorZ, lenPx, thickness, maxLife, branchDepth = 1, behind = false) {
    if (prefersReduced) return;
    const angle = Math.random() * Math.PI * 2;
    const ex = Math.cos(angle) * lenPx;
    const ey = Math.sin(angle) * lenPx;
    const pts = buildBoltPath(0, 0, ex, ey, 12, lenPx * 0.16);
    const branches = [];
    if (branchDepth > 0) {
      const bCount = branchDepth + 1;
      for (let b = 0; b < bCount; b++) {
        const idx = 2 + Math.floor(Math.random() * (pts.length - 4));
        const p = pts[idx];
        const bAngle = angle + (Math.random() > 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.65);
        const bLen = lenPx * (0.3 + Math.random() * 0.35);
        branches.push(buildBoltPath(p.x, p.y, p.x + Math.cos(bAngle) * bLen, p.y + Math.sin(bAngle) * bLen, 7, bLen * 0.18));
      }
    }
    screenBolts.push({ anchorX, anchorY, anchorZ, pts, branches, thickness, life: 0, maxLife, behind });
    if (screenBolts.length > 26) screenBolts.shift();
  }

  function emitArc(x, z, radius, maxLife, yBase = 0.28, heightScale = 1) {
    // Keep subtle 3D core line on the board
    const line = arcPool[arcCursor % arcPool.length];
    arcCursor++;
    const arr = line.geometry.attributes.position.array;
    const angle = Math.random() * Math.PI * 2;
    const endX = x + Math.cos(angle) * radius;
    const endZ = z + Math.sin(angle) * radius;
    for (let s = 0; s <= ARC_SEGS; s++) {
      const t = s / ARC_SEGS;
      const jitter = s === 0 || s === ARC_SEGS ? 0 : 0.42;
      arr[s * 3] = x + (endX - x) * t + (Math.random() - 0.5) * jitter;
      arr[s * 3 + 1] = yBase + Math.sin(t * Math.PI) * (0.2 + Math.random() * 0.45) * heightScale;
      arr[s * 3 + 2] = z + (endZ - z) * t + (Math.random() - 0.5) * jitter;
    }
    line.geometry.attributes.position.needsUpdate = true;
    line.visible = true;
    line.material.opacity = 1;
    line.userData = { active: true, life: 0, maxLife };

    // Anchor thick glowing bolt to live 3D coordinates so it follows jumps & rotations.
    // Ground-level bolts (yBase < 0) render on fxBackCanvas underneath the keyboard.
    const behind = yBase < 0;
    const scalePx = Math.min(Math.max(fxW, fxH) * 0.95, 115 + radius * 145);
    const thickness = Math.min(9, 2.2 + radius * 0.95);
    const branches = radius >= 4.5 ? 3 : radius >= 2.5 ? 2 : 1;
    spawnScreenBolt(x, yBase, z, scalePx, thickness, Math.max(0.18, maxLife), branches, behind);
    if (radius >= 4.5) screenFlash = Math.min(0.28, screenFlash + 0.14);
  }

  function spawnRipple(x, z, level) {
    if (prefersReduced) return;
    // Shockwave ring
    const r = ripplePool[rippleIdx % ripplePool.length];
    rippleIdx++;
    r.position.x = x;
    r.position.z = z;
    r.scale.set(0.6, 0.6, 0.6);
    r.visible = true;
    r.userData.active = true;
    r.userData.life = 0;
    r.userData.maxLife = level === 4 ? 0.65 : 0.28 + level * 0.08;
    r.userData.maxScale = level === 4 ? 14.5 : level === 3 ? 6.8 : level === 2 ? 3.8 : 2.1;
    r.material.opacity = Math.min(0.95, 0.35 + level * 0.16);

    // Secondary mega shockwave for Level 4
    if (level === 4) {
      const r2 = ripplePool[rippleIdx % ripplePool.length];
      rippleIdx++;
      r2.position.x = 0;
      r2.position.z = 0;
      r2.scale.set(1.2, 1.2, 1.2);
      r2.visible = true;
      r2.userData.active = true;
      r2.userData.life = 0;
      r2.userData.maxLife = 0.78;
      r2.userData.maxScale = 18.0;
      r2.material.opacity = 0.9;
    }

    // Electric spark particles scaled by impact level
    if (level === 1) emitSparks(x, z, 6, 2.2, 0.26);
    else if (level === 2) emitSparks(x, z, 14, 3.6, 0.38);
    else if (level === 3) emitSparks(x, z, 26, 5.2, 0.48);
    else {
      emitSparks(0, 0, 48, 7.6, 0.72);
    }

    // Jagged cyan lightning arcs (every press emits lightning, scaling up by level)
    emitArc(x, z, 1.1 + level * 0.55, 0.16);
    if (level >= 2) emitArc(x, z, 1.8 + level * 0.5, 0.18);
    if (level >= 3) emitArc(x, z, 2.8 + level * 0.6, 0.22);
    if (level === 4) {
      emitArc(0, 0, 5.6, 0.28);
      emitArc(0, 0, 6.2, 0.30);
    }
  }

  // 2) Web Audio API Mechanical Switch Sound (OFF by default, zero external files)
  let soundEnabled = false;
  let audioCtx = null;

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function playSwitchSound(dataKey) {
    if (!soundEnabled) return;
    ensureAudio();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const k = (dataKey || '').toLowerCase();
    const isSpace = k === ' ';
    const isEnter = k === 'enter';
    const isBackspace = k === 'backspace';

    // Short tactile noise burst
    const dur = isSpace ? 0.055 : isEnter ? 0.042 : 0.032;
    const bufSize = Math.floor(audioCtx.sampleRate * dur);
    const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.28));
    }

    const src = audioCtx.createBufferSource();
    src.buffer = buf;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = isSpace ? 680 : isEnter ? 1450 : isBackspace ? 1150 : 1950;
    filter.Q.value = isSpace ? 1.1 : 1.8;

    const gain = audioCtx.createGain();
    const peak = isSpace ? 0.24 : isEnter ? 0.2 : 0.14;
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(now);

    // Subtle body thock oscillator for Space/Enter
    if (isSpace || isEnter) {
      const osc = audioCtx.createOscillator();
      const og = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isSpace ? 135 : 190, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.055);
      og.gain.setValueAtTime(isSpace ? 0.16 : 0.1, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(og);
      og.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    }
  }

  // Add compact Mute/Unmute button inside .mk-display__footer (next to Reset)
  const footer = document.querySelector('.mk-display__footer');
  if (footer && !document.getElementById('mk-sound-toggle')) {
    const sfxBtn = document.createElement('button');
    sfxBtn.id = 'mk-sound-toggle';
    sfxBtn.type = 'button';
    sfxBtn.className = 'mk-display__reset';
    sfxBtn.setAttribute('aria-pressed', 'false');
    sfxBtn.textContent = 'SFX: OFF';
    sfxBtn.style.marginRight = '6px';
    sfxBtn.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      sfxBtn.setAttribute('aria-pressed', String(soundEnabled));
      sfxBtn.textContent = soundEnabled ? 'SFX: ON' : 'SFX: OFF';
      if (soundEnabled) {
        ensureAudio();
        playSwitchSound('Enter');
      }
    });
    const resetBtn = footer.querySelector('#mk-reset');
    if (resetBtn) footer.insertBefore(sfxBtn, resetBtn);
    else footer.appendChild(sfxBtn);
  }

  // 3) Dynamic 4-Level Impact System & Chassis Physics
  const pressTimes = [];
  const WINDOW_MS = 1200;
  let lastExtremeAt = 0;
  const EXTREME_COOLDOWN_MS = 3500;

  let activity = 0; // 0..1 smooth lighting intensity
  let chassisY = 0;
  let chassisYVel = 0;
  let recoilPitch = 0;
  let recoilRoll = 0;
  let squash = 1;
  let lastFrameY = 0;

  function triggerKeyPress(mesh, dataKey, isRepeat = false) {
    if (!mesh) return;
    mesh.userData.pressed = true;
    mesh.userData.glow = 1;

    if (isRepeat) return; // Ignore autorepeat for impact count & sound

    const now = performance.now();
    pressTimes.push(now);
    while (pressTimes.length && now - pressTimes[0] > WINDOW_MS) {
      pressTimes.shift();
    }

    // Determine impact level from non-repeat burst speed
    const burst = pressTimes.length;
    let level = 1;
    if (burst >= 13 && now - lastExtremeAt > EXTREME_COOLDOWN_MS) {
      level = 4;
      lastExtremeAt = now;
    } else if (burst >= 8) {
      level = 3;
    } else if (burst >= 4) {
      level = 2;
    }

    // Activity lighting boost
    activity = Math.min(1, activity + 0.16 + level * 0.08);

    // Ripple under pressed keycap
    spawnRipple(mesh.position.x, mesh.position.z, level);

    // Key wave on neighbors for Level 2+
    if (!prefersReduced && level >= 2) {
      const radius = level === 4 ? 3.2 : level === 3 ? 2.4 : 1.75;
      for (const other of keyMeshes) {
        if (other === mesh) continue;
        const dx = other.position.x - mesh.position.x;
        const dz = other.position.z - mesh.position.z;
        const d = Math.hypot(dx, dz);
        if (d < radius) {
          const strength = (1 - d / radius) * (0.025 + level * 0.015);
          other.userData.waveOffset = Math.max(other.userData.waveOffset, strength);
          other.userData.waveDecay = 1;
        }
      }
    }

    // Chassis recoil / jump by impact level
    if (!prefersReduced) {
      const normX = mesh.position.x / (innerW / 2);
      if (level === 1) {
        chassisYVel += 0.45;
        recoilPitch += 0.01;
        recoilRoll -= normX * 0.009;
      } else if (level === 2) {
        chassisYVel += 0.9;
        recoilPitch += 0.018;
        recoilRoll -= normX * 0.014;
      } else if (level === 3) {
        chassisYVel += 2.1;
        recoilPitch += 0.036;
        recoilRoll -= normX * 0.028;
      } else if (level === 4) {
        // Rare special jump into the air!
        chassisYVel = 5.4;
        recoilPitch = 0.09;
        recoilRoll = (Math.random() > 0.5 ? 1 : -1) * 0.06;
      }
    }

    playSwitchSound(dataKey);
  }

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

  let heldMesh = null;
  let heldDuration = 0;
  let chargeTimer = 0;

  function releaseHeld(mesh) {
    if (!mesh || mesh === heldMesh) {
      if (heldMesh) heldMesh.userData.pressed = false;
      heldMesh = null;
      heldDuration = 0;
      chargeTimer = 0;
    } else {
      mesh.userData.pressed = false;
    }
  }

  // Alt+Tab may prevent keyup from reaching the page. Clear every held and
  // transient effect when focus/visibility is lost so lightning cannot stick.
  function resetKeyboardInput() {
    releaseHeld(null);
    for (const mesh of keyMeshes) mesh.userData.pressed = false;
    for (const line of arcPool) {
      line.userData.active = false;
      line.visible = false;
    }
    for (let i = 0; i < sparkLife.length; i++) sparkLife[i] = 0;
    for (const ripple of ripplePool) {
      ripple.userData.active = false;
      ripple.visible = false;
    }
    screenBolts.length = 0;
    screenFlash = 0;
  }

  window.addEventListener('blur', resetKeyboardInput);
  window.addEventListener('pagehide', resetKeyboardInput);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) resetKeyboardInput();
  });

  renderer.domElement.addEventListener('pointerleave', () => {
    targetRotY = 0;
    targetRotX = 0.08;
    releaseHeld(null);
  });

  renderer.domElement.addEventListener('pointerup', () => releaseHeld(null));
  window.addEventListener('pointerup', () => releaseHeld(null));

  renderer.domElement.addEventListener('pointerdown', (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(keyMeshes, false);
    if (hits.length > 0) {
      const mesh = hits[0].object;
      const dk = mesh.userData.dataKey;
      heldMesh = mesh;
      heldDuration = 0;
      chargeTimer = 0;
      triggerKeyPress(mesh, dk, false);
      if (dk) {
        const btn = root.querySelector(`.mk-key[data-key="${CSS.escape(dk)}"]`);
        if (btn) btn.click();
      }
    }
  });

  window.addEventListener('keydown', (e) => {
    // Prefer KeyboardEvent.code so left/right modifiers stay distinct.
    const m = keyMap.get(e.code.toLowerCase()) || keyMap.get(e.key.toLowerCase());
    if (m) {
      if (!e.repeat) {
        heldMesh = m;
        heldDuration = 0;
        chargeTimer = 0;
      }
      triggerKeyPress(m, e.key, e.repeat);
    }
  });

  window.addEventListener('keyup', (e) => {
    const m = keyMap.get(e.code.toLowerCase()) || keyMap.get(e.key.toLowerCase());
    if (m) releaseHeld(m);
  });

  // Resize observer
  const ro = new ResizeObserver(() => {
    const w = Math.max(300, root.clientWidth || 680);
    const h = Math.round(w * 0.48);
    host.style.height = `${h}px`;
    const cw = Math.round(w * PAD_X);
    const ch = Math.round(h * PAD_Y);
    camera.aspect = cw / ch;
    camera.updateProjectionMatrix();
    renderer.setSize(cw, ch);
  });
  ro.observe(root);

  // --- Animation Loop (60fps spring physics) ---
  let prevTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;

    // Smooth activity lighting decay
    activity = Math.max(0, activity - dt * 0.42);

    // Hold-to-charge lightning: the longer a key is held, the bigger & faster the bolts
    if (heldMesh && !prefersReduced) {
      heldDuration += dt;
      chargeTimer += dt;
      const charge = Math.min(1, heldDuration / 2.2);
      activity = Math.max(activity, 0.22 + charge * 0.78);
      const interval = Math.max(0.055, 0.18 - charge * 0.125);
      if (chargeTimer >= interval) {
        chargeTimer = 0;
        const radius = 1.2 + charge * 4.6;
        const boltLife = 0.16 + charge * 0.18;
        emitArc(heldMesh.position.x, heldMesh.position.z, radius, boltLife, 0.28, 0.7 + charge * 0.9);
        if (charge > 0.35) {
          emitArc(heldMesh.position.x, heldMesh.position.z, radius * 1.15, boltLife, -0.68, 0.35);
        }
        emitSparks(heldMesh.position.x, heldMesh.position.z, Math.round(3 + charge * 10), 2.2 + charge * 3.8, 0.28 + charge * 0.2);
        recoilPitch += (Math.random() - 0.5) * (0.008 + charge * 0.022);
        recoilRoll += (Math.random() - 0.5) * (0.008 + charge * 0.022);
        chassisYVel += 0.2 + charge * 0.55;
      }
    }

    fillCyan.intensity = 1.0 + activity * 1.45;
    stripMesh.material.opacity = 0.55 + activity * 0.4;

    // Chassis spring / jump physics
    if (!prefersReduced) {
      const gravity = -18.0;
      const springK = 52.0;
      const damp = 8.5;
      if (chassisY > 0 || chassisYVel > 0) {
        chassisYVel += gravity * dt;
        chassisY += chassisYVel * dt;
        if (chassisY <= 0) {
          chassisY = 0;
          if (lastFrameY > 0.25) {
            // Landing impact effect: squash + shockwave + sideways sparks + arcs + thud
            squash = 0.91;
            recoilPitch -= 0.035;
            if (!prefersReduced) {
              // Ground-level shockwave ring underneath the keyboard
              const lr = ripplePool[rippleIdx % ripplePool.length];
              rippleIdx++;
              lr.position.set(0, -0.78, 0);
              lr.scale.set(1.0, 1.0, 1.0);
              lr.visible = true;
              lr.userData.active = true;
              lr.userData.life = 0;
              lr.userData.maxLife = 0.52;
              lr.userData.maxScale = 12.0;
              lr.material.opacity = 0.9;

              emitSparks(-innerW * 0.35, innerD * 0.42, 12, 4.6, 0.44);
              emitSparks(innerW * 0.35, innerD * 0.42, 12, 4.6, 0.44);
              // Ground-level lightning bursting out from underneath the keyboard (drawn on fxBackCanvas)
              emitArc(-innerW * 0.35, innerD * 0.35, 4.8, 0.34, -0.68, 0.35);
              emitArc(-innerW * 0.15, innerD * 0.42, 5.4, 0.36, -0.68, 0.3);
              emitArc(0, innerD * 0.45, 6.2, 0.38, -0.68, 0.28);
              emitArc(innerW * 0.15, innerD * 0.42, 5.4, 0.36, -0.68, 0.3);
              emitArc(innerW * 0.35, innerD * 0.35, 4.8, 0.34, -0.68, 0.35);
              emitArc(0, -innerD * 0.3, 5.8, 0.32, -0.68, 0.25);
              activity = Math.min(1, activity + 0.35);
            }
            playSwitchSound(' ');
          }
          chassisYVel = -chassisYVel * 0.22;
          if (Math.abs(chassisYVel) < 0.2) chassisYVel = 0;
        }
      } else {
        chassisYVel += (-chassisY * springK - chassisYVel * damp) * dt;
        chassisY += chassisYVel * dt;
      }
      lastFrameY = chassisY;
      recoilPitch += (0 - recoilPitch) * Math.min(1, dt * 8);
      recoilRoll += (0 - recoilRoll) * Math.min(1, dt * 8);
      squash += (1 - squash) * Math.min(1, dt * 12);
    }

    kb.position.y = chassisY;
    kb.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    kb.rotation.y += (targetRotY + recoilRoll * 0.5 - kb.rotation.y) * 0.12;
    kb.rotation.x += (targetRotX - recoilPitch - kb.rotation.x) * 0.12;
    kb.rotation.z += (recoilRoll - kb.rotation.z) * 0.12;

    // Shadow reacts naturally to keyboard height
    const shScale = Math.max(0.7, 1 - chassisY * 0.12);
    shadowPlane.position.y = -0.82 - chassisY;
    shadowPlane.scale.set(shScale, shScale, 1);
    shadowPlane.material.opacity = Math.max(0.28, 1 - chassisY * 0.35);

    // Individual keycap natural press & return (smooth, no wobble)
    const keyLerp = Math.min(1, dt * 28);
    for (const m of keyMeshes) {
      const target = (m.userData.pressed ? -0.15 : 0) - m.userData.waveOffset;
      m.userData.yOffset += (target - m.userData.yOffset) * keyLerp;
      m.position.y = m.userData.baseY + m.userData.yOffset;

      if (m.userData.waveOffset > 0.001) {
        m.userData.waveOffset *= Math.pow(0.04, dt);
      } else {
        m.userData.waveOffset = 0;
      }

      if (m.userData.glow > 0.01) {
        m.userData.glow = Math.max(0, m.userData.glow - dt * 4.5);
        m.material[0].emissive.setHex(PALETTE.accentCyan);
        m.material[0].emissiveIntensity = m.userData.glow * 0.35;
      } else if (m.material[0].emissiveIntensity !== 0) {
        m.material[0].emissiveIntensity = 0;
      }
    }

    // Shockwave ring animation
    for (const r of ripplePool) {
      if (!r.userData.active) continue;
      r.userData.life += dt;
      const t = r.userData.life / r.userData.maxLife;
      if (t >= 1) {
        r.userData.active = false;
        r.visible = false;
      } else {
        const s = 0.6 + t * r.userData.maxScale;
        r.scale.set(s, s, s);
        r.material.opacity = (1 - t) * (1 - t) * 0.78;
      }
    }

    // Electric spark particle physics
    let anySpark = false;
    for (let i = 0; i < MAX_SPARKS; i++) {
      if (sparkLife[i] <= 0) continue;
      anySpark = true;
      sparkLife[i] -= dt;
      if (sparkLife[i] <= 0) {
        sparkPos[i * 3 + 1] = -999;
      } else {
        sparkVel[i * 3 + 1] -= 9.5 * dt;
        sparkPos[i * 3] += sparkVel[i * 3] * dt;
        sparkPos[i * 3 + 1] += sparkVel[i * 3 + 1] * dt;
        sparkPos[i * 3 + 2] += sparkVel[i * 3 + 2] * dt;
      }
    }
    if (anySpark) sparkGeo.attributes.position.needsUpdate = true;

    // Jagged lightning arc fade
    for (const line of arcPool) {
      if (!line.userData.active) continue;
      line.userData.life += dt;
      const t = line.userData.life / line.userData.maxLife;
      if (t >= 1) {
        line.userData.active = false;
        line.visible = false;
      } else {
        line.material.opacity = (1 - t);
      }
    }

    // Full-screen glowing branching lightning overlay (back layer underneath keyboard, front layer above keys)
    fxCtx.clearRect(0, 0, fxW, fxH);
    fxBackCtx.clearRect(0, 0, fxW, fxH);
    if (screenFlash > 0.005) {
      fxCtx.fillStyle = `rgba(56, 189, 248, ${screenFlash.toFixed(3)})`;
      fxCtx.fillRect(0, 0, fxW, fxH);
      screenFlash = Math.max(0, screenFlash - dt * 1.6);
    }
    if (screenBolts.length > 0) {
      fxCtx.save();
      fxCtx.globalCompositeOperation = 'lighter';
      fxCtx.lineCap = 'round';
      fxCtx.lineJoin = 'round';
      fxBackCtx.save();
      fxBackCtx.globalCompositeOperation = 'lighter';
      fxBackCtx.lineCap = 'round';
      fxBackCtx.lineJoin = 'round';
      for (let i = screenBolts.length - 1; i >= 0; i--) {
        const b = screenBolts[i];
        b.life += dt;
        const t = b.life / b.maxLife;
        if (t >= 1) {
          screenBolts.splice(i, 1);
          continue;
        }
        const ctx = b.behind ? fxBackCtx : fxCtx;
        const alpha = (1 - t) * (1 - t);
        const origin = projectToScreen(b.anchorX, b.anchorY, b.anchorZ);
        const drawPath = (pts, width, color) => {
          ctx.beginPath();
          ctx.moveTo(origin.x + pts[0].x, origin.y + pts[0].y);
          for (let k = 1; k < pts.length; k++) ctx.lineTo(origin.x + pts[k].x, origin.y + pts[k].y);
          ctx.lineWidth = width;
          ctx.strokeStyle = color;
          ctx.stroke();
        };
        // Outer cyan glow
        drawPath(b.pts, b.thickness * 3.8, `rgba(56, 189, 248, ${(alpha * 0.28).toFixed(3)})`);
        // Mid electric blue
        drawPath(b.pts, b.thickness * 1.8, `rgba(59, 130, 246, ${(alpha * 0.72).toFixed(3)})`);
        // Crisp white-cyan core
        drawPath(b.pts, Math.max(1.2, b.thickness * 0.55), `rgba(224, 242, 254, ${alpha.toFixed(3)})`);
        for (const br of b.branches) {
          drawPath(br, b.thickness * 2.2, `rgba(56, 189, 248, ${(alpha * 0.22).toFixed(3)})`);
          drawPath(br, Math.max(0.8, b.thickness * 0.4), `rgba(224, 242, 254, ${(alpha * 0.85).toFixed(3)})`);
        }
      }
      fxCtx.restore();
      fxBackCtx.restore();
    }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
})();
