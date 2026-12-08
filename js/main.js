/* ================= VOXELIA — точка входа и игровой цикл ================= */
'use strict';

/* ---------------- Аутентификация ---------------- */
const Auth = {
  chooseGuest() {
    Audio2.init();
    Audio2.resume();
    Audio2.click();
    Save.startGuest();
    this.afterAuth();
  },

  chooseRegister() {
    const input = document.getElementById('input-nickname');
    const err = document.getElementById('auth-error');
    const nickname = input.value.trim();
    if (nickname.length < 2) {
      err.textContent = 'Никнейм должен быть не короче 2 символов';
      return;
    }
    Audio2.init();
    Audio2.resume();
    const existing = Save.loadProfiles();
    if (existing[nickname]) {
      Save.login(nickname);
      UI.toast(`👋 С возвращением, ${nickname}!`);
    } else {
      Save.createProfile(nickname);
      Achievements.unlock('first_join');
      UI.toast(`✨ Профиль ${nickname} создан!`);
    }
    Audio2.click();
    this.afterAuth();
  },

  afterAuth() {
    document.getElementById('screen-auth').classList.remove('active');
    UI.showScreen('screen-menu');
    UI.refreshCoins();
    UI.showPanel('home');
    Audio2.startMusic('menu');
  },

  showAuthScreen() {
    const sel = document.getElementById('existing-profiles');
    sel.innerHTML = '';
    const profiles = Object.keys(Save.loadProfiles());
    if (profiles.length) {
      profiles.forEach(name => {
        const chip = document.createElement('button');
        chip.className = 'profile-chip';
        chip.textContent = '👤 ' + name;
        chip.addEventListener('click', () => {
          Save.login(name);
          Audio2.init();
          Audio2.click();
          this.afterAuth();
        });
        sel.appendChild(chip);
      });
    }
    UI.showScreen('screen-auth');
  },
};

/* ---------------- Игровой движок ---------------- */
const Game = {
  canvas: null,
  renderer: null,
  camera: null,
  controls: null,
  scene: null,
  colliders: [],
  player: null,
  playerGroup: null,
  playerHP: 100,
  playerMaxHP: 100,
  active: null,        // контекст текущей игры
  activeGameId: null,
  activeHotbar: 0,
  mode: null,          // 'hub' | 'game'
  paused: false,
  ended: false,
  clock: null,
  bots: [],
  running: false,

  init() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 400);
    this.controls = new Controls(this.canvas, this.camera);
    this.controls.onKeyDown = (e) => this.onKeyDown(e);
    this.controls.onAttack = () => this.onAttack();
    this.controls.onLockChange = (locked) => {
      document.getElementById('click-to-play').style.display =
        (locked || this.paused || this.ended || document.getElementById('game-modal') && !document.getElementById('game-modal').classList.contains('hidden')) ? 'none' : 'block';
    };
    this.clock = new THREE.Clock();

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    this.applyQuality();
    this.loop();
  },

  applyQuality() {
    if (!this.renderer) return;
    const q = Save.data ? Save.data.settings.quality : 'high';
    if (q === 'low') {
      this.renderer.setPixelRatio(0.75);
      this.renderer.shadowMap.enabled = false;
    } else if (q === 'medium') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = true;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
    }
    if (this.scene) {
      this.scene.traverse(o => {
        if (o.isMesh && o.material) {
          (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; });
        }
      });
    }
  },

  /* ---------- вход в игру / хаб ---------- */
  enter(gameId) {
    Audio2.init();
    Audio2.resume();
    this.cleanup();
    this.activeGameId = gameId;
    this.mode = gameId === 'hub' ? 'hub' : 'game';
    this.paused = false;
    this.ended = false;
    this.activeHotbar = 0;

    this.scene = new THREE.Scene();
    this.colliders = [];
    this.bots = [];

    /* Свет */
    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    this.scene.add(ambient);
    const sun = new THREE.DirectionalLight(0xffffff, 0.9);
    sun.position.set(30, 60, 20);
    sun.castShadow = Save.data.settings.quality !== 'low';
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -60;
    sun.shadow.camera.right = 60;
    sun.shadow.camera.top = 60;
    sun.shadow.camera.bottom = -60;
    this.scene.add(sun);

    /* Игрок */
    this.playerGroup = Avatar3D.build(Save.data.avatar);
    this.scene.add(this.playerGroup);
    this.player = {
      pos: new THREE.Vector3(0, 2, 0),
      vel: new THREE.Vector3(),
      halfW: 0.4,
      height: this.playerGroup.userData.height || 2,
      grounded: false,
      colliders: this.colliders,
      dead: false,
    };
    this.playerMaxHP = 100;
    this.playerHP = 100;
    this.speedMul = 1;
    this.airJumps = 0;

    const gameDef = GAMES_LIST.find(g => g.id === gameId);
    const ctx = {
      gameId,
      scene: this.scene,
      colliders: this.colliders,
      player: this.player,
      get playerHP() { return Game.playerHP; },
      set playerHP(v) { Game.playerHP = v; },
      get playerMaxHP() { return Game.playerMaxHP; },
      set playerMaxHP(v) { Game.playerMaxHP = v; },
      bots: this.bots,
      spawnPlayer: (x, y, z) => this.spawnPlayer(x, y, z),
      damagePlayer: (n) => this.damagePlayer(n),
      showResult: (gid, text, won) => this.showResult(text, won),
      showResultDialog: (title, text) => this.showDialog(title, text, [{ label: 'Ок', primary: true }]),
      showShopModal: (title, items, onBuy) => this.showShopModal(title, items, onBuy),
      showConfirm: (title, text, onYes, onNo) => this.showDialog(title, text, [
        { label: '✅ Согласиться', primary: true, cb: onYes },
        { label: '❌ Отказаться', cb: onNo },
      ]),
    };
    this.active = ctx;

    UI.showScreen('screen-game');
    UI.showHUD(true);
    document.getElementById('game-pause').classList.add('hidden');
    document.getElementById('game-modal').classList.add('hidden');
    document.getElementById('game-inventory-panel').classList.remove('open');

    if (this.mode === 'hub') {
      Hub.build(this.scene, this.colliders);
      UI.setHUDTitle('🌐 VOXELIA — Хаб');
      UI.setObjective('Гуляй, общайся с ботами и заходи в порталы (E), чтобы играть в мини-игры!');
      UI.setTimer('');
      UI.setHealth(null);
      Audio2.startMusic('hub');
    } else {
      const gameObj = GAMES[gameId];
      gameObj.game = ctx;
      ctx.game = gameObj;
      gameObj.build(ctx);
      UI.setHUDTitle(gameDef ? gameDef.icon + ' ' + gameDef.name : gameId);
      Audio2.startMusic(gameId === 'tower' || gameId === 'zombie' || gameId === 'bedwars' ? 'action' : 'hub');
      if (!['zombie', 'murder', 'bedwars', 'elevator'].includes(gameId)) UI.setHealth(null);
    }

    UI.refreshCoins();
    UI.renderHotbar();
    this.controls.applySettings(Save.data.settings);
    Save.commit();

    /* курсор-захват */
    setTimeout(() => { if (!this.paused && !this.ended) this.controls.requestLock(); }, 150);
  },

  cleanup() {
    if (this.active) {
      const gameObj = GAMES[this.activeGameId];
      if (gameObj && this.mode === 'game' && gameObj.dispose) {
        try { gameObj.dispose(this.active); } catch (e) { console.warn(e); }
      }
      if (this.mode === 'hub') Hub.clear(this.scene);
    }
    if (this.scene) {
      this.scene.traverse(o => {
        if (o.geometry) o.geometry.dispose();
      });
    }
    this.scene = null;
    this.active = null;
    this.player = null;
    this.playerGroup = null;
    Hub.petMesh = null;
  },

  spawnPlayer(x, y, z) {
    if (!this.player) return;
    this.player.pos.set(x, y, z);
    this.player.vel.set(0, 0, 0);
    this.player.dead = false;
  },

  damagePlayer(n) {
    if (!this.active || this.ended) return;
    if (this.activeGameId === 'bedwars' && GAMES.bedwars.armor) n *= 0.5;
    this.playerHP -= n;
    if (n > 3) Audio2.hurt();
    UI.setHealth(this.playerHP, this.playerMaxHP);
    if (this.playerHP <= 0 && !this.player.dead) {
      this.player.dead = true;
      if (this.activeGameId === 'zombie') {
        /* респавн через 2 секунды, штраф ядру */
        UI.setCenter('💀 Ты погиб! Возрождение...');
        setTimeout(() => {
          if (!this.active || this.ended) return;
          GAMES.zombie.coreHP = Math.max(1, GAMES.zombie.coreHP - 5);
          this.playerHP = this.playerMaxHP;
          this.player.dead = false;
          this.spawnPlayer(0, 1.5, 8);
          UI.setCenter('');
        }, 2000);
      }
    }
  },

  /* ---------- ввод ---------- */
  onKeyDown(e) {
    if (!this.active || this.mode !== 'game' && this.mode !== 'hub') return;
    if (e.code === 'Escape') { this.togglePause(); return; }
    if (this.paused || this.ended) return;
    if (e.code === 'Tab') { this.toggleGameInventory(); return; }
    if (e.code === 'KeyE') this.onInteract();
    if (e.code === 'KeyF' && this.activeGameId === 'zombie') this.onInteract();
    if (/^Digit[1-9]$/.test(e.code)) {
      const idx = parseInt(e.code.slice(5)) - 1;
      this.selectHotbar(idx);
    }
  },

  onInteract() {
    if (!this.active) return;
    if (this.mode === 'hub') {
      const portalGame = Hub.checkPortals(this.player);
      if (portalGame) {
        Audio2.portal();
        this.enter(portalGame.id);
      }
      return;
    }
    const gameObj = GAMES[this.activeGameId];
    if (gameObj && gameObj.interact) gameObj.interact(this.active);
  },

  onAttack() {
    if (!this.active || this.paused || this.ended) return;
    if (this.mode !== 'game') return;
    const gameObj = GAMES[this.activeGameId];
    if (gameObj && gameObj.attack) gameObj.attack(this.active);
  },

  selectHotbar(i) {
    this.activeHotbar = i;
    const hotbar = Save.data.hotbar;
    if (i === 0) {
      /* слот 1 = оружие в руках */
    } else {
      const id = hotbar[i];
      if (id) {
        const item = findItem(id);
        if (item && item.category === 'weapon') {
          Save.data.equipped.weapon = id;
          Save.commit();
          UI.toast(`⚔ ${item.name} экипирован!`, 'green');
        } else if (item && item.category === 'pet') {
          Save.data.equipped.pet = id;
          Save.commit();
          UI.toast(`🐾 ${item.name} экипирован!`, 'green');
        }
      }
    }
    UI.renderHotbar();
    Audio2.click();
  },

  togglePause() {
    if (!this.active) return;
    this.paused = !this.paused;
    document.getElementById('game-pause').classList.toggle('hidden', !this.paused);
    if (this.paused) {
      this.controls.releaseLock();
    } else {
      this.controls.requestLock();
    }
    Audio2.click();
  },

  restart() {
    const gid = this.activeGameId;
    this.paused = false;
    document.getElementById('game-pause').classList.add('hidden');
    this.enter(gid || 'hub');
  },

  exitToMenu() {
    this.cleanup();
    this.activeGameId = null;
    this.mode = null;
    this.paused = false;
    this.ended = false;
    this.controls.releaseLock();
    UI.showScreen('screen-menu');
    UI.showHUD(false);
    Audio2.startMusic('menu');
    UI.refreshCoins();
    UI.showPanel('home');
    Save.commit();
  },

  toggleGameInventory() {
    const panel = document.getElementById('game-inventory-panel');
    const open = !panel.classList.contains('open');
    panel.classList.toggle('open', open);
    if (open) this.renderGameInventory();
  },

  renderGameInventory() {
    const panel = document.getElementById('game-inventory-panel');
    const equipped = Save.data.equipped;
    const hotbar = Save.data.hotbar;
    let html = '<h3>🎒 Инвентарь <span style="float:right;color:var(--muted);font-size:12px">Tab — закрыть</span></h3>';
    html += '<div style="font-size:12px;color:var(--muted);margin-bottom:8px">Оружие: <b>' + (findItem(equipped.weapon) || {}).name + '</b> · Питомец: <b>' + (findItem(equipped.pet) || {}).name + '</b></div>';
    html += '<div class="gip-grid">';
    const weaponIds = CATALOG.weapon.filter(w => Save.data.owned[w.id]).map(w => w.id);
    const petIds = Save.data.pets.map(p => p.species);
    const all = [...new Set([...weaponIds, ...petIds, ...hotbar.filter(Boolean)])];
    all.forEach(id => {
      const item = findItem(id);
      if (!item) return;
      const isWpn = item.category === 'weapon';
      const equippedNow = (isWpn && equipped.weapon === id) || (!isWpn && equipped.pet === id);
      html += `<div class="gip-item ${equippedNow ? 'equipped' : ''}" data-id="${id}">
        <div class="gi-icon">${isWpn ? '⚔' : '🐾'}</div>
        <div>${item.name}</div>
        <div style="font-size:10px;color:var(--muted)">${equippedNow ? '✓ активно' : 'кликни'}</div>
      </div>`;
    });
    html += '</div>';
    panel.innerHTML = html;
    panel.querySelectorAll('.gip-item').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.dataset.id;
        const item = findItem(id);
        if (item.category === 'weapon') { Save.data.equipped.weapon = id; Save.commit(); }
        else if (item.category === 'pet') { Save.data.equipped.pet = id; Save.commit(); }
        Audio2.click();
        this.renderGameInventory();
        UI.renderHotbar();
      });
    });
  },

  /* ---------- модальные окна ---------- */
  showModal(html) {
    const modal = document.getElementById('game-modal');
    modal.innerHTML = `<div class="overlay-card">${html}</div>`;
    modal.classList.remove('hidden');
    this.controls.releaseLock();
  },

  closeModal() {
    document.getElementById('game-modal').classList.add('hidden');
    document.getElementById('game-modal').innerHTML = '';
    if (!this.paused && !this.ended) this.controls.requestLock();
  },

  showDialog(title, text, buttons) {
    let html = `<h2>${title}</h2><div style="white-space:pre-line;color:var(--muted);margin-bottom:14px">${text}</div>`;
    buttons.forEach((b, i) => {
      html += `<button class="btn ${b.primary ? 'btn-primary' : 'btn-secondary'} btn-big" data-idx="${i}">${b.label}</button>`;
    });
    this.showModal(html);
    const modal = document.getElementById('game-modal');
    modal.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = buttons[parseInt(btn.dataset.idx)];
        Audio2.click();
        this.closeModal();
        if (b.cb) b.cb();
      });
    });
  },

  showResult(text, won) {
    this.ended = true;
    Audio2.stopMusic();
    if (won) Audio2.win(); else Audio2.lose();
    let html = `<div class="result-emoji">${won ? '🏆' : '💀'}</div><h2>${won ? 'Победа!' : 'Поражение'}</h2>
      <div style="white-space:pre-line;color:var(--muted);margin-bottom:14px">${text}</div>
      <button id="result-again" class="btn btn-primary btn-big">🔄 Играть снова</button>
      <button id="result-exit" class="btn btn-secondary btn-big">🚪 В меню</button>`;
    this.showModal(html);
    document.getElementById('result-again').addEventListener('click', () => {
      this.closeModal();
      this.restart();
    });
    document.getElementById('result-exit').addEventListener('click', () => {
      this.closeModal();
      this.exitToMenu();
    });
  },

  showShopModal(title, items, onBuy) {
    let html = `<h2>${title}</h2><div style="color:var(--gold);font-weight:700;margin-bottom:10px">🪙 ${Save.data.coins}</div><div class="gip-grid">`;
    items.forEach(item => {
      html += `<div class="gip-item" data-id="${item.id}">
        <div class="gi-icon">${{ weapon: '⚔', pet: '🐾', egg: '🥚' }[item.category] || '🛒'}</div>
        <div>${item.name}</div>
        <div style="font-size:11px;color:var(--gold)">🪙 ${item.price}</div>
      </div>`;
    });
    html += `</div><button id="shop-close" class="btn btn-secondary btn-big" style="margin-top:12px">Закрыть</button>`;
    this.showModal(html);
    const modal = document.getElementById('game-modal');
    modal.querySelectorAll('.gip-item').forEach(el => {
      el.addEventListener('click', () => {
        const item = items.find(i => i.id === el.dataset.id);
        if (item) {
          onBuy(item);
          const coins = modal.querySelector('div[style*="gold"]');
          if (coins) coins.textContent = '🪙 ' + Save.data.coins;
        }
      });
    });
    document.getElementById('shop-close').addEventListener('click', () => this.closeModal());
  },

  /* ---------- главный цикл ---------- */
  loop() {
    requestAnimationFrame(() => this.loop());
    if (!this.scene || !this.player) return;
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;

    if (!this.paused && !this.ended) {
      this.update(dt, t);
    }
    this.renderer.render(this.scene, this.camera);
  },

  update(dt, t) {
    const player = this.player;
    const s = Save.data.settings;

    /* Движение игрока */
    const moveVec = this.controls.getMoveVec();
    const running = this.controls.isRunning();
    const speed = (running ? Physics.RUN : Physics.WALK) * (this.speedMul || 1);
    const targetVX = moveVec ? moveVec.x * speed : 0;
    const targetVZ = moveVec ? moveVec.z * speed : 0;
    const smooth = player.grounded ? 12 : 4;
    player.vel.x += (targetVX - player.vel.x) * Math.min(1, dt * smooth);
    player.vel.z += (targetVZ - player.vel.z) * Math.min(1, dt * smooth);

    /* способности аксессуаров спины: крылья — двойной прыжок, джетпак — супер-прыжок */
    const backId = Save.data.avatar.back;
    const jumpEdge = this.controls.jumpEdge;
    this.controls.jumpEdge = false;
    if (jumpEdge && player.grounded) {
      player.vel.y = Physics.JUMP_V * (backId === 'back_jetpack' ? 1.45 : 1);
      this.airJumps = (backId === 'back_wings' || backId === 'back_dragon') ? 1 : 0;
      Audio2.jump();
    } else if (jumpEdge && !player.grounded && this.airJumps > 0) {
      this.airJumps--;
      player.vel.y = Physics.JUMP_V * 0.92;
      Audio2.jump();
    }

    /* НЕ даём умереть от падения в хабе */
    const killY = this.mode === 'game' && this.activeGameId === 'tower' ? -30 : (this.mode === 'game' ? -40 : undefined);
    Physics.step(player, dt, { killY });
    if (player.dead && this.mode === 'hub') {
      player.dead = false;
      this.spawnPlayer(0, 2, 0);
    }

    /* Камера */
    this.controls.update(dt, player.pos, this.playerGroup);

    /* Анимация аватара */
    const moving = Math.hypot(player.vel.x, player.vel.z) > 0.5;
    this.playerGroup.position.copy(player.pos);
    Avatar3D.animate(this.playerGroup, t, { moving, running, grounded: player.grounded, vy: player.vel.y }, dt);

    if (this.mode === 'hub') {
      /* Боты-жители */
      Hub.npcs.forEach(n => n.update(dt, player.pos, t));
      Hub.update(this.scene, this.colliders, player, t, dt);
      Hub.updatePet(this.scene, this.colliders, player.pos, t, dt);

      /* Подсказка порталов */
      const portalGame = Hub.checkPortals(player);
      UI.setInteract(portalGame ? `E — войти в «${portalGame.name}» ${portalGame.icon}` : '');
    } else {
      /* Боты игры */
      this.bots.forEach(b => b.update(dt, player.pos, t));
      const gameObj = GAMES[this.activeGameId];
      if (gameObj) gameObj.update(this.active, dt, t);
    }
  },
};

/* ---------------- Запуск ---------------- */
window.addEventListener('DOMContentLoaded', () => {
  UI.init();
  Auth.showAuthScreen();
  Game.init();
  Achievements.unlock('first_join');
});
