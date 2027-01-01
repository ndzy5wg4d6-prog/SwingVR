// SwingVR movement: push off the ground, walls and trees with your hands
(function () {
const scene = document.querySelector('a-scene');
const ARM = 1.5;    // longer monkey arms
const CROUCH = 0.4; // monkeys are shorter
const R = 0.07;     // size of a hand

function start() {
  const swing = document.querySelector('[swing]').components.swing;
  const rig = swing.el.object3D;
  const head = document.querySelector('a-camera').object3D;

  // Everything solid that you can push off
  const solids = [...document.querySelectorAll('[world] a-box:not(.branch)')].map(el => {
    el.object3D.updateMatrixWorld(true);
    return new THREE.Box3().setFromObject(el.object3D);
  });
  solids.push(new THREE.Box3(new THREE.Vector3(-100, -5, -100), new THREE.Vector3(100, 0, 100)));

  // Is this point touching something? If so, which way is "out"?
  function touch(p) {
    for (const b of solids) {
      const near = b.clampPoint(p, new THREE.Vector3());
      const d = near.distanceTo(p);
      if (d > R) continue;
      if (d > 0.001) {
        const normal = p.clone().sub(near).divideScalar(d);
        return {point: near.addScaledVector(normal, R), normal: normal};
      }
      // Hand is inside, so push it out the closest side
      let best = null;
      ['x', 'y', 'z'].forEach(axis => {
        [[b.min[axis], -1], [b.max[axis], 1]].forEach(side => {
          const depth = Math.abs(p[axis] - side[0]);
          if (best && depth >= best.depth) return;
          const point = p.clone();
          point[axis] = side[0] + side[1] * R;
          const normal = new THREE.Vector3();
          normal[axis] = side[1];
          best = {depth: depth, point: point, normal: normal};
        });
      });
      return best;
    }
    return null;
  }

  const hands = [...swing.el.querySelectorAll('[monkey-hand]')].map(el => {
    const glove = new THREE.Group();
    [...el.object3D.children].forEach(c => glove.add(c));
    el.object3D.add(glove);
    return {el: el, glove: glove, anchor: null, normal: null};
  });

  // Where the monkey hand is (longer than your real arm)
  function reach(el) {
    const shoulder = head.position.clone();
    shoulder.y -= 0.2;
    return el.object3D.position.clone().sub(shoulder).multiplyScalar(ARM).add(shoulder);
  }

  swing.grab = function (el) {
    const world = document.querySelector('[world]').object3D;
    if (!world.visible) return;
    const p = reach(el).add(rig.position);
    const near = [...document.querySelectorAll('.branch')].some(branch => {
      const b = branch.object3D.position;
      const x = THREE.MathUtils.clamp(p.x, b.x - 1, b.x + 1);
      return Math.hypot(p.x - x, p.y - b.y, p.z - b.z) < 0.6;
    });
    if (!near) return;
    this.holding = el;
    this.last.copy(el.object3D.position);
    this.velocity.set(0, 0, 0);
  };

  swing.tick = function (time, ms) {
    const dt = Math.min(ms / 1000, 0.05);
    if (!dt || !document.querySelector('[world]').object3D.visible) return;
    const push = new THREE.Vector3();
    let planted = 0;

    hands.forEach(h => {
      const real = h.el.object3D.position;
      const virtual = reach(h.el);
      // Draw the monkey hand further out
      h.glove.position.copy(virtual).sub(real).applyQuaternion(h.el.object3D.quaternion.clone().invert());
      if (!h.el.object3D.visible || real.lengthSq() === 0) return;

      const now = virtual.add(rig.position);
      if (h.anchor) {
        const moved = now.clone().sub(h.anchor);
        if (moved.dot(h.normal) > 0.01 || moved.length() > 1) h.anchor = null; // lifted off
        else {
          push.sub(moved);
          planted++;
          return;
        }
      }
      const hit = touch(now);
      if (hit) {
        h.anchor = hit.point;
        h.normal = hit.normal;
      }
    });

    if (this.holding) {
      const move = this.last.clone().sub(this.holding.object3D.position);
      rig.position.add(move);
      this.velocity.lerp(move.divideScalar(dt), 0.3);
      this.last.copy(this.holding.object3D.position);
      return;
    }

    if (planted) {
      push.divideScalar(planted).clampLength(0, 0.25);
      rig.position.add(push);
      this.velocity.lerp(push.divideScalar(dt), 0.4).clampLength(0, 6);
    } else {
      this.velocity.y = Math.max(this.velocity.y - 9.8 * dt, -10);
      rig.position.addScaledVector(this.velocity, dt);
    }

    const p = rig.position;
    const inCave = p.y > 6.5 && p.z > -5 && Math.abs(p.x) < 3;
    const floor = (inCave ? 8 : 0) - CROUCH;
    if (p.y <= floor) {
      p.y = floor;
      if (!planted) this.velocity.multiplyScalar(0.8);
      this.velocity.y = Math.max(this.velocity.y, 0);
    }
  };
}

const go = () => setTimeout(start, 1200);
if (scene.hasLoaded) go(); else scene.addEventListener('loaded', go);
})();
