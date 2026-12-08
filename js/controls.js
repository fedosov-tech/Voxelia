/* ================= VOXELIA — управление (камера, мышь, Shift Lock) ================= */
'use strict';

/*
 * Controls: pointer-lock камера от третьего лица.
 * yaw/pitch — углы камеры, distance — зум колесом.
 * shiftLock — курсор в центре, персонаж поворачивается за камерой.
 */
class Controls {
  constructor(canvas, camera) {
    this.canvas = canvas;
    this.camera = camera;
    this.keys = {};
    this.yaw = 0;
    this.pitch = -0.25;
    this.distance = 9;
    this.targetDistance = 9;
    this.shiftLockActive = false;
    this.locked = false;
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.sensitivity = 8;
    this.shiftLockEnabled = true;
    this.zoomMin = 2.5;
    this.zoomMax = 18;
    this.onInteract = null;
    this.onAttack = null;
    this._bind();
  }

  _bind() {
    document.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys[e.code] = true;
      if (e.code === 'Tab') e.preventDefault();
      if (e.code === 'Space') this.jumpEdge = true;
      if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && this.shiftLockEnabled) {
        this.toggleLock = !this.toggleLock;
        if (typeof UI !== 'undefined' && UI.toast) UI.toast(this.toggleLock ? '🔒 Shift Lock: ВКЛ' : '🔓 Shift Lock: ВЫКЛ');
      }
      if (this.onKeyDown) this.onKeyDown(e);
    });
    document.addEventListener('keyup', (e) => { this.keys[e.code] = false; if (this.onKeyUp) this.onKeyUp(e); });
    window.addEventListener('blur', () => { this.keys = {}; });

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.locked) { this.requestLock(); return; }
      if (e.button === 0 && this.onAttack) this.onAttack();
    });

    document.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      this.mouseDX += e.movementX || 0;
      this.mouseDY += e.movementY || 0;
    });

    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
      if (this.onLockChange) this.onLockChange(this.locked);
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.targetDistance += Math.sign(e.deltaY) * 1.2;
      this.targetDistance = Math.max(this.zoomMin, Math.min(this.zoomMax, this.targetDistance));
    }, { passive: false });

    this.canvas.addEventListener('contextmenu', e => e.preventDefault());
  }

  requestLock() {
    Audio2.init(); Audio2.resume();
    this.canvas.requestPointerLock && this.canvas.requestPointerLock();
  }

  releaseLock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  applySettings(s) {
    this.sensitivity = s.sensitivity;
    this.shiftLockEnabled = s.shiftLock;
    this.zoomMin = s.zoomMin;
    this.zoomMax = s.zoomMax;
    this.targetDistance = Math.max(s.zoomMin, Math.min(s.zoomMax, this.targetDistance));
  }

  update(dt, playerPos, playerGroup, opts = {}) {
    const sens = 0.0012 + this.sensitivity * 0.00022;
    this.yaw -= this.mouseDX * sens;
    this.pitch -= this.mouseDY * sens;
    this.pitch = Math.max(-1.25, Math.min(0.55, this.pitch));
    this.mouseDX = 0; this.mouseDY = 0;

    this.distance += (this.targetDistance - this.distance) * Math.min(1, dt * 12);

    /* Shift Lock: удержание Shift или постоянный режим */
    const wantLock = this.shiftLockEnabled && this.toggleLock;
    if (wantLock !== this.shiftLockActive) {
      this.shiftLockActive = wantLock;
      if (this.onShiftLock) this.onShiftLock(wantLock);
    }

    /* Позиция камеры */
    const focus = new THREE.Vector3(playerPos.x, playerPos.y + 1.6, playerPos.z);
    const off = new THREE.Vector3(
      Math.sin(this.yaw) * Math.cos(this.pitch),
      -Math.sin(this.pitch),
      Math.cos(this.yaw) * Math.cos(this.pitch)
    ).multiplyScalar(this.distance);
    this.camera.position.copy(focus).add(off);
    if (this.camera.position.y < 0.4) this.camera.position.y = 0.4;
    this.camera.lookAt(focus);

    /* Персонаж смотрит по движению или за камерой при shift lock */
    if (playerGroup) {
      let targetYaw = playerGroup.rotation.y;
      if (this.shiftLockActive || opts.forceLookYaw) {
        targetYaw = this.yaw + Math.PI;
      } else if (this.moveVec) {
        targetYaw = Math.atan2(this.moveVec.x, this.moveVec.z);
      }
      /* плавный поворот */
      let diff = targetYaw - playerGroup.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playerGroup.rotation.y += diff * Math.min(1, dt * 14);
    }
  }

  /* Вектор движения относительно камеры */
  getMoveVec() {
    let x = 0, z = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) z += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) z -= 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) x -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) x += 1;
    if (!x && !z) { this.moveVec = null; return null; }
    const len = Math.hypot(x, z);
    x /= len; z /= len;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const wx = x * cos - z * sin;
    const wz = -x * sin - z * cos;
    this.moveVec = { x: wx, z: wz };
    return this.moveVec;
  }

  isRunning() {
    return !!(this.keys['ControlLeft'] || this.keys['ControlRight']);
  }
  isJumping() { return !!this.keys['Space']; }
  isInventoryKey() { return !!this.keys['Tab']; }
  toggleLock = false;
}
