/* ================= VOXELIA — сохранения (LocalStorage) ================= */
'use strict';

const SAVE_KEY = 'voxelia_profile_v1';
const GUEST_KEY = 'voxelia_guest_v1';

const Save = {
  mode: null,          // 'guest' | 'profile'
  data: null,

  freshData(nickname) {
    return {
      nickname: nickname || 'Гость',
      created: Date.now(),
      avatar: defaultAvatar(),
      coins: 500,
      owned: defaultOwned(),
      equipped: { weapon: 'wpn_fist', pet: 'pet_none' },
      hotbar: ['wpn_knife', null, null, null, null, null, null, null, null],
      pets: [],
      achievements: {},
      friends: [],
      settings: defaultSettings(),
      recentGames: [],
      gameProgress: {},
      stats: { gamesPlayed: 0, wins: 0, kills: 0, playtimeSec: 0 },
    };
  },

  loadProfiles() {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); }
    catch (e) { return {}; }
  },

  saveProfiles(all) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(all)); } catch (e) { console.warn('save fail', e); }
  },

  createProfile(nickname) {
    const all = this.loadProfiles();
    all[nickname] = this.freshData(nickname);
    this.saveProfiles(all);
    this.mode = 'profile';
    this.data = all[nickname];
    return this.data;
  },

  login(nickname) {
    const all = this.loadProfiles();
    if (!all[nickname]) return null;
    this.mode = 'profile';
    this.data = all[nickname];
    return this.data;
  },

  startGuest() {
    this.mode = 'guest';
    // Пытаемся подхватить временного гостя в рамках сессии вкладки
    let g = null;
    try { g = JSON.parse(sessionStorage.getItem(GUEST_KEY) || 'null'); } catch (e) {}
    this.data = g || this.freshData('Гость');
    return this.data;
  },

  commit() {
    if (!this.data) return;
    if (this.mode === 'profile') {
      const all = this.loadProfiles();
      all[this.data.nickname] = this.data;
      this.saveProfiles(all);
    } else {
      try { sessionStorage.setItem(GUEST_KEY, JSON.stringify(this.data)); } catch (e) {}
    }
  },

  isGuest() { return this.mode === 'guest'; },

  deleteProfile(nickname) {
    const all = this.loadProfiles();
    delete all[nickname];
    this.saveProfiles(all);
  },

  /* ---------- игровые данные ---------- */
  addCoins(n) {
    this.data.coins = Math.max(0, Math.round(this.data.coins + n));
    this.commit();
    UI.refreshCoins();
    if (this.data.coins >= 1000) Achievements.unlock('rich');
  },
  spendCoins(n) {
    if (this.data.coins < n) return false;
    this.data.coins -= n;
    this.commit();
    UI.refreshCoins();
    return true;
  },
  buy(itemId) {
    if (this.data.owned[itemId]) return false;
    const item = findItem(itemId);
    if (!item) return false;
    if (!this.spendCoins(item.price)) return false;
    this.data.owned[itemId] = true;
    this.commit();
    Achievements.unlock('first_purchase');
    return true;
  },
  addPet(speciesId) {
    const pet = {
      id: 'pet_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      species: speciesId,
      name: catItem('pet', speciesId).name,
      rarity: catItem('pet', speciesId).rarity,
      hunger: 100, joy: 100, level: 1,
    };
    this.data.pets.push(pet);
    this.commit();
    return pet;
  },
  recordGame(gameId, won) {
    const d = this.data;
    d.stats.gamesPlayed++;
    if (won) d.stats.wins++;
    d.recentGames = d.recentGames.filter(g => g !== gameId);
    d.recentGames.unshift(gameId);
    if (d.recentGames.length > 5) d.recentGames.pop();
    const prog = d.gameProgress[gameId] || { plays: 0, bestScore: 0, wins: 0 };
    prog.plays++;
    if (won) prog.wins++;
    d.gameProgress[gameId] = prog;
    this.commit();
  },
  setBestScore(gameId, score) {
    const prog = this.data.gameProgress[gameId] || { plays: 0, bestScore: 0, wins: 0 };
    if (score > prog.bestScore) { prog.bestScore = Math.round(score); this.commit(); }
  },
  addFriend(name) {
    if (!this.data.friends.includes(name)) {
      this.data.friends.push(name);
      this.commit();
      Achievements.unlock('social');
    }
  },
  removeFriend(name) {
    this.data.friends = this.data.friends.filter(f => f !== name);
    this.commit();
  },
  saveSettings() { this.commit(); },
};

const Achievements = {
  unlock(id) {
    if (!Save.data || Save.data.achievements[id]) return;
    Save.data.achievements[id] = Date.now();
    Save.commit();
    const a = ACHIEVEMENTS.find(x => x.id === id);
    if (a) UI.toast(`${a.icon} Достижение: ${a.name}!`, 'achievement');
  },
  has(id) { return !!(Save.data && Save.data.achievements[id]); },
};

function findItem(id) {
  for (const cat of Object.keys(CATALOG)) {
    const it = CATALOG[cat].find(i => i.id === id);
    if (it) return Object.assign({ category: cat }, it);
  }
  return null;
}
