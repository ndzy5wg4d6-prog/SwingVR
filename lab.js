// GorillaX science lab. The tutorial only happens once.
(function () {
const scene = document.querySelector('a-scene');
const replay = location.search.includes('tutorial');
let done = false;
try { done = localStorage.getItem('gorillax-done') === 'yes' && !replay; } catch (e) {}

// Stone stairs (made early, so your hands can push off them)
function buildStairs() {
  const parent = document.querySelector('[world]');
  function stone(x, y, z, w, h, d) {
    const el = document.createElement('a-box');
    el.setAttribute('position', x + ' ' + y + ' ' + z);
    el.setAttribute('width', w);
    el.setAttribute('height', h);
    el.setAttribute('depth', d);
    el.setAttribute('color', '#6b6b70');
    parent.appendChild(el);
  }
  for (let i = 0; i < 12; i++) {
    const h = 0.25 * (i + 1);
    stone(40, h / 2, 4.25 + i * 0.5, 3, h, 0.5);
  }
  stone(40, 1.5, 10.75, 3, 3, 1.5);    // top of the stairs
  stone(38.35, 3, 7.75, 0.3, 6, 7.5);  // side walls
  stone(41.65, 3, 7.75, 0.3, 6, 7.5);
  stone(40, 4.5, 11.65, 3.6, 3, 0.3);  // back wall
  stone(40, 6.15, 7.75, 3.6, 0.3, 8.1); // roof
  stone(40, 5.05, 3.9, 3.6, 1.9, 0.2);  // above the doorway
}

// How high the stairs are underneath you
function stairHeight(z) {
  return z < 4 ? 0 : Math.min(3, 0.25 * (Math.floor((z - 4) / 0.5) + 1));
}

function start() {
  const world = document.querySelector('[world]').object3D;
  const rig = document.querySelector('[swing]').object3D;
  const swing = document.querySelector('[swing]').components.swing;
  const camera = document.querySelector('a-camera').object3D;

  function add(geometry, color, x, y, z, glows) {
    const Material = glows ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
    const m = new THREE.Mesh(geometry, new Material({color: color, fog: false}));
    m.position.set(x, y, z);
    world.add(m);
    return m;
  }
  const box = (w, h, d, color, x, y, z, glows) => add(new THREE.BoxGeometry(w, h, d), color, x, y, z, glows);

  // Move the computer out of the cabin and into the lab
  world.children.filter(o => !o.el && o.position.z < -14.8 && o.position.z > -15.6).forEach(o => {
    o.position.x += 42;
    o.position.z += 12.4;
  });

  // The lab room
  box(10, 0.04, 8, 0x465761, 40, 0.02, 0);
  box(10, 4, 0.3, 0x6f8794, 40, 2, -3.6);
  box(3.5, 4, 0.3, 0x6f8794, 36.75, 2, 4); // doorway to the stairs
  box(3.5, 4, 0.3, 0x6f8794, 43.25, 2, 4);
  box(0.3, 4, 8, 0x5f7682, 35, 2, 0);
  box(0.3, 4, 8, 0x5f7682, 45, 2, 0);
  box(10, 0.2, 8, 0x6d7f88, 40, 4.1, 0);
  [-3, 0, 3].forEach(x => box(1.5, 0.05, 0.4, 0xffffff, 40 + x, 3.95, 0, true));
  [36, 44].forEach(x => {
    box(1.2, 0.8, 0.6, 0x55666f, x, 0.4, -3);
    [-0.35, 0, 0.35].forEach((dx, i) => box(0.18, 0.35, 0.18, [0x39ff88, 0xff4fd8, 0x33f6ff][i], x + dx, 1, -3, true));
  });

  // Two portals
  function portal(words, color, x, rotation) {
    const ring = add(new THREE.TorusGeometry(0.9, 0.12, 8, 24), color, x, 1.1, 1, true);
    ring.rotation.y = rotation;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#111111';
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#ffffff';
    g.font = 'bold 54px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(words, 256, 64);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.35), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c), fog: false}));
    label.position.set(x, 2.35, 1);
    label.rotation.y = rotation;
    world.add(label);
  }
  portal('SHOP (soon)', 0xffc21a, 35.3, Math.PI / 2);
  portal('MONSTER CHASE (soon)', 0xb33cff, 44.7, -Math.PI / 2);

  function goToLab() {
    swing.holding = null;
    swing.velocity.set(0, 0, 0);
    rig.position.set(40 - camera.position.x, -0.4, -0.5 - camera.position.z);
  }

  function goToStairs() {
    swing.holding = null;
    swing.velocity.set(0, 0, 0);
    rig.position.set(40 - camera.position.x, 2.6, 10.8 - camera.position.z);
  }

  // Stand on the stairs instead of falling through them
  const head = new THREE.Vector3();
  const move = swing.tick;
  swing.tick = function (time, ms) {
    move.call(this, time, ms);
    scene.camera.getWorldPosition(head);
    if (head.x < 38.5 || head.x > 41.5 || head.z < 4 || head.z > 11.5) return;
    const floor = stairHeight(head.z) - 0.4;
    if (rig.position.y < floor) {
      rig.position.y = floor;
      this.velocity.y = Math.max(this.velocity.y, 0);
    }
  };

  const black = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), new THREE.MeshBasicMaterial({color: 0, side: THREE.BackSide, fog: false, depthTest: false}));
  black.renderOrder = 999;
  black.visible = false;
  camera.add(black);

  let inLab = false, onStairs = false, saved = false;
  window.addEventListener('restart-tutorial', () => {
    done = false;
    inlab = false;
    onstairs = false;
    saved = false;

    try {
      localStorage.removeItem('gorillax-done');
    } catch (e) {}

    black.visible = false;
    goToStairs();
  }):
  setInterval(() => {
    if (!world.visible) return;
    if (done && !inLab) {
      inLab = true;
      goToLab();
    }
    scene.camera.getWorldPosition(head);
    // Walking into the cave at the far side of the forest
    if (!inLab && !onStairs && head.y < 3 && head.z < -36 && Math.abs(head.x) < 2.5) {
      onStairs = true;
      black.visible = true;
      setTimeout(() => {
        inLab = true;
        goToStairs();
        black.visible = false;
      }, 600);
    }
    if (!inLab) return;
    scene.camera.getWorldPosition(head);
    // Reaching the bottom of the stairs finishes the tutorial for good
    if (onStairs && !saved && head.z < 3.5) {
      saved = true;
      try { localStorage.setItem('gorillax-done', 'yes'); } catch (e) {}
    }
    // Stop you going through the walls
    const door = Math.abs(head.x - 40) < 1.3;
    const minX = head.z > 4 ? 38.8 : 35.4, maxX = head.z > 4 ? 41.2 : 44.6;
    const maxZ = door ? 11.2 : 3.6;
    if (head.x < minX) rig.position.x += minX - head.x;
    if (head.x > maxX) rig.position.x += maxX - head.x;
    if (head.z < -2.5) rig.position.z += -2.5 - head.z;
    if (head.z > maxZ) rig.position.z += maxZ - head.z;
  }, 16);
}

const go = () => {
  buildStairs();
  setTimeout(start, 3000);
};
if (scene.hasLoaded) go(); else scene.addEventListener('loaded', go);
})();
