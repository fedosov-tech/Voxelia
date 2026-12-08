/* ================= VOXELIA — 3D-аватар (блочные персонажи) ================= */
'use strict';

/*
 * Собирает персонажа из блоков по конфигу аватара.
 * Возвращает { group, parts, config }.
 * parts: head, torso, armL, armR, legL, legR, accessoryMounts
 */

const Avatar3D = (() => {

  function mat(color, opts = {}) {
    return new THREE.MeshLambertMaterial(Object.assign({ color }, opts));
  }

  function makeFaceTexture(eyesId, mouthId, skinColor) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#' + new THREE.Color(skinColor).getHexString();
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#fff';
    g.strokeStyle = '#1e272e';
    g.lineWidth = 5;
    const eyes = catItem('eyes', eyesId);
    const mouth = catItem('mouth', mouthId);
    const ey = 52;
    const drawEye = (cx) => {
      g.fillStyle = '#fff';
      g.beginPath();
      switch (eyes.style) {
        case 'happy':
          g.strokeStyle = '#1e272e'; g.lineWidth = 6;
          g.beginPath(); g.arc(cx, ey + 6, 11, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
          break;
        case 'angry':
          g.beginPath(); g.ellipse(cx, ey, 10, 7, 0, 0, Math.PI * 2); g.fill();
          g.strokeStyle = '#1e272e'; g.lineWidth = 6;
          g.beginPath(); g.moveTo(cx - 12, ey - 14); g.lineTo(cx + 10, ey - 4); g.stroke();
          break;
        case 'starry':
          g.fillStyle = '#fdcb6e';
          g.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = (Math.PI / 5) * i - Math.PI / 2;
            const r = i % 2 ? 5 : 12;
            const px = cx + Math.cos(a) * r, py = ey + Math.sin(a) * r;
            i ? g.lineTo(px, py) : g.moveTo(px, py);
          }
          g.closePath(); g.fill();
          break;
        case 'laser':
          g.fillStyle = '#ff3838';
          g.beginPath(); g.ellipse(cx, ey, 11, 8, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#ffd32a';
          g.beginPath(); g.ellipse(cx, ey, 5, 3.5, 0, 0, Math.PI * 2); g.fill();
          break;
        case 'sleepy':
          g.strokeStyle = '#1e272e'; g.lineWidth = 6;
          g.beginPath(); g.arc(cx, ey - 4, 11, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
          break;
        default:
          g.beginPath(); g.ellipse(cx, ey, 10, 12, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#1e272e';
          g.beginPath(); g.ellipse(cx, ey + 2, 5, 6, 0, 0, Math.PI * 2); g.fill();
      }
    };
    drawEye(42); drawEye(86);
    const my = 92;
    g.strokeStyle = '#1e272e';
    switch (mouth.style) {
      case 'smile':
        g.lineWidth = 6; g.beginPath(); g.arc(64, my - 8, 20, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
        break;
      case 'neutral':
        g.lineWidth = 6; g.beginPath(); g.moveTo(46, my); g.lineTo(82, my); g.stroke();
        break;
      case 'grin':
        g.fillStyle = '#fff'; g.strokeStyle = '#1e272e'; g.lineWidth = 5;
        g.beginPath(); g.arc(64, my - 8, 20, Math.PI * 0.05, Math.PI * 0.95); g.closePath(); g.fill(); g.stroke();
        break;
      case 'sad':
        g.lineWidth = 6; g.beginPath(); g.arc(64, my + 12, 18, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
        break;
      case 'fang':
        g.lineWidth = 6; g.beginPath(); g.moveTo(46, my - 4); g.lineTo(64, my + 6); g.lineTo(82, my - 4); g.stroke();
        g.fillStyle = '#fff';
        g.beginPath(); g.moveTo(56, my + 1); g.lineTo(60, my + 12); g.lineTo(64, my + 1); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(66, my + 1); g.lineTo(70, my + 12); g.lineTo(74, my + 1); g.closePath(); g.fill();
        break;
    }
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    return tex;
  }

  function buildAccessories(group, cfg, dims) {
    const items = [];
    const add = (mesh, px, py, pz, rx = 0, ry = 0, rz = 0) => {
      mesh.position.set(px, py, pz);
      mesh.rotation.set(rx, ry, rz);
      group.add(mesh);
      items.push(mesh);
      return mesh;
    };

    /* Причёска */
    const hair = catItem('hair', cfg.hair);
    if (hair.style !== 'none') {
      const hm = mat(hair.color || 0x4a3120);
      const hs = dims.headW;
      if (hair.style === 'short') {
        add(new THREE.Mesh(new THREE.BoxGeometry(hs * 1.04, hs * 0.35, hs * 1.04), hm), 0, dims.headY + hs * 0.5, 0);
      } else if (hair.style === 'long') {
        add(new THREE.Mesh(new THREE.BoxGeometry(hs * 1.04, hs * 0.35, hs * 1.04), hm), 0, dims.headY + hs * 0.5, 0);
        add(new THREE.Mesh(new THREE.BoxGeometry(hs * 1.04, hs * 1.1, hs * 0.28), hm), 0, dims.headY - hs * 0.3, -hs * 0.45);
      } else if (hair.style === 'mohawk') {
        add(new THREE.Mesh(new THREE.BoxGeometry(hs * 0.16, hs * 0.55, hs * 1.0), hm), 0, dims.headY + hs * 0.62, 0);
      } else if (hair.style === 'afro') {
        add(new THREE.Mesh(new THREE.SphereGeometry(hs * 0.72, 8, 8), hm), 0, dims.headY + hs * 0.35, 0);
      }
    }

    /* Шапка */
    const hat = catItem('hat', cfg.hat);
    const hy = dims.headY + dims.headW * 0.5;
    if (hat.style === 'cap') {
      add(new THREE.Mesh(new THREE.BoxGeometry(dims.headW * 1.06, dims.headW * 0.4, dims.headW * 1.06), mat(hat.color)), 0, hy + dims.headW * 0.16, 0);
      add(new THREE.Mesh(new THREE.BoxGeometry(dims.headW * 0.9, dims.headW * 0.08, dims.headW * 0.5), mat(hat.color)), 0, hy + dims.headW * 0.02, dims.headW * 0.72);
    } else if (hat.style === 'tophat') {
      add(new THREE.Mesh(new THREE.CylinderGeometry(dims.headW * 0.75, dims.headW * 0.75, dims.headW * 0.06, 12), mat(hat.color)), 0, hy, 0);
      add(new THREE.Mesh(new THREE.CylinderGeometry(dims.headW * 0.48, dims.headW * 0.48, dims.headW * 0.75, 12), mat(hat.color)), 0, hy + dims.headW * 0.38, 0);
    } else if (hat.style === 'crown') {
      const gold = new THREE.MeshLambertMaterial({ color: hat.color, emissive: 0x554400 });
      add(new THREE.Mesh(new THREE.CylinderGeometry(dims.headW * 0.55, dims.headW * 0.6, dims.headW * 0.3, 8, 1, true), gold), 0, hy + dims.headW * 0.1, 0);
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI / 2) * i;
        add(new THREE.Mesh(new THREE.ConeGeometry(dims.headW * 0.12, dims.headW * 0.25, 4), gold),
          Math.cos(a) * dims.headW * 0.45, hy + dims.headW * 0.32, Math.sin(a) * dims.headW * 0.45);
      }
    } else if (hat.style === 'horns') {
      [-1, 1].forEach(s => {
        add(new THREE.Mesh(new THREE.ConeGeometry(dims.headW * 0.14, dims.headW * 0.5, 6), mat(hat.color)),
          s * dims.headW * 0.42, hy + dims.headW * 0.15, 0, 0, 0, s * 0.5);
      });
    } else if (hat.style === 'halo') {
      const h = new THREE.Mesh(new THREE.TorusGeometry(dims.headW * 0.42, dims.headW * 0.06, 8, 24),
        new THREE.MeshLambertMaterial({ color: hat.color, emissive: 0x888855 }));
      h.rotation.x = Math.PI / 2;
      add(h, 0, hy + dims.headW * 0.35, 0);
    } else if (hat.style === 'beanie') {
      add(new THREE.Mesh(new THREE.SphereGeometry(dims.headW * 0.55, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(hat.color)), 0, hy - dims.headW * 0.02, 0);
      add(new THREE.Mesh(new THREE.SphereGeometry(dims.headW * 0.09, 6, 6), mat(0xffffff)), 0, hy + dims.headW * 0.55, 0);
    } else if (hat.style === 'viking') {
      add(new THREE.Mesh(new THREE.SphereGeometry(dims.headW * 0.56, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(hat.color)), 0, hy - dims.headW * 0.05, 0);
      [-1, 1].forEach(s => {
        add(new THREE.Mesh(new THREE.ConeGeometry(dims.headW * 0.18, dims.headW * 0.42, 8), mat(0xf5f6fa)),
          s * dims.headW * 0.6, hy + dims.headW * 0.05, 0, 0, 0, s * 1.1);
      });
    }

    /* Очки */
    const gl = catItem('glasses', cfg.glasses);
    if (gl.style !== 'none') {
      const gy = dims.headY + dims.headW * 0.08;
      if (gl.style === 'shades') {
        add(new THREE.Mesh(new THREE.BoxGeometry(dims.headW * 0.92, dims.headW * 0.2, dims.headW * 0.1), mat(gl.color)), 0, gy, dims.headW * 0.5);
      } else if (gl.style === 'round') {
        [-1, 1].forEach(s => {
          add(new THREE.Mesh(new THREE.TorusGeometry(dims.headW * 0.16, dims.headW * 0.03, 6, 16), mat(0x2d3436)),
            s * dims.headW * 0.24, gy, dims.headW * 0.5);
          add(new THREE.Mesh(new THREE.CircleGeometry(dims.headW * 0.15, 16), new THREE.MeshLambertMaterial({ color: gl.color, transparent: true, opacity: 0.55 })),
            s * dims.headW * 0.24, gy, dims.headW * 0.51);
        });
      } else if (gl.style === 'vr') {
        add(new THREE.Mesh(new THREE.BoxGeometry(dims.headW * 1.0, dims.headW * 0.42, dims.headW * 0.35), mat(gl.color)), 0, gy, dims.headW * 0.38);
        add(new THREE.Mesh(new THREE.BoxGeometry(dims.headW * 0.8, dims.headW * 0.1, dims.headW * 0.05), mat(0x00cec9)), 0, gy, dims.headW * 0.58);
      } else if (gl.style === 'monocle') {
        add(new THREE.Mesh(new THREE.TorusGeometry(dims.headW * 0.15, dims.headW * 0.025, 6, 16), mat(gl.color)),
          dims.headW * 0.24, gy, dims.headW * 0.5);
      }
    }

    /* Маска */
    const mk = catItem('mask', cfg.mask);
    if (mk.style === 'bandit') {
      add(new THREE.Mesh(new THREE.BoxGeometry(dims.headW * 1.01, dims.headW * 0.3, dims.headW * 0.1), mat(mk.color)),
        0, dims.headY - dims.headW * 0.1, dims.headW * 0.5);
    } else if (mk.style === 'hockey') {
      add(new THREE.Mesh(new THREE.BoxGeometry(dims.headW * 1.04, dims.headW * 0.9, dims.headW * 0.08),
        new THREE.MeshLambertMaterial({ color: mk.color, transparent: true, opacity: 0.9 })),
        0, dims.headY, dims.headW * 0.52);
    }

    /* Спина: рюкзак / крылья / ранец */
    const bk = catItem('back', cfg.back);
    if (bk.style === 'backpack') {
      add(new THREE.Mesh(new THREE.BoxGeometry(dims.torsoW * 0.7, dims.torsoH * 0.6, dims.torsoW * 0.35), mat(bk.color)),
        0, dims.torsoY, -dims.torsoD / 2 - dims.torsoW * 0.16);
    } else if (bk.style === 'jetpack') {
      [-1, 1].forEach(s => {
        add(new THREE.Mesh(new THREE.CylinderGeometry(dims.torsoW * 0.14, dims.torsoW * 0.14, dims.torsoH * 0.7, 8), mat(bk.color)),
          s * dims.torsoW * 0.22, dims.torsoY, -dims.torsoD / 2 - dims.torsoW * 0.2);
      });
    } else if (bk.style === 'wings' || bk.style === 'dragon') {
      const wm = mat(bk.color, bk.style === 'dragon' ? { side: THREE.DoubleSide } : { transparent: true, opacity: 0.85, side: THREE.DoubleSide });
      [-1, 1].forEach(s => {
        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.lineTo(s * 1.1, 0.55);
        shape.lineTo(s * 1.35, -0.15);
        shape.lineTo(s * 0.7, -0.6);
        shape.lineTo(0, -0.3);
        shape.closePath();
        const geo = new THREE.ShapeGeometry(shape);
        const wing = new THREE.Mesh(geo, wm);
        wing.position.set(s * dims.torsoW * 0.3, dims.torsoY + dims.torsoH * 0.25, -dims.torsoD / 2 - 0.05);
        wing.name = s > 0 ? 'wingR' : 'wingL';
        group.add(wing);
        items.push(wing);
      });
    }
    return items;
  }

  /* dims — габариты, зависящие от типа тела */
  function computeDims(cfg) {
    const body = catItem('body', cfg.body);
    const p = body.params;
    const torsoW = 0.85 * p.torsoW;
    const torsoH = 1.1 * p.torsoH;
    const torsoD = 0.5 * p.torsoW;
    const legH = (1.0 * (p.legH || 1)) * 0.95;
    const armH = 1.05;
    const headW = 0.62 * (p.headScale || 1);
    return {
      p, torsoW, torsoH, torsoD, legH, armH, headW,
      headY: torsoH + legH + headW * 0.5 + 0.02,
      torsoY: legH + torsoH / 2,
      armY: legH + torsoH - armH / 2,
    };
  }

  function build(cfg) {
    const group = new THREE.Group();
    const dims = computeDims(cfg);
    const skin = catItem('skin', cfg.skin).color;
    const shirt = catItem('shirt', cfg.shirt);
    const pants = catItem('pants', cfg.pants);
    const shoes = catItem('shoes', cfg.shoes);
    const p = dims.p;
    const { torsoW, torsoD } = dims;

    const legW = 0.3 * p.legW;
    const armW = 0.24 * p.armW;
    const hipW = torsoW + p.hip * 0.6;

    /* Ноги (пивоты сверху) */
    const legGeo = new THREE.BoxGeometry(legW, dims.legH, legW);
    const legPivotY = dims.legH / 2;
    const legs = {};
    [-1, 1].forEach(s => {
      const pivot = new THREE.Group();
      pivot.position.set(s * (hipW / 2 - legW / 2 - 0.02), dims.legH, 0);
      const leg = new THREE.Mesh(legGeo, mat(pants.color));
      leg.position.y = -legPivotY;
      leg.castShadow = true;
      pivot.add(leg);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(legW * 1.1, 0.16, legW * 1.5), mat(shoes.color));
      shoe.position.set(0, -dims.legH + 0.06, 0.06);
      pivot.add(shoe);
      group.add(pivot);
      legs[s] = pivot;
    });

    /* Торс */
    const torso = new THREE.Mesh(new THREE.BoxGeometry(torsoW, dims.torsoH, torsoD), mat(shirt.color));
    torso.position.y = dims.torsoY;
    torso.castShadow = true;
    group.add(torso);

    /* Детали одежды */
    if (shirt.dress) {
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(torsoW * 0.55, torsoW * 0.9, dims.legH * 0.55, 10), mat(shirt.color));
      skirt.position.y = dims.legH + dims.torsoH * 0.2 - dims.legH * 0.28;
      group.add(skirt);
    }
    if (shirt.collar) {
      const collar = new THREE.Mesh(new THREE.BoxGeometry(torsoW * 0.9, 0.1, torsoD * 1.05), mat(0xffffff));
      collar.position.y = dims.legH + dims.torsoH - 0.08;
      group.add(collar);
    }
    if (shirt.tie) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.05), mat(0xc0392b));
      tie.position.set(0, dims.legH + dims.torsoH - 0.32, torsoD / 2 + 0.03);
      group.add(tie);
    }
    if (shirt.armor) {
      const armor = new THREE.Mesh(new THREE.BoxGeometry(torsoW * 1.1, dims.torsoH * 0.75, torsoD * 1.16),
        new THREE.MeshLambertMaterial({ color: shirt.color, emissive: 0x151515 }));
      armor.position.y = dims.torsoY;
      group.add(armor);
    }
    if (shirt.hood) {
      const hood = new THREE.Mesh(new THREE.SphereGeometry(dims.headW * 0.62, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(shirt.color));
      hood.position.y = dims.headY + dims.headW * 0.1;
      hood.rotation.x = 0.25;
      group.add(hood);
    }

    /* Руки (пивоты у плеч) */
    const arms = {};
    [-1, 1].forEach(s => {
      const pivot = new THREE.Group();
      pivot.position.set(s * (torsoW / 2 + armW / 2 + 0.03), dims.armY + dims.armH / 2 - 0.1, 0);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(armW, dims.armH, armW), mat(skin));
      arm.position.y = -dims.armH / 2 + 0.1;
      arm.castShadow = true;
      pivot.add(arm);
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(armW * 1.15, dims.armH * 0.45, armW * 1.15), mat(shirt.color));
      sleeve.position.y = -dims.armH * 0.25 + 0.1;
      pivot.add(sleeve);
      group.add(pivot);
      arms[s] = pivot;
    });

    /* Голова — с лицевой текстурой спереди */
    const headShape = catItem('head', cfg.head).shape;
    const headSize = dims.headW;
    const faceTex = makeFaceTexture(cfg.eyes, cfg.mouth, skin);
    const headMats = [
      mat(skin), mat(skin), mat(skin), mat(skin),
      new THREE.MeshLambertMaterial({ map: faceTex }), mat(skin),
    ];
    let headGeo;
    if (headShape === 'square') headGeo = new THREE.BoxGeometry(headSize * 1.08, headSize * 1.08, headSize * 1.08);
    else if (headShape === 'blocky') headGeo = new THREE.BoxGeometry(headSize * 1.18, headSize * 0.95, headSize);
    else headGeo = new THREE.BoxGeometry(headSize, headSize, headSize);
    const head = new THREE.Mesh(headGeo, headMats);
    head.position.y = dims.headY;
    head.castShadow = true;
    group.add(head);

    /* Аксессуары */
    buildAccessories(group, cfg, dims);

    group.userData.dims = dims;
    group.userData.parts = { head, torso, legL: legs[-1], legR: legs[1], armL: arms[-1], armR: arms[1] };
    group.userData.config = JSON.parse(JSON.stringify(cfg));

    /* Общая высота для физики */
    group.userData.height = dims.legH + dims.torsoH + dims.headW;
    group.userData.width = Math.max(torsoW, hipW) * 0.9;

    return group;
  }

  /* Анимация персонажа: t — глобальное время, state — {moving, running, grounded, vy} */
  function animate(group, t, state, dt) {
    const parts = group.userData.parts;
    if (!parts) return;
    const speed = state.running ? 11 : 7;
    const swing = state.moving ? Math.sin(t * speed) * (state.running ? 1.0 : 0.65) : 0;
    const dampen = state.moving ? 1 : 0.12;
    const idle = Math.sin(t * 2) * 0.05;

    if (!state.grounded) {
      parts.armL.rotation.x = -2.6; parts.armR.rotation.x = -2.6;
      parts.legL.rotation.x = -0.4 + Math.sin(t * 9) * 0.15;
      parts.legR.rotation.x = 0.4 - Math.sin(t * 9) * 0.15;
    } else {
      parts.armL.rotation.x = (swing + idle) * dampen;
      parts.armR.rotation.x = (-swing + idle) * dampen;
      parts.legL.rotation.x = -swing * dampen;
      parts.legR.rotation.x = swing * dampen;
    }
    parts.armL.rotation.z = 0.06 + (state.moving ? 0 : idle * 0.5);
    parts.armR.rotation.z = -0.06 - (state.moving ? 0 : idle * 0.5);

    const wl = group.getObjectByName('wingL');
    const wr = group.getObjectByName('wingR');
    if (wl && wr) {
      const flap = Math.sin(t * 8) * 0.35 + 0.3;
      wl.rotation.y = -flap; wr.rotation.y = flap;
    }
  }

  function randomConfig() {
    const pick = (cat) => {
      const items = CATALOG[cat];
      return items[Math.floor(Math.random() * items.length)].id;
    };
    const cfg = {
      body: pick('body'), skin: pick('skin'), head: pick('head'),
      eyes: pick('eyes'), mouth: pick('mouth'), hair: pick('hair'),
      shirt: pick('shirt'), pants: pick('pants'), shoes: pick('shoes'),
      hat: pick('hat'), glasses: pick('glasses'), mask: pick('mask'), back: pick('back'),
    };
    return cfg;
  }

  const BOT_NAMES = ['Кубик', 'Пиксель', 'Воксель', 'Блум', 'Спарк', 'Тостер', 'Дракоша', 'Гром', 'Нео', 'Мята',
    'Байт', 'Вжух', 'Кекс', 'Шустрик', 'Астра', 'Пламя', 'Лунокот', 'Флэш', 'Зигзаг', 'Мару', 'Тимка', 'Юки',
    'Пингвин', 'Сова', 'Ракета', 'Комета', 'Тучка', 'Барс', 'Хрум', 'Чипс'];

  function randomBotName(used) {
    let name, guard = 0;
    do { name = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)] + (Math.random() < 0.4 ? Math.floor(Math.random() * 99) : ''); guard++; }
    while (used && used.has(name) && guard < 50);
    return name;
  }

  return { build, animate, computeDims, randomConfig, randomBotName, makeFaceTexture };
})();
