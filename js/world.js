/* ================= VOXELIA — 3D-хаб ================= */
'use strict';

const Hub = {
  portals: [],
  npcs: [],
  petMesh: null,
  leaderboardTimer: null,

  build(scene, colliders) {
    this.portals = [];
    this.npcs = [];
    colliders.length = 0;

    /* Небо */
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0x87ceeb, 60, 220);

    /* Земля */
    const ground = new THREE.Mesh(
      new THREE.BoxGeometry(120, 2, 120),
      new THREE.MeshLambertMaterial({ color: 0x58b368 })
    );
    ground.position.y = -1;
    ground.receiveShadow = true;
    scene.add(ground);
    colliders.push(Physics.box(0, -1, 0, 120, 2, 120));

    /* Плита спавна */
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(12, 13, 0.4, 32),
      new THREE.MeshLambertMaterial({ color: 0xd8d8d8 })
    );
    plaza.position.y = 0.2;
    plaza.receiveShadow = true;
    scene.add(plaza);
    colliders.push(Physics.box(0, 0.2, 0, 23, 0.4, 23));

    /* Декоративные колонны */
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i;
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.7, 0.9, 6, 10),
        new THREE.MeshLambertMaterial({ color: 0xbdc3c7 })
      );
      col.position.set(Math.cos(a) * 10, 3.2, Math.sin(a) * 10);
      col.castShadow = true;
      scene.add(col);
      colliders.push(Physics.box(col.position.x, 3.2, col.position.z, 1.4, 6.4, 1.4));
    }

    /* Центральная статуя */
    const statueBase = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 3), new THREE.MeshLambertMaterial({ color: 0x95a5a6 }));
    statueBase.position.y = 0.6; statueBase.castShadow = true;
    scene.add(statueBase);
    const statue = Avatar3D.build(Avatar3D.randomConfig());
    statue.scale.set(1.6, 1.6, 1.6);
    statue.position.y = 1;
    statue.rotation.y = Math.PI / 4;
    scene.add(statue);
    colliders.push(Physics.box(0, 0.6, 0, 3, 1.2, 3));

    /* Порталы игр */
    const R = 26;
    GAMES_LIST.forEach((g, i) => {
      const a = (Math.PI * 2 / GAMES_LIST.length) * i - Math.PI / 2;
      const x = Math.cos(a) * R, z = Math.sin(a) * R;
      const portal = this.makePortal(g, x, z, scene, colliders);
      this.portals.push(portal);
    });

    /* Зона отдыха */
    this.buildRestZone(scene, colliders);

    /* Табло-лидеры */
    this.buildLeaderboard(scene, colliders);
    this.buildInfoBoards(scene, colliders);

    /* Деревья и камни по краям */
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 44 + Math.random() * 12;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.random() < 0.6) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 2.4, 8), new THREE.MeshLambertMaterial({ color: 0x7a5230 }));
        trunk.position.set(x, 1.2, z);
        trunk.castShadow = true;
        scene.add(trunk);
        const crown = new THREE.Mesh(new THREE.SphereGeometry(1.7 + Math.random(), 8, 8), new THREE.MeshLambertMaterial({ color: 0x2e8b57 }));
        crown.position.set(x, 3.4, z);
        crown.castShadow = true;
        scene.add(crown);
        colliders.push(Physics.box(x, 1.2, z, 0.9, 2.4, 0.9));
      } else {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + Math.random() * 0.8), new THREE.MeshLambertMaterial({ color: 0x95a5a6 }));
        rock.position.set(x, 0.7, z);
        rock.rotation.set(Math.random(), Math.random(), Math.random());
        rock.castShadow = true;
        scene.add(rock);
      }
    }

    /* NPC-боты */
    this.spawnNPCs(scene, colliders);
  },

  makePortal(game, x, z, scene, colliders) {
    const group = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.28, 10, 32),
      new THREE.MeshLambertMaterial({ color: game.color, emissive: game.color, emissiveIntensity: 0.4 })
    );
    ring.position.y = 2.6;
    group.add(ring);
    const inner = new THREE.Mesh(
      new THREE.CircleGeometry(2.0, 24),
      new THREE.MeshBasicMaterial({ color: game.color, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    inner.position.y = 2.6;
    group.add(inner);
    /* Табличка с названием */
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(15,20,35,0.85)';
    g.beginPath();
    if (g.roundRect) g.roundRect(4, 4, 504, 120, 24); else g.rect(4, 4, 504, 120);
    g.fill();
    g.font = 'bold 44px Arial';
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.fillText(game.icon + ' ' + game.name, 256, 78);
    const tex = new THREE.CanvasTexture(c);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.25), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    sign.position.y = 5.4;
    group.add(sign);
    /* Постамент */
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.3, 20), new THREE.MeshLambertMaterial({ color: 0x636e72 }));
    pad.position.y = 0.15;
    group.add(pad);

    group.position.set(x, 0, z);
    group.lookAt(0, 0, 0);
    scene.add(group);
    colliders.push(Physics.box(x, 0.15, z, 4.5, 0.3, 4.5));

    return { game, group, ring, x, z, enterRadius: 2.6 };
  },

  buildRestZone(scene, colliders) {
    const zx = -30, zz = -30;
    /* Платформа */
    const deck = new THREE.Mesh(new THREE.BoxGeometry(16, 0.4, 16), new THREE.MeshLambertMaterial({ color: 0x8d6e63 }));
    deck.position.set(zx, 0.2, zz);
    deck.receiveShadow = true;
    scene.add(deck);
    colliders.push(Physics.box(zx, 0.2, zz, 16, 0.4, 16));
    /* Костёр */
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 8), new THREE.MeshLambertMaterial({ color: 0xff6b35, emissive: 0xff4500, emissiveIntensity: 0.8 }));
    fire.position.set(zx, 1.1, zz);
    scene.add(fire);
    const light = new THREE.PointLight(0xff7733, 1.2, 18);
    light.position.set(zx, 2.2, zz);
    scene.add(light);
    this.campfire = { mesh: fire, light };
    /* Скамейки */
    [[-3.5, 0], [3.5, 0], [0, -3.5], [0, 3.5]].forEach(([ox, oz], i) => {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.9), new THREE.MeshLambertMaterial({ color: 0xa1887f }));
      bench.position.set(zx + ox, 0.65, zz + oz);
      bench.lookAt(zx, 0.65, zz);
      scene.add(bench);
      colliders.push(Physics.box(zx + ox, 0.5, zz + oz, 2.4, 0.5, 0.9));
    });
    /* Зонт */
    const umbrella = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.4, 10), new THREE.MeshLambertMaterial({ color: 0xe17055 }));
    umbrella.position.set(zx + 5, 3.2, zz + 5);
    scene.add(umbrella);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3, 6), new THREE.MeshLambertMaterial({ color: 0x6d4c41 }));
    pole.position.set(zx + 5, 1.7, zz + 5);
    scene.add(pole);
    colliders.push(Physics.box(zx + 5, 1.7, zz + 5, 0.2, 3.4, 0.2));
  },

  buildLeaderboard(scene, colliders) {
    const lx = 30, lz = -8;
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6, 10), new THREE.MeshLambertMaterial({ color: 0x2c3e50 }));
    board.position.set(lx, 3, lz);
    board.castShadow = true;
    scene.add(board);
    colliders.push(Physics.box(lx, 3, lz, 0.5, 6, 10));
    this.leaderboardMesh = this.makeTextBoard('🏆 ТАБЛИЦА ЛИДЕРОВ', this.leaderboardText(), 9.2, 3.4);
    this.leaderboardMesh.position.set(lx + 0.2, 3, lz);
    this.leaderboardMesh.rotation.y = Math.PI / 2;
    scene.add(this.leaderboardMesh);
  },

  leaderboardText() {
    const d = Save.data;
    const lines = [
      ['🥇 ' + d.nickname, d.coins + ' 🪙'],
      ['🥈 Кубик', Math.max(0, d.coins - 120) + ' 🪙'],
      ['🥉 Пиксель', Math.max(0, Math.floor(d.coins * 0.7)) + ' 🪙'],
      ['4. Блум', Math.max(0, Math.floor(d.coins * 0.5)) + ' 🪙'],
      ['5. Спарк', Math.max(0, Math.floor(d.coins * 0.3)) + ' 🪙'],
    ];
    return lines;
  },

  makeTextBoard(title, rows, w, h) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = Math.max(128, rows.length * 90 + 120);
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(20,26,44,0.95)';
    g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = '#7c5cff'; g.lineWidth = 8;
    g.strokeRect(4, 4, c.width - 8, c.height - 8);
    g.font = 'bold 52px Arial';
    g.fillStyle = '#9d8bff';
    g.textAlign = 'center';
    g.fillText(title, 256, 70);
    g.font = '36px Arial';
    rows.forEach((row, i) => {
      g.fillStyle = i === 0 ? '#f1c40f' : '#eef1f8';
      g.textAlign = 'left';
      g.fillText(row[0], 40, 150 + i * 84);
      g.textAlign = 'right';
      g.fillText(String(row[1]), 472, 150 + i * 84);
    });
    const tex = new THREE.CanvasTexture(c);
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h * c.height / 512 * (512 / c.height) * (c.height / 512) + h), new THREE.MeshBasicMaterial({ map: tex }));
  },

  buildInfoBoards(scene, colliders) {
    const info = [
      ['🎮 КАК ИГРАТЬ', ['WASD — движение', 'Пробел — прыжок', 'Ctrl — бег', 'Shift — Shift Lock', 'Мышь — камера', 'Колесо — зум', 'Tab — инвентарь', 'E — взаимодействие']],
      ['💡 СОВЕТ', ['Заходи в светящиеся', 'порталы, чтобы играть', 'в мини-игры!', 'Зарабатывай монеты', 'и покупай вещи!', '', 'Приятной игры!']],
    ];
    info.forEach(([title, lines], i) => {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 640;
      const g = c.getContext('2d');
      g.fillStyle = 'rgba(20,26,44,0.94)';
      g.fillRect(0, 0, 512, 640);
      g.strokeStyle = '#2ecc71'; g.lineWidth = 8;
      g.strokeRect(4, 4, 504, 632);
      g.font = 'bold 44px Arial';
      g.fillStyle = '#2ecc71';
      g.textAlign = 'center';
      g.fillText(title, 256, 76);
      g.font = '34px Arial';
      g.fillStyle = '#eef1f8';
      g.textAlign = 'left';
      lines.forEach((l, j) => g.fillText(l, 44, 150 + j * 62));
      const tex = new THREE.CanvasTexture(c);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(5, 6.25), new THREE.MeshBasicMaterial({ map: tex }));
      mesh.position.set(i === 0 ? 12 : -12, 4.2, 0);
      mesh.rotation.y = i === 0 ? -Math.PI / 2 : Math.PI / 2;
      scene.add(mesh);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 8, 0.4), new THREE.MeshLambertMaterial({ color: 0x4a4a4a }));
      post.position.set(mesh.position.x, 3, 0);
      scene.add(post);
      colliders.push(Physics.box(mesh.position.x, 3, 0, 0.6, 8, 0.6));
    });
  },

  spawnNPCs(scene, colliders) {
    const used = new Set([Save.data.nickname]);
    const friends = Save.data.friends;
    const npcCount = 7;
    for (let i = 0; i < npcCount; i++) {
      const useFriend = i < friends.length;
      const a = Math.random() * Math.PI * 2;
      const r = 6 + Math.random() * 16;
      const npc = new Bot(scene, colliders, {
        x: Math.cos(a) * r, y: 0.4, z: Math.sin(a) * r,
        name: useFriend ? friends[i] : Avatar3D.randomBotName(used),
        usedNames: used,
        behavior: 'wander',
        speed: 2.2 + Math.random() * 1.5,
        onGreet: () => {
          const phrases = ['Привет! Как дела?', 'Круто выглядишь!', 'Идём в Tower of Hell?', 'Я только что выиграл в BedWars!',
            'Слышал, в лифте сегодня лавовая катастрофа!', 'Торгуй со мной яйцами!', 'Го вместе в зомби-осаду!'];
          return phrases[Math.floor(Math.random() * phrases.length)];
        },
      });
      this.npcs.push(npc);
    }
  },

  /* питомец игрока */
  updatePet(scene, colliders, playerPos, t, dt) {
    const petId = Save.data.equipped.pet;
    if (!petId || petId === 'pet_none') {
      if (this.petMesh) { scene.remove(this.petMesh); this.petMesh = null; }
      return;
    }
    const petDef = catItem('pet', petId);
    if (!this.petMesh || this.petMesh.userData.petId !== petId) {
      if (this.petMesh) scene.remove(this.petMesh);
      const g = new THREE.Group();
      const mat = new THREE.MeshLambertMaterial({ color: petDef.color });
      const dark = new THREE.MeshLambertMaterial({ color: 0x2d3436 });
      /* кубический питомец в стиле Roblox */
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.7), mat);
      body.position.y = 0.3;
      body.castShadow = true;
      g.add(body);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.38), mat);
      head.position.set(0, 0.55, 0.4);
      head.castShadow = true;
      g.add(head);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.1), dark);
      snout.position.set(0, 0.48, 0.61);
      g.add(snout);
      [-1, 1].forEach(s => {
        const ear = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.08), mat);
        ear.position.set(s * 0.14, 0.8, 0.34);
        g.add(ear);
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.02), dark);
        eye.position.set(s * 0.1, 0.6, 0.6);
        g.add(eye);
        [-1, 1].forEach(z => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.12), mat);
          leg.position.set(s * 0.16, 0.11, z * 0.22);
          leg.castShadow = true;
          g.add(leg);
        });
      });
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.3), mat);
      tail.position.set(0, 0.4, -0.45);
      tail.rotation.x = 0.5;
      g.add(tail);
      g.userData.tail = tail;
      g.userData.head = head;
      g.userData.petId = petId;
      this.petMesh = g;
      scene.add(g);
    }
    /* следует за игроком */
    const p = this.petMesh.position;
    const tx = playerPos.x - Math.sin(t * 0.8) * 1.2;
    const tz = playerPos.z - Math.cos(t * 0.8) * 1.2 - 0.8;
    p.x += (tx - p.x) * Math.min(1, dt * (petDef.speed || 5));
    p.z += (tz - p.z) * Math.min(1, dt * (petDef.speed || 5));
    const gy = Physics.groundAt(p.x, p.z, colliders, playerPos.y + 3);
    p.y = (gy !== null ? gy : playerPos.y) + 0.35 + Math.abs(Math.sin(t * 6)) * 0.12;
    if (this.petMesh.userData.tail) {
      this.petMesh.userData.tail.rotation.x = 0.5 + Math.sin(t * 8) * 0.4;
    }
    this.petMesh.lookAt(playerPos.x, p.y, playerPos.z);
  },

  update(scene, colliders, playerEnt, t, dt, onPortalEnter) {
    /* вращение порталов */
    this.portals.forEach(p => {
      p.ring.rotation.z += dt * 0.8;
      const d = Math.hypot(playerEnt.pos.x - p.x, playerEnt.pos.z - p.z);
      p.near = d < p.enterRadius;
    });
    /* костёр */
    if (this.campfire) {
      this.campfire.mesh.scale.y = 1 + Math.sin(t * 7) * 0.15;
      this.campfire.light.intensity = 1 + Math.sin(t * 9) * 0.25;
    }
    /* обновление табло лидеров раз в 5 сек */
    if (!this.lbTimer || t - this.lbTimer > 5) {
      this.lbTimer = t;
      if (this.leaderboardMesh) {
        scene.remove(this.leaderboardMesh);
        this.leaderboardMesh = this.makeTextBoard('🏆 ТАБЛИЦА ЛИДЕРОВ', this.leaderboardText(), 9.2, 3.4);
        this.leaderboardMesh.position.set(30.2, 3, -8);
        this.leaderboardMesh.rotation.y = Math.PI / 2;
        scene.add(this.leaderboardMesh);
      }
    }
  },

  checkPortals(playerEnt) {
    for (const p of this.portals) {
      if (p.near) return p.game;
    }
    return null;
  },

  clear(scene) {
    this.npcs.forEach(n => n.dispose());
    this.npcs = [];
    if (this.petMesh) { scene.remove(this.petMesh); this.petMesh = null; }
  },
};
