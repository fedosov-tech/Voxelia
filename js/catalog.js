/* ================= VOXELIA — каталог предметов и игр ================= */
'use strict';

const RARITY = {
  common:    { name: 'Обычный',       color: '#9aa5b1', priceMul: 1 },
  uncommon:  { name: 'Необычный',     color: '#4ade80', priceMul: 1 },
  rare:      { name: 'Редкий',        color: '#4ea1ff', priceMul: 1 },
  epic:      { name: 'Эпический',     color: '#b06cff', priceMul: 1 },
  legendary: { name: 'Легендарный',   color: '#ffb347', priceMul: 1 },
};

/* ------------------ Одежда и аксессуары ------------------ */
const CATALOG = {
  body: [
    { id: 'body_male',     name: 'Стандартное',      price: 0,   rarity: 'common',    params: { torsoW: 1.0, torsoH: 1.0, armW: 1.0, legW: 1.0, hip: 0 } },
    { id: 'body_female',   name: 'Стройное',         price: 0,   rarity: 'common',    params: { torsoW: 0.82, torsoH: 0.95, armW: 0.8, legW: 0.85, hip: 0.12 } },
    { id: 'body_small',    name: 'Маленькое',        price: 0,   rarity: 'common',    params: { torsoW: 0.85, torsoH: 0.8, armW: 0.85, legW: 0.85, headScale: 1.25 } },
    { id: 'body_big',      name: 'Большое',          price: 150, rarity: 'common',    params: { torsoW: 1.35, torsoH: 1.05, armW: 1.2, legW: 1.25, hip: 0.1 } },
    { id: 'body_muscle',   name: 'Мускулистое',      price: 300, rarity: 'uncommon',  params: { torsoW: 1.28, torsoH: 1.02, armW: 1.55, legW: 1.2, shoulder: 1.2 } },
    { id: 'body_tall',     name: 'Высокое',          price: 250, rarity: 'uncommon',  params: { torsoW: 0.95, torsoH: 1.2, armW: 0.95, legW: 0.95, legH: 1.2 } },
  ],
  skin: [
    { id: 'skin_light',  name: 'Светлая',   price: 0, rarity: 'common',    color: 0xf5d0a9 },
    { id: 'skin_tan',    name: 'Загорелая', price: 0, rarity: 'common',    color: 0xeab07e },
    { id: 'skin_brown',  name: 'Смуглая',   price: 0, rarity: 'common',    color: 0xb07b4f },
    { id: 'skin_dark',   name: 'Тёмная',    price: 0, rarity: 'common',    color: 0x7a4f2d },
    { id: 'skin_pale',   name: 'Бледная',   price: 0, rarity: 'common',    color: 0xf3e6dd },
    { id: 'skin_alien',  name: 'Пришелец',  price: 400, rarity: 'epic',     color: 0x7ef29a },
    { id: 'skin_zombie', name: 'Зомби',     price: 400, rarity: 'epic',     color: 0x9dbd6a },
    { id: 'skin_gold',   name: 'Золотая',   price: 1200, rarity: 'legendary', color: 0xf0c14b },
  ],
  head: [
    { id: 'head_round',  name: 'Круглая',  price: 0, rarity: 'common', shape: 'round' },
    { id: 'head_square', name: 'Квадратная', price: 100, rarity: 'common', shape: 'square' },
    { id: 'head_blocky', name: 'Кубическая', price: 100, rarity: 'common', shape: 'blocky' },
  ],
  eyes: [
    { id: 'eyes_normal',  name: 'Обычные',    price: 0,   rarity: 'common',  style: 'normal' },
    { id: 'eyes_happy',   name: 'Весёлые',    price: 50,  rarity: 'common',  style: 'happy' },
    { id: 'eyes_angry',   name: 'Сердитые',   price: 80,  rarity: 'common',  style: 'angry' },
    { id: 'eyes_starry',  name: 'Звёздные',   price: 250, rarity: 'rare',    style: 'starry' },
    { id: 'eyes_laser',   name: 'Лазерные',   price: 600, rarity: 'epic',    style: 'laser' },
    { id: 'eyes_sleepy',  name: 'Сонные',     price: 120, rarity: 'common',  style: 'sleepy' },
  ],
  mouth: [
    { id: 'mouth_smile',   name: 'Улыбка',     price: 0,   rarity: 'common', style: 'smile' },
    { id: 'mouth_neutral', name: 'Нейтральный', price: 0,  rarity: 'common', style: 'neutral' },
    { id: 'mouth_grin',    name: 'Зубастая',   price: 90,  rarity: 'common', style: 'grin' },
    { id: 'mouth_sad',     name: 'Грусть',     price: 60,  rarity: 'common', style: 'sad' },
    { id: 'mouth_fang',    name: 'Вампир',     price: 350, rarity: 'rare',   style: 'fang' },
  ],
  hair: [
    { id: 'hair_none',   name: 'Лысина',        price: 0,   rarity: 'common',   style: 'none' },
    { id: 'hair_short',  name: 'Короткая',      price: 60,  rarity: 'common',   style: 'short',  color: 0x4a3120 },
    { id: 'hair_long',   name: 'Длинная',       price: 120, rarity: 'common',   style: 'long',   color: 0x6b4226 },
    { id: 'hair_spiky',  name: 'Ирокез',        price: 200, rarity: 'uncommon', style: 'mohawk', color: 0x22d3ee },
    { id: 'hair_blonde', name: 'Блонд',         price: 150, rarity: 'common',   style: 'long',   color: 0xe8c95a },
    { id: 'hair_afro',   name: 'Афро',          price: 220, rarity: 'uncommon', style: 'afro',   color: 0x2d1e12 },
    { id: 'hair_pink',   name: 'Розовые волосы', price: 300, rarity: 'rare',    style: 'long',   color: 0xff7ac6 },
  ],
  shirt: [
    { id: 'shirt_basic',   name: 'Футболка',      price: 0,   rarity: 'common',  color: 0x3aa0ff },
    { id: 'shirt_red',     name: 'Красная футболка', price: 60, rarity: 'common', color: 0xe74c3c },
    { id: 'shirt_hoodie',  name: 'Худи',          price: 150, rarity: 'common',  color: 0x58627a, hood: true },
    { id: 'shirt_jacket',  name: 'Куртка',        price: 220, rarity: 'uncommon', color: 0x2e4053, collar: true },
    { id: 'shirt_suit',    name: 'Костюм',        price: 400, rarity: 'rare',    color: 0x1c2833, collar: true, tie: true },
    { id: 'shirt_dress',   name: 'Платье',        price: 350, rarity: 'rare',    color: 0xff6fa5, dress: true },
    { id: 'shirt_armor',   name: 'Броня',         price: 800, rarity: 'epic',    color: 0x8d99ae, armor: true },
    { id: 'shirt_gold',    name: 'Золотая броня', price: 1600, rarity: 'legendary', color: 0xd9a521, armor: true },
  ],
  pants: [
    { id: 'pants_jeans',  name: 'Джинсы',       price: 0,   rarity: 'common', color: 0x3b5a80 },
    { id: 'pants_black',  name: 'Чёрные штаны', price: 60,  rarity: 'common', color: 0x22262e },
    { id: 'pants_red',    name: 'Красные шорты', price: 90, rarity: 'common', color: 0xc0392b, shorts: true },
    { id: 'pants_camo',   name: 'Камуфляж',     price: 180, rarity: 'uncommon', color: 0x5a6b3a },
    { id: 'pants_gold',   name: 'Золотые штаны', price: 700, rarity: 'epic',  color: 0xc9a227 },
  ],
  shoes: [
    { id: 'shoes_basic', name: 'Кроссовки',    price: 0,   rarity: 'common', color: 0x333940 },
    { id: 'shoes_red',   name: 'Красные кеды', price: 80,  rarity: 'common', color: 0xd63031 },
    { id: 'shoes_gold',  name: 'Золотые кроссы', price: 500, rarity: 'epic', color: 0xd4af37 },
  ],
  hat: [
    { id: 'hat_none',    name: 'Без шапки',   price: 0,   rarity: 'common',   style: 'none' },
    { id: 'hat_cap',     name: 'Кепка',       price: 80,  rarity: 'common',   style: 'cap',     color: 0xd63031 },
    { id: 'hat_tophat',  name: 'Цилиндр',     price: 200, rarity: 'uncommon', style: 'tophat',  color: 0x1a1a1a },
    { id: 'hat_crown',   name: 'Корона',      price: 1000, rarity: 'legendary', style: 'crown', color: 0xf1c40f },
    { id: 'hat_horns',   name: 'Рога',        price: 350, rarity: 'rare',     style: 'horns',   color: 0xd63031 },
    { id: 'hat_halo',    name: 'Нимб',        price: 600, rarity: 'epic',     style: 'halo',    color: 0xfff3b0 },
    { id: 'hat_beanie',  name: 'Шапка',       price: 120, rarity: 'common',   style: 'beanie',  color: 0x0984e3 },
    { id: 'hat_viking',  name: 'Шлем викинга', price: 450, rarity: 'rare',    style: 'viking',  color: 0x9aa5b1 },
  ],
  glasses: [
    { id: 'glasses_none',   name: 'Без очков',  price: 0,   rarity: 'common', style: 'none' },
    { id: 'glasses_shades', name: 'Очки',       price: 150, rarity: 'common', style: 'shades', color: 0x101418 },
    { id: 'glasses_nerd',   name: 'Очки-кругляши', price: 160, rarity: 'common', style: 'round', color: 0xdfe6e9 },
    { id: 'glasses_vr',     name: 'VR-шлем',    price: 500, rarity: 'epic',   style: 'vr', color: 0x130f40 },
    { id: 'glasses_monocle',name: 'Монокль',    price: 300, rarity: 'rare',   style: 'monocle', color: 0xf1c40f },
  ],
  mask: [
    { id: 'mask_none',  name: 'Без маски',    price: 0,   rarity: 'common', style: 'none' },
    { id: 'mask_bandit', name: 'Маска бандита', price: 250, rarity: 'rare', style: 'bandit', color: 0x2d3436 },
    { id: 'mask_hockey', name: 'Хоккейная маска', price: 400, rarity: 'epic', style: 'hockey', color: 0xeceff1 },
  ],
  back: [
    { id: 'back_none',     name: 'Ничего',     price: 0,   rarity: 'common',   style: 'none' },
    { id: 'back_backpack', name: 'Рюкзак',     price: 180, rarity: 'common',   style: 'backpack', color: 0x6c5ce7 },
    { id: 'back_wings',    name: 'Крылья',     price: 900, rarity: 'legendary', style: 'wings', color: 0xf5f6fa },
    { id: 'back_dragon',   name: 'Крылья дракона', price: 1500, rarity: 'legendary', style: 'dragon', color: 0xb71540 },
    { id: 'back_jetpack',  name: 'Ранец',      price: 750, rarity: 'epic',     style: 'jetpack', color: 0xb2bec3 },
  ],
  emotions: [
    { id: 'emote_dance', name: 'Танец',     price: 200, rarity: 'common' },
    { id: 'emote_wave',  name: 'Приветствие', price: 100, rarity: 'common' },
    { id: 'emote_backflip', name: 'Сальто', price: 500, rarity: 'rare' },
  ],
  weapon: [
    { id: 'wpn_fist',        name: 'Кулаки',           price: 0,    rarity: 'common',   kind: 'melee', damage: 10,  range: 2.2, rate: 0.5 },
    { id: 'wpn_knife',       name: 'Нож',              price: 0,    rarity: 'uncommon', kind: 'melee', damage: 45,  range: 2.6, rate: 0.45 },
    { id: 'wpn_knife_gold',  name: 'Золотой нож',      price: 1200, rarity: 'legendary', kind: 'melee', damage: 70, range: 2.6, rate: 0.4 },
    { id: 'wpn_bat',         name: 'Бита',             price: 150,  rarity: 'uncommon', kind: 'melee', damage: 30,  range: 3.0, rate: 0.6 },
    { id: 'wpn_sword',       name: 'Меч',              price: 600,  rarity: 'rare',     kind: 'melee', damage: 55,  range: 3.2, rate: 0.5 },
    { id: 'wpn_pistol',      name: 'Пистолет',         price: 300,  rarity: 'uncommon', kind: 'gun', damage: 35, range: 45, rate: 0.4 },
    { id: 'wpn_revolver',    name: 'Револьвер',        price: 700,  rarity: 'rare',     kind: 'gun', damage: 60, range: 45, rate: 0.7 },
    { id: 'wpn_smg',         name: 'Пистолет-пулемёт', price: 1100, rarity: 'epic',     kind: 'gun', damage: 22, range: 40, rate: 0.12 },
    { id: 'wpn_shotgun',     name: 'Дробовик',         price: 900,  rarity: 'rare',     kind: 'gun', damage: 70, range: 18, rate: 0.9, pellets: 5 },
    { id: 'wpn_rifle',       name: 'Винтовка шерифа',  price: 1500, rarity: 'legendary', kind: 'gun', damage: 80, range: 60, rate: 0.8 },
  ],
  pet: [
    { id: 'pet_none',  name: 'Без питомца', price: 0, rarity: 'common' },
    { id: 'pet_cat',   name: 'Котик',   price: 250,  rarity: 'common',   color: 0xe8a87c, speed: 5.5 },
    { id: 'pet_dog',   name: 'Пёсик',   price: 250,  rarity: 'common',   color: 0xb0865a, speed: 5.5 },
    { id: 'pet_bunny', name: 'Зайчик',  price: 300,  rarity: 'uncommon', color: 0xf5f6fa, speed: 6 },
    { id: 'pet_fox',   name: 'Лисёнок', price: 500,  rarity: 'rare',     color: 0xe17055, speed: 6.5 },
    { id: 'pet_dragon',name: 'Дракончик', price: 1500, rarity: 'legendary', color: 0x6c5ce7, speed: 7.5 },
    { id: 'pet_uni',   name: 'Единорог', price: 1200, rarity: 'epic',    color: 0xff9ff3, speed: 7 },
  ],
  egg: [
    { id: 'egg_basic', name: 'Обычное яйцо',     price: 100,  rarity: 'common',   color: 0xf5f6fa, chances: { common: 0.7, uncommon: 0.25, rare: 0.05 } },
    { id: 'egg_green', name: 'Лесное яйцо',      price: 300,  rarity: 'uncommon', color: 0x00b894, chances: { common: 0.35, uncommon: 0.45, rare: 0.18, epic: 0.02 } },
    { id: 'egg_blue',  name: 'Ледяное яйцо',     price: 600,  rarity: 'rare',     color: 0x74b9ff, chances: { uncommon: 0.4, rare: 0.45, epic: 0.13, legendary: 0.02 } },
    { id: 'egg_purple',name: 'Волшебное яйцо',   price: 1200, rarity: 'epic',     color: 0xa29bfe, chances: { rare: 0.4, epic: 0.5, legendary: 0.1 } },
    { id: 'egg_gold',  name: 'Золотое яйцо',     price: 2500, rarity: 'legendary', color: 0xfdcb6e, chances: { epic: 0.55, legendary: 0.45 } },
  ],
};

/* ------------------ Игры платформы ------------------ */
const GAMES_LIST = [
  { id: 'tower',   name: 'Tower of Hell',  desc: 'Паркур: заберись на вершину башни!',    color: 0xe74c3c, icon: '🗼', plays: 98420, popular: true },
  { id: 'egg',     name: 'Steal an Egg',   desc: 'Кради яйца с чужих баз и расти питомцев!', color: 0xf39c12, icon: '🥚', plays: 87310, popular: true },
  { id: 'zombie',  name: 'Зомби-Осада',    desc: 'Защити ядро базы от волн зомби',        color: 0x27ae60, icon: '🧟', plays: 76150, popular: true },
  { id: 'elevator',name: 'Лифт Катастроф', desc: 'Выживи на этажах со случайными бедствиями', color: 0x8e44ad, icon: '🛗', plays: 65980, popular: true },
  { id: 'adopt',   name: 'Adopt Me!',      desc: 'Заводи питомцев, ухаживай и меняйся',   color: 0xfd79a8, icon: '🐾', plays: 88200, popular: true },
  { id: 'murder',  name: 'Murder Mystery', desc: 'Убийца, шериф и невиновные. Кто есть кто?', color: 0x636e72, icon: '🔪', plays: 71460, popular: true },
  { id: 'bedwars', name: 'BedWars',        desc: 'Командный бой: защити кровать, разрушь чужую', color: 0x0984e3, icon: '🛏️', plays: 59340, popular: true },
];

const ACHIEVEMENTS = [
  { id: 'first_join',    name: 'Добро пожаловать',   desc: 'Запусти VOXELIA впервые',            icon: '🎉' },
  { id: 'avatar_saved',  name: 'Это я!',             desc: 'Сохрани первый аватар',              icon: '🧍' },
  { id: 'first_purchase',name: 'Первый шопинг',      desc: 'Купи предмет в магазине',            icon: '🛒' },
  { id: 'rich',          name: 'Богач',              desc: 'Накопи 1000 монет',                  icon: '💰' },
  { id: 'tower_win',     name: 'Гора покорилась',    desc: 'Пройди Tower of Hell',               icon: '🗼' },
  { id: 'egg_master',    name: 'Яйценосец',          desc: 'Вылупи питомца из яйца',             icon: '🐣' },
  { id: 'egg_thief',     name: 'Воришка',            desc: 'Укради яйцо с чужой базы',           icon: '🥚' },
  { id: 'zombie_survivor',name: 'Выживший',          desc: 'Отбей 5 волн зомби',                 icon: '🧟' },
  { id: 'disaster',      name: 'Каскадёр',           desc: 'Переживи катастрофу в лифте',        icon: '🛗' },
  { id: 'pet_parent',    name: 'Хозяин',             desc: 'Покорми питомца в Adopt Me',         icon: '🐾' },
  { id: 'detective',     name: 'Детектив',           desc: 'Победи в Murder Mystery',            icon: '🔍' },
  { id: 'bed_destroyer', name: 'Разрушитель',        desc: 'Сломай чужую кровать в BedWars',     icon: '🛏️' },
  { id: 'social',        name: 'Компаньон',          desc: 'Добавь первого друга',               icon: '👥' },
  { id: 'gamer',         name: 'Игрок',              desc: 'Сыграй во все 7 игр',                icon: '🎮' },
];

function catItem(category, id) {
  const arr = CATALOG[category] || [];
  return arr.find(i => i.id === id) || arr[0];
}
function defaultAvatar() {
  return {
    body: 'body_male', skin: 'skin_light', head: 'head_round',
    eyes: 'eyes_normal', mouth: 'mouth_smile', hair: 'hair_short',
    shirt: 'shirt_basic', pants: 'pants_jeans', shoes: 'shoes_basic',
    hat: 'hat_none', glasses: 'glasses_none', mask: 'mask_none', back: 'back_none',
  };
}
function defaultOwned() {
  const o = {};
  ['body', 'skin', 'head', 'eyes', 'mouth', 'shirt', 'pants', 'shoes'].forEach(c => {
    CATALOG[c].forEach(i => { if (i.price === 0) o[i.id] = true; });
  });
  ['hair_none', 'hat_none', 'glasses_none', 'mask_none', 'back_none', 'pet_none',
   'wpn_fist', 'wpn_knife', 'egg_basic', 'emote_wave'].forEach(id => { o[id] = true; });
  return o;
}
function defaultSettings() {
  return {
    masterVolume: 70, musicVolume: 40, sfxVolume: 80,
    shiftLock: true, sensitivity: 8, zoomMin: 2, zoomMax: 18,
    quality: 'high', fullscreen: false,
  };
}
