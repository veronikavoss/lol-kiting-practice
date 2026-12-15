import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomHud } from './components/BottomHud';
import { ChallengeOverlay } from './components/ChallengeOverlay';
import { ChampionPickerModal } from './components/ChampionPickerModal';
import { EnemyConfigModal } from './components/EnemyConfigModal';
import { ItemShopModal } from './components/ItemShopModal';
import { KeybindModal } from './components/KeybindModal';
import { RhythmBar } from './components/RhythmBar';
import { RuneModal } from './components/RuneModal';
import { SandboxControls } from './components/SandboxControls';
import { StartOverlay } from './components/StartOverlay';
import { TelemetryPanel } from './components/TelemetryPanel';
import { UnitBarsOverlay } from './components/UnitBarsOverlay';
import {
  getChampionSpec,
  inferEnemyArchetype,
  loadLolDatabase,
  subscribeLolDb,
} from './data/lolDb';
import {
  DEFAULT_KEYBINDS,
  DEFAULT_RUNES,
  DEFAULT_SETTINGS,
  KEYBIND_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
} from './game/constants';
import { GameEngine } from './game/GameEngine';
import {
  BootsId,
  ChampionId,
  EnemyCustomConfig,
  GameSettings,
  HudSnapshot,
  ItemId,
  KeyBindings,
  RuneConfig,
  TargetChampOnlyMode,
} from './types/game';

function loadInitialSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    const rawItems: string[] = Array.isArray(parsed.equippedItems) ? parsed.equippedItems : [];
    const hadBerserkers = rawItems.includes('berserkers');
    const filteredItems = rawItems.filter((x) => x !== 'berserkers').slice(0, 6) as ItemId[];
    const migratedBoots: BootsId | null =
      parsed.equippedBoots !== undefined ? parsed.equippedBoots : hadBerserkers ? 'berserkers' : null;
    const runes: RuneConfig = parsed.runes
      ? {
          ...DEFAULT_RUNES,
          ...parsed.runes,
          secondary: Array.isArray(parsed.runes.secondary)
            ? parsed.runes.secondary.slice(0, 2)
            : DEFAULT_RUNES.secondary,
          shards:
            Array.isArray(parsed.runes.shards) && parsed.runes.shards.length === 3
              ? parsed.runes.shards
              : DEFAULT_RUNES.shards,
        }
      : DEFAULT_RUNES;

    const enemyRunes: RuneConfig = parsed.enemyConfig?.runes
      ? {
          ...DEFAULT_SETTINGS.enemyConfig.runes,
          ...parsed.enemyConfig.runes,
          secondary: Array.isArray(parsed.enemyConfig.runes.secondary)
            ? parsed.enemyConfig.runes.secondary.slice(0, 2)
            : DEFAULT_SETTINGS.enemyConfig.runes.secondary,
          shards:
            Array.isArray(parsed.enemyConfig.runes.shards) &&
            parsed.enemyConfig.runes.shards.length === 3
              ? parsed.enemyConfig.runes.shards
              : DEFAULT_SETTINGS.enemyConfig.runes.shards,
        }
      : DEFAULT_SETTINGS.enemyConfig.runes;

    const enemyConfig: EnemyCustomConfig = parsed.enemyConfig
      ? {
          ...DEFAULT_SETTINGS.enemyConfig,
          ...parsed.enemyConfig,
          level: Math.max(1, Math.min(18, Number(parsed.enemyConfig.level) || 18)),
          equippedItems: Array.isArray(parsed.enemyConfig.equippedItems)
            ? parsed.enemyConfig.equippedItems.slice(0, 6)
            : [],
          runes: enemyRunes,
        }
      : DEFAULT_SETTINGS.enemyConfig;

    const playerLevel = Math.max(1, Math.min(18, Number(parsed.playerLevel) || 18));

    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      playerLevel,
      useManualStatOverride: Boolean(parsed.useManualStatOverride),
      enemyConfig,
      equippedBoots: migratedBoots,
      equippedItems: filteredItems,
      runes,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadInitialKeybinds(): KeyBindings {
  try {
    const raw = localStorage.getItem(KEYBIND_STORAGE_KEY);
    if (!raw) return DEFAULT_KEYBINDS;
    return { ...DEFAULT_KEYBINDS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_KEYBINDS;
  }
}

export function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rhythmCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [settings, setSettings] = useState<GameSettings>(loadInitialSettings);
  const settingsRef = useRef<GameSettings>(settings);
  settingsRef.current = settings;
  const [keybinds, setKeybinds] = useState<KeyBindings>(loadInitialKeybinds);
  const [keybindModalOpen, setKeybindModalOpen] = useState(false);
  const [shopTarget, setShopTarget] = useState<'player' | 'enemy' | null>(null);
  const [champPickerTarget, setChampPickerTarget] = useState<'player' | 'enemy' | null>(null);
  const [enemyConfigOpen, setEnemyConfigOpen] = useState(false);
  const [runeTarget, setRuneTarget] = useState<'player' | 'enemy' | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [, setDbVersionTick] = useState(0);

  useEffect(() => {
    const unsub = subscribeLolDb(() => setDbVersionTick((t) => t + 1));
    loadLolDatabase();
    return unsub;
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    const overlay = overlayCanvasRef.current;
    if (!container || !overlay) return;

    const engine = new GameEngine(container, overlay, settings, keybinds, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    if (rhythmCanvasRef.current) {
      engine.setRhythmCanvas(rhythmCanvasRef.current);
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setRhythmCanvas(settings.showRhythmBar ? rhythmCanvasRef.current : null);
    }
  }, [settings.showRhythmBar, hud?.championId]);

  const persistSettings = useCallback((next: GameSettings) => {
    settingsRef.current = next;
    setSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleUpdateSettings = useCallback(
    (partial: Partial<GameSettings>) => {
      const next = { ...settingsRef.current, ...partial };
      persistSettings(next);
      engineRef.current?.updateSettings(partial);
    },
    [persistSettings]
  );

  const handleUpdateEnemyConfig = useCallback(
    (nextEnemyConfig: EnemyCustomConfig) => {
      handleUpdateSettings({ enemyConfig: nextEnemyConfig });
    },
    [handleUpdateSettings]
  );

  const handleUpdateKeybinds = useCallback((next: KeyBindings) => {
    setKeybinds(next);
    try {
      localStorage.setItem(KEYBIND_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    engineRef.current?.updateKeybinds(next);
  }, []);

  const handleTargetChampModeChange = useCallback(
    (mode: TargetChampOnlyMode) => {
      handleUpdateSettings({ targetChampOnlyMode: mode });
    },
    [handleUpdateSettings]
  );

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleEquipItem = useCallback(
    (id: ItemId) => {
      const prev = settingsRef.current;
      if (prev.equippedItems.length >= 6) return;
      const nextItems = [...prev.equippedItems, id];
      persistSettings({ ...prev, equippedItems: nextItems });
      engineRef.current?.setEquippedItems(nextItems);
    },
    [persistSettings]
  );

  const handleRemoveItemAt = useCallback(
    (index: number) => {
      const prev = settingsRef.current;
      const nextItems = prev.equippedItems.filter((_, i) => i !== index);
      persistSettings({ ...prev, equippedItems: nextItems });
      engineRef.current?.setEquippedItems(nextItems);
    },
    [persistSettings]
  );

  const handleSetBoots = useCallback(
    (bootsId: BootsId | null) => {
      const prev = settingsRef.current;
      persistSettings({ ...prev, equippedBoots: bootsId });
      engineRef.current?.setBoots(bootsId);
    },
    [persistSettings]
  );

  const handleApplyBuildPreset = useCallback(
    (boots: BootsId | null, items: ItemId[]) => {
      const prev = settingsRef.current;
      const clamped = items.slice(0, 6);
      persistSettings({ ...prev, equippedBoots: boots, equippedItems: clamped });
      engineRef.current?.applyBuildPreset(boots, clamped);
    },
    [persistSettings]
  );

  // Enemy Shop Handlers
  const handleEquipEnemyItem = useCallback(
    (id: ItemId) => {
      const prev = settingsRef.current;
      if (prev.enemyConfig.equippedItems.length >= 6) return;
      const nextEnemyConfig: EnemyCustomConfig = {
        ...prev.enemyConfig,
        equippedItems: [...prev.enemyConfig.equippedItems, id],
      };
      persistSettings({ ...prev, enemyConfig: nextEnemyConfig });
      engineRef.current?.updateSettings({ enemyConfig: nextEnemyConfig });
    },
    [persistSettings]
  );

  const handleRemoveEnemyItemAt = useCallback(
    (index: number) => {
      const prev = settingsRef.current;
      const nextEnemyConfig: EnemyCustomConfig = {
        ...prev.enemyConfig,
        equippedItems: prev.enemyConfig.equippedItems.filter((_, i) => i !== index),
      };
      persistSettings({ ...prev, enemyConfig: nextEnemyConfig });
      engineRef.current?.updateSettings({ enemyConfig: nextEnemyConfig });
    },
    [persistSettings]
  );

  const handleSetEnemyBoots = useCallback(
    (bootsId: BootsId | null) => {
      const prev = settingsRef.current;
      const nextEnemyConfig: EnemyCustomConfig = {
        ...prev.enemyConfig,
        equippedBoots: bootsId,
      };
      persistSettings({ ...prev, enemyConfig: nextEnemyConfig });
      engineRef.current?.updateSettings({ enemyConfig: nextEnemyConfig });
    },
    [persistSettings]
  );

  const handleApplyEnemyPreset = useCallback(
    (boots: BootsId | null, items: ItemId[]) => {
      const prev = settingsRef.current;
      const nextEnemyConfig: EnemyCustomConfig = {
        ...prev.enemyConfig,
        equippedBoots: boots,
        equippedItems: items.slice(0, 6),
      };
      persistSettings({ ...prev, enemyConfig: nextEnemyConfig });
      engineRef.current?.updateSettings({ enemyConfig: nextEnemyConfig });
    },
    [persistSettings]
  );

  const handleSelectChampionFromDb = useCallback(
    (cid: ChampionId) => {
      if (champPickerTarget === 'enemy') {
        const spec = getChampionSpec(cid);
        const inferred = inferEnemyArchetype(spec);
        handleUpdateEnemyConfig({
          ...settingsRef.current.enemyConfig,
          enabled: true,
          championId: cid,
          archetype: inferred,
        });
      } else if (champPickerTarget === 'player') {
        handleUpdateSettings({ championId: cid });
      }
    },
    [champPickerTarget, handleUpdateEnemyConfig, handleUpdateSettings]
  );

  const handleChangeRunes = useCallback(
    (runes: RuneConfig) => {
      const prev = settingsRef.current;
      persistSettings({ ...prev, runes });
      engineRef.current?.updateRunes(runes);
    },
    [persistSettings]
  );

  const handleChangeEnemyRunes = useCallback(
    (runes: RuneConfig) => {
      const prev = settingsRef.current;
      const nextEnemyConfig: EnemyCustomConfig = {
        ...prev.enemyConfig,
        runes,
      };
      persistSettings({ ...prev, enemyConfig: nextEnemyConfig });
      engineRef.current?.updateSettings({ enemyConfig: nextEnemyConfig });
    },
    [persistSettings]
  );

  const handleSelectEnemyNone = useCallback(() => {
    const prev = settingsRef.current;
    const nextEnemyConfig: EnemyCustomConfig = {
      ...prev.enemyConfig,
      enabled: false,
    };
    persistSettings({ ...prev, enemyConfig: nextEnemyConfig });
    engineRef.current?.updateSettings({ enemyConfig: nextEnemyConfig });
  }, [persistSettings]);

  const handleToggleGuinsoo = useCallback(() => {
    const prev = settingsRef.current;
    const idx = prev.equippedItems.indexOf('guinsoo');
    let nextItems: ItemId[];
    if (idx >= 0) {
      nextItems = prev.equippedItems.filter((_, i) => i !== idx);
    } else if (prev.equippedItems.length < 6) {
      nextItems = [...prev.equippedItems, 'guinsoo'];
    } else {
      return;
    }
    persistSettings({ ...prev, equippedItems: nextItems });
    engineRef.current?.setEquippedItems(nextItems);
  }, [persistSettings]);

  const isEnemyShop = shopTarget === 'enemy';
  const isEnemyRune = runeTarget === 'enemy';

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      style={{
        position: 'relative',
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        backgroundColor: '#060a10',
      }}
    >
      {/* 3D WebGL Canvas Mount */}
      <div
        ref={mountRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 1 }}
      />

      {/* 2D Projected Healthbars & Floating Text */}
      <UnitBarsOverlay canvasRef={overlayCanvasRef} />

      {/* Left Control Panel */}
      <SandboxControls
        settings={settings}
        gameState={hud?.gameState ?? 'ready'}
        onStartGame={() => engineRef.current?.startGame()}
        onPauseToReady={() => engineRef.current?.pauseToReady()}
        onUpdateSettings={handleUpdateSettings}
        onResetCooldowns={() => engineRef.current?.resetCooldowns()}
        onOpenShop={() => setShopTarget('player')}
        onOpenEnemyShop={() => setShopTarget('enemy')}
        onRemovePlayerItemAt={handleRemoveItemAt}
        onClearPlayerBoots={() => handleSetBoots(null)}
        onRemoveEnemyItemAt={handleRemoveEnemyItemAt}
        onClearEnemyBoots={() => handleSetEnemyBoots(null)}
        onOpenRunes={() => setRuneTarget('player')}
        onOpenEnemyRunes={() => setRuneTarget('enemy')}
        onOpenPlayerPicker={() => setChampPickerTarget('player')}
        onOpenEnemyPicker={() => setChampPickerTarget('enemy')}
        onOpenEnemyConfig={() => setEnemyConfigOpen(true)}
        onToggleGuinsoo={handleToggleGuinsoo}
      />

      {/* Start Gate / Ready Lobby Overlay */}
      {hud && (
        <StartOverlay
          hud={hud}
          settings={settings}
          onStart={() => engineRef.current?.startGame()}
          onPauseToReady={() => engineRef.current?.pauseToReady()}
          onOpenPlayerPicker={() => setChampPickerTarget('player')}
          onOpenEnemyPicker={() => setChampPickerTarget('enemy')}
          onOpenEnemyConfig={() => setEnemyConfigOpen(true)}
          onOpenShop={() => setShopTarget('player')}
        />
      )}

      {/* Right Analytics Panel */}
      {hud && (
        <TelemetryPanel
          hud={hud}
          onReset={() => engineRef.current?.resetTelemetry()}
        />
      )}

      {/* Challenge Banner & Game Over Modal */}
      {hud && (
        <ChallengeOverlay
          hud={hud}
          onRestart={() => engineRef.current?.restartChallenge()}
          onBackToSandbox={() => handleUpdateSettings({ mode: 'sandbox' })}
        />
      )}

      {/* Rhythm Guide Bar */}
      {hud && (
        <RhythmBar
          visible={settings.showRhythmBar}
          canvasRef={rhythmCanvasRef}
          attackPhase={hud.attackPhase}
          effectiveAS={hud.effectiveAS}
        />
      )}

      {/* Bottom LoL HUD */}
      {hud && (
        <BottomHud
          hud={hud}
          keybinds={keybinds}
          muted={settings.muted}
          onToggleMute={() => handleUpdateSettings({ muted: !settings.muted })}
          onToggleCameraLock={() => engineRef.current?.toggleCameraLock()}
          onToggleTargetChampOnly={() => engineRef.current?.toggleTargetChampionsOnly()}
          onOpenKeybinds={() => setKeybindModalOpen(true)}
          onOpenShop={() => setShopTarget('player')}
          onRemoveItemAt={handleRemoveItemAt}
          onClearBoots={() => handleSetBoots(null)}
          onCastSkill={(slot) => engineRef.current?.triggerSkillFromHud(slot)}
          onToggleFullscreen={handleToggleFullscreen}
        />
      )}

      {/* Enemy Customizer Modal */}
      <EnemyConfigModal
        open={enemyConfigOpen}
        config={settings.enemyConfig}
        onChange={handleUpdateEnemyConfig}
        onOpenChampionPicker={() => setChampPickerTarget('enemy')}
        onOpenEnemyShop={() => setShopTarget('enemy')}
        onClose={() => setEnemyConfigOpen(false)}
      />

      {/* DB Champion Picker Modal (Player or Enemy) */}
      <ChampionPickerModal
        open={champPickerTarget !== null}
        title={champPickerTarget === 'enemy' ? '적 챔피언 선택 (DB · 없음 가능)' : '내 챔피언 선택 (DB)'}
        selectedId={
          champPickerTarget === 'enemy' ? settings.enemyConfig.championId : settings.championId
        }
        allowNone={champPickerTarget === 'enemy' && settings.mode === 'sandbox'}
        isNoneSelected={champPickerTarget === 'enemy' && !settings.enemyConfig.enabled}
        onSelect={handleSelectChampionFromDb}
        onSelectNone={handleSelectEnemyNone}
        onClose={() => setChampPickerTarget(null)}
      />

      {/* DB Item Shop Modal (Player or Enemy) */}
      <ItemShopModal
        open={shopTarget !== null}
        title={
          isEnemyShop
            ? `적 챔피언 아이템 상점 (${getChampionSpec(settings.enemyConfig.championId).name})`
            : '내 챔피언 아이템 상점 (전용 신발 1칸 + 일반 6칸)'
        }
        equippedBoots={isEnemyShop ? settings.enemyConfig.equippedBoots : settings.equippedBoots}
        equippedItems={isEnemyShop ? settings.enemyConfig.equippedItems : settings.equippedItems}
        onSetBoots={isEnemyShop ? handleSetEnemyBoots : handleSetBoots}
        onEquipItem={isEnemyShop ? handleEquipEnemyItem : handleEquipItem}
        onRemoveItemAt={isEnemyShop ? handleRemoveEnemyItemAt : handleRemoveItemAt}
        onApplyPreset={isEnemyShop ? handleApplyEnemyPreset : handleApplyBuildPreset}
        onClose={() => setShopTarget(null)}
      />

      {/* Rune Simulator Modal (Player or Enemy) */}
      <RuneModal
        open={runeTarget !== null}
        title={
          isEnemyRune
            ? `적 챔피언 룬 설정 (${getChampionSpec(settings.enemyConfig.championId).name})`
            : '내 챔피언 룬 시뮬레이터 (실시간 전투 반영)'
        }
        runes={isEnemyRune ? settings.enemyConfig.runes : settings.runes}
        onChangeRunes={isEnemyRune ? handleChangeEnemyRunes : handleChangeRunes}
        onClose={() => setRuneTarget(null)}
      />

      {/* Keybind Modal */}
      <KeybindModal
        open={keybindModalOpen}
        keybinds={keybinds}
        targetChampOnlyMode={settings.targetChampOnlyMode}
        onChangeKeybinds={handleUpdateKeybinds}
        onChangeTargetChampMode={handleTargetChampModeChange}
        onClose={() => setKeybindModalOpen(false)}
      />
    </div>
  );
}

export default App;
