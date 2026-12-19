import * as THREE from 'three';
import { getChampionSpec, normalizeChampionId, normalizeRuneConfig, subscribeLolDb } from '../data/lolDb';
import {
  BootsId,
  ChallengeRecord,
  ChampionId,
  GameRunState,
  GameSettings,
  HudSnapshot,
  ItemId,
  KeyBindings,
  RuneConfig,
} from '../types/game';
import { AudioEngine } from './AudioEngine';
import { CameraController } from './CameraController';
import { CombatEngine, computeItemBonuses, computeRuneBonuses } from './CombatEngine';
import { ARENA_HALF_SIZE, LOL_SCALE, MAX_DUMMIES, SUMMONER_SPELLS } from './constants';
import { EnemyAIManager } from './EnemyAI';
import { EnemyChampEntity, FloatingTextItem, PlayerEntity, SimUnit } from './entities';
import { InputManager } from './InputManager';
import { buildMidlaneArena } from './MapBuilder';
import { MinionSystem } from './MinionSystem';
import { animateUnitModel, createDummyGhostModel, createPlayerModel } from './ModelFactory';
import { computeChampionStatsAtLevel } from './statCalculator';
import { TelemetryTracker } from './TelemetryTracker';
import { VfxManager } from './VfxManager';

export class GameEngine {
  private container: HTMLElement;
  private overlayCanvas: HTMLCanvasElement;
  private overlayCtx: CanvasRenderingContext2D;
  private rhythmCanvas: HTMLCanvasElement | null = null;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private cameraCtrl: CameraController;
  private crystals: THREE.Object3D[] = [];
  private dummyGhostMesh: THREE.Group;

  private audio = new AudioEngine();
  private telemetry = new TelemetryTracker();
  private vfx: VfxManager;
  private combat: CombatEngine;
  private minions: MinionSystem;
  private enemyAI: EnemyAIManager;
  private input: InputManager;

  public settings: GameSettings;
  public player: PlayerEntity;
  public gameState: GameRunState = 'ready';

  private unsubDb: (() => void) | null = null;

  private floatingTexts: FloatingTextItem[] = [];
  private challengeWave = 1;
  private challengeScore = 0;
  private challengeSurvivalSec = 0;
  private challengeGameOver = false;
  private challengeResult: ChallengeRecord | null = null;
  private challengeRecords: ChallengeRecord[] = [];
  private waveClearDelayTimer = 0;

  private rafId = 0;
  private lastFrameMs = performance.now();
  private lastHudEmitMs = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;
  private disposed = false;

  private onHudUpdate: (snapshot: HudSnapshot) => void;

  constructor(
    container: HTMLElement,
    overlayCanvas: HTMLCanvasElement,
    initialSettings: GameSettings,
    initialKeybinds: KeyBindings,
    onHudUpdate: (snapshot: HudSnapshot) => void
  ) {
    this.container = container;
    this.overlayCanvas = overlayCanvas;
    this.overlayCtx = overlayCanvas.getContext('2d')!;
    this.settings = {
      ...initialSettings,
      equippedItems: [...initialSettings.equippedItems],
      enemyConfig: {
        ...initialSettings.enemyConfig,
        equippedItems: [...initialSettings.enemyConfig.equippedItems],
        runes: normalizeRuneConfig(initialSettings.enemyConfig.runes),
      },
      enemySlots: (initialSettings.enemySlots || [initialSettings.enemyConfig]).map((slot) => ({
        ...slot,
        equippedItems: [...slot.equippedItems],
        runes: normalizeRuneConfig(slot.runes),
      })),
      runes: normalizeRuneConfig(initialSettings.runes),
    };
    this.onHudUpdate = onHudUpdate;
    this.challengeRecords = TelemetryTracker.loadChallengeRecords();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.cameraCtrl = new CameraController(width / height);

    const built = buildMidlaneArena(this.scene);
    this.crystals = built.crystals;

    this.vfx = new VfxManager(this.scene);
    this.player = this.createPlayer(this.settings.championId);
    this.scene.add(this.player.mesh);

    this.minions = new MinionSystem(this.scene, this.vfx);
    this.enemyAI = new EnemyAIManager(this.scene, this.vfx);
    this.dummyGhostMesh = createDummyGhostModel();
    this.scene.add(this.dummyGhostMesh);

    this.combat = new CombatEngine({
      player: this.player,
      settings: this.settings,
      audio: this.audio,
      vfx: this.vfx,
      telemetry: this.telemetry,
      getAllUnits: () => this.getAllUnits(),
      getEnemyUnits: (championsOnly) => this.getEnemyUnits(championsOnly),
      addFloatingText: (x, y, z, text, color, scale = 1) =>
        this.addFloatingText(x, y, z, text, color, scale),
      onChampionHitByPlayer: () => {
        this.minions.notifyPlayerAttackedEnemyChamp(this.player);
      },
      onEnemyKilled: (unit, byPlayer) => this.handleEnemyKilled(unit, byPlayer),
    });

    this.input = new InputManager(
      this.renderer.domElement,
      this.cameraCtrl,
      initialKeybinds,
      () => this.getAllUnits(),
      {
        onMoveOrder: (x, z) => {
          if (this.gameState !== 'playing') return;
          this.vfx.spawnClickMarker(x, z, false);
          this.audio.playMoveClick(false);
          this.combat.issueMoveOrder(x, z);
        },
        onAttackTargetOrder: (unit) => {
          if (this.gameState !== 'playing') return;
          this.vfx.spawnClickMarker(unit.x, unit.z, true);
          this.audio.playMoveClick(true);
          this.combat.issueAttackTargetOrder(unit);
        },
        onAttackMoveOrder: (x, z) => {
          if (this.gameState !== 'playing') return;
          this.vfx.spawnClickMarker(x, z, true);
          this.audio.playMoveClick(true);
          this.combat.issueAttackMoveOrder(x, z, this.input.isTargetChampionsOnly);
        },
        onStopOrder: () => {
          if (this.gameState !== 'playing') return;
          this.combat.issueStopOrder();
        },
        onSkillCast: (slot, cx, cz) => {
          if (this.gameState !== 'playing') return;
          this.combat.castSkill(slot, cx, cz);
        },
        onToggleCameraLock: () => {
          this.cameraCtrl.toggleLock();
          this.emitHudSnapshot();
        },
        onUnlockAudio: () => {
          this.audio.unlock();
        },
        onPlaceDummy: (x, z) => {
          this.handlePlaceDummyAt(x, z);
        },
        onToggleDummyPlacement: () => {
          this.toggleDummyPlacement();
        },
      }
    );

    this.input.targetChampOnlyMode = this.settings.targetChampOnlyMode;
    this.input.attackMoveOnCursor = this.settings.attackMoveOnCursor;
    this.audio.setVolume(this.settings.volume);
    this.audio.setMuted(this.settings.muted);

    this.applyModeSetup();
    this.unsubDb = subscribeLolDb(() => {
      this.syncPlayerStats(this.gameState === 'ready');
      if (this.settings.mode === 'sandbox') {
        this.enemyAI.syncSandboxRoster(this.settings, this.gameState === 'ready');
      }
      this.emitHudSnapshot();
    });
    window.addEventListener('resize', this.handleResize);
    this.handleResize();
    this.emitHudSnapshot();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public setRhythmCanvas(canvas: HTMLCanvasElement | null): void {
    this.rhythmCanvas = canvas;
  }

  public startGame(): void {
    this.audio.unlock();
    this.gameState = 'playing';
    this.telemetry.reset();
    this.emitHudSnapshot();
  }

  public toggleDummyPlacement(): void {
    if (this.settings.mode !== 'sandbox') return;
    this.audio.unlock();
    if (this.input.isDummyPlacing) {
      this.input.isDummyPlacing = false;
      this.emitHudSnapshot();
      return;
    }
    if (this.enemyAI.getDummyCount() >= MAX_DUMMIES) {
      this.addFloatingText(
        this.player.x,
        2.3,
        this.player.z,
        `허수아비 최대 ${MAX_DUMMIES}마리!`,
        '#f2c94c',
        1.05
      );
      this.emitHudSnapshot();
      return;
    }
    this.input.isDummyPlacing = true;
    this.input.isAttackMoveAiming = false;
    this.input.pendingSkillSlot = null;
    this.emitHudSnapshot();
  }

  public clearDummies(): void {
    this.enemyAI.clearDummies();
    this.input.isDummyPlacing = false;
    this.emitHudSnapshot();
  }

  private handlePlaceDummyAt(x: number, z: number): void {
    if (this.settings.mode !== 'sandbox') return;
    const cx = Math.max(-ARENA_HALF_SIZE, Math.min(ARENA_HALF_SIZE, x));
    const cz = Math.max(-ARENA_HALF_SIZE, Math.min(ARENA_HALF_SIZE, z));
    const level = this.settings.playerLevel ?? 18;
    const ok = this.enemyAI.placeDummyAt(cx, cz, level);
    if (ok) {
      const cnt = this.enemyAI.getDummyCount();
      this.audio.playMoveClick(false);
      this.vfx.spawnBurst(cx, 0.7, cz, 0xf2c94c, 12, 4.0);
      this.addFloatingText(cx, 2.2, cz, `허수아비 Lv.${level} (${cnt}/${MAX_DUMMIES})`, '#f2c94c', 1.0);
    } else {
      this.addFloatingText(cx, 2.2, cz, `허수아비 최대 ${MAX_DUMMIES}마리!`, '#ff7b89', 1.05);
    }
    this.emitHudSnapshot();
  }

  public pauseToReady(): void {
    this.gameState = 'ready';
    this.input.pendingSkillSlot = null;
    this.input.isAttackMoveAiming = false;
    this.input.isDummyPlacing = false;
    this.applyModeSetup();
    this.emitHudSnapshot();
  }

  public triggerSkillFromHud(slot: 'Q' | 'W' | 'E' | 'R' | 'D' | 'F'): void {
    this.audio.unlock();
    if (this.gameState !== 'playing') return;

    const spec = getChampionSpec(this.player.championId);

    // Passive skills cannot be manually cast
    if (slot === 'W' && this.player.championId === 'vayne') return;

    // Instant self-cast / toggle / buff skills fire immediately on click
    const isInstant =
      slot === 'D' ||
      (this.player.championId === 'jinx' && slot === 'Q') ||
      (this.player.championId === 'kogmaw' && slot === 'W') ||
      (this.player.championId === 'vayne' && slot === 'R') ||
      (!spec.isSignature && (slot === 'Q' || slot === 'R'));

    if (isInstant) {
      this.input.pendingSkillSlot = null;
      this.combat.castSkill(slot, this.player.x, this.player.z);
      this.emitHudSnapshot();
      return;
    }

    // Directional / ground / targeted skills enter click-to-aim mode (toggle off if clicked again)
    if (this.input.pendingSkillSlot === slot) {
      this.input.pendingSkillSlot = null;
    } else {
      this.input.pendingSkillSlot = slot;
      this.input.isAttackMoveAiming = false;
    }
    this.emitHudSnapshot();
  }

  private createPlayer(championId: ChampionId): PlayerEntity {
    const normId = normalizeChampionId(championId);
    const spec = getChampionSpec(normId);
    const scaled = computeChampionStatsAtLevel(spec, this.settings.playerLevel ?? 18);
    const itemBonus = computeItemBonuses(this.settings.equippedItems, this.settings.equippedBoots);
    const runeBonus = computeRuneBonuses(this.settings.runes);
    const totalMaxHp = Math.round(scaled.maxHp + itemBonus.hp + runeBonus.bonusHp);
    const totalMaxMp = Math.round(scaled.maxMp + itemBonus.mp);
    const mesh = createPlayerModel(normId, spec.accentColor, spec.attackType === 'MELEE');
    const startX = -4.2;
    const startZ = 4.2;
    mesh.position.set(startX, 0, startZ);

    return {
      id: 'player',
      kind: 'player',
      team: 'blue',
      label: spec.name,
      championId: normId,
      x: startX,
      z: startZ,
      vx: 0,
      vz: 0,
      rotationY: Math.PI * 0.75,
      radius: 0.48,
      hp: totalMaxHp,
      maxHp: totalMaxHp,
      armor: Math.round(scaled.armor + itemBonus.armor),
      mr: Math.round(scaled.mr + itemBonus.mr),
      mp: totalMaxMp,
      maxMp: totalMaxMp,
      alive: true,
      mesh,
      hitFlashTimer: 0,
      attackRecoil: 0,
      slowTimer: 0,
      slowFactor: 0,
      rootedTimer: 0,
      stunTimer: 0,
      shredTimer: 0,
      silverStacks: 0,
      silverStackTimer: 0,
      ptaStacks: 0,
      ptaExposedTimer: 0,
      targetX: startX,
      targetZ: startZ,
      hasMoveOrder: false,
      targetUnitId: null,
      attackMoveTargetPos: null,
      attackPhase: 'READY',
      windupTimer: 0,
      windupDuration: 0.08,
      cooldownTimer: 0,
      cooldownDuration: 0.3,
      lastWindupFinishTimeMs: 0,
      cancelScoredForCurrentAuto: false,
      dashTimer: 0,
      dashDuration: 0.16,
      dashStartX: startX,
      dashStartZ: startZ,
      dashEndX: startX,
      dashEndZ: startZ,
      qCooldown: 0,
      wCooldown: 0,
      eCooldown: 0,
      rCooldown: 0,
      dCooldown: 0,
      fCooldown: 0,
      kogRStacks: 0,
      kogRStackDecayTimer: 0,
      vayneRActiveTimer: 0,
      vayneStealthTimer: 0,
      genericQBuffTimer: 0,
      genericRBuffTimer: 0,
      terminusLightStacks: 0,
      terminusDarkStacks: 0,
      terminusNextDark: false,
      terminusDecayTimer: 0,
      jinxRocketMode: false,
      jinxMinigunStacks: 0,
      jinxMinigunDecayTimer: 0,
      jinxExcitedTimer: 0,
      kogWActiveTimer: 0,
      vayneQEnhancedTimer: 0,
      vayneLastTargetId: null,
      ghostTimer: 0,
      autoAttackPaused: false,
      guinsooStacks: 0,
      guinsooDecayTimer: 0,
      guinsooHitCounter: 0,
      lethalTempoStacks: 0,
      lethalTempoDecayTimer: 0,
      krakenHitCounter: 0,
      rfcCharge: 0,
      fleetCharge: 0,
      fleetMsTimer: 0,
      hobStacks: this.settings.runes.keystone === 'hail_of_blades' ? 3 : 0,
      hobCooldown: 0,
      nimbusTimer: 0,
      tasteOfBloodCooldown: 0,
      ptaLastTargetId: null,
    };
  }

  private syncPlayerStats(resetHpToFull = false): void {
    const spec = getChampionSpec(this.player.championId);
    const eff = this.combat.getEffectiveStats();
    const hpRatio = this.player.maxHp > 0 ? this.player.hp / this.player.maxHp : 1;
    this.player.label = spec.name;
    this.player.maxHp = eff.maxHp;
    this.player.maxMp = eff.maxMp;
    this.player.armor = eff.armor;
    this.player.mr = eff.mr;
    this.player.hp = resetHpToFull
      ? eff.maxHp
      : Math.max(1, Math.min(eff.maxHp, Math.round(eff.maxHp * hpRatio)));
    this.player.mp = Math.min(eff.maxMp, resetHpToFull ? eff.maxMp : this.player.mp);
  }

  public switchChampion(championId: ChampionId): void {
    const prevX = this.player.x;
    const prevZ = this.player.z;
    this.scene.remove(this.player.mesh);

    this.settings.championId = championId;
    const nextPlayer = this.createPlayer(championId);
    nextPlayer.x = prevX;
    nextPlayer.z = prevZ;
    nextPlayer.targetX = prevX;
    nextPlayer.targetZ = prevZ;
    nextPlayer.mesh.position.set(prevX, 0, prevZ);

    this.player = nextPlayer;
    this.scene.add(this.player.mesh);

    // Re-bind combat context reference
    this.combat = new CombatEngine({
      player: this.player,
      settings: this.settings,
      audio: this.audio,
      vfx: this.vfx,
      telemetry: this.telemetry,
      getAllUnits: () => this.getAllUnits(),
      getEnemyUnits: (championsOnly) => this.getEnemyUnits(championsOnly),
      addFloatingText: (x, y, z, text, color, scale = 1) =>
        this.addFloatingText(x, y, z, text, color, scale),
      onChampionHitByPlayer: () => {
        this.minions.notifyPlayerAttackedEnemyChamp(this.player);
      },
      onEnemyKilled: (unit, byPlayer) => this.handleEnemyKilled(unit, byPlayer),
    });

    this.emitHudSnapshot();
  }

  public updateSettings(partial: Partial<GameSettings>): void {
    const prevMode = this.settings.mode;
    const prevChamp = this.settings.championId;
    const prevMinions = this.settings.minionWaveEnabled;
    Object.assign(this.settings, partial);

    this.audio.setVolume(this.settings.volume);
    this.audio.setMuted(this.settings.muted);
    this.input.targetChampOnlyMode = this.settings.targetChampOnlyMode;
    this.input.attackMoveOnCursor = this.settings.attackMoveOnCursor;

    if (partial.championId && partial.championId !== prevChamp) {
      this.switchChampion(partial.championId);
    }

    if (partial.playerLevel !== undefined) {
      this.syncPlayerStats(this.gameState === 'ready');
      this.enemyAI.syncDummyLevels(this.settings.playerLevel);
    }

    if (partial.mode && partial.mode !== prevMode) {
      this.gameState = 'ready';
      this.input.isDummyPlacing = false;
      this.applyModeSetup();
    } else if (this.settings.mode === 'sandbox') {
      this.enemyAI.syncSandboxRoster(this.settings, this.gameState === 'ready');
      if (partial.minionWaveEnabled !== undefined && partial.minionWaveEnabled !== prevMinions) {
        if (partial.minionWaveEnabled) this.minions.spawnInitialWave();
        else this.minions.clearAll();
      }
    }

    this.emitHudSnapshot();
  }

  public updateKeybinds(binds: KeyBindings): void {
    this.input.keybinds = { ...binds };
  }

  public resetTelemetry(): void {
    this.telemetry.reset();
    this.emitHudSnapshot();
  }

  public resetCooldowns(): void {
    this.combat.resetCooldowns();
    this.emitHudSnapshot();
  }

  public toggleCameraLock(): void {
    this.cameraCtrl.toggleLock();
    this.emitHudSnapshot();
  }

  public toggleTargetChampionsOnly(): void {
    this.input.isTargetChampionsOnly = !this.input.isTargetChampionsOnly;
    this.emitHudSnapshot();
  }

  public equipItem(id: ItemId): void {
    if (this.settings.equippedItems.length >= 6) return;
    this.settings.equippedItems = [...this.settings.equippedItems, id];
    this.syncPlayerStats(this.gameState === 'ready');
    this.emitHudSnapshot();
  }

  public removeItemAt(index: number): void {
    this.settings.equippedItems = this.settings.equippedItems.filter((_, i) => i !== index);
    this.player.guinsooStacks = 0;
    this.player.guinsooHitCounter = 0;
    this.player.krakenHitCounter = 0;
    this.syncPlayerStats(this.gameState === 'ready');
    this.emitHudSnapshot();
  }

  public setEquippedItems(items: ItemId[]): void {
    this.settings.equippedItems = items.slice(0, 6);
    this.player.guinsooStacks = 0;
    this.player.guinsooHitCounter = 0;
    this.player.krakenHitCounter = 0;
    this.syncPlayerStats(this.gameState === 'ready');
    this.emitHudSnapshot();
  }

  public setBoots(bootsId: BootsId | null): void {
    this.settings.equippedBoots = bootsId;
    this.syncPlayerStats(this.gameState === 'ready');
    this.emitHudSnapshot();
  }

  public applyBuildPreset(boots: BootsId | null, items: ItemId[]): void {
    this.settings.equippedBoots = boots;
    this.settings.equippedItems = items.slice(0, 6);
    this.player.guinsooStacks = 0;
    this.player.guinsooHitCounter = 0;
    this.player.krakenHitCounter = 0;
    this.syncPlayerStats(this.gameState === 'ready');
    this.emitHudSnapshot();
  }

  public updateRunes(runes: RuneConfig): void {
    this.settings.runes = runes;
    this.syncPlayerStats(this.gameState === 'ready');
    this.player.lethalTempoStacks = 0;
    this.player.fleetCharge = 0;
    this.player.hobCooldown = 0;
    this.player.hobStacks = runes.keystone === 'hail_of_blades' ? 3 : 0;
    this.emitHudSnapshot();
  }

  public restartChallenge(): void {
    this.settings.mode = 'challenge';
    this.applyModeSetup();
    this.gameState = 'playing';
    this.emitHudSnapshot();
  }

  private applyModeSetup(): void {
    this.vfx.clearAllCombatVfx();
    this.enemyAI.clearAll();
    this.minions.clearAll();
    this.telemetry.reset();
    this.floatingTexts = [];

    this.player.x = -4.2;
    this.player.z = 4.2;
    this.player.targetX = -4.2;
    this.player.targetZ = 4.2;
    this.player.hasMoveOrder = false;
    this.player.targetUnitId = null;
    this.player.attackMoveTargetPos = null;
    this.player.alive = true;
    this.player.hp = this.player.maxHp;
    this.player.mp = this.player.maxMp;
    this.player.attackPhase = 'READY';
    this.combat.resetCooldowns();

    this.challengeWave = 1;
    this.challengeScore = 0;
    this.challengeSurvivalSec = 0;
    this.challengeGameOver = false;
    this.challengeResult = null;
    this.waveClearDelayTimer = 0;

    if (this.settings.mode === 'sandbox') {
      this.enemyAI.syncSandboxRoster(this.settings);
      if (this.settings.minionWaveEnabled) {
        this.minions.spawnInitialWave();
      }
    } else {
      this.enemyAI.spawnChallengeWave(1);
      this.minions.spawnInitialWave();
    }
  }

  private handleEnemyKilled(unit: SimUnit, byPlayer: boolean): void {
    if (unit.kind === 'enemy_champ') {
      this.vfx.spawnBurst(unit.x, 1.0, unit.z, 0xe84057, 18, 5.5);
      if (byPlayer) {
        this.telemetry.recordKill();
        this.audio.playKill();
        this.addFloatingText(unit.x, 2.5, unit.z, '처치! (+300g)', '#ffd166', 1.25);
        if (this.player.championId === 'jinx') {
          this.player.jinxExcitedTimer = 5.0;
          this.addFloatingText(this.player.x, 2.5, this.player.z, '신난다! (공속/이속 급증)', '#ff4fa3', 1.15);
        }
      }
    } else if (unit.kind === 'minion' && byPlayer) {
      this.telemetry.recordCs();
      this.addFloatingText(unit.x, 1.5, unit.z, '+21g (CS)', '#f2c94c', 0.85);
    }
  }

  private getAllUnits(): SimUnit[] {
    return [this.player, ...this.enemyAI.enemies, ...this.minions.minions];
  }

  private getEnemyUnits(championsOnly: boolean): SimUnit[] {
    const champs = this.enemyAI.enemies.filter((e) => e.alive);
    if (championsOnly) return champs;
    const redMinions = this.minions.minions.filter((m) => m.alive && m.team === 'red');
    return [...champs, ...redMinions];
  }

  private addFloatingText(
    x: number,
    y: number,
    z: number,
    text: string,
    color: string,
    scale = 1
  ): void {
    this.floatingTexts.push({
      id: `${Date.now()}-${Math.random()}`,
      x,
      y,
      z,
      text,
      color,
      scale,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  private handleResize = (): void => {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(width, height);
    this.cameraCtrl.resize(width, height);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.overlayCanvas.width = Math.floor(width * dpr);
    this.overlayCanvas.height = Math.floor(height * dpr);
    this.overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private loop = (nowMs: number): void => {
    if (this.disposed) return;

    const rawDt = (nowMs - this.lastFrameMs) / 1000;
    this.lastFrameMs = nowMs;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    const timeSec = nowMs / 1000;

    // FPS tracking
    this.fpsAccum += rawDt;
    this.fpsFrames += 1;
    if (this.fpsAccum >= 0.4) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    // Rotate turret crystals gently
    for (const c of this.crystals) {
      c.rotation.y = timeSec * 1.4;
      c.position.y = 3.25 + Math.sin(timeSec * 2.5) * 0.1;
    }

    if (this.gameState === 'playing' && !this.challengeGameOver) {
      this.combat.update(dt, nowMs, this.input.isTargetChampionsOnly);

      this.minions.update(
        dt,
        timeSec,
        this.settings.mode === 'challenge' || this.settings.minionWaveEnabled,
        this.getAllUnits(),
        (target, dmg) => {
          this.combat.applyDamage(target, dmg, false, nowMs, false, 'physical');
        }
      );

      this.enemyAI.update(
        dt,
        timeSec,
        this.player,
        this.settings.mode === 'challenge',
        (dmg, dmgType = 'physical') => {
          this.combat.applyDamage(this.player, dmg, false, nowMs, false, dmgType);
        },
        this.settings.dummyFleeOnHit,
        this.combat.getEffectiveStats().ms * LOL_SCALE
      );

      // Sandbox death auto-revive vs Challenge game over
      if (this.player.hp <= 0) {
        this.telemetry.recordDeath();
        if (this.settings.mode === 'sandbox') {
          this.player.hp = this.player.maxHp;
          this.player.x = -4.2;
          this.player.z = 4.2;
          this.player.targetX = -4.2;
          this.player.targetZ = 4.2;
          this.player.hasMoveOrder = false;
          this.addFloatingText(this.player.x, 2.2, this.player.z, '부활!', '#0ac8b9', 1.2);
        } else {
          this.finishChallengeRun(nowMs);
        }
      }

      // Challenge wave progression
      if (this.settings.mode === 'challenge') {
        this.challengeSurvivalSec += dt;
        const aliveChamps = this.enemyAI.enemies.some((e) => e.alive);
        if (!aliveChamps) {
          this.waveClearDelayTimer += dt;
          if (this.waveClearDelayTimer >= 1.6) {
            this.waveClearDelayTimer = 0;
            this.challengeWave += 1;
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 380);
            this.addFloatingText(
              this.player.x,
              2.6,
              this.player.z,
              `WAVE ${this.challengeWave} 시작!`,
              '#f2c94c',
              1.3
            );
            this.enemyAI.spawnChallengeWave(this.challengeWave);
          }
        }
        const stats = this.combat.getEffectiveStats();
        const tel = this.telemetry.getSnapshot(nowMs, stats.as, stats.ad);
        this.challengeScore = this.telemetry.computeChallengeScore(
          this.challengeWave,
          this.challengeSurvivalSec,
          tel.efficiencyPct
        ).score;
      }
    } else if (this.gameState === 'ready') {
      this.enemyAI.updateIdlePreview(timeSec);
    }

    // Update Player 3D mesh & animations
    this.player.mesh.position.set(this.player.x, 0, this.player.z);
    this.player.mesh.rotation.y = this.player.rotationY;
    const isMoving =
      this.gameState === 'playing' &&
      (Math.hypot(this.player.vx, this.player.vz) > 0.1 || this.player.dashTimer > 0);
    const specialActive =
      (this.player.championId === 'kogmaw' && this.player.kogWActiveTimer > 0) ||
      (this.player.championId === 'vayne' && this.player.vayneQEnhancedTimer > 0) ||
      this.player.genericQBuffTimer > 0 ||
      this.player.genericRBuffTimer > 0;
    animateUnitModel(
      this.player.mesh,
      timeSec,
      isMoving,
      this.player.attackRecoil,
      specialActive,
      this.player.jinxRocketMode,
      this.player.hitFlashTimer > 0
    );

    // Update translucent Target Dummy cursor ghost preview
    const showDummyGhost =
      this.settings.mode === 'sandbox' &&
      this.input.isDummyPlacing &&
      !this.input.pointerOverHud;
    this.dummyGhostMesh.visible = showDummyGhost;
    if (showDummyGhost) {
      const gx = Math.max(-ARENA_HALF_SIZE, Math.min(ARENA_HALF_SIZE, this.input.cursorWorldX));
      const gz = Math.max(-ARENA_HALF_SIZE, Math.min(ARENA_HALF_SIZE, this.input.cursorWorldZ));
      this.dummyGhostMesh.position.set(gx, 0.04 + Math.sin(timeSec * 5) * 0.03, gz);
    }

    // Update range ring & cursor aiming ring
    const eff = this.combat.getEffectiveStats();
    const isAiming = this.input.isAttackMoveAiming || this.input.pendingSkillSlot !== null;
    this.vfx.updateRangeRing(
      this.player.x,
      this.player.z,
      eff.rangeWorld,
      this.settings.alwaysShowRange || isAiming,
      isAiming
    );
    this.vfx.updateCursorRing(
      this.input.cursorWorldX,
      this.input.cursorWorldZ,
      isAiming
    );

    // Cursor styling (red outline when Target Champions Only is active)
    this.renderer.domElement.style.cursor =
      isAiming || this.input.isDummyPlacing
        ? 'crosshair'
        : this.input.isTargetChampionsOnly
        ? 'cell'
        : 'default';

    this.vfx.updateEffects(dt);
    this.updateFloatingTexts(dt);

    // Update camera & render 3D scene
    this.cameraCtrl.update(
      dt,
      this.player.x,
      this.player.z,
      this.input.isCenterCameraHeld,
      this.settings.edgePanEnabled,
      this.input.pointerOverHud
    );
    this.renderer.render(this.scene, this.cameraCtrl.camera);

    // Render 2D overlays (healthbars, Silver Bolts, floating text, Rhythm bar)
    this.drawUnitBarsOverlay();
    this.drawRhythmBar();

    if (nowMs - this.lastHudEmitMs >= 65) {
      this.lastHudEmitMs = nowMs;
      this.emitHudSnapshot();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private finishChallengeRun(nowMs: number): void {
    this.challengeGameOver = true;
    const eff = this.combat.getEffectiveStats();
    const tel = this.telemetry.getSnapshot(nowMs, eff.as, eff.ad);
    const { score, grade } = this.telemetry.computeChallengeScore(
      this.challengeWave,
      this.challengeSurvivalSec,
      tel.efficiencyPct
    );
    this.challengeScore = score;
    const saved = TelemetryTracker.saveChallengeRecord(
      this.player.championId,
      score,
      grade,
      this.challengeWave,
      tel.kills,
      tel.csCount,
      tel.efficiencyPct,
      this.challengeSurvivalSec
    );
    this.challengeResult = saved.current;
    this.challengeRecords = saved.records;
    this.emitHudSnapshot();
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.life -= dt;
      f.y += dt * 1.35;
      if (f.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private projectToScreen(wx: number, wy: number, wz: number): { x: number; y: number } | null {
    const v = new THREE.Vector3(wx, wy, wz);
    v.project(this.cameraCtrl.camera);
    if (v.z > 1) return null;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
    };
  }

  private drawUnitBarsOverlay(): void {
    const ctx = this.overlayCtx;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    ctx.clearRect(0, 0, w, h);

    // Draw Target-Champions-Only indicator border around cursor if active
    if (this.input.isTargetChampionsOnly) {
      const pScreen = this.projectToScreen(this.input.cursorWorldX, 0.1, this.input.cursorWorldZ);
      if (pScreen) {
        ctx.save();
        ctx.strokeStyle = '#ff4757';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pScreen.x, pScreen.y, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    for (const u of this.getAllUnits()) {
      if (!u.alive) continue;
      const heightOffset = u.kind === 'minion' ? 1.35 : 2.1;
      const pos = this.projectToScreen(u.x, heightOffset, u.z);
      if (!pos) continue;

      if (u.kind === 'minion') {
        const bw = 42;
        const bh = 5;
        const bx = pos.x - bw / 2;
        const by = pos.y;
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle = u.team === 'blue' ? '#2b9df4' : '#e84057';
        ctx.fillRect(bx, by, Math.max(0, (u.hp / u.maxHp) * bw), bh);
      } else {
        const bw = 88;
        const bh = 9;
        const bx = pos.x - bw / 2;
        const by = pos.y;

        // Label (with Level badge for champions)
        ctx.font = '700 11px Pretendard, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = u.kind === 'player' ? '#0ac8b9' : u.kind === 'dummy' ? '#f2c94c' : '#ff7b89';
        const displayLabel =
          u.kind === 'player'
            ? `Lv.${this.settings.playerLevel ?? 18} ${u.label}`
            : u.kind === 'enemy_champ' || u.kind === 'dummy'
            ? `Lv.${(u as EnemyChampEntity).level ?? this.settings.playerLevel ?? 18} ${u.label}`
            : u.label;
        ctx.fillText(displayLabel, pos.x, by - 5);

        // Armor / MR mini subtitle for enemy champions
        if (u.kind === 'enemy_champ') {
          ctx.font = '600 9px Pretendard, sans-serif';
          ctx.fillStyle = '#b4c0cf';
          ctx.fillText(`방 ${Math.round(u.armor)} · 마 ${Math.round(u.mr)}`, pos.x, by + bh + 11);
        }

        // HP bar
        ctx.fillStyle = '#070b10';
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        const hpPct = Math.max(0, Math.min(1, u.hp / u.maxHp));
        ctx.fillStyle =
          u.kind === 'player' ? '#2ecc71' : u.kind === 'dummy' ? '#e6b84c' : '#e84057';
        ctx.fillRect(bx, by, bw * hpPct, bh);

        // Segment ticks every 25%
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        for (let s = 1; s < 4; s++) {
          ctx.fillRect(bx + (bw / 4) * s, by, 1, bh);
        }

        // MP bar for player
        if (u.kind === 'player') {
          const pl = u as PlayerEntity;
          ctx.fillStyle = '#070b10';
          ctx.fillRect(bx - 1, by + bh + 1, bw + 2, 4);
          ctx.fillStyle = '#1f8ece';
          ctx.fillRect(bx, by + bh + 2, bw * Math.max(0, pl.mp / pl.maxMp), 3);
        }

        // Status tag (속박 / 기절 / 둔화 / 방깎)
        const tags: string[] = [];
        if (u.stunTimer > 0) tags.push('기절');
        else if (u.rootedTimer > 0) tags.push('속박');
        else if (u.slowTimer > 0) tags.push('둔화');
        if (u.shredTimer > 0) tags.push('방깎');
        if (tags.length > 0) {
          ctx.font = '700 10px Pretendard, sans-serif';
          ctx.fillStyle = '#ffd166';
          ctx.fillText(tags.join(' · '), pos.x, by - 19);
        }
      }

      // Vayne Silver Bolts stack pips
      if (u.silverStacks > 0) {
        for (let p = 0; p < 2; p++) {
          ctx.beginPath();
          ctx.arc(pos.x - 6 + p * 12, pos.y + 18, 4, 0, Math.PI * 2);
          ctx.fillStyle = p < u.silverStacks ? '#ffffff' : 'rgba(255,255,255,0.2)';
          ctx.fill();
          ctx.strokeStyle = '#3be8b0';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    }

    // Floating combat & judgement texts
    for (const f of this.floatingTexts) {
      const pos = this.projectToScreen(f.x, f.y, f.z);
      if (!pos) continue;
      const alpha = Math.max(0, Math.min(1, f.life / f.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${Math.round(13 * f.scale)}px Pretendard, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText(f.text, pos.x, pos.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, pos.x, pos.y);
      ctx.restore();
    }
  }

  private drawRhythmBar(): void {
    const canvas = this.rhythmCanvas;
    if (!canvas || !this.settings.showRhythmBar) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const spec = getChampionSpec(this.player.championId);
    const windupRatio = spec.windupPercent;
    const windupW = w * windupRatio;

    // Background track
    ctx.fillStyle = '#091428';
    ctx.fillRect(0, 0, w, h);

    // Windup zone (Do NOT cancel / move!)
    ctx.fillStyle = 'rgba(232, 64, 87, 0.45)';
    ctx.fillRect(0, 0, windupW, h);

    // Perfect orb-walk window right after windup
    const perfectW = w * 0.18;
    ctx.fillStyle = 'rgba(10, 200, 185, 0.35)';
    ctx.fillRect(windupW, 0, perfectW, h);

    // Backswing safe move zone
    ctx.fillStyle = 'rgba(46, 204, 113, 0.16)';
    ctx.fillRect(windupW + perfectW, 0, w - windupW - perfectW, h);

    // Divider line
    ctx.fillStyle = '#f0e6d2';
    ctx.fillRect(windupW - 1, 0, 2, h);

    // Live cursor needle
    let progress = 0;
    if (this.player.attackPhase === 'WINDUP') {
      progress = (this.player.windupTimer / Math.max(0.001, this.player.windupDuration)) * windupRatio;
    } else if (this.player.attackPhase === 'COOLDOWN') {
      progress =
        windupRatio +
        (this.player.cooldownTimer / Math.max(0.001, this.player.cooldownDuration)) * (1 - windupRatio);
    }
    const nx = Math.max(2, Math.min(w - 2, progress * w));
    ctx.fillStyle = this.player.attackPhase === 'WINDUP' ? '#ff4757' : '#00ffcc';
    ctx.fillRect(nx - 2, 0, 4, h);
  }

  private emitHudSnapshot(): void {
    const nowMs = performance.now();
    const p = this.player;
    const spec = getChampionSpec(p.championId);
    const eff = this.combat.getEffectiveStats();
    const tel = this.telemetry.getSnapshot(nowMs, eff.as, eff.ad);

    this.onHudUpdate({
      gameState: this.gameState,
      championId: p.championId,
      championName: spec.name,
      championTitle: spec.title,
      championIconUrl: spec.iconUrl,
      playerLevel: this.settings.playerLevel ?? 18,
      hp: Math.round(p.hp),
      maxHp: p.maxHp,
      mp: Math.round(p.mp),
      maxMp: p.maxMp,
      ad: eff.ad,
      armor: eff.armor,
      mr: eff.mr,
      effectiveAS: Number(eff.as.toFixed(2)),
      effectiveMS: Math.round(eff.ms / LOL_SCALE),
      effectiveRange: Math.round(eff.rangeLol),
      critPct: eff.critPct,
      lifestealPct: eff.lifestealPct,
      abilityHaste: eff.abilityHaste,
      tenacityPct: eff.tenacityPct,
      guinsooStacks: p.guinsooStacks,
      lethalTempoStacks: p.lethalTempoStacks,
      krakenStacks: p.krakenHitCounter,
      rfcCharge: Math.round(p.rfcCharge),
      keystoneId: this.settings.runes.keystone,
      fleetCharge: Math.round(p.fleetCharge),
      fleetMsTimer: p.fleetMsTimer,
      hobRemaining: p.hobStacks,
      hobCooldown: p.hobCooldown,
      nimbusTimer: p.nimbusTimer,
      equippedBoots: this.settings.equippedBoots,
      equippedItems: [...this.settings.equippedItems],
      attackPhase: p.attackPhase,
      windupProgress:
        p.attackPhase === 'WINDUP' ? p.windupTimer / Math.max(0.001, p.windupDuration) : 0,
      cooldownProgress:
        p.attackPhase === 'COOLDOWN' ? p.cooldownTimer / Math.max(0.001, p.cooldownDuration) : 0,
      qCooldown: p.qCooldown,
      qMaxCooldown: spec.skills.Q.cooldown,
      wCooldown: p.wCooldown,
      wMaxCooldown: spec.skills.W.cooldown,
      eCooldown: p.eCooldown,
      eMaxCooldown: spec.skills.E.cooldown,
      rCooldown: p.rCooldown,
      rMaxCooldown: spec.skills.R.cooldown,
      dCooldown: p.dCooldown,
      dMaxCooldown: SUMMONER_SPELLS.D.cooldown,
      fCooldown: p.fCooldown,
      fMaxCooldown: SUMMONER_SPELLS.F.cooldown,
      kogRStacks: p.kogRStacks,
      vayneRActiveTimer: p.vayneRActiveTimer,
      genericQBuffTimer: p.genericQBuffTimer,
      genericRBuffTimer: p.genericRBuffTimer,
      terminusLightStacks: p.terminusLightStacks,
      terminusDarkStacks: p.terminusDarkStacks,
      jinxRocketMode: p.jinxRocketMode,
      jinxMinigunStacks: p.jinxMinigunStacks,
      jinxExcitedTimer: p.jinxExcitedTimer,
      kogWActiveTimer: p.kogWActiveTimer,
      vayneQEnhancedTimer: p.vayneQEnhancedTimer,
      ghostTimer: p.ghostTimer,
      rootedTimer: p.rootedTimer,
      slowTimer: p.slowTimer,
      targetChampionsOnlyActive: this.input.isTargetChampionsOnly,
      cameraLocked: this.cameraCtrl.locked,
      attackMoveTargeting: this.input.isAttackMoveAiming,
      pendingSkillSlot: this.input.pendingSkillSlot,
      dummyCount: this.enemyAI.getDummyCount(),
      dummyPlacingMode: this.input.isDummyPlacing,
      fps: this.currentFps,
      telemetry: tel,
      mode: this.settings.mode,
      challengeWave: this.challengeWave,
      challengeScore: this.challengeScore,
      challengeSurvivalSec: Math.floor(this.challengeSurvivalSec),
      challengeGameOver: this.challengeGameOver,
      challengeResult: this.challengeResult,
      challengeRecords: this.challengeRecords,
    });
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.unsubDb?.();
    this.unsubDb = null;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.input.dispose();
    this.vfx.clearAllCombatVfx();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
