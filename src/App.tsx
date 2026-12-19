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
  normalizeRuneConfig,
  subscribeLolDb,
} from './data/lolDb';
import {
  DEFAULT_KEYBINDS,
  DEFAULT_RUNES,
  DEFAULT_SETTINGS,
  formatKeyCodeLabel,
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
    const runes: RuneConfig = normalizeRuneConfig(parsed.runes ?? DEFAULT_RUNES);
    const enemyRunes: RuneConfig = normalizeRuneConfig(
      parsed.enemyConfig?.runes ?? DEFAULT_SETTINGS.enemyConfig.runes
    );
    const playerLevel = Math.max(1, Math.min(18, Number(parsed.playerLevel) || 18));

    const enemyConfig: EnemyCustomConfig = parsed.enemyConfig
      ? {
          ...DEFAULT_SETTINGS.enemyConfig,
          ...parsed.enemyConfig,
          level: playerLevel,
          equippedItems: Array.isArray(parsed.enemyConfig.equippedItems)
            ? parsed.enemyConfig.equippedItems.slice(0, 6)
            : [],
          runes: enemyRunes,
        }
      : { ...DEFAULT_SETTINGS.enemyConfig, level: playerLevel };

    const enemySlots: EnemyCustomConfig[] = Array.from({ length: 5 }, (_, idx) => {
      const rawSlot = Array.isArray(parsed.enemySlots) ? parsed.enemySlots[idx] : undefined;
      if (rawSlot) {
        return {
          ...DEFAULT_SETTINGS.enemySlots[idx],
          ...rawSlot,
          level: playerLevel,
          equippedItems: Array.isArray(rawSlot.equippedItems)
            ? rawSlot.equippedItems.slice(0, 6)
            : [],
          runes: normalizeRuneConfig(rawSlot.runes ?? DEFAULT_SETTINGS.enemySlots[idx].runes),
        };
      }
      if (idx === 0) return enemyConfig;
      return { ...DEFAULT_SETTINGS.enemySlots[idx], level: playerLevel };
    });

    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      spawnDummy: false,
      dummyFleeOnHit: Boolean(parsed.dummyFleeOnHit),
      spawnBruiser: false,
      spawnMage: false,
      spawnAdc: false,
      playerLevel,
      useManualStatOverride: Boolean(parsed.useManualStatOverride),
      enemyConfig: enemySlots[0],
      enemySlots,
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
  const [shopTarget, setShopTarget] = useState<'player' | { type: 'enemy'; slot: number } | null>(null);
  const [champPickerTarget, setChampPickerTarget] = useState<
    'player' | { type: 'enemy'; slot: number } | null
  >(null);
  const [enemyConfigOpen, setEnemyConfigOpen] = useState(false);
  const [runeTarget, setRuneTarget] = useState<'player' | { type: 'enemy'; slot: number } | null>(null);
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

  const updateEnemySlot = useCallback(
    (slotIdx: number, updater: (slot: EnemyCustomConfig) => EnemyCustomConfig) => {
      const prev = settingsRef.current;
      const baseSlots =
        Array.isArray(prev.enemySlots) && prev.enemySlots.length === 5
          ? prev.enemySlots
          : DEFAULT_SETTINGS.enemySlots;
      const clampedIdx = Math.max(0, Math.min(4, slotIdx));
      const nextSlots = baseSlots.map((slot, i) => (i === clampedIdx ? updater(slot) : slot));
      const next: GameSettings = {
        ...prev,
        enemyConfig: nextSlots[0],
        enemySlots: nextSlots,
      };
      persistSettings(next);
      engineRef.current?.updateSettings({ enemyConfig: nextSlots[0], enemySlots: nextSlots });
    },
    [persistSettings]
  );

  const handleUpdateEnemyConfig = useCallback(
    (nextEnemyConfig: EnemyCustomConfig) => {
      updateEnemySlot(0, () => nextEnemyConfig);
    },
    [updateEnemySlot]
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

  // Enemy Shop Handlers (per-slot 0..4)
  const handleEquipEnemyItem = useCallback(
    (slotIdx: number, id: ItemId) => {
      updateEnemySlot(slotIdx, (slot) => {
        if (slot.equippedItems.length >= 6) return slot;
        return { ...slot, equippedItems: [...slot.equippedItems, id] };
      });
    },
    [updateEnemySlot]
  );

  const handleRemoveEnemyItemAt = useCallback(
    (slotIdx: number, index: number) => {
      updateEnemySlot(slotIdx, (slot) => ({
        ...slot,
        equippedItems: slot.equippedItems.filter((_, i) => i !== index),
      }));
    },
    [updateEnemySlot]
  );

  const handleSetEnemyBoots = useCallback(
    (slotIdx: number, bootsId: BootsId | null) => {
      updateEnemySlot(slotIdx, (slot) => ({ ...slot, equippedBoots: bootsId }));
    },
    [updateEnemySlot]
  );

  const handleApplyEnemyPreset = useCallback(
    (slotIdx: number, boots: BootsId | null, items: ItemId[]) => {
      updateEnemySlot(slotIdx, (slot) => ({
        ...slot,
        equippedBoots: boots,
        equippedItems: items.slice(0, 6),
      }));
    },
    [updateEnemySlot]
  );

  const handleSelectChampionFromDb = useCallback(
    (cid: ChampionId) => {
      if (champPickerTarget && typeof champPickerTarget === 'object') {
        const spec = getChampionSpec(cid);
        const inferred = inferEnemyArchetype(spec);
        updateEnemySlot(champPickerTarget.slot, (slot) => ({
          ...slot,
          enabled: true,
          championId: cid,
          archetype: inferred,
          level: settingsRef.current.playerLevel,
        }));
      } else if (champPickerTarget === 'player') {
        handleUpdateSettings({ championId: cid });
      }
    },
    [champPickerTarget, handleUpdateSettings, updateEnemySlot]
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
    (slotIdx: number, runes: RuneConfig) => {
      updateEnemySlot(slotIdx, (slot) => ({ ...slot, runes }));
    },
    [updateEnemySlot]
  );

  const handleSelectEnemyNone = useCallback(() => {
    if (champPickerTarget && typeof champPickerTarget === 'object') {
      updateEnemySlot(champPickerTarget.slot, (slot) => ({ ...slot, enabled: false }));
    }
  }, [champPickerTarget, updateEnemySlot]);

  const enemyShopSlotIdx =
    shopTarget && typeof shopTarget === 'object' ? shopTarget.slot : null;
  const enemyChampSlotIdx =
    champPickerTarget && typeof champPickerTarget === 'object' ? champPickerTarget.slot : null;
  const enemyRuneSlotIdx =
    runeTarget && typeof runeTarget === 'object' ? runeTarget.slot : null;

  const activeEnemySlots =
    Array.isArray(settings.enemySlots) && settings.enemySlots.length === 5
      ? settings.enemySlots
      : DEFAULT_SETTINGS.enemySlots;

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
        onOpenEnemyShop={(slot) => setShopTarget({ type: 'enemy', slot })}
        onRemovePlayerItemAt={handleRemoveItemAt}
        onClearPlayerBoots={() => handleSetBoots(null)}
        onRemoveEnemyItemAt={handleRemoveEnemyItemAt}
        onClearEnemyBoots={(slot) => handleSetEnemyBoots(slot, null)}
        onOpenRunes={() => setRuneTarget('player')}
        onOpenEnemyRunes={(slot) => setRuneTarget({ type: 'enemy', slot })}
        onOpenPlayerPicker={() => setChampPickerTarget('player')}
        onOpenEnemyPicker={(slot) => setChampPickerTarget({ type: 'enemy', slot })}
        dummyCount={hud?.dummyCount ?? 0}
        dummyPlacingMode={hud?.dummyPlacingMode ?? false}
        spawnDummyKeyLabel={formatKeyCodeLabel(keybinds.spawnDummy)}
        onToggleDummyPlacement={() => engineRef.current?.toggleDummyPlacement()}
        onClearDummies={() => engineRef.current?.clearDummies()}
      />

      {/* Start Gate / Ready Lobby Overlay */}
      {hud && (
        <StartOverlay
          hud={hud}
          settings={settings}
          onStart={() => engineRef.current?.startGame()}
          onPauseToReady={() => engineRef.current?.pauseToReady()}
          onOpenPlayerPicker={() => setChampPickerTarget('player')}
          onOpenEnemyPicker={() => setChampPickerTarget({ type: 'enemy', slot: 0 })}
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
        config={activeEnemySlots[0]}
        onChange={handleUpdateEnemyConfig}
        onOpenChampionPicker={() => setChampPickerTarget({ type: 'enemy', slot: 0 })}
        onOpenEnemyShop={() => setShopTarget({ type: 'enemy', slot: 0 })}
        onClose={() => setEnemyConfigOpen(false)}
      />

      {/* DB Champion Picker Modal (Player or Enemy Slot 1~5) */}
      <ChampionPickerModal
        open={champPickerTarget !== null}
        title={
          enemyChampSlotIdx !== null
            ? `적 ${enemyChampSlotIdx + 1} 챔피언 선택 (DB · 없음 가능)`
            : '내 챔피언 선택 (DB)'
        }
        selectedId={
          enemyChampSlotIdx !== null
            ? activeEnemySlots[enemyChampSlotIdx].championId
            : settings.championId
        }
        allowNone={enemyChampSlotIdx !== null && settings.mode === 'sandbox'}
        isNoneSelected={enemyChampSlotIdx !== null && !activeEnemySlots[enemyChampSlotIdx].enabled}
        onSelect={handleSelectChampionFromDb}
        onSelectNone={handleSelectEnemyNone}
        onClose={() => setChampPickerTarget(null)}
      />

      {/* DB Item Shop Modal (Player or Enemy Slot 1~5) */}
      <ItemShopModal
        open={shopTarget !== null}
        title={
          enemyShopSlotIdx !== null
            ? `적 ${enemyShopSlotIdx + 1} 아이템 상점 (${getChampionSpec(activeEnemySlots[enemyShopSlotIdx].championId).name})`
            : '내 챔피언 아이템 상점 (전용 신발 1칸 + 일반 6칸)'
        }
        equippedBoots={
          enemyShopSlotIdx !== null
            ? activeEnemySlots[enemyShopSlotIdx].equippedBoots
            : settings.equippedBoots
        }
        equippedItems={
          enemyShopSlotIdx !== null
            ? activeEnemySlots[enemyShopSlotIdx].equippedItems
            : settings.equippedItems
        }
        onSetBoots={
          enemyShopSlotIdx !== null
            ? (b) => handleSetEnemyBoots(enemyShopSlotIdx, b)
            : handleSetBoots
        }
        onEquipItem={
          enemyShopSlotIdx !== null
            ? (id) => handleEquipEnemyItem(enemyShopSlotIdx, id)
            : handleEquipItem
        }
        onRemoveItemAt={
          enemyShopSlotIdx !== null
            ? (idx) => handleRemoveEnemyItemAt(enemyShopSlotIdx, idx)
            : handleRemoveItemAt
        }
        onApplyPreset={
          enemyShopSlotIdx !== null
            ? (b, its) => handleApplyEnemyPreset(enemyShopSlotIdx, b, its)
            : handleApplyBuildPreset
        }
        onClose={() => setShopTarget(null)}
      />

      {/* Rune Simulator Modal (Player or Enemy Slot 1~5) */}
      <RuneModal
        open={runeTarget !== null}
        title={
          enemyRuneSlotIdx !== null
            ? `적 ${enemyRuneSlotIdx + 1} 룬 설정 (${getChampionSpec(activeEnemySlots[enemyRuneSlotIdx].championId).name})`
            : '내 챔피언 룬 시뮬레이터 (실시간 전투 반영)'
        }
        runes={
          enemyRuneSlotIdx !== null ? activeEnemySlots[enemyRuneSlotIdx].runes : settings.runes
        }
        onChangeRunes={
          enemyRuneSlotIdx !== null
            ? (r) => handleChangeEnemyRunes(enemyRuneSlotIdx, r)
            : handleChangeRunes
        }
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
