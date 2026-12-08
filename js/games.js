/* ================= VOXELIA — мини-игры ================= */
'use strict';

const Pets = {
  hatchEgg(eggId) {
    const egg = catItem('egg', eggId);
    if (!egg) return null;
    const roll = Math.random();
    let acc = 0, chosen = 'common';
    for (const [rar, chance] of Object.entries(egg.chances)) {
      acc += chance;
      if (roll <= acc) { chosen = rar; break; }
    }
    const candidates = CATALOG.pet.filter(p => p.rarity === chosen && p.id !== 'pet_none');
    const petDef = candidates.length ? candidates[Math.floor(Math.random() * candidates.length)] : catItem('pet', 'pet_cat');
    const pet = Save.addPet(petDef.id);
    pet.rarity = chosen;
    Save.commit();
    Achievements.unlock('egg_master');
    return pet;
  },
};

/* ================================================================
 *  ИГРА 1 — TOWER OF HELL
 * ================================================================ */
const TowerGame = {
  sections: 8,
  build(ctx) {
    this.moving = []; this.spinners = []; this.fading = []; this.lavas = [];
    this.startTime = performance.now();
    this.finished = false;
    this.deaths = 0;
    this.deadCooldown = 0;
    this.checkpoint = new THREE.Vector3(0, 1.5, 0);
    this.group = new THREE.Group();
    ctx.scene.add(this.group);

    ctx.scene.background = new THREE.Color(0x1a1a2e);
    ctx.scene.fog = new THREE.Fog(0x1a1a2e, 30, 120);

    this.addBlock(ctx, 0, -1, 0, 16, 2, 16, 0x2d3436);
    /* входные ступени с земли: без них первый прыжок выше максимума */
    this.addBlock(ctx, 0, 0.5, 4, 3, 1, 2, 0x636e72);
    this.addBlock(ctx, 0, 1.3, 2, 3, 0.6, 2, 0x636e72);

    /* Каждая секция поднимается с y до y+6 шагами не выше 1.8 м и завершается общим падом (0, y+6, 0) */
    const sectionBuilders = [
      (y) => {
        this.addBlock(ctx, 2.4, y + 1.5, -2, 2.4, 0.4, 2.4, 0xe17055);
        this.addBlock(ctx, -2.4, y + 3, -2, 2.4, 0.4, 2.4, 0xe17055);
        this.addBlock(ctx, 0, y + 4.5, 0.5, 2.4, 0.4, 2.4, 0xe17055);
      },
      (y) => {
        this.addFading(ctx, 0, y + 1.5, -3);
        this.addFading(ctx, 2, y + 3, -0.5);
        this.addFading(ctx, -1.5, y + 4.5, 1.5);
      },
      (y) => {
        this.addBlock(ctx, 0, y, 0, 7, 0.4, 7, 0x00b894);
        this.addSpinner(ctx, 0, y + 0.9, 0, 6, false);
        this.addBlock(ctx, 2.6, y + 2, 2.4, 2, 0.4, 2, 0x00b894);
        this.addBlock(ctx, -2.6, y + 4, 2.4, 2, 0.4, 2, 0x00b894);
      },
      (y) => {
        this.addLava(ctx, 0, y - 0.1, 0, 9, 0.3, 9);
        this.addBlock(ctx, 0, y + 1.2, -3, 2.2, 0.4, 2.2, 0xdfe6e9);
        this.addBlock(ctx, 2.4, y + 2.4, -0.6, 2.2, 0.4, 2.2, 0xdfe6e9);
        this.addBlock(ctx, 0, y + 3.6, 1.8, 2.2, 0.4, 2.2, 0xdfe6e9);
        this.addBlock(ctx, -2.4, y + 4.8, 1.8, 2.2, 0.4, 2.2, 0xdfe6e9);
      },
      (y) => {
        this.addBlock(ctx, 0, y, -3.2, 2, 0.4, 6, 0x0984e3);
        this.addSpinner(ctx, 0, y + 0.8, 0.4, 4, true);
        this.addBlock(ctx, 0, y + 2.2, 2.8, 2.2, 0.4, 2.2, 0x0984e3);
        this.addBlock(ctx, 2.6, y + 4, 3.4, 2.2, 0.4, 2.2, 0x0984e3);
      },
      (y) => {
        this.addMoving(ctx, -3, y + 1.5, -3, 3, y + 1.5, -3);
        this.addMoving(ctx, 0, y + 3.5, 0, 0, y + 3.5, 3);
        this.addBlock(ctx, 0, y + 5, -3, 2.2, 0.4, 2.2, 0x00cec9);
      },
      (y) => {
        this.addLava(ctx, 0, y - 0.1, 0, 8, 0.3, 11);
        this.addBlock(ctx, 0, y + 1.5, -3.5, 2, 0.4, 2, 0xd63031);
        this.addBlock(ctx, 0, y + 3, -0.5, 2, 0.4, 2, 0xd63031);
        this.addBlock(ctx, 2.4, y + 4.5, 1.5, 2, 0.4, 2, 0xd63031);
      },
      (y) => {
        this.addBlock(ctx, 2, y + 1.5, -3, 2, 0.4, 2, 0xfdcb6e);
        this.addBlock(ctx, -2, y + 3, -1, 2, 0.4, 2, 0xfdcb6e);
        this.addSpinner(ctx, 0, y + 4.4, 0, 5, false);
        this.addBlock(ctx, 0, y + 4.8, 1.8, 2.2, 0.4, 2.2, 0xfdcb6e);
      },
    ];

    let y = 1;
    this.checkpoint = new THREE.Vector3(0, 1.5, 0);
    const order = this.shuffled([0, 1, 2, 3, 4, 5, 6, 7]);
    for (let sec = 0; sec < this.sections; sec++) {
      sectionBuilders[order[sec]](y);
      /* общий пад-этап на верхней отметке секции */
      this.addBlock(ctx, 0, y + 6, 0, 4, 0.4, 4, 0xb2bec3);
      y += 6;
    }

    const finishY = y + 1;
    const finish = new THREE.Mesh(
      new THREE.BoxGeometry(5, 0.4, 5),
      new THREE.MeshLambertMaterial({ color: 0x2ecc71, emissive: 0x006622 })
    );
    finish.position.set(0, finishY, 0);
    this.group.add(finish);
    this.game.colliders.push(Physics.box(0, finishY, 0, 5, 0.4, 5));
    this.finishPos = new THREE.Vector3(0, finishY + 0.5, 0);
    this.finishY = finishY;

    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 4, 8), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    beam.position.set(0, finishY + 2, 0);
    this.group.add(beam);

    UI.setObjective('Доберись до вершины! Осторожно: лава, вращающиеся балки и исчезающие платформы!');
    ctx.spawnPlayer(0, 1.5, 0);
  },

  shuffled(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },

  addBlock(ctx, x, y, z, w, h, d, color) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z);
    m.castShadow = true;
    this.group.add(m);
    this.game.colliders.push(Physics.box(x, y, z, w, h, d));
    return m;
  },

  addLava(ctx, x, y, z, w, h, d) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
      new THREE.MeshLambertMaterial({ color: 0xff5e3a, emissive: 0xcc2200, emissiveIntensity: 0.6 }));
    m.position.set(x, y, z);
    this.group.add(m);
    this.game.colliders.push(Physics.box(x, y, z, w, h, d));
    this.lavas.push({ min: { x: x - w / 2, y: y + h / 2, z: z - d / 2 }, max: { x: x + w / 2, y: y + h / 2 + 0.5, z: z + d / 2 } });
  },

  addFading(ctx, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.4, 2.2),
      new THREE.MeshLambertMaterial({ color: 0xa29bfe, transparent: true, opacity: 0.95 }));
    m.position.set(x, y, z);
    this.group.add(m);
    const col = Physics.box(x, y, z, 2.2, 0.4, 2.2);
    col.disabled = false;
    this.game.colliders.push(col);
    this.fading.push({ mesh: m, col, timer: Math.random() * 2, period: 2.5 });
  },

  addSpinner(ctx, x, y, z, len, vertical) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(vertical ? 0.6 : len, 0.6, vertical ? len : 0.6),
      new THREE.MeshLambertMaterial({ color: 0xd63031 })
    );
    m.position.set(x, y, z);
    this.group.add(m);
    this.spinners.push({ mesh: m, speed: (Math.random() < 0.5 ? -1 : 1) * (0.8 + Math.random() * 0.8) });
  },

  addMoving(ctx, x1, y1, z1, x2, y2, z2) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.4, 2.6), new THREE.MeshLambertMaterial({ color: 0x00cec9 }));
    m.position.set(x1, y1, z1);
    this.group.add(m);
    const col = Physics.box(x1, y1, z1, 2.6, 0.4, 2.6);
    this.game.colliders.push(col);
    this.moving.push({ mesh: m, col, a: new THREE.Vector3(x1, y1, z1), b: new THREE.Vector3(x2, y2, z2), t: Math.random(), speed: 0.3 });
  },

  update(ctx, dt, t) {
    const player = ctx.player;
    if (!this.finished) {
      const elapsed = (performance.now() - this.startTime) / 1000;
      UI.setTimer(`⏱ ${elapsed.toFixed(1)}с · падений: ${this.deaths}`);
    }
    if (this.deadCooldown > 0) this.deadCooldown -= dt;

    for (const s of this.spinners) {
      s.mesh.rotation.y += s.speed * dt;
      /* проверка столкновения игрока с вращающейся балкой */
      const dx = player.pos.x - s.mesh.position.x;
      const dz = player.pos.z - s.mesh.position.z;
      const a = -s.mesh.rotation.y;
      const lx = dx * Math.cos(a) - dz * Math.sin(a);
      const lz = dx * Math.sin(a) + dz * Math.cos(a);
      const halfLen = s.mesh.geometry.parameters.width > s.mesh.geometry.parameters.depth
        ? s.mesh.geometry.parameters.width / 2 : s.mesh.geometry.parameters.depth / 2;
      if (player.pos.y > s.mesh.position.y - 0.6 && player.pos.y < s.mesh.position.y + 1.4 &&
          Math.abs(lx) < halfLen + 0.4 && Math.abs(lz) < 0.8) {
        this.killPlayer(ctx);
      }
    }

    /* чекпоинт: фиксируем высоту игрока */
    if (player.pos.y > this.checkpoint.y + 4 && !player.dead) {
      this.checkpoint.set(player.pos.x, player.pos.y + 1.5, player.pos.z);
    }

    for (const f of this.fading) {
      f.timer += dt;
      const cycle = f.timer % f.period;
      const visible = cycle < f.period * 0.6;
      f.mesh.material.opacity = visible ? 0.95 : 0.15;
      f.col.disabled = !visible;
    }

    for (const m of this.moving) {
      m.t += dt * m.speed;
      if (m.t > 1) { m.t = 1; m.speed = -Math.abs(m.speed); }
      if (m.t < 0) { m.t = 0; m.speed = Math.abs(m.speed); }
      const pos = m.a.clone().lerp(m.b, m.t);
      m.mesh.position.copy(pos);
      m.col.min.x = pos.x - 1.3; m.col.max.x = pos.x + 1.3;
      m.col.min.y = pos.y - 0.2; m.col.max.y = pos.y + 0.2;
      m.col.min.z = pos.z - 1.3; m.col.max.z = pos.z + 1.3;
    }

    for (const l of this.lavas) {
      const p = player.pos;
      if (p.x > l.min.x - 0.3 && p.x < l.max.x + 0.3 && p.z > l.min.z - 0.3 && p.z < l.max.z + 0.3 &&
          p.y < l.max.y + 0.2 && p.y > l.min.y - 0.5) {
        this.killPlayer(ctx);
      }
    }
    if (player.dead) this.killPlayer(ctx);

    if (!this.finished && player.pos.y >= this.finishY - 0.5 &&
        Math.hypot(player.pos.x - this.finishPos.x, player.pos.z - this.finishPos.z) < 3.4) {
      this.finished = true;
      const elapsed = (performance.now() - this.startTime) / 1000;
      const reward = Math.max(50, Math.round(300 - elapsed * 2 + this.sections * 10));
      Audio2.win();
      Save.recordGame('tower', true);
      Save.setBestScore('tower', Math.round(1000 - elapsed));
      Achievements.unlock('tower_win');
      Save.addCoins(reward);
      ctx.showResult('tower', `⏱ Время: ${elapsed.toFixed(1)}с\n🪙 +${reward} монет!`, true);
    }
  },

  killPlayer(ctx) {
    if (this.deadCooldown > 0) return;
    this.deadCooldown = 1;
    this.deaths++;
    Audio2.hurt();
    UI.toast('💀 Падение! Возврат на чекпоинт');
    ctx.spawnPlayer(this.checkpoint.x, this.checkpoint.y, this.checkpoint.z);
  },

  dispose(ctx) {
    disposeGroup(ctx, this.group);
    this.group = null;
  },
};

/* общая очистка группы */
function disposeGroup(ctx, group) {
  if (!group) return;
  ctx.scene.remove(group);
  group.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
  });
}

/* ================================================================
 *  ИГРА 2 — STEAL AN EGG
 * ================================================================ */
const EggGame = {
  /* виды животных: редкость яйца, цена, скорость погони */
  SPECIES: [
    { id: 'chicken', name: 'Курица', rarity: 'common', value: 25, speed: 2.4, color: 0xfff3c4, layTime: 6 },
    { id: 'cow', name: 'Корова', rarity: 'uncommon', value: 60, speed: 3.0, color: 0xe6e6e6, layTime: 11 },
    { id: 'sheep', name: 'Овца', rarity: 'rare', value: 130, speed: 3.6, color: 0xf5f6fa, layTime: 17 },
    { id: 'wolf', name: 'Волк', rarity: 'epic', value: 260, speed: 4.4, color: 0x7f8fa6, layTime: 24 },
    { id: 'dragon', name: 'Дракон', rarity: 'legendary', value: 550, speed: 5.4, color: 0xe17055, layTime: 32 },
  ],

  build(ctx) {
    this.group = new THREE.Group();
    ctx.scene.add(this.group);
    ctx.scene.background = new THREE.Color(0x56a06b);
    ctx.scene.fog = new THREE.Fog(0x56a06b, 45, 140);

    this.pens = [];
    this.carriedEgg = null;
    this.bootsLvl = 0;
    this.nearAction = null;
    Game.speedMul = 1;

    this.addBlock(ctx, 0, -1, 0, 110, 2, 110, 0x4a8f5c);

    /* база игрока: продажа яиц + инкубатор + магазин апгрейдов */
    this.makeBase(ctx, 0, 34);
    this.incubatorPos = new THREE.Vector3(3, 1, 30);
    this.shopPos = new THREE.Vector3(-3, 1, 30);

    /* вольеры животных по карте */
    const spots = [
      [-32, -18], [0, -34], [32, -18], [-34, 12], [34, 12],
    ];
    spots.forEach(([x, z], i) => this.makePen(ctx, x, z, this.SPECIES[i]));

    UI.setObjective('Кради яйца из гнёзд животных (E), приноси на свою базу — продажа за монеты 🪙 или вылупление питомца! Апгрейд обуви = скорость!');
    ctx.spawnPlayer(0, 1.5, 28);
    this.updateHUD();
  },

  addBlock(ctx, x, y, z, w, h, d, color) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z);
    m.castShadow = true;
    this.group.add(m);
    this.game.colliders.push(Physics.box(x, y, z, w, h, d));
    return m;
  },

  makeBase(ctx, x, z) {
    [[0, -6, 14, 1], [0, 6, 14, 1], [-7, 0, 1, 13], [7, 0, 1, 13]].forEach(([ox, oz, w, d]) => {
      this.addBlock(ctx, x + ox, 0.5, z + oz, w, 1, d, 0x2ecc71);
    });
    this.sellSign(ctx, x, 2.4, z - 5.2, '🪙 ПРОДАЖА ЯИЦ', 0x2ecc71);
    this.sellSign(ctx, x + 3, 1.6, z - 3.6, '🐣 ИНКУБАТОР', 0xf39c12);
    this.sellSign(ctx, x - 3, 1.6, z - 3.6, '👟 АПГРЕЙД СКОРОСТИ', 0x0984e3);
    const inc = new THREE.Mesh(new THREE.BoxGeometry(2, 1.2, 2), new THREE.MeshLambertMaterial({ color: 0xf39c12, emissive: 0x553300 }));
    inc.position.set(x + 3, 0.6, z - 4);
    this.group.add(inc);
    this.game.colliders.push(Physics.box(x + 3, 0.6, z - 4, 2, 1.2, 2));
    const shop = new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 2), new THREE.MeshLambertMaterial({ color: 0x0984e3 }));
    shop.position.set(x - 3, 0.8, z - 4);
    this.group.add(shop);
    this.game.colliders.push(Physics.box(x - 3, 0.8, z - 4, 2, 1.6, 2));
    this.baseArea = { x, z };
  },

  sellSign(ctx, x, y, z, text, color) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(15,20,35,0.92)';
    g.fillRect(0, 0, 512, 96);
    g.strokeStyle = '#' + new THREE.Color(color).getHexString();
    g.lineWidth = 6;
    g.strokeRect(3, 3, 506, 90);
    g.font = 'bold 44px Arial';
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.fillText(text, 256, 66);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.95),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }));
    sign.position.set(x, y, z);
    this.group.add(sign);
  },

  makePen(ctx, x, z, species) {
    const rarityColor = (RARITY[species.rarity] && RARITY[species.rarity].color) || 0xffffff;
    [[0, -7, 15, 1], [0, 7, 15, 1], [-7.5, 0, 1, 15], [7.5, 0, 1, 15]].forEach(([ox, oz, w, d]) => {
      this.addBlock(ctx, x + ox, 0.55, z + oz, w, 1.1, d, 0xa87c4f);
    });
    this.sellSign(ctx, x, 2.6, z + 6.4, species.name + ' · ' + RARITY[species.rarity].name + ' · ' + species.value + ' 🪙', rarityColor);

    /* гнездо */
    const nest = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.35, 12), new THREE.MeshLambertMaterial({ color: 0xcfa15c }));
    nest.position.set(x, 0.2, z + 4);
    this.group.add(nest);

    /* животные */
    const animals = [];
    const count = species.rarity === 'legendary' ? 2 : 3;
    for (let i = 0; i < count; i++) {
      const bot = new Bot(ctx.scene, this.game.colliders, {
        x: x + (Math.random() - 0.5) * 8, y: 1, z: z + (Math.random() - 0.5) * 8,
        name: species.name, usedNames: new Set([species.name]),
        behavior: 'none', speed: species.speed,
        config: { ...Avatar3D.randomConfig(), skin: 'skin_default', shirt: 'shirt_white' },
      });
      bot.group.traverse(o => {
        if (o.isMesh && o.material && o.material.color) o.material = o.material.clone();
      });
      bot.group.scale.setScalar(species.rarity === 'legendary' ? 1.5 : species.rarity === 'epic' ? 1.25 : 1);
      bot.nameSprite && (bot.nameSprite.visible = false);
      animals.push(bot);
      ctx.bots.push(bot);
    }

    this.pens.push({ x, z, species, nest, animals, egg: null, layTimer: 2 + Math.random() * 4, angry: 0 });
  },

  spawnPenEgg(ctx, pen) {
    const def = CATALOG.egg.find(e => e.rarity === pen.species.rarity) || CATALOG.egg[0];
    const geo = new THREE.SphereGeometry(0.45, 12, 12);
    geo.scale(1, 1.35, 1);
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: def.color, emissive: new THREE.Color(def.color).multiplyScalar(0.25) }));
    mesh.position.set(pen.x, 0.85, pen.z + 4);
    mesh.castShadow = true;
    this.group.add(mesh);
    pen.egg = { mesh, def, species: pen.species, alive: true, bobPhase: Math.random() * 6 };
  },

  updateHUD() {
    const total = this.pens.filter(p => p.egg).length;
    UI.setTimer(`👟 Скорость: +${this.bootsLvl * 12}% · 🥚 Яиц на карте: ${total}/5 · 🪙 ${Save.data.coins}`);
  },

  update(ctx, dt, t) {
    const player = ctx.player;

    /* появление яиц в гнёздах */
    for (const pen of this.pens) {
      if (!pen.egg) {
        pen.layTimer -= dt;
        if (pen.layTimer <= 0) this.spawnPenEgg(ctx, pen);
      }
      if (pen.egg) {
        pen.egg.mesh.rotation.y += dt;
        pen.egg.mesh.position.y = 0.85 + Math.sin(t * 2 + pen.egg.bobPhase) * 0.08;
      }
      if (pen.angry > 0) pen.angry -= dt;

      /* животные: злость → погоня, иначе пасутся в вольере */
      for (const a of pen.animals) {
        if (a.dead) continue;
        if (pen.angry > 0) {
          const d = Math.hypot(player.pos.x - a.pos.x, player.pos.z - a.pos.z);
          moveTowards(a, player.pos.x, player.pos.z, pen.species.speed + 1.2, dt);
          if (d < 1.4 && Math.abs(player.pos.y - a.pos.y) < 2 && this.carriedEgg) {
            const egg = this.carriedEgg;
            egg.alive = true;
            egg.mesh.visible = true;
            egg.mesh.position.set(pen.x, 0.85, pen.z + 4);
            this.carriedEgg = null;
            ctx.damagePlayer(10);
            Audio2.lose();
            UI.setCenter('💢 ' + pen.species.name + ' отбил(а) яйцо!');
            setTimeout(() => UI.setCenter(''), 1500);
          }
        } else {
          a.wanderTimer = (a.wanderTimer || 0) - dt;
          if (a.wanderTimer <= 0) {
            a.wanderTimer = 2.5 + Math.random() * 2.5;
            a.wanderTarget = { x: pen.x + (Math.random() - 0.5) * 11, z: pen.z + (Math.random() - 0.5) * 10 };
          }
          moveTowards(a, a.wanderTarget.x, a.wanderTarget.z, pen.species.speed * 0.45, dt);
        }
      }
    }

    /* переносимое яйцо */
    if (this.carriedEgg) {
      this.carriedEgg.mesh.position.set(player.pos.x, player.pos.y + 2.1, player.pos.z);
      this.carriedEgg.mesh.rotation.y += dt * 3;
    }

    /* подсказки действий */
    let hint = '';
    this.nearAction = null;
    if (this.carriedEgg) {
      const inBase = Math.abs(player.pos.x - this.baseArea.x) < 6 && Math.abs(player.pos.z - this.baseArea.z) < 6;
      const nearInc = player.pos.distanceTo(this.incubatorPos) < 3;
      if (nearInc) this.nearAction = 'incubate';
      else if (inBase) this.nearAction = 'sell';
      hint = this.nearAction === 'incubate' ? 'E — вылупить питомца 🐣'
        : this.nearAction === 'sell' ? 'E — продать яйцо за ' + this.carriedEgg.species.value + ' 🪙'
        : 'Неси яйцо на свою базу (зелёный загон)!';
    } else {
      for (const pen of this.pens) {
        if (!pen.egg) continue;
        if (Math.hypot(player.pos.x - pen.egg.mesh.position.x, player.pos.z - pen.egg.mesh.position.z) < 2.2 &&
            Math.abs(player.pos.y - 0.8) < 3) {
          this.nearAction = { steal: pen };
          hint = 'E — украсть яйцо (' + pen.species.name + ', ' + RARITY[pen.species.rarity].name + ', ' + pen.species.value + ' 🪙)! Животные разозлятся!';
          break;
        }
      }
      if (!hint && player.pos.distanceTo(this.shopPos) < 3) {
        this.nearAction = 'shop';
        hint = 'E — магазин апгрейдов 👟';
      }
    }
    UI.setInteract(hint);
    this.updateHUD();
  },

  interact(ctx) {
    const player = ctx.player;
    if (this.nearAction === 'shop') {
      const lvl = this.bootsLvl;
      const price = 150 * (lvl + 1);
      ctx.showDialog('👟 Апгрейд скорости', `Текущая скорость: +${lvl * 12}%\nСледующий уровень: +${(lvl + 1) * 12}%\n\nЦена: ${price} 🪙`, [
        { label: `Купить за ${price} 🪙`, primary: true, cb: () => {
          if (Save.spendCoins(price)) {
            this.bootsLvl++;
            Game.speedMul = 1 + this.bootsLvl * 0.12;
            Audio2.buy();
            UI.toast('👟 Скорость +12%! Всего: +' + this.bootsLvl * 12 + '%', 'green');
          } else {
            Audio2.hurt();
            UI.toast('🪙 Не хватает монет!');
          }
        } },
        { label: 'Закрыть' },
      ]);
      return;
    }
    if (this.nearAction === 'sell' && this.carriedEgg) {
      const egg = this.carriedEgg;
      this.carriedEgg = null;
      this.group.remove(egg.mesh);
      Save.addCoins(egg.species.value);
      Audio2.coin();
      Achievements.unlock('egg_thief');
      UI.toast(`🪙 ${egg.species.name}: +${egg.species.value} монет!`, 'gold');
      return;
    }
    if (this.nearAction === 'incubate' && this.carriedEgg) {
      const egg = this.carriedEgg;
      this.carriedEgg = null;
      this.group.remove(egg.mesh);
      const pet = Pets.hatchEgg(egg.def.id);
      Audio2.hatch();
      ctx.showResultDialog(`🐣 Вылупился ${pet.name}!`, `Редкость: ${RARITY[pet.rarity].name}. Питомец добавлен в профиль!`);
      return;
    }
    if (this.nearAction && this.nearAction.steal) {
      const pen = this.nearAction.steal;
      const egg = pen.egg;
      pen.egg = null;
      pen.layTimer = pen.species.layTime;
      egg.alive = false;
      this.carriedEgg = egg;
      pen.angry = 7;
      Audio2.coin();
      UI.toast('🥚 Яйцо у тебя! Животные в ярости — беги!');
    }
  },

  dispose(ctx) {
    Game.speedMul = 1;
    disposeGroup(ctx, this.group);
    this.group = null;
  },
};

/* ================================================================
 *  ИГРА 3 — ЗАЩИТА БАЗЫ ОТ ЗОМБИ
 * ================================================================ */
const ZombieGame = {
  build(ctx) {
    this.group = new THREE.Group();
    ctx.scene.add(this.group);
    ctx.scene.background = new THREE.Color(0x0d1b0d);
    ctx.scene.fog = new THREE.Fog(0x0d1b0d, 25, 90);

    this.zombies = [];
    this.bullets = [];
    this.walls = [];
    this.wave = 0;
    this.betweenWaves = true;
    this.waveTimer = 5;
    this.coreHP = 100;
    this.maxCoreHP = 100;
    this.scrap = 50;
    this.won = false;
    this.lost = false;
    this.kills = 0;
    this.lastAttack = 0;

    this.addBlock(ctx, 0, -1, 0, 90, 2, 90, 0x1e8449);

    const core = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 2),
      new THREE.MeshLambertMaterial({ color: 0x3498db, emissive: 0x1a5c8a, emissiveIntensity: 0.5 }));
    core.position.set(0, 1.5, 0);
    core.castShadow = true;
    this.group.add(core);
    this.game.colliders.push(Physics.box(0, 1.5, 0, 2, 3, 2));
    this.corePos = new THREE.Vector3(0, 0, 0);
    this.coreMesh = core;

    [[-4, 4], [0, 4], [4, 4], [-4, -4], [0, -4], [4, -4], [4, 0], [-4, 0]].forEach(([x, z]) => this.placeWall(ctx, x, z));

    this.ghost = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2),
      new THREE.MeshLambertMaterial({ color: 0x2ecc71, transparent: true, opacity: 0.4 }));
    this.ghost.visible = false;
    this.group.add(this.ghost);

    const shopStand = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 3), new THREE.MeshLambertMaterial({ color: 0xe67e22 }));
    shopStand.position.set(0, 1, -8);
    this.group.add(shopStand);
    this.game.colliders.push(Physics.box(0, 1, -8, 3, 2, 3));
    this.shopPos = new THREE.Vector3(0, 1, -6);

    UI.setObjective('Защити ядро! F — построить стену (50 🔩), ЛКМ — атака. Убивай зомби — получай металл!');
    ctx.spawnPlayer(0, 1.5, 8);
    this.updateHUD();
  },

  addBlock(ctx, x, y, z, w, h, d, color) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    this.group.add(m);
    this.game.colliders.push(Physics.box(x, y, z, w, h, d));
    return m;
  },

  placeWall(ctx, x, z) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshLambertMaterial({ color: 0x7f8c8d }));
    wall.position.set(x, 1, z);
    wall.castShadow = true;
    this.group.add(wall);
    this.game.colliders.push(Physics.box(x, 1, z, 2, 2, 2));
    this.walls.push({ mesh: wall, hp: 60 });
  },

  startWave() {
    this.wave++;
    this.betweenWaves = false;
    this.toSpawn = 4 + this.wave * 3;
    this.spawnTimer = 0;
    Audio2.zombieGrowl();
    UI.setCenter(`🧟 ВОЛНА ${this.wave}!`);
    setTimeout(() => UI.setCenter(''), 2200);
    this.updateHUD();
  },

  spawnZombie() {
    const types = ['normal', 'normal', 'fast', 'tank'];
    if (this.wave >= 3) types.push('fast', 'tank');
    if (this.wave >= 5) types.push('boss');
    const type = types[Math.floor(Math.random() * types.length)];
    const stats = {
      normal: { hp: 40 + this.wave * 8, speed: 2.2, dmg: 8, scale: 1, reward: 15 },
      fast:   { hp: 25 + this.wave * 6, speed: 4.2, dmg: 6, scale: 0.85, reward: 20 },
      tank:   { hp: 120 + this.wave * 15, speed: 1.4, dmg: 18, scale: 1.4, reward: 35 },
      boss:   { hp: 400 + this.wave * 30, speed: 1.8, dmg: 30, scale: 2.0, reward: 100 },
    }[type];
    const a = Math.random() * Math.PI * 2;
    const r = 38;
    const zombie = new Bot(this.game.scene, this.game.colliders, {
      x: Math.cos(a) * r, y: 1, z: Math.sin(a) * r,
      name: type === 'boss' ? '💀 БОСС' : '🧟',
      config: { ...Avatar3D.randomConfig(), skin: 'skin_zombie', shirt: 'shirt_red', eyes: 'eyes_angry', mouth: 'mouth_fang' },
      behavior: 'none', health: stats.hp,
    });
    zombie.group.scale.setScalar(stats.scale);
    zombie.type = type;
    zombie.stats = stats;
    this.zombies.push(zombie);
  },

  update(ctx, dt, t) {
    const player = ctx.player;

    if (!this.won && !this.lost) {
      if (!this.betweenWaves) {
        if (this.toSpawn > 0) {
          this.spawnTimer -= dt;
          if (this.spawnTimer <= 0) {
            this.spawnTimer = 1.2;
            this.toSpawn--;
            this.spawnZombie();
          }
        } else if (this.zombies.every(z => z.dead)) {
          this.betweenWaves = true;
          this.waveTimer = 8;
          const reward = 40 + this.wave * 15;
          Save.addCoins(reward);
          Audio2.levelup();
          UI.setCenter(`✅ Волна ${this.wave} пройдена! +${reward} 🪙`);
          setTimeout(() => UI.setCenter(''), 2500);
          if (this.wave >= 5) Achievements.unlock('zombie_survivor');
          if (this.wave >= 10) {
            this.won = true;
            Audio2.win();
            Save.recordGame('zombie', true);
            Save.setBestScore('zombie', this.wave);
            Save.addCoins(200);
            ctx.showResult('zombie', `🧟 Отбито волн: ${this.wave}\n🔩 Убийств: ${this.kills}\n🪙 +200`, true);
            return;
          }
        }
      } else {
        this.waveTimer -= dt;
        if (this.waveTimer <= 0) this.startWave();
      }
    }

    for (const z of this.zombies) {
      if (z.dead) continue;
      const toCore = Math.hypot(z.pos.x - this.corePos.x, z.pos.z - this.corePos.z);
      const toPlayer = Math.hypot(z.pos.x - player.pos.x, z.pos.z - player.pos.z);

      /* обход застреваний: если зомби топчется на месте — смещаем цель вбок */
      z.stuckT = (z.stuckT || 0) + dt;
      if (z.stuckT >= 0.6) {
        const moved = Math.hypot(z.pos.x - (z.lastX ?? z.pos.x), z.pos.z - (z.lastZ ?? z.pos.z));
        if (moved < 0.45 && !z.strafeT) {
          z.strafeT = 1;
          z.strafeDir = Math.random() < 0.5 ? 1 : -1;
        }
        z.lastX = z.pos.x; z.lastZ = z.pos.z; z.stuckT = 0;
      }
      let strafeX = 0, strafeZ = 0;
      if (z.strafeT > 0) {
        z.strafeT -= dt;
        const ang = Math.atan2(player.pos.z - z.pos.z, player.pos.x - z.pos.x) + Math.PI / 2;
        strafeX = Math.cos(ang) * z.strafeDir * 7;
        strafeZ = Math.sin(ang) * z.strafeDir * 7;
      }

      if (toPlayer < 12) {
        moveTowards(z, player.pos.x + strafeX, player.pos.z + strafeZ, z.stats.speed, dt);
        if (toPlayer < 1.7 && Math.abs(player.pos.y - z.pos.y) < 2.2 && (!z.attackCd || z.attackCd <= 0)) {
          z.attackCd = 1.1;
          ctx.damagePlayer(z.stats.dmg);
        }
      } else {
        moveTowards(z, this.corePos.x + strafeX, this.corePos.z + strafeZ, z.stats.speed, dt);
        if (toCore < 2.4 && (!z.attackCd || z.attackCd <= 0)) {
          z.attackCd = 1;
          this.coreHP -= z.stats.dmg;
          Audio2.hit();
          this.coreMesh.material.color.setHex(0xe74c3c);
          setTimeout(() => this.coreMesh.material.color.setHex(0x3498db), 200);
          if (this.coreHP <= 0 && !this.lost) {
            this.lost = true;
            Audio2.lose();
            Save.recordGame('zombie', false);
            Save.setBestScore('zombie', this.wave);
            ctx.showResult('zombie', `💥 Ядро разрушено!\n🧟 Волн отбито: ${this.wave - 1}\n🔩 Убийств: ${this.kills}`, false);
            return;
          }
        }
      }
      if (z.attackCd > 0) z.attackCd -= dt;
    }

    const px = Math.round(player.pos.x / 2) * 2;
    const pz = Math.round(player.pos.z / 2) * 2;
    const d = Math.hypot(px - player.pos.x, pz - player.pos.z);
    this.ghost.visible = d < 7 && d > 1.5;
    this.ghost.position.set(px, 1, pz);
    this.ghost.material.color.setHex(this.scrap >= 50 ? 0x2ecc71 : 0xe74c3c);
    this.ghostBuildPos = (d < 7 && d > 1.5) ? { x: px, z: pz } : null;

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.mesh.position.addScaledVector(b.vel, dt);
      b.life -= dt;
      let hit = false;
      for (const z of this.zombies) {
        if (z.dead) continue;
        if (b.mesh.position.distanceTo(z.pos.clone().setY(z.pos.y + 1)) < 1.2 * (z.stats ? z.stats.scale : 1)) {
          hit = true;
          const killed = z.damage(b.dmg);
          Audio2.hit();
          if (killed) {
            this.kills++;
            this.scrap += z.stats.reward;
            if (Math.random() < 0.4) Save.addCoins(5);
          }
          break;
        }
      }
      if (hit || b.life <= 0 || b.mesh.position.y < 0) {
        this.group.remove(b.mesh);
        this.bullets.splice(i, 1);
      }
    }

    UI.setTimer(this.betweenWaves
      ? `⏳ Следующая волна: ${Math.max(0, Math.ceil(this.waveTimer))}с`
      : `🧟 Волна ${this.wave} · осталось: ${this.zombies.filter(z => !z.dead).length + (this.toSpawn || 0)}`);

    this.nearShop = player.pos.distanceTo(this.shopPos) < 4.5;
    UI.setInteract(this.nearShop ? 'E — магазин оружия 🔫' : this.ghostBuildPos ? 'F — построить стену (50 🔩)' : '');
    this.updateHUD();
  },

  updateHUD() {
    UI.setObjective(`❤ Ядро: ${Math.max(0, this.coreHP)}/${this.maxCoreHP} · 🔩 металл: ${this.scrap} · волна: ${this.wave}`);
  },

  interact(ctx) {
    if (this.nearShop) {
      ctx.showShopModal('🔫 Военный магазин', [
        { id: 'repair', name: '🔧 Ремонт ядра +50', price: 60, rarity: 'common' },
        ...CATALOG.weapon.filter(w => w.price > 0).map(w => ({ ...w, category: 'weapon' })),
      ], (item) => {
        if (item.id === 'repair') {
          if (Save.spendCoins(item.price)) {
            this.coreHP = Math.min(this.maxCoreHP, this.coreHP + 50);
            Audio2.buy();
            this.updateHUD();
            UI.toast('🔧 Ядро отремонтировано!', 'green');
          } else { Audio2.hurt(); UI.toast('🪙 Не хватает монет!'); }
          return;
        }
        if (Save.buy(item.id)) {
          Audio2.buy();
          Save.data.equipped.weapon = item.id;
          Save.commit();
          UI.toast(`🔫 Куплено и экипировано: ${item.name}!`, 'green');
        } else { Audio2.hurt(); UI.toast('🪙 Не хватает монет!'); }
      });
      return;
    }
    if (this.ghostBuildPos) {
      if (this.scrap >= 50) {
        this.scrap -= 50;
        this.placeWall(ctx, this.ghostBuildPos.x, this.ghostBuildPos.z);
        Audio2.buy();
        this.updateHUD();
      } else {
        UI.toast('🔩 Нужно 50 металла! Убивай зомби.');
      }
    }
  },

  attack(ctx) {
    const wpn = catItem('weapon', Save.data.equipped.weapon);
    const now = performance.now() / 1000;
    if (now - this.lastAttack < (wpn.rate || 0.5)) return;
    this.lastAttack = now;
    const player = ctx.player;
    const dir = new THREE.Vector3(-Math.sin(Game.controls.yaw + Math.PI), -0.05, -Math.cos(Game.controls.yaw + Math.PI)).normalize();

    if (wpn.kind === 'gun') {
      Audio2.shoot();
      const pellets = wpn.pellets || 1;
      for (let i = 0; i < pellets; i++) {
        const d = dir.clone();
        d.x += (Math.random() - 0.5) * (pellets > 1 ? 0.15 : 0.02);
        d.z += (Math.random() - 0.5) * (pellets > 1 ? 0.15 : 0.02);
        d.normalize();
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffd32a }));
        mesh.position.set(player.pos.x + d.x, player.pos.y + 1.5, player.pos.z + d.z);
        this.group.add(mesh);
        this.bullets.push({ mesh, vel: d.multiplyScalar(40), life: 1.2, dmg: wpn.damage });
      }
    } else {
      Audio2.swing();
      for (const z of this.zombies) {
        if (z.dead) continue;
        if (z.pos.distanceTo(player.pos) < wpn.range) {
          const toZ = z.pos.clone().sub(player.pos).normalize();
          if (toZ.dot(dir) > 0.3) {
            const killed = z.damage(wpn.damage);
            Audio2.hit();
            if (killed) {
              this.kills++;
              this.scrap += z.stats.reward;
              if (Math.random() < 0.4) Save.addCoins(5);
            }
            break;
          }
        }
      }
    }
  },

  dispose(ctx) {
    this.zombies.forEach(z => z.dispose());
    this.zombies = [];
    disposeGroup(ctx, this.group);
    this.group = null;
  },
};

/* ================================================================
 *  ИГРА 4 — ЛИФТ КАТАСТРОФ
 * ================================================================ */
const ElevatorGame = {
  build(ctx) {
    this.group = new THREE.Group();
    ctx.scene.add(this.group);
    ctx.scene.background = new THREE.Color(0x151a2e);
    ctx.scene.fog = new THREE.Fog(0x151a2e, 20, 80);

    this.state = 'waiting';
    this.floorNum = 0;
    this.survived = 0;
    this.disaster = null;
    this.disasterTimer = 0;
    this.meteors = [];
    this.monster = null;
    this.water = null;
    this.lava = null;
    this.acidParticles = null;
    this.collapsePieces = null;
    this.floorCol = null;
    this.elevatorTargetY = 0.2;
    this.countdown = 4;
    this.arrived = false;

    this.addBlock(ctx, 0, -1, 0, 14, 2, 14, 0x2d3436);

    this.elevator = new THREE.Mesh(new THREE.BoxGeometry(6, 0.4, 6),
      new THREE.MeshLambertMaterial({ color: 0xf1c40f, emissive: 0x554400 }));
    this.elevator.position.set(0, 0.2, 0);
    this.group.add(this.elevator);
    this.elevatorCol = Physics.box(0, 0.2, 0, 6, 0.4, 6);
    this.game.colliders.push(this.elevatorCol);

    const frameMat = new THREE.MeshLambertMaterial({ color: 0x8395a7 });
    [-3.2, 3.2].forEach(ox => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4, 0.25), frameMat);
      post.position.set(ox, 2.2, 0);
      this.group.add(post);
    });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.3, 6.6), frameMat);
    roof.position.set(0, 4.3, 0);
    this.group.add(roof);

    UI.setObjective('Лифт везёт на случайные этажи. Выживи в катастрофе до возвращения лифта!');
    UI.setTimer('🛗 Следующий этаж: 4с');
    ctx.spawnPlayer(0, 1.5, 0);
  },

  addBlock(ctx, x, y, z, w, h, d, color) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z);
    this.group.add(m);
    this.game.colliders.push(Physics.box(x, y, z, w, h, d));
    return m;
  },

  startFloor(ctx) {
    this.floorNum++;
    this.state = 'floor';
    this.floorTime = 12 + Math.floor(Math.random() * 6);
    const disasters = ['flood', 'lava', 'meteor', 'earthquake', 'monster', 'acid', 'collapse'];
    this.disaster = disasters[Math.floor(Math.random() * disasters.length)];
    this.disasterTimer = 0;

    /* этаж вровень с кабиной лифта, чтобы можно было сойти без прыжка */
    const floorY = this.elevator.position.y;
    this.floorY = floorY;
    this.floorMesh = this.addBlock(ctx, 0, floorY, 0, 30, 0.4, 30, 0x636e72);
    this.floorCol = Physics.box(0, floorY, 0, 30, 0.4, 30);
    this.game.colliders.push(this.floorCol);

    const names = {
      flood: '🌊 НАВОДНЕНИЕ', lava: '🌋 ЛАВА', meteor: '☄ МЕТЕОРИТЫ', earthquake: '🌏 ЗЕМЛЕТРЯСЕНИЕ',
      monster: '👹 МОНСТР', acid: '🧪 КИСЛОТНЫЙ ДОЖДЬ', collapse: '🕳 ОБРУШЕНИЕ',
    };
    UI.setCenter(`Этаж ${this.floorNum}: ${names[this.disaster]}!`);
    setTimeout(() => UI.setCenter(''), 2500);
  },

  endFloor(ctx, survived) {
    this.state = 'waiting';
    this.disaster = null;
    this.countdown = 5;
    if (survived) {
      this.survived++;
      Save.addCoins(50 + this.floorNum * 10);
      Audio2.win();
      UI.setCenter(`✅ Выжил! +${50 + this.floorNum * 10} 🪙`);
      setTimeout(() => UI.setCenter(''), 2000);
      Achievements.unlock('disaster');
      if (this.survived >= 5) {
        Save.recordGame('elevator', true);
        Save.setBestScore('elevator', this.survived);
        ctx.showResult('elevator', `🛗 Этажей пройдено: ${this.floorNum}\n🏅 5 катастроф подряд!`, true);
        return;
      }
    }
    ctx.spawnPlayer(0, this.elevator.position.y + 1.2, 0);
    this.cleanupFloor();
    this.elevatorTargetY = 0.2;
    this.arrived = false;
  },

  cleanupFloor() {
    const colliders = this.game.colliders;
    if (this.floorMesh) { this.group.remove(this.floorMesh); this.floorMesh = null; }
    if (this.floorCol) { const i = colliders.indexOf(this.floorCol); if (i >= 0) colliders.splice(i, 1); this.floorCol = null; }
    this.meteors.forEach(m => this.group.remove(m.mesh));
    this.meteors = [];
    if (this.monster) { this.monster.dispose(); this.monster = null; }
    if (this.water) { this.group.remove(this.water); this.water = null; }
    if (this.lava) { this.group.remove(this.lava); this.lava = null; }
    if (this.acidParticles) { this.group.remove(this.acidParticles); this.acidParticles = null; }
    if (this.collapsePieces) {
      this.collapsePieces.forEach(p => {
        this.group.remove(p.mesh);
        const i = colliders.indexOf(p.col);
        if (i >= 0) colliders.splice(i, 1);
      });
      this.collapsePieces = null;
    }
  },

  update(ctx, dt, t) {
    const player = ctx.player;

    const diff = this.elevatorTargetY - this.elevator.position.y;
    if (Math.abs(diff) > 0.05) {
      this.elevator.position.y += Math.sign(diff) * Math.min(Math.abs(diff), dt * 6);
      this.elevatorCol.min.y = this.elevator.position.y - 0.2;
      this.elevatorCol.max.y = this.elevator.position.y + 0.2;
    } else {
      this.elevator.position.y = this.elevatorTargetY;
      if (this.state === 'waiting' && this.elevatorTargetY > 1 && !this.arrived) {
        this.arrived = true;
        this.startFloor(ctx);
      }
    }

    if (this.state === 'waiting') {
      this.countdown -= dt;
      UI.setTimer(`🛗 Следующий этаж: ${Math.max(0, Math.ceil(this.countdown))}с`);
      if (this.countdown <= 0 && !this.arrived && this.elevatorTargetY <= 1) {
        this.elevatorTargetY = this.elevator.position.y + 18;
      }
      if (ctx.playerHP <= 0) {
        Save.recordGame('elevator', false);
        Save.setBestScore('elevator', this.survived);
        ctx.showResult('elevator', `💀 Катастрофа победила.\n🛗 Успешных этажей: ${this.survived}`, false);
      }
      return;
    }

    if (player.dead) {
      player.dead = false;
      UI.toast('💀 Ты упал! Возврат на лифт (−25 🪙)');
      Save.addCoins(-25);
      ctx.spawnPlayer(0, this.elevator.position.y + 1.2, 0);
    }

    this.floorTime -= dt;
    this.disasterTimer += dt;
    UI.setTimer(`⏱ Выживи: ${Math.max(0, Math.ceil(this.floorTime))}с`);

    const floorTop = this.floorY + 0.4;
    switch (this.disaster) {
      case 'flood': {
        if (!this.water) {
          this.water = new THREE.Mesh(new THREE.BoxGeometry(60, 1, 60),
            new THREE.MeshLambertMaterial({ color: 0x3498db, transparent: true, opacity: 0.65 }));
          this.group.add(this.water);
        }
        this.water.position.set(0, floorTop - 0.5 + this.disasterTimer * 0.45, 0);
        if (player.pos.y < this.water.position.y + 0.5) ctx.damagePlayer(dt * 25);
        break;
      }
      case 'lava': {
        if (!this.lava) {
          this.lava = new THREE.Mesh(new THREE.BoxGeometry(60, 1, 60),
            new THREE.MeshLambertMaterial({ color: 0xff5e3a, emissive: 0xcc2200, emissiveIntensity: 0.7 }));
          this.group.add(this.lava);
        }
        this.lava.position.set(0, floorTop - 0.5 + this.disasterTimer * 0.4, 0);
        if (player.pos.y < this.lava.position.y + 0.5) ctx.damagePlayer(dt * 35);
        break;
      }
      case 'meteor': {
        if (Math.random() < dt * 1.5) {
          const m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 8),
            new THREE.MeshLambertMaterial({ color: 0xe17055, emissive: 0xcc3300, emissiveIntensity: 0.8 }));
          m.position.set((Math.random() - 0.5) * 26, this.floorY + 25, (Math.random() - 0.5) * 26);
          this.group.add(m);
          this.meteors.push({ mesh: m, speed: 16 + Math.random() * 8 });
        }
        for (let i = this.meteors.length - 1; i >= 0; i--) {
          const m = this.meteors[i];
          m.mesh.position.y -= m.speed * dt;
          if (m.mesh.position.distanceTo(player.pos.clone().setY(player.pos.y + 1)) < 1.3) {
            ctx.damagePlayer(30);
            Audio2.hurt();
          }
          if (m.mesh.position.y < floorTop) {
            this.group.remove(m.mesh);
            this.meteors.splice(i, 1);
          }
        }
        break;
      }
      case 'earthquake': {
        this.group.position.x = Math.sin(t * 30) * 0.25;
        this.group.position.z = Math.cos(t * 23) * 0.25;
        if (Math.random() < dt * 0.5) ctx.damagePlayer(3);
        break;
      }
      case 'monster': {
        if (!this.monster) {
          this.monster = new Bot(this.game.scene, this.game.colliders, {
            x: 15, y: floorTop + 1, z: 15, name: '👹 МОНСТР', behavior: 'none', health: 9999,
            config: { ...Avatar3D.randomConfig(), skin: 'skin_zombie', eyes: 'eyes_laser', mouth: 'mouth_fang', body: 'body_big' },
          });
          this.monster.group.scale.setScalar(1.6);
        }
        moveTowards(this.monster, player.pos.x, player.pos.z, 3 + this.floorNum * 0.3, dt);
        this.monster.vel.y = 0;
        this.monster.pos.y = floorTop;
        if (this.monster.pos.distanceTo(player.pos) < 1.8) {
          ctx.damagePlayer(dt * 30);
          Audio2.hurt();
        }
        this.monster.group.position.copy(this.monster.pos);
        break;
      }
      case 'acid': {
        if (!this.acidParticles) {
          const geo = new THREE.BufferGeometry();
          const N = 300;
          const pos = new Float32Array(N * 3);
          for (let i = 0; i < N; i++) {
            pos[i * 3] = (Math.random() - 0.5) * 30;
            pos[i * 3 + 1] = this.floorY + Math.random() * 20;
            pos[i * 3 + 2] = (Math.random() - 0.5) * 30;
          }
          geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
          this.acidParticles = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x00ff88, size: 0.25 }));
          this.group.add(this.acidParticles);
        }
        const pos = this.acidParticles.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) - dt * 9;
          if (y < floorTop) {
            y = this.floorY + 20;
            pos.setX(i, (Math.random() - 0.5) * 30);
            pos.setZ(i, (Math.random() - 0.5) * 30);
            if (Math.abs(pos.getX(i) - player.pos.x) < 0.8 && Math.abs(pos.getZ(i) - player.pos.z) < 0.8) ctx.damagePlayer(4);
          }
          pos.setY(i, y);
        }
        pos.needsUpdate = true;
        break;
      }
      case 'collapse': {
        if (!this.collapsePieces) {
          this.collapsePieces = [];
          const idx = this.game.colliders.indexOf(this.floorCol);
          if (idx >= 0) this.game.colliders.splice(idx, 1);
          for (let gx = -3; gx <= 3; gx++) {
            for (let gz = -3; gz <= 3; gz++) {
              if (Math.abs(gx) < 2 && Math.abs(gz) < 2) continue;
              const piece = new THREE.Mesh(new THREE.BoxGeometry(4, 0.8, 4), new THREE.MeshLambertMaterial({ color: 0x636e72 }));
              piece.position.set(gx * 4, this.floorY, gz * 4);
              this.group.add(piece);
              const col = Physics.box(gx * 4, this.floorY, gz * 4, 4, 0.8, 4);
              this.game.colliders.push(col);
              this.collapsePieces.push({ mesh: piece, col, delay: Math.random() * this.floorTime * 0.7 });
            }
          }
        }
        for (const p of this.collapsePieces) {
          if (p.falling) continue;
          p.delay -= dt;
          if (p.delay <= 0) {
            p.falling = true;
            const idx = this.game.colliders.indexOf(p.col);
            if (idx >= 0) this.game.colliders.splice(idx, 1);
            p.mesh.visible = false;
          }
        }
        if (player.pos.y < this.floorY - 5) ctx.damagePlayer(200);
        break;
      }
    }

    if (this.floorTime <= 0) {
      UI.setCenter('🛗 Лифт вернулся!');
      ctx.spawnPlayer(0, this.elevator.position.y + 1.5, 0);
      if (this.disaster === 'earthquake') this.group.position.set(0, 0, 0);
      this.endFloor(ctx, true);
    }

    if (ctx.playerHP <= 0) {
      Save.recordGame('elevator', false);
      Save.setBestScore('elevator', this.survived);
      ctx.showResult('elevator', `💀 Ты не выжил на этаже ${this.floorNum}.\n🛗 Успешных этажей: ${this.survived}`, false);
    }
  },

  dispose(ctx) {
    this.cleanupFloor();
    if (this.monster) { this.monster.dispose(); this.monster = null; }
    disposeGroup(ctx, this.group);
    this.group = null;
  },
};

/* ================================================================
 *  ИГРА 5 — ADOPT ME
 * ================================================================ */
const AdoptGame = {
  build(ctx) {
    this.group = new THREE.Group();
    ctx.scene.add(this.group);
    ctx.scene.background = new THREE.Color(0xffeaa7);
    ctx.scene.fog = new THREE.Fog(0xffeaa7, 40, 120);

    this.addBlock(ctx, 0, -1, 0, 80, 2, 80, 0x7ed957);
    this.addBlock(ctx, 0, 0.06, 0, 6, 0.2, 60, 0xe17055);
    this.addBlock(ctx, 0, 0.06, 0, 60, 0.2, 6, 0xe17055);

    this.makeHouse(ctx, -16, -16, 0x0984e3, '🏠 Твой дом');
    this.makeHouse(ctx, 16, -16, 0xe84393, '🐾 Зоомагазин');
    this.shopPos = new THREE.Vector3(16, 1, -11);
    this.makeHouse(ctx, -16, 16, 0x00b894, '🏥 Ветеринар');
    this.vetPos = new THREE.Vector3(-16, 1, 11);

    for (let i = 0; i < 8; i++) {
      const x = (Math.random() - 0.5) * 50, z = (Math.random() - 0.5) * 50;
      if (Math.abs(x) < 9 || Math.abs(z) < 9) continue;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3, 6), new THREE.MeshLambertMaterial({ color: 0x6d4c41 }));
      trunk.position.set(x, 1.5, z);
      this.group.add(trunk);
      const tree = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 8), new THREE.MeshLambertMaterial({ color: 0x38ada9 }));
      tree.position.set(x, 3.4, z);
      this.group.add(tree);
      this.game.colliders.push(Physics.box(x, 1.5, z, 0.7, 3, 0.7));
    }

    const used = new Set([Save.data.nickname]);
    this.traders = [];
    for (let i = 0; i < 3; i++) {
      const bot = new Bot(ctx.scene, this.game.colliders, {
        x: (Math.random() - 0.5) * 20, y: 1, z: (Math.random() - 0.5) * 20,
        name: Avatar3D.randomBotName(used), usedNames: used, behavior: 'wander', speed: 2,
      });
      this.traders.push(bot);
      ctx.bots.push(bot);
    }

    UI.setObjective('Ухаживай за питомцами: E у дома — кормить, у ветеринара — лечить, у магазина — покупать, у ботов — менять!');
    ctx.spawnPlayer(0, 1.5, 4);

    this.careTimer = setInterval(() => {
      Save.data.pets.forEach(p => {
        p.hunger = Math.max(0, p.hunger - 4);
        p.joy = Math.max(0, p.joy - 3);
      });
      Save.commit();
    }, 10000);
  },

  addBlock(ctx, x, y, z, w, h, d, color) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    this.group.add(m);
    this.game.colliders.push(Physics.box(x, y, z, w, h, d));
    return m;
  },

  makeHouse(ctx, x, z, color, label) {
    this.addBlock(ctx, x, 1.75, z, 8, 3.5, 8, color);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.4, 3, 4), new THREE.MeshLambertMaterial({ color: 0xd63031 }));
    roof.position.set(x, 5, z);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    this.group.add(roof);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.2), new THREE.MeshLambertMaterial({ color: 0x2d3436 }));
    door.position.set(x, 1.1, z + 4.05);
    this.group.add(door);
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(15,20,35,0.9)';
    g.fillRect(0, 0, 512, 128);
    g.font = 'bold 52px Arial';
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.fillText(label, 256, 82);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.25),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }));
    sign.position.set(x, 4.2, z + 4.1);
    this.group.add(sign);
  },

  update(ctx, dt, t) {
    const player = ctx.player;
    let hint = '';
    this.nearTrader = null;
    if (player.pos.distanceTo(this.shopPos) < 5) hint = 'E — зоомагазин 🐾';
    else if (player.pos.distanceTo(this.vetPos) < 5) hint = 'E — вылечить питомцев 🏥';
    else if (Math.abs(player.pos.x + 16) < 5.5 && Math.abs(player.pos.z + 16) < 5.5) hint = 'E — покормить питомцев 🍖';
    else {
      for (const tr of this.traders) {
        if (!tr.dead && tr.pos.distanceTo(player.pos) < 4) {
          hint = `E — обменяться с ${tr.name} 🔄`;
          this.nearTrader = tr;
          break;
        }
      }
    }
    UI.setInteract(hint);
    const ep = Save.data.pets.find(pp => pp.species === Save.data.equipped.pet);
    UI.setTimer(ep
      ? `🐾 ${ep.name}: 🍖 сытость ${Math.round(ep.hunger)}% · 😊 радость ${Math.round(ep.joy)}%${ep.hunger < 30 ? ' — ПОКОРМИ!' : ''}${ep.joy < 30 ? ' — ПОИГРАЙ!' : ''}`
      : '🐾 Питомца нет — купи яйцо в зоомагазине и вылупи (E у базы)!');
    Hub.updatePet(ctx.scene, ctx.colliders, player.pos, t, dt);
  },

  interact(ctx) {
    const player = ctx.player;
    if (player.pos.distanceTo(this.shopPos) < 5) {
      ctx.showShopModal('🐾 Зоомагазин', [
        ...CATALOG.egg.map(e => ({ ...e, category: 'egg' })),
        ...CATALOG.pet.filter(p => p.id !== 'pet_none').map(p => ({ ...p, category: 'pet' })),
      ], (item) => {
        if (item.category === 'pet' && Save.data.owned[item.id]) { UI.toast('Этот питомец уже есть!'); return; }
        if (Save.spendCoins(item.price)) {
          Save.data.owned[item.id] = true;
          if (item.category === 'pet') { Save.addPet(item.id); Save.data.equipped.pet = item.id; Audio2.hatch(); UI.toast(`🐾 ${item.name} теперь твой и бегает за тобой!`, 'gold'); }
          else { Audio2.buy(); UI.toast(`🥚 Куплено: ${item.name}`); }
          Save.commit();
        } else { Audio2.hurt(); UI.toast('🪙 Не хватает монет!'); }
      });
      return;
    }
    if (player.pos.distanceTo(this.vetPos) < 5) {
      if (!Save.data.pets.length) { UI.toast('У тебя пока нет питомцев!'); return; }
      if (Save.spendCoins(40)) {
        Save.data.pets.forEach(p => { p.hunger = 100; p.joy = 100; });
        Save.commit();
        Audio2.buy();
        UI.toast('🏥 Все питомцы здоровы и счастливы!', 'green');
      } else UI.toast('Нужно 40 🪙');
      return;
    }
    if (Math.abs(player.pos.x + 16) < 5.5 && Math.abs(player.pos.z + 16) < 5.5) {
      if (!Save.data.pets.length) { UI.toast('Сначала купи яйцо в зоомагазине!'); return; }
      Save.data.pets.forEach(p => {
        p.hunger = Math.min(100, p.hunger + 40);
        p.joy = Math.min(100, p.joy + 25);
        if (Math.random() < 0.3) p.level++;
      });
      Save.commit();
      Audio2.coin();
      Achievements.unlock('pet_parent');
      UI.toast('🍖 Питомцы накормлены и довольны!', 'green');
      return;
    }
    if (this.nearTrader && !this.nearTrader.dead) this.trade(ctx, this.nearTrader);
  },

  trade(ctx, bot) {
    const myPets = Save.data.pets;
    if (!myPets.length) { bot.say('У тебя нет питомцев для обмена!'); return; }
    const offers = ['pet_fox', 'pet_dragon', 'pet_uni', 'pet_bunny', 'pet_cat', 'pet_dog'];
    const theyGive = offers[Math.floor(Math.random() * offers.length)];
    const theyWant = myPets[Math.floor(Math.random() * myPets.length)];
    const theyPetDef = catItem('pet', theyGive);
    const myPetDef = catItem('pet', theyWant.species);
    ctx.showConfirm(
      `${bot.name} предлагает обмен:`,
      `Получишь: ${theyPetDef.name} (${RARITY[theyPetDef.rarity].name})\nОтдашь: ${theyWant.name} (${RARITY[myPetDef.rarity].name})`,
      () => {
        Save.data.pets = Save.data.pets.filter(p => p.id !== theyWant.id);
        Save.addPet(theyGive);
        Save.data.equipped.pet = theyGive;
        Save.data.owned[theyGive] = true;
        Save.commit();
        Audio2.hatch();
        bot.say('Спасибо за обмен!');
        UI.toast(`🔄 Обмен! Ты получил ${theyPetDef.name}!`, 'gold');
      },
      () => bot.say('Ну и ладно!')
    );
  },

  dispose(ctx) {
    clearInterval(this.careTimer);
    if (Hub.petMesh) { ctx.scene.remove(Hub.petMesh); Hub.petMesh = null; }
    disposeGroup(ctx, this.group);
    this.group = null;
  },
};

/* ================================================================
 *  ИГРА 6 — MURDER MYSTERY
 * ================================================================ */
const MurderGame = {
  build(ctx) {
    this.group = new THREE.Group();
    ctx.scene.add(this.group);
    ctx.scene.background = new THREE.Color(0x0f0f1a);
    ctx.scene.fog = new THREE.Fog(0x0f0f1a, 20, 70);

    this.myRole = null;
    this.lastAttack = 0;
    this.lights = [];

    this.addBlock(ctx, 0, -1, 0, 60, 2, 60, 0x2d3436);
    const wallC = 0x636e72;
    this.addBlock(ctx, 0, 4, -14, 30, 10, 1, wallC);
    this.addBlock(ctx, -14, 4, 0, 1, 10, 28, wallC);
    this.addBlock(ctx, 14, 4, 0, 1, 10, 28, wallC);
    this.addBlock(ctx, -5, 2, -5, 12, 4, 1, wallC);
    this.addBlock(ctx, 5, 2, 5, 12, 4, 1, wallC);
    this.addBlock(ctx, 0, 2, 0, 1, 4, 10, wallC);

    [[-8, -8], [8, -8], [-8, 8], [8, 8]].forEach(([x, z]) => {
      const l = new THREE.PointLight(0xffd6a5, 1, 25);
      l.position.set(x, 6, z);
      ctx.scene.add(l);
      this.lights.push(l);
    });

    UI.setObjective('Узнай, кто убийца! ЛКМ — атака. Шериф побеждает выстрелом в убийцу.');
    ctx.spawnPlayer(0, 1.5, 10);
    this.startRound(ctx);
  },

  addBlock(ctx, x, y, z, w, h, d, color) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z);
    this.group.add(m);
    this.game.colliders.push(Physics.box(x, y, z, w, h, d));
    return m;
  },

  startRound(ctx) {
    const alive = [...ctx.bots];
    this.myRole = ['murderer', 'sheriff', 'innocent'][Math.floor(Math.random() * 3)];
    this.murderer = null;
    this.sheriff = null;
    if (this.myRole !== 'murderer' && alive.length) {
      this.murderer = alive[Math.floor(Math.random() * alive.length)];
    }
    if (this.myRole !== 'sheriff' && alive.length) {
      const rest = alive.filter(b => b !== this.murderer);
      if (rest.length) this.sheriff = rest[Math.floor(Math.random() * rest.length)];
    }
    alive.forEach(b => {
      b.role = b === this.murderer ? 'murderer' : b === this.sheriff ? 'sheriff' : 'innocent';
      b.respawn((Math.random() - 0.5) * 20, 1, (Math.random() - 0.5) * 20);
    });

    ctx.spawnPlayer(0, 1.5, 10);
    ctx.playerHP = ctx.playerMaxHP;
    ctx.playerDead = false;

    const roleNames = { murderer: '🔪 ТЫ УБИЙЦА', sheriff: '🔫 ТЫ ШЕРИФ', innocent: '🙂 ТЫ НЕВИНОВНЫЙ' };
    UI.setCenter(roleNames[this.myRole]);
    Audio2.levelup();
    setTimeout(() => UI.setCenter(''), 3000);

    if (this.myRole === 'murderer') UI.setObjective('Убей всех! ЛКМ — удар ножом. Не дай шерифу себя застрелить.');
    else if (this.myRole === 'sheriff') UI.setObjective('Найди и застрели убийцу! Промах по невиновному = проигрыш.');
    else UI.setObjective('Выживи! Держись подальше от убийцы.');

    this.murderTimer = 90;
  },

  update(ctx, dt, t) {
    this.murderTimer -= dt;
    const roleIcon = { murderer: '🔪 Ты УБИЙЦА', sheriff: '🔫 Ты ШЕРИФ', innocent: '🙂 Ты невиновный' }[this.myRole] || '';
    UI.setTimer(`${roleIcon} · ⏱ ${Math.max(0, Math.ceil(this.murderTimer))}с`);
    UI.setHealth(ctx.playerHP, ctx.playerMaxHP);

    if (this.murderer && !this.murderer.dead) {
      const m = this.murderer;
      const dToPlayer = m.pos.distanceTo(ctx.player.pos);
      let target = { x: ctx.player.pos.x, z: ctx.player.pos.z, isPlayer: true, dist: dToPlayer };
      for (const b of ctx.bots) {
        if (b.dead || b === m) continue;
        const d = m.pos.distanceTo(b.pos);
        if (d < target.dist) target = { x: b.pos.x, z: b.pos.z, bot: b, isPlayer: false, dist: d };
      }
      moveTowards(m, target.x, target.z, 4.2, dt);
      if (target.dist < 1.8 && (!m.attackCd || m.attackCd <= 0)) {
        m.attackCd = 1.2;
        m.say('Хе-хе!');
        if (target.isPlayer) {
          ctx.damagePlayer(100);
          Audio2.lose();
          Save.recordGame('murder', false);
          ctx.showResult('murder', '🔪 Убийца зарезал тебя!', false);
          return;
        } else {
          target.bot.dead = true;
          target.bot.group.rotation.z = Math.PI / 2;
          Audio2.hit();
          UI.toast(`💀 ${target.bot.name} убит!`);
          this.checkMurdererWin(ctx);
        }
      }
      if (m.attackCd > 0) m.attackCd -= dt;
    }

    if (this.sheriff && !this.sheriff.dead && this.murderer && !this.murderer.dead) {
      const s = this.sheriff;
      const d = s.pos.distanceTo(this.murderer.pos);
      if (d < 14) {
        moveTowards(s, this.murderer.pos.x, this.murderer.pos.z, 3.5, dt);
        if (d < 11 && Math.random() < dt * 0.5) {
          Audio2.shoot();
          if (Math.random() < 0.45) {
            this.murderer.dead = true;
            this.murderer.group.rotation.z = Math.PI / 2;
            UI.toast(`🔫 Шериф застрелил убийцу ${this.murderer.name}!`);
            if (this.myRole === 'innocent') {
              Audio2.win();
              Save.recordGame('murder', true);
              Save.addCoins(60);
              ctx.showResult('murder', '🔫 Шериф спас всех! Ты выжил.', true);
            }
            return;
          }
        }
      }
    }

    for (const b of ctx.bots) {
      if (b.dead || b === this.murderer || b === this.sheriff) continue;
      if (this.murderer && !this.murderer.dead && b.pos.distanceTo(this.murderer.pos) < 8) {
        const dx = b.pos.x - this.murderer.pos.x, dz = b.pos.z - this.murderer.pos.z;
        const dd = Math.hypot(dx, dz) || 1;
        moveTowards(b, b.pos.x + dx / dd * 6, b.pos.z + dz / dd * 6, 4, dt);
      }
    }

    if (this.murderTimer <= 0) {
      ctx.showResult('murder', '⏱ Время вышло!', false);
    }
  },

  checkMurdererWin(ctx) {
    if (this.myRole !== 'murderer') return;
    const aliveInnocents = ctx.bots.filter(b => !b.dead && b !== this.sheriff);
    const sheriffAlive = this.sheriff && !this.sheriff.dead;
    if (aliveInnocents.length === 0 && !sheriffAlive) {
      Audio2.win();
      Save.recordGame('murder', true);
      Save.addCoins(150);
      ctx.showResult('murder', '🔪 Все убиты! Ты победил!\n🪙 +150', true);
    }
  },

  attack(ctx) {
    const now = performance.now() / 1000;
    if (now - this.lastAttack < 0.6) return;
    this.lastAttack = now;
    const player = ctx.player;
    const dir = new THREE.Vector3(-Math.sin(Game.controls.yaw + Math.PI), 0, -Math.cos(Game.controls.yaw + Math.PI)).normalize();

    if (this.myRole === 'sheriff') {
      Audio2.shoot();
      for (const b of ctx.bots) {
        if (b.dead) continue;
        const toB = b.pos.clone().sub(player.pos);
        const dist = toB.length();
        toB.normalize();
        if (dist < 30 && toB.dot(dir) > 0.9) {
          if (b.role === 'murderer') {
            b.dead = true;
            b.group.rotation.z = Math.PI / 2;
            Audio2.win();
            Achievements.unlock('detective');
            Save.recordGame('murder', true);
            Save.addCoins(150);
            ctx.showResult('murder', `🔫 Ты застрелил убийцу ${b.name}!\n🪙 +150`, true);
          } else {
            Audio2.lose();
            Save.recordGame('murder', false);
            ctx.showResult('murder', `😱 ${b.name} был невиновным! Проигрыш.`, false);
          }
          return;
        }
      }
      UI.toast('Промах!');
    } else if (this.myRole === 'murderer') {
      Audio2.swing();
      for (const b of ctx.bots) {
        if (b.dead) continue;
        if (b.pos.distanceTo(player.pos) < 2.6) {
          const toB = b.pos.clone().sub(player.pos).normalize();
          if (toB.dot(dir) > 0.4) {
            b.dead = true;
            b.group.rotation.z = Math.PI / 2;
            Audio2.hit();
            UI.toast(`🔪 ${b.name} убит!`);
            this.checkMurdererWin(ctx);
            return;
          }
        }
      }
    } else {
      Audio2.swing();
      UI.toast('У тебя нет оружия! Убегай от убийцы.');
    }
  },

  dispose(ctx) {
    this.lights.forEach(l => ctx.scene.remove(l));
    disposeGroup(ctx, this.group);
    this.group = null;
  },
};

/* ================================================================
 *  ИГРА 7 — BEDWARS
 * ================================================================ */
const BedwarsGame = {
  build(ctx) {
    this.group = new THREE.Group();
    ctx.scene.add(this.group);
    ctx.scene.background = new THREE.Color(0x74b9ff);
    ctx.scene.fog = new THREE.Fog(0x74b9ff, 50, 160);

    this.beds = [];
    this.enemyBots = [];
    this.iron = 20;
    this.lastAttack = 0;
    this.nearShop = false;

    const teamDefs = [
      { name: 'Синие', color: 0x0984e3, pos: [0, -30] },
      { name: 'Красные', color: 0xd63031, pos: [0, 30] },
      { name: 'Зелёные', color: 0x00b894, pos: [-30, 0] },
      { name: 'Жёлтые', color: 0xfdcb6e, pos: [30, 0] },
    ];
    this.myTeam = 'Синие';

    this.addBlock(ctx, 0, -1, 0, 16, 2, 16, 0xe17055);
    this.addBlock(ctx, 0, 0.5, 0, 4, 1, 4, 0xfab1a0);
    this.diamondPos = new THREE.Vector3(0, 1, 0);

    teamDefs.forEach(td => {
      const [x, z] = td.pos;
      this.addBlock(ctx, x, -1, z, 14, 2, 14, td.color);
      const bedGroup = new THREE.Group();
      const bedBase = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 3.4), new THREE.MeshLambertMaterial({ color: 0xffffff }));
      const bedTop = new THREE.Mesh(new THREE.BoxGeometry(2, 0.3, 3.4), new THREE.MeshLambertMaterial({ color: td.color }));
      bedTop.position.y = 0.4;
      bedGroup.add(bedBase);
      bedGroup.add(bedTop);
      bedGroup.position.set(x, 1, z);
      bedGroup.lookAt(0, 1, 0);
      this.group.add(bedGroup);
      const bed = { pos: new THREE.Vector3(x, 1, z), team: td.name, mesh: bedGroup, alive: true };
      this.beds.push(bed);
      this.game.colliders.push(Physics.box(x, 1, z, 2, 1, 3.4));

      const dir = new THREE.Vector3(-x, 0, -z).normalize();
      for (let i = 1; i <= 4; i++) {
        const mx = x + dir.x * i * 7, mz = z + dir.z * i * 7;
        if (Math.hypot(mx, mz) < 10) break;
        this.addBlock(ctx, mx, -0.5, mz, 3, 1, 3, 0xdfe6e9);
      }

      if (td.name === this.myTeam) {
        this.allyBot = new Bot(ctx.scene, this.game.colliders, {
          x: x + 2, y: 1, z: z + 2, name: 'Союзник', behavior: 'none', team: td.name,
        });
        ctx.bots.push(this.allyBot);
      } else {
        const b = new Bot(ctx.scene, this.game.colliders, {
          x: x + 2, y: 1, z: z + 2, name: Avatar3D.randomBotName(), behavior: 'none', health: 80,
        });
        b.custom.team = td.name;
        b.bedRef = bed;
        this.enemyBots.push(b);
        ctx.bots.push(b);
      }
    });

    UI.setObjective(`Ты в команде ${this.myTeam}! Защити кровать, разрушь чужие. ЛКМ — атака. E у кровати — магазин.`);
    ctx.spawnPlayer(0, 1.5, -30);
    this.updateHUD();
  },

  addBlock(ctx, x, y, z, w, h, d, color) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    this.group.add(m);
    this.game.colliders.push(Physics.box(x, y, z, w, h, d));
    return m;
  },

  updateHUD() {
    const myBed = this.beds.find(b => b.team === this.myTeam);
    const enemyBeds = this.beds.filter(b => b.team !== this.myTeam && b.alive).length;
    UI.setObjective(`🛏️ Твоя кровать: ${myBed && myBed.alive ? 'жива' : '💥 разрушена'} · ⚔ вражеских: ${enemyBeds} · 🔩 железо: ${this.iron}`);
  },

  update(ctx, dt, t) {
    const player = ctx.player;

    if (player.pos.distanceTo(this.diamondPos) < 3.5) {
      this.gatherCd = (this.gatherCd || 0) - dt;
      if (this.gatherCd <= 0) {
        this.gatherCd = 1.5;
        this.iron += 4;
        Audio2.coin();
        this.updateHUD();
      }
      UI.setInteract('🔩 Собираешь железо...');
    } else if (player.pos.distanceTo(this.beds.find(b => b.team === this.myTeam).pos) < 4.5) {
      UI.setInteract('E — командный магазин 🛒');
      this.nearShop = true;
    } else {
      this.nearShop = false;
    }

    if (this.allyBot && !this.allyBot.dead) {
      const nearEnemy = this.enemyBots.find(b => !b.dead && b.pos.distanceTo(this.allyBot.pos) < 12);
      if (nearEnemy) {
        moveTowards(this.allyBot, nearEnemy.pos.x, nearEnemy.pos.z, 4, dt);
        if (nearEnemy.pos.distanceTo(this.allyBot.pos) < 1.8 && (!this.allyBot.attackCd || this.allyBot.attackCd <= 0)) {
          this.allyBot.attackCd = 1;
          nearEnemy.damage(15);
          Audio2.hit();
        }
      } else {
        const myBed = this.beds.find(bd => bd.team === this.myTeam);
        const threats = this.enemyBots.filter(b => !b.dead && b.pos.distanceTo(myBed.pos) < 16);
        if (threats.length) moveTowards(this.allyBot, threats[0].pos.x, threats[0].pos.z, 4.5, dt);
        else moveTowards(this.allyBot, myBed.pos.x + Math.sin(t) * 3, myBed.pos.z + Math.cos(t) * 3, 2.5, dt);
      }
      if (this.allyBot.attackCd > 0) this.allyBot.attackCd -= dt;
    }

    for (const eb of this.enemyBots) {
      if (eb.dead) continue;
      const targets = this.beds.filter(bd => bd.alive && bd.team !== eb.custom.team);
      if (!targets.length) continue;
      const target = targets.reduce((a, b) => eb.pos.distanceTo(a.pos) < eb.pos.distanceTo(b.pos) ? a : b);
      const dPlayer = eb.pos.distanceTo(player.pos);
      if (dPlayer < 5) {
        moveTowards(eb, player.pos.x, player.pos.z, 4, dt);
        if (dPlayer < 1.8 && (!eb.attackCd || eb.attackCd <= 0)) {
          eb.attackCd = 1.2;
          ctx.damagePlayer(this.trap ? 7 : 15);
        }
      } else {
        moveTowards(eb, target.pos.x, target.pos.z, this.trap && target.team === this.myTeam ? 1.2 : 3.2, dt);
        if (eb.pos.distanceTo(target.pos) < 2.5) {
          eb.breakCd = (eb.breakCd || 0) - dt;
          if (eb.breakCd <= 0) {
            eb.breakCd = 2;
            this.destroyBed(target, eb.name);
          }
        }
      }
      if (eb.attackCd > 0) eb.attackCd -= dt;
    }

    UI.setHealth(ctx.playerHP, ctx.playerMaxHP);
  },

  destroyBed(bed, byName) {
    if (!bed.alive) return;
    bed.alive = false;
    bed.mesh.visible = false;
    Audio2.lose();
    if (bed.team === this.myTeam) {
      UI.setCenter('💥 Твоя кровать разрушена!');
      setTimeout(() => UI.setCenter(''), 3000);
    } else {
      UI.toast(`🛏️ Кровать команды ${bed.team} разрушена!`);
      Achievements.unlock('bed_destroyer');
    }
    this.updateHUD();
    if (this.beds.filter(b => b.team !== this.myTeam && b.alive).length === 0) {
      Audio2.win();
      Save.recordGame('bedwars', true);
      Save.addCoins(200);
      Game.active.showResult('bedwars', '🏆 Победа! Все вражеские кровати разрушены!\n🪙 +200', true);
    }
  },

  attack(ctx) {
    const wpn = catItem('weapon', Save.data.equipped.weapon);
    const now = performance.now() / 1000;
    if (now - this.lastAttack < (wpn.rate || 0.5)) return;
    this.lastAttack = now;
    const player = ctx.player;
    const dir = new THREE.Vector3(-Math.sin(Game.controls.yaw + Math.PI), 0, -Math.cos(Game.controls.yaw + Math.PI)).normalize();
    Audio2.swing();

    for (const eb of this.enemyBots) {
      if (eb.dead) continue;
      if (eb.pos.distanceTo(player.pos) < wpn.range + 0.5) {
        const toB = eb.pos.clone().sub(player.pos).normalize();
        if (toB.dot(dir) > 0.4) {
          const killed = eb.damage(wpn.damage);
          Audio2.hit();
          if (killed) {
            UI.toast(`⚔ ${eb.name} повержен!`);
            this.iron += 20;
            this.updateHUD();
          }
          return;
        }
      }
    }
    for (const bed of this.beds) {
      if (!bed.alive || bed.team === this.myTeam) continue;
      if (player.pos.distanceTo(bed.pos) < 4.5) {
        this.destroyBed(bed, Save.data.nickname);
        return;
      }
    }
    UI.toast('Мимо! Подойди к врагу или чужой кровати.');
  },

  interact(ctx) {
    if (!this.nearShop) return;
    ctx.showShopModal('🛒 Командный магазин (железо)', [
      { id: 'bw_sword', name: '⚔ Каменный меч', price: 40, rarity: 'uncommon' },
      { id: 'bw_armor', name: '🛡 Броня (-50% урона)', price: 60, rarity: 'rare' },
      { id: 'bw_heal', name: '❤ Полное лечение', price: 20, rarity: 'common' },
      { id: 'bw_trap', name: '🪤 Ловушка на базу', price: 80, rarity: 'epic' },
    ].map(i => ({ ...i, category: 'special' })), (item) => {
      if (this.iron < item.price) { Audio2.hurt(); UI.toast('🔩 Не хватает железа! Собирай в центре.'); return; }
      this.iron -= item.price;
      switch (item.id) {
        case 'bw_sword':
          Save.data.owned['wpn_sword'] = true;
          Save.data.equipped.weapon = 'wpn_sword';
          Save.commit();
          UI.toast('⚔ Меч экипирован!', 'green');
          break;
        case 'bw_armor': this.armor = true; UI.toast('🛡 Броня надета!', 'green'); break;
        case 'bw_heal': ctx.playerHP = ctx.playerMaxHP; UI.toast('❤ Полное здоровье!', 'green'); break;
        case 'bw_trap': this.trap = true; UI.toast('🪤 Ловушка установлена!', 'green'); break;
      }
      Audio2.buy();
      this.updateHUD();
    });
  },

  dispose(ctx) {
    disposeGroup(ctx, this.group);
    this.group = null;
  },
};

const GAMES = {
  tower: TowerGame, egg: EggGame, zombie: ZombieGame, elevator: ElevatorGame,
  adopt: AdoptGame, murder: MurderGame, bedwars: BedwarsGame,
};
