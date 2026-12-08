/* ================= VOXELIA — физика (AABB-столкновения) ================= */
'use strict';

const Physics = {
  GRAVITY: -28,
  JUMP_V: 12.5,
  WALK: 5.4,
  RUN: 9.2,
  EPS: 0.001,

  /* Коллайдер: {min:{x,y,z}, max:{x,y,z}, tag?, invisible?} */
  box(cx, cy, cz, w, h, d) {
    return {
      min: { x: cx - w / 2, y: cy - h / 2, z: cz - d / 2 },
      max: { x: cx + w / 2, y: cy + h / 2, z: cz + d / 2 },
    };
  },

  overlaps(a, b) {
    return a.min.x < b.max.x && a.max.x > b.min.x &&
           a.min.y < b.max.y && a.max.y > b.min.y &&
           a.min.z < b.max.z && a.max.z > b.min.z;
  },

  /* entity: {pos:Vector3(ноги), vel, halfW, height, grounded, colliders[]} */
  step(ent, dt, opts = {}) {
    const col = ent.colliders || [];
    ent.vel.y += this.GRAVITY * dt * (opts.gravityMul || 1);
    if (ent.vel.y < -60) ent.vel.y = -60;

    const halfW = ent.halfW;
    const h = ent.height;

    /* Ось X */
    ent.pos.x += ent.vel.x * dt;
    this._resolveAxis(ent, col, halfW, h, 'x');
    /* Ось Z */
    ent.pos.z += ent.vel.z * dt;
    this._resolveAxis(ent, col, halfW, h, 'z');
    /* Ось Y */
    ent.pos.y += ent.vel.y * dt;
    ent.grounded = false;
    for (const b of col) {
      const eb = this.entBox(ent, halfW, h);
      if (!this.overlaps(eb, b)) continue;
      if (ent.vel.y <= 0 && eb.min.y < b.max.y && (eb.min.y - ent.vel.y * dt) >= b.max.y - 0.35) {
        ent.pos.y = b.max.y + this.EPS;
        ent.vel.y = 0;
        ent.grounded = true;
      } else if (ent.vel.y > 0 && eb.max.y > b.min.y) {
        ent.pos.y = b.min.y - h - this.EPS;
        ent.vel.y = 0;
      }
    }

    /* Убиться при падении в бездну */
    if (opts.killY !== undefined && ent.pos.y < opts.killY) {
      ent.dead = true;
    }
  },

  entBox(ent, halfW, h) {
    return {
      min: { x: ent.pos.x - halfW, y: ent.pos.y, z: ent.pos.z - halfW },
      max: { x: ent.pos.x + halfW, y: ent.pos.y + h, z: ent.pos.z + halfW },
    };
  },

  _resolveAxis(ent, col, halfW, h, axis) {
    const eb = () => this.entBox(ent, halfW, h);
    for (const b of col) {
      let box = eb();
      if (!this.overlaps(box, b)) continue;
      /* выталкиваем по оси с меньшим проникновением */
      const fromMin = box.max[axis] - b.min[axis];
      const fromMax = b.max[axis] - box.min[axis];
      if (fromMin < fromMax) {
        ent.pos[axis] -= fromMin + this.EPS;
        if (axis === 'x') ent.vel.x = Math.min(ent.vel.x, 0);
        if (axis === 'z') ent.vel.z = Math.min(ent.vel.z, 0);
      } else {
        ent.pos[axis] += fromMax + this.EPS;
        if (axis === 'x') ent.vel.x = Math.max(ent.vel.x, 0);
        if (axis === 'z') ent.vel.z = Math.max(ent.vel.z, 0);
      }
      ent.blockedAxis = axis;
    }
  },

  /* Земля под точкой (для размещения объектов) */
  groundAt(x, z, colliders, fromY = 200) {
    let best = null;
    for (const b of colliders) {
      if (x >= b.min.x - 0.3 && x <= b.max.x + 0.3 && z >= b.min.z - 0.3 && z <= b.max.z + 0.3) {
        if (b.max.y <= fromY) {
          if (best === null || b.max.y > best) best = b.max.y;
        }
      }
    }
    return best;
  },

  raycastDown(pos, colliders) {
    return this.groundAt(pos.x, pos.z, colliders, pos.y + 0.1);
  },
};

/* Простое следование по пути с прыжками через препятствия */
function moveTowards(ent, targetX, targetZ, speed, dt) {
  const dx = targetX - ent.pos.x;
  const dz = targetZ - ent.pos.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.15) return true;
  const nx = dx / dist, nz = dz / dist;
  ent.vel.x = nx * speed;
  ent.vel.z = nz * speed;
  ent.targetYaw = Math.atan2(nx, nz);
  return false;
}
