/* ================= VOXELIA — интерфейс (меню, магазин, инвентарь, друзья, настройки) ================= */
'use strict';

const UI = {
  activePanel: 'home',
  activeShopTab: 'shirt',
  activeInvTab: 'weapon',
  selectedInvItem: null,
  avatarRenderer: null,

  /* ---------- инициализация ---------- */
  init() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        Audio2.click();
        this.showPanel(btn.dataset.panel);
      });
    });
    document.getElementById('btn-play').addEventListener('click', () => {
      Audio2.click();
      Game.enter('hub');
    });
    document.getElementById('btn-guest').addEventListener('click', () => Auth.chooseGuest());
    document.getElementById('btn-register').addEventListener('click', () => Auth.chooseRegister());
    document.getElementById('input-nickname').addEventListener('keydown', e => {
      if (e.key === 'Enter') Auth.chooseRegister();
    });

    document.getElementById('btn-avatar-random').addEventListener('click', () => {
      Audio2.click();
      this.randomizeAvatar();
    });
    document.getElementById('btn-avatar-save').addEventListener('click', () => {
      Audio2.buy();
      this.commitAvatar();
      this.toast('🧍 Аватар сохранён!', 'green');
      Achievements.unlock('avatar_saved');
    });

    document.getElementById('btn-add-friend').addEventListener('click', () => this.addFriend());
    document.getElementById('btn-hud-menu').addEventListener('click', () => Game.togglePause());
    document.getElementById('btn-hud-inventory').addEventListener('click', () => Game.toggleGameInventory());
    document.getElementById('btn-resume').addEventListener('click', () => Game.togglePause());
    document.getElementById('btn-restart-game').addEventListener('click', () => Game.restart());
    document.getElementById('btn-exit-game').addEventListener('click', () => Game.exitToMenu());

    this.buildSettings();
  },

  showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
  },

  showPanel(name) {
    this.activePanel = name;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.panel === name));
    document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + name));
    if (name === 'home') this.renderHome();
    if (name === 'avatar') this.renderAvatarEditor();
    if (name === 'shop') this.renderShop();
    if (name === 'inventory') this.renderInventory();
    if (name === 'friends') this.renderFriends();
    if (name === 'profile') this.renderProfile();
    if (name === 'settings') this.buildSettings();
  },

  refreshCoins() {
    const c = Save.data ? Save.data.coins : 0;
    const txt = '🪙 ' + c;
    document.getElementById('menu-coins').textContent = txt;
    document.getElementById('hud-coins').textContent = txt;
    const sc = document.getElementById('shop-coins');
    if (sc) sc.textContent = txt;
  },

  /* ---------- главная ---------- */
  renderHome() {
    document.getElementById('welcome-text').textContent =
      `Привет, ${Save.data.nickname}! ${Save.isGuest() ? '(гостевой режим)' : ''}`;
    const popular = GAMES_LIST.filter(g => g.popular);
    const recommended = [...GAMES_LIST].sort((a, b) => b.plays - a.plays).slice(0, 4);
    const recentIds = Save.data.recentGames || [];
    const recent = recentIds.map(id => GAMES_LIST.find(g => g.id === id)).filter(Boolean);
    this.renderGamesRow('games-popular', popular);
    this.renderGamesRow('games-recommended', recommended);
    this.renderGamesRow('games-recent', recent.length ? recent : GAMES_LIST.slice(0, 3), true);
  },

  renderGamesRow(elId, games, empty) {
    const el = document.getElementById(elId);
    el.innerHTML = '';
    games.forEach(g => {
      const card = document.createElement('button');
      card.className = 'game-card';
      const plays = (empty ? '' : `👥 ${(g.plays / 1000).toFixed(1)}K играют · `) +
        (Save.data.gameProgress[g.id] ? `Ты играл: ${Save.data.gameProgress[g.id].plays} раз` : 'Ещё не пробовал');
      card.innerHTML = `
        <div class="game-card-banner" style="background:linear-gradient(135deg,#${g.color.toString(16).padStart(6, '0')}55,#${g.color.toString(16).padStart(6, '0')}22)">${g.icon}</div>
        <div class="game-card-body">
          <div class="game-card-name">${g.name}</div>
          <div class="game-card-desc">${g.desc}</div>
          <div class="game-card-plays">${plays}</div>
        </div>`;
      card.addEventListener('click', () => { Audio2.click(); Game.enter(g.id); });
      el.appendChild(card);
    });
  },

  /* ---------- редактор аватара ---------- */
  renderAvatarEditor() {
    const editor = document.getElementById('avatar-editor');
    editor.innerHTML = '';
    const cfg = Save.data.avatar;

    const categories = [
      ['body', 'Тело'], ['skin', 'Кожа'], ['head', 'Голова'],
      ['eyes', 'Глаза'], ['mouth', 'Рот'], ['hair', 'Причёска'],
      ['shirt', 'Одежда'], ['pants', 'Штаны'], ['shoes', 'Обувь'],
      ['hat', 'Головные уборы'], ['glasses', 'Очки'], ['mask', 'Маски'], ['back', 'Спина'],
    ];

    categories.forEach(([cat, label]) => {
      const div = document.createElement('div');
      div.className = 'editor-category';
      div.innerHTML = `<div class="editor-category-title">${label}</div>`;
      const opts = document.createElement('div');
      opts.className = 'editor-options';
      CATALOG[cat].forEach(item => {
        const owned = Save.data.owned[item.id];
        const btn = document.createElement('button');
        btn.className = 'editor-option' + (cfg[cat] === item.id ? ' selected' : '') + (owned ? '' : ' locked');
        const color = item.color !== undefined ? '#' + item.color.toString(16).padStart(6, '0') : null;
        btn.innerHTML = `${color ? `<span class="swatch" style="background:${color}"></span>` : ''}${item.name}${owned ? '' : ' 🔒'}`;
        btn.title = owned ? item.name : `${item.name} — купить в магазине за ${item.price}🪙`;
        btn.addEventListener('click', () => {
          if (!owned) {
            if (Save.isGuest()) {
              this.toast(`🔒 «${item.name}» не куплен — загляни в магазин!`);
              return;
            }
            Game.showDialog('🛒 Купить предмет?', `«${item.name}» (${RARITY[item.rarity].name})\nЦена: ${item.price} 🪙`, [
              { label: `Купить за ${item.price} 🪙`, primary: true, cb: () => {
                if (Save.buy(item.id)) {
                  Audio2.buy();
                  this.toast(`🛒 Куплено: ${item.name}! Теперь можно надеть.`, 'green');
                  this.renderAvatarEditor();
                } else {
                  Audio2.hurt();
                  this.toast('🪙 Недостаточно монет! Играй в мини-игры, чтобы заработать.');
                }
              } },
              { label: 'Отмена' },
            ]);
            return;
          }
          Audio2.click();
          cfg[cat] = item.id;
          this.renderAvatarEditor();
          this.refreshAvatarPreview();
        });
        opts.appendChild(btn);
      });
      div.appendChild(opts);
      editor.appendChild(div);
    });

    this.refreshAvatarPreview();
  },

  refreshAvatarPreview() {
    if (!this.avatarRenderer) {
      this.avatarRenderer = new AvatarPreview(document.getElementById('avatar-canvas'));
    }
    this.avatarRenderer.setConfig(Save.data.avatar);
  },

  randomizeAvatar() {
    const cfg = Save.data.avatar;
    const rand = Avatar3D.randomConfig();
    /* только из купленных предметов */
    for (const cat of Object.keys(cfg)) {
      const ownedItems = CATALOG[cat] ? CATALOG[cat].filter(i => Save.data.owned[i.id]) : [];
      if (ownedItems.length) cfg[cat] = ownedItems[Math.floor(Math.random() * ownedItems.length)].id;
      else cfg[cat] = rand[cat];
    }
    this.renderAvatarEditor();
  },

  commitAvatar() {
    Save.commit();
    this.renderHome();
  },

  /* ---------- магазин ---------- */
  renderShop() {
    const tabs = document.getElementById('shop-tabs');
    tabs.innerHTML = '';
    const tabDefs = [
      ['shirt', '👕 Одежда'], ['pants', '👖 Штаны'], ['shoes', '👟 Обувь'], ['hair', '💇 Причёски'],
      ['hat', '🎩 Головные уборы'], ['glasses', '🕶 Очки'], ['mask', '🎭 Маски'], ['back', '🎒 Спина'],
      ['skin', '🎨 Кожа'], ['eyes', '👀 Глаза'], ['mouth', '👄 Рты'], ['head', '🙂 Голова'],
      ['body', '🧍 Тело'], ['weapon', '⚔ Оружие'], ['pet', '🐾 Питомцы'], ['egg', '🥚 Яйца'], ['emotions', '💃 Эмоции'],
    ];
    tabDefs.forEach(([cat, label]) => {
      const b = document.createElement('button');
      b.className = 'shop-tab' + (this.activeShopTab === cat ? ' active' : '');
      b.textContent = label;
      b.addEventListener('click', () => { Audio2.click(); this.activeShopTab = cat; this.renderShop(); });
      tabs.appendChild(b);
    });
    this.renderShopGrid();
  },

  renderShopGrid() {
    const grid = document.getElementById('shop-grid');
    grid.innerHTML = '';
    const cat = this.activeShopTab;
    CATALOG[cat].forEach(item => {
      const owned = Save.data.owned[item.id];
      const card = document.createElement('div');
      card.className = 'item-card' + (owned ? ' owned' : '');
      const color = item.color !== undefined ? '#' + item.color.toString(16).padStart(6, '0') : null;
      const icon = { weapon: '⚔', pet: '🐾', egg: '🥚', emotions: '💃' }[cat] || '🎁';
      let info = '';
      if (cat === 'weapon') info = `⚔ Урон: ${item.damage || 10} · Дальность: ${item.range || 2.5} м`;
      else if (cat === 'pet') info = `🐾 Скорость питомца: ${item.speed || 4} · бегает за тобой`;
      else if (cat === 'egg') info = '🐣 Вылупляется случайный питомец';
      else if (cat === 'emotions') info = '💃 Эмоция для персонажа';
      else info = '👕 Надевается в редакторе аватара';
      card.innerHTML = `
        <div class="item-icon">${color ? `<div class="item-color" style="background:${color}"></div>` : icon}</div>
        <div class="item-name">${item.name}</div>
        <div class="item-rarity rarity-${item.rarity}">${RARITY[item.rarity].name}</div>
        <div class="item-info">${info}</div>
        ${owned ? '<button class="btn btn-secondary" disabled>Куплено ✓</button>'
                : `<button class="btn btn-primary buy-btn"><span class="item-price">🪙 ${item.price}</span></button>`}`;
      const buyBtn = card.querySelector('.buy-btn');
      if (buyBtn) {
        buyBtn.addEventListener('click', () => {
          if (Save.buy(item.id)) {
            Audio2.buy();
            this.toast(`🛒 Куплено: ${item.name}!`, 'green');
            this.renderShopGrid();
            this.refreshCoins();
          } else {
            Audio2.hurt();
            this.toast('🪙 Недостаточно монет! Играй в мини-игры, чтобы заработать.');
          }
        });
      }
      grid.appendChild(card);
    });
  },

  /* ---------- инвентарь ---------- */
  renderInventory() {
    const tabs = document.getElementById('inv-tabs');
    tabs.innerHTML = '';
    const tabDefs = [
      ['weapon', '⚔ Оружие'], ['pet', '🐾 Питомцы'], ['egg', '🥚 Яйца'],
      ['shirt', '👕 Одежда'], ['hat', '🎩 Головные'], ['back', '🎒 Спина'], ['all', '📦 Всё'],
    ];
    tabDefs.forEach(([cat, label]) => {
      const b = document.createElement('button');
      b.className = 'shop-tab' + (this.activeInvTab === cat ? ' active' : '');
      b.textContent = label;
      b.addEventListener('click', () => { Audio2.click(); this.activeInvTab = cat; this.renderInventory(); });
      tabs.appendChild(b);
    });

    const grid = document.getElementById('inv-grid');
    grid.innerHTML = '';
    const equipped = Save.data.equipped;
    const hotbar = Save.data.hotbar;

    const allOwned = [];
    for (const cat of Object.keys(CATALOG)) {
      CATALOG[cat].forEach(i => { if (Save.data.owned[i.id]) allOwned.push(Object.assign({ category: cat }, i)); });
    }
    const filtered = allOwned.filter(i =>
      this.activeInvTab === 'all' ? true :
      this.activeInvTab === 'pet' ? i.category === 'pet' :
      this.activeInvTab === 'egg' ? i.category === 'egg' :
      i.category === this.activeInvTab);

    filtered.forEach(item => {
      const isWeapon = item.category === 'weapon';
      const isPet = item.category === 'pet';
      const isEgg = item.category === 'egg';
      const equippedNow = (isWeapon && equipped.weapon === item.id) || (isPet && equipped.pet === item.id);
      const inHotbar = hotbar.includes(item.id) && !isWeapon;
      const card = document.createElement('div');
      card.className = 'item-card' + (equippedNow ? ' equipped' : '');
      const color = item.color !== undefined ? '#' + item.color.toString(16).padStart(6, '0') : null;
      const icon = { weapon: '⚔', pet: '🐾', egg: '🥚', emotions: '💃' }[item.category] || '📦';
      card.innerHTML = `
        <div class="item-icon">${color ? `<div class="item-color" style="background:${color}"></div>` : icon}</div>
        <div class="item-name">${item.name}</div>
        <div class="item-rarity rarity-${item.rarity}">${RARITY[item.rarity].name}${equippedNow ? ' · ЭКИПИРОВАНО' : inHotbar ? ' · В ХОТБАРЕ' : ''}</div>
        <button class="btn ${equippedNow ? 'btn-secondary' : 'btn-primary'}">${isEgg ? '🐣 Вылупить' : isWeapon ? '✋ Взять' : isPet ? '🐾 Экипировать' : '👕 Надеть'}</button>`;
      card.querySelector('button').addEventListener('click', () => {
        this.useItem(item);
      });
      grid.appendChild(card);
    });

    document.getElementById('inv-detail').innerHTML =
      `<b>💡 Как это работает:</b> оружие берётся в руку и используется в мини-играх (ЛКМ), питомец следует за тобой в хабе,
       яйца вылупляются в питомцев, одежда мгновенно надевается на аватар. Редкость влияет на характеристики.`;
  },

  useItem(item) {
    const eq = Save.data.equipped;
    switch (item.category) {
      case 'weapon':
        eq.weapon = item.id; Audio2.click();
        this.toast(`⚔ ${item.name} — в руках!`, 'green');
        break;
      case 'pet':
        eq.pet = item.id; Audio2.click();
        this.toast(`🐾 ${item.name} следует за тобой!`, 'green');
        break;
      case 'egg': {
        const pet = Pets.hatchEgg(item.id);
        if (pet) { Audio2.hatch(); this.toast(`🐣 Из яйца вылупился ${pet.name} (${RARITY[pet.rarity].name})!`, 'gold'); }
        break;
      }
      default: {
        /* одежда/аксессуары — на аватар */
        const cat = item.category;
        if (CATALOG[cat]) {
          Save.data.avatar[cat] = item.id;
          Audio2.buy();
          this.toast(`👕 Надето: ${item.name}`, 'green');
          Save.commit();
        }
      }
    }
    Save.commit();
    this.renderInventory();
    this.refreshCoins();
  },

  /* ---------- друзья ---------- */
  renderFriends() {
    const list = document.getElementById('friends-list');
    const sel = document.getElementById('friend-candidates');
    list.innerHTML = '';

    const statuses = ['online', 'ingame', 'offline'];
    const activity = { online: 'В сети · гуляет по хабу', ingame: 'В игре: ' , offline: 'Не в сети' };

    Save.data.friends.forEach(name => {
      const st = statuses[Math.abs(this.hashStr(name)) % 3 === 0 ? 0 : (this.hashStr(name) % 2 === 0 ? 1 : 0)];
      const status = this.hashStr(name) % 5 === 0 ? 'offline' : (this.hashStr(name) % 2 === 0 ? 'ingame' : 'online');
      const row = document.createElement('div');
      row.className = 'friend-row';
      const game = GAMES_LIST[Math.abs(this.hashStr(name)) % GAMES_LIST.length];
      row.innerHTML = `
        <div class="friend-avatar" style="background:linear-gradient(135deg,hsl(${this.hashStr(name) % 360},60%,55%),hsl(${(this.hashStr(name) + 60) % 360},60%,45%))">${name[0].toUpperCase()}</div>
        <div class="friend-info">
          <div class="friend-name">${name}</div>
          <div class="friend-status ${status}">${status === 'ingame' ? '🎮 В игре: ' + game.name : status === 'online' ? '🟢 В сети' : '⚫ Не в сети'}</div>
        </div>
        <div class="friend-actions">
          <button class="btn btn-secondary invite-btn">📨 Пригласить</button>
          <button class="btn btn-danger remove-btn">✕</button>
        </div>`;
      row.querySelector('.invite-btn').addEventListener('click', () => {
        Audio2.coin();
        this.toast(`📨 Приглашение отправлено ${name}! Он присоединится в мини-игре.`);
      });
      row.querySelector('.remove-btn').addEventListener('click', () => {
        Save.removeFriend(name);
        Audio2.click();
        this.renderFriends();
      });
      list.appendChild(row);
    });
    if (!Save.data.friends.length) {
      list.innerHTML = '<div style="color:var(--muted)">Пока нет друзей. Добавь ботов из списка — они будут появляться в играх и хабе!</div>';
    }

    /* кандидаты */
    sel.innerHTML = '';
    Avatar3D.BOT_NAMES_UNUSED.forEach(name => {
      if (!Save.data.friends.includes(name)) {
        const opt = document.createElement('option');
        opt.value = name; opt.textContent = name;
        sel.appendChild(opt);
      }
    });
  },

  hashStr(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return h;
  },

  addFriend() {
    const sel = document.getElementById('friend-candidates');
    const name = sel.value;
    if (!name) return;
    Save.addFriend(name);
    Audio2.coin();
    this.toast(`👥 ${name} теперь твой друг!`, 'green');
    this.renderFriends();
  },

  /* ---------- профиль ---------- */
  renderProfile() {
    const d = Save.data;
    const card = document.getElementById('profile-card');
    const winrate = d.stats.gamesPlayed ? Math.round(d.stats.wins / d.stats.gamesPlayed * 100) : 0;
    card.innerHTML = `
      <div class="profile-avatar">🧍</div>
      <div>
        <h2 style="margin-bottom:2px">${d.nickname} ${Save.isGuest() ? '<span style="font-size:13px;color:var(--muted)">(гость — прогресс не сохранится)</span>' : ''}</h2>
        <div style="color:var(--muted)">На платформе с ${new Date(d.created).toLocaleDateString('ru')}</div>
        <div class="profile-stats">
          <div class="profile-stat"><div class="stat-num">🪙 ${d.coins}</div><div class="stat-label">Монет</div></div>
          <div class="profile-stat"><div class="stat-num">${d.stats.gamesPlayed}</div><div class="stat-label">Игр сыграно</div></div>
          <div class="profile-stat"><div class="stat-num">${d.stats.wins}</div><div class="stat-label">Побед</div></div>
          <div class="profile-stat"><div class="stat-num">${winrate}%</div><div class="stat-label">Винрейт</div></div>
          <div class="profile-stat"><div class="stat-num">${d.pets.length}</div><div class="stat-label">Питомцев</div></div>
          <div class="profile-stat"><div class="stat-num">${Object.keys(d.owned).length}</div><div class="stat-label">Предметов</div></div>
        </div>
      </div>`;

    const cheatRow = document.createElement('div');
    cheatRow.className = 'profile-cheats';
    cheatRow.style.cssText = 'margin-top:14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap';
    const cheatLabel = document.createElement('span');
    cheatLabel.style.cssText = 'color:var(--muted);font-size:13px';
    cheatLabel.textContent = '💰 Добавить монету:';
    cheatRow.appendChild(cheatLabel);
    [[1000, '+1 000 \ud83e\ude99'], [10000, '+10 000 \ud83e\ude99'], [100000, '+100 000 \ud83e\ude99']].forEach(([amount, label]) => {
      const btn = document.createElement('button');
      btn.className = 'btn';
      btn.textContent = label;
      btn.addEventListener('click', () => {
        Save.addCoins(amount);
        UI.toast('\ud83e\ude99 +' + amount.toLocaleString('ru-RU'));
        UI.renderProfile();
      });
      cheatRow.appendChild(btn);
    });
    card.appendChild(cheatRow);

    const ach = document.getElementById('achievements-grid');
    ach.innerHTML = '';
    ACHIEVEMENTS.forEach(a => {
      const unlocked = !!d.achievements[a.id];
      const div = document.createElement('div');
      div.className = 'achievement-card' + (unlocked ? ' unlocked' : '');
      div.innerHTML = `
        <div class="achievement-icon">${unlocked ? a.icon : '🔒'}</div>
        <div>
          <div class="achievement-name">${a.name}</div>
          <div class="achievement-desc">${a.desc}</div>
        </div>`;
      ach.appendChild(div);
    });
  },

  /* ---------- настройки ---------- */
  buildSettings() {
    if (!Save.data) return;
    const s = Save.data.settings;
    const el = document.getElementById('settings-list');
    el.innerHTML = '';

    const rows = [
      { type: 'range', key: 'masterVolume', label: '🔊 Общая громкость', min: 0, max: 100 },
      { type: 'range', key: 'musicVolume', label: '🎵 Громкость музыки', min: 0, max: 100 },
      { type: 'range', key: 'sfxVolume', label: '💥 Громкость эффектов', min: 0, max: 100 },
      { type: 'toggle', key: 'shiftLock', label: '🔒 Shift Lock (персонаж за камерой)' },
      { type: 'range', key: 'sensitivity', label: '🖱 Чувствительность мыши', min: 1, max: 20 },
      { type: 'range', key: 'zoomMin', label: '🔍 Минимальное приближение', min: 1, max: 8, step: 0.5 },
      { type: 'range', key: 'zoomMax', label: '🔭 Максимальное отдаление', min: 8, max: 30, step: 1 },
      { type: 'select', key: 'quality', label: '🖼 Качество графики', options: [['low', 'Низкое'], ['medium', 'Среднее'], ['high', 'Высокое']] },
      { type: 'toggle', key: 'fullscreen', label: '🖥 Полноэкранный режим' },
    ];

    rows.forEach(r => {
      const row = document.createElement('div');
      row.className = 'setting-row';
      const label = document.createElement('div');
      label.className = 'setting-label';
      label.textContent = r.label;
      row.appendChild(label);

      if (r.type === 'range') {
        const input = document.createElement('input');
        input.type = 'range';
        input.min = r.min; input.max = r.max; input.step = r.step || 1;
        input.value = s[r.key];
        const val = document.createElement('div');
        val.className = 'setting-value';
        val.textContent = s[r.key];
        input.addEventListener('input', () => {
          s[r.key] = parseFloat(input.value);
          val.textContent = input.value;
          Save.saveSettings();
          Audio2.applyVolumes();
          if (Game.controls) Game.controls.applySettings(s);
          if (Game.renderer) Game.applyQuality();
        });
        row.appendChild(input);
        row.appendChild(val);
      } else if (r.type === 'toggle') {
        const t = document.createElement('button');
        t.className = 'toggle' + (s[r.key] ? ' on' : '');
        t.addEventListener('click', () => {
          s[r.key] = !s[r.key];
          t.classList.toggle('on', s[r.key]);
          Audio2.click();
          Save.saveSettings();
          if (r.key === 'fullscreen') this.applyFullscreen(s.fullscreen);
          if (Game.controls) Game.controls.applySettings(s);
        });
        row.appendChild(t);
      } else if (r.type === 'select') {
        const sel = document.createElement('select');
        r.options.forEach(([v, l]) => {
          const o = document.createElement('option');
          o.value = v; o.textContent = l;
          if (s[r.key] === v) o.selected = true;
          sel.appendChild(o);
        });
        sel.addEventListener('change', () => {
          s[r.key] = sel.value;
          Save.saveSettings();
          if (Game.renderer) Game.applyQuality();
        });
        row.appendChild(sel);
      }
      el.appendChild(row);
    });
  },

  applyFullscreen(on) {
    try {
      if (on) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
      else if (document.fullscreenElement) document.exitFullscreen();
    } catch (e) {}
  },

  /* ---------- тосты ---------- */
  toast(text, cls = '') {
    const wrap = document.getElementById('toasts');
    const t = document.createElement('div');
    t.className = 'toast ' + cls;
    t.textContent = text;
    wrap.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity 0.4s'; }, 3200);
    setTimeout(() => t.remove(), 3700);
  },

  /* ---------- HUD ---------- */
  showHUD(show) {
    document.getElementById('game-hud').style.display = show ? 'block' : 'none';
  },
  setHUDTitle(t) { document.getElementById('hud-game-title').textContent = t; },
  setObjective(t) { document.getElementById('hud-objective').textContent = t; },
  setTimer(t) { document.getElementById('hud-timer').textContent = t || ''; },
  setCenter(t) { document.getElementById('hud-center').textContent = t || ''; },
  setInteract(t) {
    const el = document.getElementById('hud-interact');
    if (t) { el.textContent = t; el.style.display = 'block'; } else el.style.display = 'none';
  },
  setHealth(cur, max) {
    const el = document.getElementById('hud-health');
    if (cur === null) { el.style.display = 'none'; return; }
    el.style.display = 'block';
    document.getElementById('hud-health-bar').style.width = Math.max(0, cur / max * 100) + '%';
    document.getElementById('hud-health-text').textContent = `${Math.max(0, Math.ceil(cur))} / ${max}`;
  },
  renderHotbar() {
    const bar = document.getElementById('hud-hotbar');
    bar.innerHTML = '';
    const hotbar = Save.data.hotbar;
    const equippedWpn = Save.data.equipped.weapon;
    const slots = [equippedWpn, ...hotbar.slice(1)];
    slots.forEach((id, i) => {
      const slot = document.createElement('div');
      slot.className = 'hotbar-slot' + (i === 0 && id === equippedWpn ? ' active' : '') + (Game.activeHotbar === i ? ' active' : '');
      const item = id ? findItem(id) : null;
      const icon = item ? ({ weapon: '⚔', pet: '🐾', egg: '🥚' }[item.category] || (item.color !== undefined ? '🎨' : '📦')) : '';
      const color = item && item.color !== undefined ? '#' + item.color.toString(16).padStart(6, '0') : null;
      slot.innerHTML = `<span class="slot-key">${i + 1}</span>
        ${color ? `<div style="width:26px;height:26px;border-radius:6px;background:${color}"></div>` : `<span>${icon || ''}</span>`}
        <span class="slot-name">${item ? item.name : ''}</span>`;
      slot.addEventListener('click', () => Game.selectHotbar(i));
      bar.appendChild(slot);
    });
  },
};

/* Мини-рендерер предпросмотра аватара */
class AvatarPreview {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const dir = new THREE.DirectionalLight(0xffffff, 0.9);
    dir.position.set(3, 6, 4);
    this.scene.add(dir);
    const rim = new THREE.DirectionalLight(0x7c5cff, 0.5);
    rim.position.set(-4, 2, -3);
    this.scene.add(rim);

    this.model = null;
    this.angle = 0.5;
    this.distance = 4.6;
    this.height = 1.0;
    this.dragging = false;
    this.lastX = 0;

    canvas.addEventListener('mousedown', e => { this.dragging = true; this.lastX = e.clientX; });
    window.addEventListener('mouseup', () => this.dragging = false);
    window.addEventListener('mousemove', e => {
      if (this.dragging) { this.angle += (e.clientX - this.lastX) * 0.01; this.lastX = e.clientX; }
    });
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      this.distance = Math.max(2.2, Math.min(8, this.distance + Math.sign(e.deltaY) * 0.4));
    }, { passive: false });

    /* кнопки поворота и зума рядом с превью */
    const actions = canvas.parentElement.querySelector('.avatar-preview-actions');
    if (actions && !actions.dataset.zoom) {
      actions.dataset.zoom = '1';
      const mk = (label, fn) => {
        const b = document.createElement('button');
        b.className = 'btn btn-secondary';
        b.textContent = label;
        b.addEventListener('click', fn);
        actions.appendChild(b);
      };
      mk('↺', () => { this.angle -= 0.5; });
      mk('↻', () => { this.angle += 0.5; });
      mk('➖', () => { this.distance = Math.min(8, this.distance + 0.6); });
      mk('➕', () => { this.distance = Math.max(2.2, this.distance - 0.6); });
    }

    this.loop();
  }

  setConfig(cfg) {
    if (this.model) this.scene.remove(this.model);
    this.model = Avatar3D.build(cfg);
    this.scene.add(this.model);
    const h = this.model.userData.height || 2;
    this.height = h * 0.55;
    this.model.position.y = 0;
  }

  resize() {
    const w = this.canvas.clientWidth || 400, h = this.canvas.clientHeight || 400;
    if (this.canvas.width !== w * 2) {
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
  }

  loop() {
    requestAnimationFrame(() => this.loop());
    if (!document.getElementById('panel-avatar').classList.contains('active')) return;
    this.resize();
    if (this.model) {
      if (!this.dragging) this.angle += 0.005;
      Avatar3D.animate(this.model, performance.now() / 1000, { moving: false, grounded: true }, 0.016);
      this.model.rotation.y = this.angle;
      const cam = this.camera;
      cam.position.set(Math.sin(0.3) * 0.5, this.height + 0.6, this.distance);
      cam.lookAt(0, this.height, 0);
    }
    this.renderer.render(this.scene, this.camera);
  }
}

/* Список имён ботов для друзей */
Avatar3D.BOT_NAMES_UNUSED = ['Кубик', 'Пиксель', 'Воксель', 'Блум', 'Спарк', 'Тостер', 'Дракоша', 'Гром', 'Нео', 'Мята',
  'Байт', 'Вжух', 'Кекс', 'Шустрик', 'Астра', 'Пламя', 'Лунокот', 'Флэш', 'Зигзаг', 'Мару', 'Тимка', 'Юки',
  'Пингвин', 'Сова', 'Ракета', 'Комета', 'Тучка', 'Барс', 'Хрум', 'Чипс'];
