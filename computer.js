// GorillaX computer: name, colour, join code and creator
(function () {
const CREATOR = 0; // put your creator number here
const scene = document.querySelector('a-scene');

let saved = {name: 'MONKEY', colour: null, secret: 0};
try { Object.assign(saved, JSON.parse(localStorage.getItem('gorillax') || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem('gorillax', JSON.stringify(saved)); } catch (e) {} };

// Turns a password into a number, so the password is never in the code
function scramble(word) {
  let n = 2166136261;
  for (const letter of word) n = Math.imul(n ^ letter.charCodeAt(0), 16777619);
  return n >>> 0;
}

// A flat sign with writing on it
function sign(width, height, background) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.round(512 * height / width);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({map: texture, fog: false, side: THREE.DoubleSide}));
  mesh.write = function (text) {
    const g = c.getContext('2d');
    g.fillStyle = background;
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const lines = text.split('\n');
    const size = Math.min(c.height / lines.length * 0.7, c.width / Math.max(...lines.map(l => l.length), 1) * 1.6);
    g.font = 'bold ' + size + 'px sans-serif';
    lines.forEach((l, i) => g.fillText(l, c.width / 2, c.height * (i + 0.5) / lines.length));
    texture.needsUpdate = true;
  };
  return mesh;
}

function start() {
  const world = document.querySelector('[world]').object3D;
  const handEls = [...document.querySelectorAll('[monkey-hand]')];
  const left = document.querySelector('[monkey-hand=left]').object3D;
  const glove = hand => hand.children.find(o => o.type === 'Group' && !o.el) || hand;

  const screen = sign(1.2, 0.45, '#10401f');
  screen.position.set(-2, 1.5, -15.5);
  world.add(screen);
  // A copy of your monkey, to show what's above your head
  const twin = new THREE.Group();
  twin.position.set(-3.2, 0, -15);
  world.add(twin);
  const fur = new THREE.MeshLambertMaterial({color: 0x8b4a2b});
  [[0, 0.4, 0, 0.25], [0, 0.82, 0, 0.18], [0, 0.78, 0.15, 0.09]].forEach(b => {
    const part = new THREE.Mesh(new THREE.IcosahedronGeometry(b[3], 1), fur);
    part.position.set(b[0], b[1], b[2]);
    twin.add(part);
  });
  const nameTag = sign(0.4, 0.1, '#222222');
  nameTag.position.set(0, 1.12, 0);
  twin.add(nameTag);
  let badge = null;
  
  let tab = 'NAME', typed = '', message = '';
  const isCreator = () => CREATOR !== 0 && saved.secret === CREATOR;

  function paint() {
    if (saved.colour === null) return;
    const light = 1 - saved.colour * 0.105;
    handEls.forEach(el => el.object3D.traverse(o => {
      if (!o.isMesh || !o.el) return;
      const thin = o.geometry.parameters.width < 0.03;
      const v = light * (thin ? 0.75 : 1);
      o.material.color.setRGB(v, v, v, THREE.SRGBColorSpace);
    }));
  }

  function show() {
    const pages = {
      NAME: 'TYPE A NAME, THEN OK\n' + typed + '_\nName now: ' + saved.name,
      COLOUR: 'PRESS 0 TO 9\n0 = white   9 = black\nColour now: ' + (saved.colour === null ? 'brown' : saved.colour),
      CODE: 'TYPE A JOIN CODE, THEN OK\n' + typed + '_',
      CREATOR: 'TYPE PASSWORD, THEN OK\n' + '*'.repeat(typed.length) + '_'
    };
    screen.write(pages[tab] + (message ? '\n' + message : ''));
    nameTag.write((isCreator() ? '\u221E ' : '') + saved.name);
    save();
  }

  function press(key) {
    if (key === 'RESTART TUTORIAL') {
      window.dispatchEvent(new Event('restart-tutorial'));
      message = 'tutorial restarted!';
      show();
      return;
    }
    if (['NAME', 'COLOUR', 'CODE', 'CREATOR'].includes(key)) {
      tab = key;
      typed = '';
    } else if (tab === 'COLOUR') {
      if (key >= '0' && key <= '9' && key.length === 1) {
        saved.colour = Number(key);
        paint();
      }
    } else if (key === 'DEL') {
      typed = typed.slice(0, -1);
    } else if (key === 'OK' && typed) {
      if (tab === 'NAME') saved.name = typed;
      if (tab === 'CODE') message = 'Multiplayer coming soon!';
      if (tab === 'CREATOR') {
        saved.secret = scramble(typed);
        message = isCreator() ? 'Hello, creator!' : 'Your number: ' + saved.secret;
      }
      typed = '';
    } else if (key.length === 1 && typed.length < 12) {
      typed += key;
    }
    show();
  }

  // Buttons you poke with your monkey finger
  const keys = [];
  function button(label, x, y, width, colour) {
    const b = sign(width, 0.085, colour);
    b.position.set(x, y, -15.35);
    b.write(label);
    b.label = label;
    world.add(b);
    keys.push(b);
  }
  ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].forEach((row, r) => {
    [...row].forEach((letter, i) => button(letter, -2 + (i - (row.length - 1) / 2) * 0.105, 1.15 - r * 0.1, 0.09, '#333844'));
  });
  button('DEL', -1.54, 0.85, 0.16, '#a33a2a');
  button('OK', -2.46, 0.85, 0.16, '#2a8a3a');
  ['NAME', 'COLOUR', 'CODE', 'CREATOR'].forEach((t, i) => button(t, -2.45 + i * 0.3, 0.72, 0.27, '#5b2d8f'));
button('RESTART TUTORIAL',-1.95, 0.55, 0.75, '#b33cff');
  const ready = [true, true];
  const tip = new THREE.Vector3();
  setInterval(() => {
        // Badge sits above your name, only for the creator
    if (!badge) {
      badge = glove(left).children.find(o => o.isMesh && o.material.map && !o.el);
      if (badge) {
        twin.add(badge);
        badge.position.set(0, 1.34, 0);
        badge.rotation.set(0, 0, 0);
        badge.scale.setScalar(2.8);
      }
    }
    if (badge) badge.visible = isCreator();
    handEls.forEach((el, h) => {
      glove(el.object3D).updateWorldMatrix(true, false);
      glove(el.object3D).localToWorld(tip.set(0, 0, -0.07));
      const key = keys.find(k => Math.abs(tip.x - k.position.x) < k.geometry.parameters.width / 2 && Math.abs(tip.y - k.position.y) < 0.045 && Math.abs(tip.z - k.position.z) < 0.06);
      if (key && ready[h]) {
        ready[h] = false;
        key.material.color.set('#88ff88');
        setTimeout(() => key.material.color.set('#ffffff'), 200);
        press(key.label);
      }
      if (!key) ready[h] = true;
    });
  }, 16);

  paint();
  show();
}

const go = () => setTimeout(start, 2000);
if (scene.hasLoaded) go(); else scene.addEventListener('loaded', go);
})();

