import * as THREE from 'three';
import { KeyBindings, TargetChampOnlyMode } from '../types/game';
import { CameraController } from './CameraController';
import { SimUnit } from './entities';

export interface InputCallbacks {
  onMoveOrder: (x: number, z: number) => void;
  onAttackTargetOrder: (unit: SimUnit) => void;
  onAttackMoveOrder: (x: number, z: number) => void;
  onStopOrder: () => void;
  onSkillCast: (slot: 'Q' | 'W' | 'E' | 'R' | 'D' | 'F', cursorX: number, cursorZ: number) => void;
  onToggleCameraLock: () => void;
  onUnlockAudio: () => void;
  onPlaceDummy: (x: number, z: number) => void;
  onToggleDummyPlacement: () => void;
}

export class InputManager {
  private domElement: HTMLElement;
  private cameraCtrl: CameraController;
  private callbacks: InputCallbacks;

  private raycaster = new THREE.Raycaster();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private ndc = new THREE.Vector2();

  public keybinds: KeyBindings;
  public targetChampOnlyMode: TargetChampOnlyMode = 'toggle';
  public attackMoveOnCursor = true;

  public isAttackMoveAiming = false;
  public pendingSkillSlot: 'Q' | 'W' | 'E' | 'R' | 'D' | 'F' | null = null;
  public isDummyPlacing = false;
  public isTargetChampionsOnly = false;
  public isCenterCameraHeld = false;
  public pointerOverHud = false;

  public cursorWorldX = 0;
  public cursorWorldZ = 0;
  private mouseClientX = 0;
  private mouseClientY = 0;

  private unitsProvider: () => SimUnit[];
  private attached = false;

  constructor(
    domElement: HTMLElement,
    cameraCtrl: CameraController,
    keybinds: KeyBindings,
    unitsProvider: () => SimUnit[],
    callbacks: InputCallbacks
  ) {
    this.domElement = domElement;
    this.cameraCtrl = cameraCtrl;
    this.keybinds = { ...keybinds };
    this.unitsProvider = unitsProvider;
    this.callbacks = callbacks;
    this.attach();
  }

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
    e.stopPropagation();
  };

  private onMouseDown = (e: MouseEvent): void => {
    this.callbacks.onUnlockAudio();
    this.mouseClientX = e.clientX;
    this.mouseClientY = e.clientY;
    this.updateWorldCursor();

    // Prevent browser back/forward on Mouse4/Mouse5 and autoscroll on middle mouse
    if (e.button === 1 || e.button === 3 || e.button === 4) {
      e.preventDefault();
    }

    // Ignore world clicks when pointer is over HUD widgets
    const targetEl = e.target as HTMLElement | null;
    if (targetEl && targetEl.closest('[data-hud="true"]')) {
      return;
    }

    if (e.button === 1) {
      this.cameraCtrl.startMiddleDrag(e.clientX, e.clientY);
      return;
    }

    // Mouse side buttons mapped to custom keybinds (e.g. Mouse3 / Mouse4)
    if (e.button === 3 || e.button === 4) {
      this.handleActionCode(`Mouse${e.button}`);
      return;
    }

    if (e.button === 0) {
      if (this.isDummyPlacing) {
        this.isDummyPlacing = false;
        this.callbacks.onPlaceDummy(this.cursorWorldX, this.cursorWorldZ);
        return;
      }
      if (this.pendingSkillSlot) {
        const slot = this.pendingSkillSlot;
        this.pendingSkillSlot = null;
        this.callbacks.onSkillCast(slot, this.cursorWorldX, this.cursorWorldZ);
        return;
      }
      if (this.isAttackMoveAiming) {
        this.isAttackMoveAiming = false;
        this.callbacks.onAttackMoveOrder(this.cursorWorldX, this.cursorWorldZ);
      }
      return;
    }

    if (e.button === 2) {
      e.preventDefault();
      if (this.isDummyPlacing) {
        this.isDummyPlacing = false;
        return;
      }
      this.isAttackMoveAiming = false;
      this.pendingSkillSlot = null;
      const hitUnit = this.pickUnitAtRay(e.clientX, e.clientY);
      if (hitUnit) {
        this.callbacks.onAttackTargetOrder(hitUnit);
      } else {
        this.callbacks.onMoveOrder(this.cursorWorldX, this.cursorWorldZ);
      }
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 1) {
      this.cameraCtrl.stopMiddleDrag();
    }
  };

  private onMouseMove = (e: MouseEvent): void => {
    this.mouseClientX = e.clientX;
    this.mouseClientY = e.clientY;
    const targetEl = e.target as HTMLElement | null;
    this.pointerOverHud = Boolean(targetEl && targetEl.closest('[data-hud="true"]'));
    this.cameraCtrl.handleMouseMove(e.clientX, e.clientY);
    this.updateWorldCursor();
  };

  private onWheel = (e: WheelEvent): void => {
    const targetEl = e.target as HTMLElement | null;
    if (targetEl && targetEl.closest('[data-hud="true"]')) return;
    this.cameraCtrl.handleWheel(e.deltaY);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    // Allow inputs inside modal text/number inputs if any
    const active = document.activeElement as HTMLElement | null;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
      if ((active as HTMLInputElement).type !== 'range' && (active as HTMLInputElement).type !== 'checkbox') {
        return;
      }
    }

    this.callbacks.onUnlockAudio();
    this.updateWorldCursor();

    if (e.code === 'Escape') {
      this.pendingSkillSlot = null;
      this.isAttackMoveAiming = false;
      this.isDummyPlacing = false;
      return;
    }

    if (e.code === this.keybinds.centerCamera) {
      e.preventDefault();
      this.isCenterCameraHeld = true;
      return;
    }

    if (e.code === this.keybinds.targetChampionsOnly) {
      e.preventDefault();
      if (e.repeat) return;
      if (this.targetChampOnlyMode === 'toggle') {
        this.isTargetChampionsOnly = !this.isTargetChampionsOnly;
      } else {
        this.isTargetChampionsOnly = true;
      }
      return;
    }

    if (e.repeat) return;
    if (this.handleActionCode(e.code)) {
      e.preventDefault();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'Escape') {
      this.pendingSkillSlot = null;
      this.isAttackMoveAiming = false;
      this.isDummyPlacing = false;
      return;
    }

    if (e.code === this.keybinds.centerCamera) {
      this.isCenterCameraHeld = false;
    }
    if (e.code === this.keybinds.targetChampionsOnly && this.targetChampOnlyMode === 'hold') {
      this.isTargetChampionsOnly = false;
    }
  };

  private onBlur = (): void => {
    this.isCenterCameraHeld = false;
    this.cameraCtrl.stopMiddleDrag();
    if (this.targetChampOnlyMode === 'hold') {
      this.isTargetChampionsOnly = false;
    }
  };

  private handleActionCode(code: string): boolean {
    if (code === this.keybinds.attackMove) {
      this.pendingSkillSlot = null;
      this.isAttackMoveAiming = true;
      return true;
    }
    if (code === this.keybinds.attackMoveClick) {
      this.pendingSkillSlot = null;
      this.isAttackMoveAiming = false;
      this.callbacks.onAttackMoveOrder(this.cursorWorldX, this.cursorWorldZ);
      return true;
    }
    if (code === this.keybinds.stop) {
      this.pendingSkillSlot = null;
      this.isAttackMoveAiming = false;
      this.callbacks.onStopOrder();
      return true;
    }
    if (code === this.keybinds.toggleCameraLock) {
      this.callbacks.onToggleCameraLock();
      return true;
    }
    if (code === this.keybinds.spawnDummy) {
      this.callbacks.onToggleDummyPlacement();
      return true;
    }
    if (code === this.keybinds.skillQ) {
      this.callbacks.onSkillCast('Q', this.cursorWorldX, this.cursorWorldZ);
      return true;
    }
    if (code === this.keybinds.skillW) {
      this.callbacks.onSkillCast('W', this.cursorWorldX, this.cursorWorldZ);
      return true;
    }
    if (code === this.keybinds.skillE) {
      this.callbacks.onSkillCast('E', this.cursorWorldX, this.cursorWorldZ);
      return true;
    }
    if (code === this.keybinds.skillR) {
      this.callbacks.onSkillCast('R', this.cursorWorldX, this.cursorWorldZ);
      return true;
    }
    if (code === this.keybinds.spellD) {
      this.callbacks.onSkillCast('D', this.cursorWorldX, this.cursorWorldZ);
      return true;
    }
    if (code === this.keybinds.spellF) {
      this.callbacks.onSkillCast('F', this.cursorWorldX, this.cursorWorldZ);
      return true;
    }
    return false;
  }

  public updateWorldCursor(): void {
    const rect = this.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.ndc.x = ((this.mouseClientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((this.mouseClientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.cameraCtrl.camera);
    const hitPoint = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.groundPlane, hitPoint)) {
      this.cursorWorldX = hitPoint.x;
      this.cursorWorldZ = hitPoint.z;
    }
  }

  /**
   * Forgiving 3D ray-to-cylinder picking so clicking moving targets at 5.0 AS feels crisp.
   */
  public pickUnitAtRay(clientX: number, clientY: number): SimUnit | null {
    const rect = this.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.cameraCtrl.camera);

    const units = this.unitsProvider();
    let best: SimUnit | null = null;
    let bestScore = Infinity;

    const unitCenter = new THREE.Vector3();
    for (const u of units) {
      if (!u.alive || u.team === 'blue') continue;
      if (this.isTargetChampionsOnly && u.kind === 'minion') continue;

      unitCenter.set(u.x, 0.75, u.z);
      const rayDist = this.raycaster.ray.distanceToPoint(unitCenter);
      const hitThreshold = u.radius * 1.45 + 0.16;
      if (rayDist <= hitThreshold) {
        // Prefer champions slightly over minions when overlapping, otherwise closest to ray
        const priorityBias = u.kind === 'minion' ? 0.12 : 0;
        const score = rayDist + priorityBias;
        if (score < bestScore) {
          bestScore = score;
          best = u;
        }
      }
    }
    return best;
  }

  public attach(): void {
    if (this.attached) return;
    this.attached = true;
    window.addEventListener('contextmenu', this.onContextMenu, true);
    document.addEventListener('contextmenu', this.onContextMenu, true);
    this.domElement.addEventListener('contextmenu', this.onContextMenu, true);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('wheel', this.onWheel, { passive: true });
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  public dispose(): void {
    if (!this.attached) return;
    this.attached = false;
    window.removeEventListener('contextmenu', this.onContextMenu, true);
    document.removeEventListener('contextmenu', this.onContextMenu, true);
    this.domElement.removeEventListener('contextmenu', this.onContextMenu, true);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }
}
