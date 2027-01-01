// SwingVR extras: better graphics and monsters
(function () {
const scene = document.querySelector('a-scene');

// Draws a blocky pixel texture
function pixels(colors, repeatX, repeatY) {
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d');
  for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) {
    g.fillStyle = colors[Math.floor(Math.random() * colors.length)];
    g.fillRect(x, y, 1, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const mat = (map, extra) => new THREE.MeshLambertMaterial(Object.assign({map: map}, extra));
const plain = color => new THREE.MeshLambertMaterial({color: color, flatShading: true});
const glow = color => new THREE.MeshBasicMaterial({color: color});

function mesh(parent, geometry, material, x, y, z) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const cube = (w, h, d) => new THREE.BoxGeometry(w, h, d);

function start() {
  const world = document.querySelector('[world]').object3D;
  const rig = document.querySelector('[swing]').object3D;
  const swing = document.querySelector('[swing]').components.swing;
  const G = ['#3f7d2c', '#4f9636', '#5fae3f', '#47882f'];
  const leaves = mat(pixels(['#1f6b25', '#2f8f2f', '#46a838', '#63bd45'], 2, 2));
  const paint = {
    '#6b6b70': mat(pixels(['#66666d', '#75757c', '#5b5b62', '#808087'], 4, 4)),
    '#55555c': mat(pixels(['#4a4a52', '#57575f', '#63636b'], 6, 6)),
    '#5e5e66': mat(pixels(['#55555d', '#64646c', '#72727a'], 2, 6)),
    '#6a4020': mat(pixels(['#5a3418', '#6f4423', '#7f522c'], 1, 6)),
    '#7a4a21': mat(pixels(['#6b3f1a', '#80501f', '#936030'], 8, 1)),
    '#8a5a30': mat(pixels(['#7a4c26', '#8f5f33', '#a06f40'], 4, 4)),
    '#7d502a': mat(pixels(['#704521', '#85552c', '#976537'], 4, 4)),
    '#5a341c': mat(pixels(['#4c2b16', '#5f371d', '#714326'], 5, 5)),
    '#6b4a2a': mat(pixels(['#5f4024', '#735030', '#86613c'], 3, 2)),
    '#2f8f2f': leaves,
    '#3fa83f': leaves
  };
  world.parent.traverse(o => {
    const el = o.el;
    if (!o.isMesh || !el) return;
    const color = el.getAttribute('color');
    if (el.tagName === 'A-PLANE') o.material = mat(pixels(G, 60, 60));
    else if (paint[color]) o.material = paint[color];
  });

  // Sunlight, shade and misty distance
  world.parent.add(new THREE.HemisphereLight(0xcfeaff, 0x3a4a25, 2));
  const sun = new THREE.DirectionalLight(0xfff0c8, 2);
  sun.position.set(4, 10, 5);
  world.parent.add(sun);
  scene.setAttribute('fog', 'type: linear; color: #a9d8ff; near: 18; far: 60');

  // Extra leaf clumps and grass (drawn in one go so it runs smoothly)
  const dummy = new THREE.Object3D();
  const clumps = new THREE.InstancedMesh(cube(1.4, 1.1, 1.4), leaves, 210);
  for (let i = 0; i < 210; i++) {
    const t = i % 70;
    const x = (t % 2 ? 1 : -1) * (5 + (t * 7) % 20);
    const z = 10 - (t * 11) % 50;
    const a = i * 2.4;
    dummy.position.set(x + Math.cos(a) * 1.2, 3.5 + (t % 4) + (i % 3) * 0.5, z + Math.sin(a) * 1.2);
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    clumps.setMatrixAt(i, dummy.matrix);
  }
  world.add(clumps);
  const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.1, 0.35, 4), plain(0x6cc04a), 600);
  for (let i = 0; i < 600; i++) {
    dummy.position.set((Math.random() - 0.5) * 30, 0.15, -6 - Math.random() * 34);
    dummy.updateMatrix();
    grass.setMatrixAt(i, dummy.matrix);
  }
  world.add(grass);

  // Waterfalls
  const water = pixels(['#3aa0e8', '#5bb8f5', '#8ed0ff', '#e8f7ff'], 3, 4);
  [-1, 1].forEach(s => {
    mesh(world, cube(2, 14, 8), paint['#5e5e66'], s * 13, 7, -24);
    const fall = mesh(world, new THREE.PlaneGeometry(4, 14), mat(water), s * 11.9, 7, -24);
    fall.rotation.y = -s * Math.PI / 2;
    mesh(world, cube(4, 0.1, 6), glow(0x5bb8f5), s * 10, 0.05, -24);
  });

  // Vines, bananas and lanterns
  const vine = plain(0x3f8f2a);
  for (let i = 0; i < 14; i++) {
    const s = i % 2 ? 1 : -1;
    mesh(world, cube(0.06, 2 + i % 3, 0.06), vine, s * (2.5 + i % 4), 11 - (i % 3) / 2, -5 - i * 1.5);
  }
  const bananas = [[0, 9.9, -5.2], [1.5, 1.4, -10], [-3, 1.4, -20], [3, 1.4, -28]].map(p => {
    const b = mesh(world, new THREE.TorusGeometry(0.18, 0.05, 6, 10, 2.2), glow(0xffe135), p[0], p[1], p[2]);
    return b;
  });
  [[-3.8, -12], [-0.2, -12]].forEach(p => mesh(world, cube(0.18, 0.25, 0.18), glow(0xffc24d), p[0], 2.1, p[1]));

  // Cave exit on the far side of the forest
  mesh(world, cube(10, 6, 2), paint['#55555c'], 0, 3, -40);
  mesh(world, cube(2.5, 3, 0.2), glow(0x000000), 0, 1.5, -38.9);

  // The three monsters
  const fur = plain(0xd9731f), skin = plain(0x7c8a99), eye = glow(0x33f6ff);
  const homes = [[-4, -27], [0, -31], [4, -29]];
  const monsters = homes.map(h => {
    const m = new THREE.Group();
    mesh(m, new THREE.IcosahedronGeometry(0.65, 1), fur, 0, 1.25, 0);
    mesh(m, new THREE.IcosahedronGeometry(0.42, 1), fur, 0, 2.05, 0.15);
    mesh(m, cube(0.46, 0.36, 0.15), skin, 0, 2, 0.52);
    mesh(m, new THREE.ConeGeometry(0.18, 0.4, 6), fur, 0, 2.55, 0.1);
    [-1, 1].forEach(s => {
      mesh(m, new THREE.SphereGeometry(0.06, 8, 6), eye, s * 0.11, 2.07, 0.61);
      mesh(m, cube(0.25, 0.75, 0.25), fur, s * 0.25, 0.38, 0);
    });
    m.arms = [-1, 1].map(s => {
      const arm = new THREE.Group();
      arm.position.set(s * 0.72, 1.6, 0);
      mesh(arm, cube(0.24, 1.35, 0.26), fur, 0, -0.65, 0);
      mesh(arm, cube(0.28, 0.2, 0.34), skin, 0, -1.4, 0.04);
      m.add(arm);
      return arm;
    });
    m.position.set(h[0], 0, h[1]);
    world.add(m);
    return m;
  });

  // Black-out and roar when caught
  const camera = document.querySelector('a-camera').object3D;
  const black = mesh(camera, new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({color: 0, side: THREE.BackSide, fog: false, depthTest: false}), 0, 0, 0);
  black.renderOrder = 999;
  black.visible = false;
  function roar() {
    const a = new (window.AudioContext || window.webkitAudioContext)();
    const o = a.createOscillator(), v = a.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(160, a.currentTime);
    o.frequency.exponentialRampToValueAtTime(45, a.currentTime + 1.2);
    v.gain.setValueAtTime(0.4, a.currentTime);
    v.gain.exponentialRampToValueAtTime(0.01, a.currentTime + 1.3);
    o.connect(v).connect(a.destination);
    o.start();
    o.stop(a.currentTime + 1.3);
  }

  const head = new THREE.Vector3();
  let caught = false, escaped = false, wait = 4, last = performance.now();
  setInterval(() => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    water.offset.y += dt * 0.7;
    bananas.forEach(b => b.rotation.y += dt * 2);
    if (!world.visible || caught) return;
    scene.camera.getWorldPosition(head);
    const inForest = rig.position.y < 1 && head.z < -5;
    const inCabin = head.x > -4 && head.x < 0 && head.z < -12 && head.z > -16;
    if (inForest && head.z < -36) escaped = true;
    if (!inForest || inCabin || escaped) return;
    wait -= dt;
    if (wait > 0) return;
    monsters.forEach((m, i) => {
      const dx = head.x - m.position.x, dz = head.z - m.position.z;
      const far = Math.hypot(dx, dz);
      m.rotation.y = Math.atan2(dx, dz);
      const step = (0.7 + i * 0.15) * dt;
      if (far > 0.5) {
        m.position.x += dx / far * step;
        m.position.z += dz / far * step;
      }
      m.arms.forEach((arm, s) => arm.rotation.x = Math.sin(now / 200 + s * Math.PI) * 0.7);
      if (far < 1.1 && !caught) {
        caught = true;
        m.arms.forEach(arm => arm.rotation.x = -1.6);
        roar();
        setTimeout(() => { black.visible = true; swing.holding = null; }, 900);
        setTimeout(() => {
          swing.velocity.set(0, 0, 0);
          rig.position.set(-2, 0, -14);
          camera.updateMatrixWorld();
          rig.position.x -= camera.position.x;
          rig.position.z -= camera.position.z;
          monsters.forEach((n, j) => n.position.set(homes[j][0], 0, homes[j][1]));
          black.visible = false;
          caught = false;
          wait = 4;
        }, 2500);
      }
    });
  }, 16);
}

const go = () => setTimeout(start, 1000);
if (scene.hasLoaded) go(); else scene.addEventListener('loaded', go);
})();
