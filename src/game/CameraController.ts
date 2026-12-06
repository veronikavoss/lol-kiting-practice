import * as THREE from 'three';
import { ARENA_HALF_SIZE } from './constants';

export class CameraController {
  public camera: THREE.PerspectiveCamera;
  public locked = true;
  private targetX = 0;
  private targetZ = 0;
  private zoom = 1.0;

  private isMiddleDragging = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private mouseX = 0;
  private mouseY = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(40, aspect, 0.5, 160);
    this.applyCameraTransform();
  }

  public resize(width: number, height: number): void {
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  public toggleLock(): boolean {
    this.locked = !this.locked;
    return this.locked;
  }

  public handleWheel(deltaY: number): void {
    this.zoom = Math.max(0.65, Math.min(1.4, this.zoom + (deltaY > 0 ? 0.08 : -0.08)));
  }

  public startMiddleDrag(clientX: number, clientY: number): void {
    this.isMiddleDragging = true;
    this.lastDragX = clientX;
    this.lastDragY = clientY;
    this.locked = false;
  }

  public stopMiddleDrag(): void {
    this.isMiddleDragging = false;
  }

  public handleMouseMove(clientX: number, clientY: number): void {
    this.mouseX = clientX;
    this.mouseY = clientY;
    if (this.isMiddleDragging) {
      const dx = clientX - this.lastDragX;
      const dy = clientY - this.lastDragY;
      this.lastDragX = clientX;
      this.lastDragY = clientY;
      this.targetX -= dx * 0.032;
      this.targetZ -= dy * 0.032;
      this.clampTarget();
    }
  }

  public update(
    dt: number,
    playerX: number,
    playerZ: number,
    centerHeld: boolean,
    edgePanEnabled: boolean,
    pointerOverHud: boolean
  ): void {
    if (this.locked || centerHeld) {
      const lerp = 1 - Math.exp(-16 * dt);
      this.targetX += (playerX - this.targetX) * lerp;
      this.targetZ += (playerZ - this.targetZ) * lerp;
    } else if (edgePanEnabled && !pointerOverHud && !this.isMiddleDragging) {
      const margin = 22;
      const panSpeed = 19 * dt;
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (this.mouseX < margin) this.targetX -= panSpeed;
      else if (this.mouseX > w - margin) this.targetX += panSpeed;
      if (this.mouseY < margin) this.targetZ -= panSpeed;
      else if (this.mouseY > h - margin) this.targetZ += panSpeed;
      this.clampTarget();
    }

    this.applyCameraTransform();
  }

  private clampTarget(): void {
    const limit = ARENA_HALF_SIZE + 2;
    this.targetX = Math.max(-limit, Math.min(limit, this.targetX));
    this.targetZ = Math.max(-limit, Math.min(limit, this.targetZ));
  }

  private applyCameraTransform(): void {
    const height = 18.5 * this.zoom;
    const zOffset = 13.5 * this.zoom;
    this.camera.position.set(this.targetX, height, this.targetZ + zOffset);
    this.camera.lookAt(this.targetX, 0.3, this.targetZ);
  }
}
