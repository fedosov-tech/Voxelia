/* ================= VOXELIA — умные боты ================= */
'use strict';

/*
 * Bot — персонаж с аватаром, ником и поведением.
 * Поведения: wander, follow, flee, chase, patrol, none (кастомное из игры).
 * Боты ходят, прыгают, реагируют на игрока, участвуют в мини-играх.
 */
class Bot {
  constructor(scene, colliders, opts = {}) {
    this.name = opts.name || Avatar3D.randomBotName(opts.usedNames);
    if (opts.usedNames) opts.usedNames.add(this.name);
    this.config = opts.config || Avatar3D.randomConfig();
    this.group = Avatar3D.build(this.config);
    this.colliders = colliders;
    this.scene = scene;

    this.pos = new THREE.Vector3(opts.x || 0, opts.y || 0, opts.z || 0);
    this.vel = new THREE.Vector3();
    this.halfW = 0.35;
    this.height = this.group.userData.height || 1.9;
    this.grounded = false;
    this.yaw = Math.random() * Math.PI * 2;
    this.state = opts.behavior || 'wander';
    this.speed = opts.speed || Physics.WALK * 0.8;
    this.home = this.pos.clone();
    this.wanderTarget = this.pos.clone();
    this.wanderTimer = 0;
    this.jumpTimer = 0;
    this.greeted = false;
    this.health = opts.health || 100;
    this.maxHealth = opts.health || 100;
    this.dead = false;
    this.team = opts.team || null;
    this.role = opts.role || null;
    this.custom = {};      // игра может класть свои данные
    this.onGreet = opts.onGreet || null;

    /* Ник над головой */
    const nameSprite = this.makeTextSprite(this.name);
    nameSprite.position.y = this.height + 0.45;
    this.group.add(nameSprite);
    this.nameSprite = nameSprite;

    this.group.position.copy(this.pos);
    scene.add(this.group);
  }

  makeTextSprite(text) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const g = c.getContext('2d');
    g.font = 'bold 34px Arial';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 6;
    g.strokeText(text, 128, 32);
    g.fillStyle = '#fff';
    g.fillText(text, 128, 32);
    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false });
    const spr = new THREE.Sprite(mat);
    spr.scale.set(1.8, 0.45, 1);
    spr.renderOrder = 10;
    return spr;
  }

  say(text, dur = 2.5) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 72;
    const g = c.getContext('2d');
    g.font = 'bold 30px Arial';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(text).width + 30;
    g.fillStyle = 'rgba(20,20,30,0.85)';
    g.beginPath();
    g.roundRect ? g.roundRect(256 - w / 2, 4, w, 64, 14) : g.rect(256 - w / 2, 4, w, 64);
    g.fill();
    g.fillStyle = '#ffeaa7';
    g.fillText(text, 256, 36);
    if (this.speechSprite) { this.group.remove(this.speechSprite); this.speechSprite = null; }
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
    spr.scale.set(3.4, 0.48, 1);
    spr.position.y = this.height + 0.9;
    spr.renderOrder = 11;
    this.group.add(spr);
    this.speechSprite = spr;
    setTimeout(() => {
      if (this.speechSprite === spr) { this.group.remove(spr); this.speechSprite = null; }
    }, dur * 1000);
  }

  setHealthBar() {
    if (this.healthBar) this.group.remove(this.healthBar);
    const group = new THREE.Group();
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.12), new THREE.MeshBasicMaterial({ color: 0x22262e, depthTest: false }));
    const fg = new THREE.Mesh(new THREE.PlaneGeometry(1.06 * (this.health / this.maxHealth), 0.08),
      new THREE.MeshBasicMaterial({ color: this.health > 50 ? 0x2ecc71 : this.health > 25 ? 0xf39c12 : 0xe74c3c, depthTest: false }));
    fg.position.z = 0.01;
    group.add(bg); group.add(fg);
    group.position.y = this.height + 0.68;
    group.renderOrder = 9;
    this.group.add(group);
    this.healthBar = group;
  }

  damage(n) {
    if (this.dead) return false;
    this.health -= n;
    this.setHealthBar();
    if (this.health <= 0) {
      this.dead = true;
      return true;
    }
    return false;
  }

  respawn(x, y, z) {
    this.dead = false;
    this.health = this.maxHealth;
    if (this.healthBar) { this.group.remove(this.healthBar); this.healthBar = null; }
    this.pos.set(x, y, z);
    this.vel.set(0, 0, 0);
  }

  /* Поведение по умолчанию */
  update(dt, playerPos, t) {
    if (this.dead) {
      this.group.rotation.z = Math.PI / 2;
      this.group.position.y = Math.max(0.1, this.pos.y);
      return;
    }
    this.group.rotation.z = 0;

    switch (this.state) {
      case 'wander': {
        this.wanderTimer -= dt;
        if (this.wanderTimer <= 0) {
          this.wanderTimer = 2 + Math.random() * 3;
          const a = Math.random() * Math.PI * 2;
          const r = 3 + Math.random() * 8;
          this.wanderTarget.set(this.home.x + Math.cos(a) * r, 0, this.home.z + Math.sin(a) * r);
        }
        const arrived = moveTowards(this, this.wanderTarget.x, this.wanderTarget.z, this.speed, dt);
        this.vel.y += Physics.GRAVITY * dt;
        /* случайные прыжки */
        this.jumpTimer -= dt;
        if (this.grounded && this.jumpTimer <= 0 && Math.random() < 0.01) {
          this.vel.y = Physics.JUMP_V * 0.8;
          this.jumpTimer = 2;
        }
        Physics.step(this, dt, {});
        break;
      }
      case 'follow': {
        const d = this.pos.distanceTo(playerPos);
        if (d > 2.2) {
          moveTowards(this, playerPos.x, playerPos.z, this.speed, dt);
        } else {
          this.vel.x *= 0.8; this.vel.z *= 0.8;
        }
        this.vel.y += Physics.GRAVITY * dt;
        if (this.grounded && this.pos.y < playerPos.y - 1 && Math.random() < 0.05) this.vel.y = Physics.JUMP_V;
        Physics.step(this, dt, {});
        break;
      }
      case 'flee': {
        const dx = this.pos.x - playerPos.x, dz = this.pos.z - playerPos.z;
        const d = Math.hypot(dx, dz) || 1;
        if (d < 10) {
          moveTowards(this, this.pos.x + dx / d * 5, this.pos.z + dz / d * 5, this.speed, dt);
        } else { this.vel.x *= 0.9; this.vel.z *= 0.9; }
        this.vel.y += Physics.GRAVITY * dt;
        Physics.step(this, dt, {});
        break;
      }
      case 'chase': {
        moveTowards(this, playerPos.x, playerPos.z, this.speed, dt);
        this.vel.y += Physics.GRAVITY * dt;
        if (this.grounded && this.pos.y < playerPos.y - 1.2 && Math.random() < 0.08) this.vel.y = Physics.JUMP_V;
        Physics.step(this, dt, {});
        break;
      }
      case 'none':
        /* игра сама двигает бота */
        this.vel.y += Physics.GRAVITY * dt;
        Physics.step(this, dt, {});
        break;
      default: break;
    }

    /* Реакция на близость игрока */
    if (this.onGreet && !this.greeted && playerPos) {
      const d = this.pos.distanceTo(playerPos);
      if (d < 3.5) {
        this.greeted = true;
        this.say(this.onGreet());
        setTimeout(() => { this.greeted = false; }, 12000);
      }
    }

    if (this.targetYaw !== undefined) {
      let diff = this.targetYaw - this.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.group.rotation.y += diff * Math.min(1, dt * 10);
    }

    this.group.position.copy(this.pos);
    const moving = Math.hypot(this.vel.x, this.vel.z) > 0.5;
    Avatar3D.animate(this.group, t, { moving, running: moving, grounded: this.grounded, vy: this.vel.y }, dt);
  }

  distanceToPlayer(playerPos) { return this.pos.distanceTo(playerPos); }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (Array.isArray(o.material)) o.material.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
        else { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
      }
    });
  }
}

/* Пул ботов для мира */
class BotManager {
  constructor(scene, colliders) {
    this.scene = scene;
    this.colliders = colliders;
    this.bots = [];
  }
  spawn(opts) {
    const bot = new Bot(this.scene, this.colliders, opts);
    this.bots.push(bot);
    return bot;
  }
  update(dt, playerPos, t) {
    for (const b of this.bots) b.update(dt, playerPos, t);
  }
  clear() {
    this.bots.forEach(b => b.dispose());
    this.bots = [];
  }
  alive() { return this.bots.filter(b => !b.dead); }
}
