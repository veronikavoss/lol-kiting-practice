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

    const enemyConfig: EnemyCustomConfig = parsed.enemyConfig
      ? {
          ...DEFAULT_SETTINGS.enemyConfig,
          ...parsed.enemyConfig,
          level: Math.max(1, Math.min(18, Number(parsed.enemyConfig.level) || 18)),
          equippedItems: Array.isArray(parsed.enemyConfig.equippedItems)
            ? parsed.enemyConfig.equippedItems.slice(0, 6)
            : [],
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
  const [keybinds, setKeybinds] = useState<KeyBindings>(loadInitialKeybinds);
  const [keybindModalOpen, setKeybindModalOpen] = useState(false);
  const [shopTarget, setShopTarget] = useState<'player' | 'enemy' | null>(null);
  const [champPickerTarget, setChampPickerTarget] = useState<'player' | 'enemy' | null>(null);
  const [enemyConfigOpen, setEnemyConfigOpen] = useState(false);
  const [runeModalOpen, setRuneModalOpen] = useState(false);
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

  const handleUpdateSettings = useCallback((partial: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      engineRef.current?.updateSettings(partial);
      return next;
    });
  }, []);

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

  const handleEquipItem = useCallback((id: ItemId) => {
    setSettings((prev) => {
      if (prev.equippedItems.length >= 6) return prev;
      const nextItems = [...prev.equippedItems, id];
      const next = { ...prev, equippedItems: nextItems };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      engineRef.current?.equipItem(id);
      return next;
    });
  }, []);

  const handleRemoveItemAt = useCallback((index: number) => {
    setSettings((prev) => {
      const nextItems = prev.equippedItems.filter((_, i) => i !== index);
      const next = { ...prev, equippedItems: nextItems };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      engineRef.current?.removeItemAt(index);
      return next;
    });
  }, []);

  const handleSetBoots = useCallback((bootsId: BootsId | null) => {
    setSettings((prev) => {
      const next = { ...prev, equippedBoots: bootsId };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      engineRef.current?.setBoots(bootsId);
      return next;
    });
  }, []);

  const handleApplyBuildPreset = useCallback((boots: BootsId | null, items: ItemId[]) => {
    const clamped = items.slice(0, 6);
    setSettings((prev) => {
      const next = { ...prev, equippedBoots: boots, equippedItems: clamped };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      engineRef.current?.applyBuildPreset(boots, clamped);
      return next;
    });
  }, []);

  // Enemy Shop Handlers
  const handleEquipEnemyItem = useCallback(
    (id: ItemId) => {
      setSettings((prev) => {
        if (prev.enemyConfig.equippedItems.length >= 6) return prev;
        const nextEnemyConfig: EnemyCustomConfig = {
          ...prev.enemyConfig,
          equippedItems: [...prev.enemyConfig.equippedItems, id],
        };
        const next = { ...prev, enemyConfig: nextEnemyConfig };
        try {
          localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        engineRef.current?.updateSettings({ enemyConfig: nextEnemyConfig });
        return next;
      });
    },
    []
  );

  const handleRemoveEnemyItemAt = useCallback((index: number) => {
    setSettings((prev) => {
      const nextEnemyConfig: EnemyCustomConfig = {
        ...prev.enemyConfig,
        equippedItems: prev.enemyConfig.equippedItems.filter((_, i) => i !== index),
      };
      const next = { ...prev, enemyConfig: nextEnemyConfig };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      engineRef.current?.updateSettings({ enemyConfig: nextEnemyConfig });
      return next;
    });
  }, []);

  const handleSetEnemyBoots = useCallback((bootsId: BootsId | null) => {
    setSettings((prev) => {
      const nextEnemyConfig: EnemyCustomConfig = {
        ...prev.enemyConfig,
        equippedBoots: bootsId,
      };
      const next = { ...prev, enemyConfig: nextEnemyConfig };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      engineRef.current?.updateSettings({ enemyConfig: nextEnemyConfig });
      return next;
    });
  }, []);

  const handleApplyEnemyPreset = useCallback((boots: BootsId | null, items: ItemId[]) => {
    setSettings((prev) => {
      const nextEnemyConfig: EnemyCustomConfig = {
        ...prev.enemyConfig,
        equippedBoots: boots,
        equippedItems: items.slice(0, 6),
      };
      const next = { ...prev, enemyConfig: nextEnemyConfig };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      engineRef.current?.updateSettings({ enemyConfig: nextEnemyConfig });
      return next;
    });
  }, []);

  const handleSelectChampionFromDb = useCallback(
    (cid: ChampionId) => {
      if (champPickerTarget === 'enemy') {
        const spec = getChampionSpec(cid);
        const inferred = inferEnemyArchetype(spec);
        handleUpdateEnemyConfig({
          ...settings.enemyConfig,
          enabled: true,
          championId: cid,
          archetype: inferred,
        });
      } else if (champPickerTarget === 'player') {
        handleUpdateSettings({ championId: cid });
      }
    },
    [champPickerTarget, handleUpdateEnemyConfig, handleUpdateSettings, settings.enemyConfig]
  );

  const handleChangeRunes = useCallback((runes: RuneConfig) => {
    setSettings((prev) => {
      const next = { ...prev, runes };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      engineRef.current?.updateRunes(runes);
      return next;
    });
  }, []);

  const handleToggleGuinsoo = useCallback(() => {
    setSettings((prev) => {
      const idx = prev.equippedItems.indexOf('guinsoo');
      let nextItems: ItemId[];
      if (idx >= 0) {
        nextItems = prev.equippedItems.filter((_, i) => i !== idx);
      } else if (prev.equippedItems.length < 6) {
        nextItems = [...prev.equippedItems, 'guinsoo'];
      } else {
        return prev;
      }
      const next = { ...prev, equippedItems: nextItems };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      engineRef.current?.setEquippedItems(nextItems);
      return next;
    });
  }, []);

  const isEnemyShop = shopTarget === 'enemy';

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
        onOpenRunes={() => setRuneModalOpen(true)}
        onOpenPlayerPicker={() => setChampPickerTarget('player')}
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
          onOpenRunes={() => setRuneModalOpen(true)}
          onRemoveItemAt={handleRemoveItemAt}
          onClearBoots={() => handleSetBoots(null)}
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
        title={champPickerTarget === 'enemy' ? '적 챔피언 DB 선택' : '내 챔피언 DB 선택'}
        selectedId={
          champPickerTarget === 'enemy' ? settings.enemyConfig.championId : settings.championId
        }
        onSelect={handleSelectChampionFromDb}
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

      {/* Rune Simulator Modal */}
      <RuneModal
        open={runeModalOpen}
        runes={settings.runes}
        onChangeRunes={handleChangeRunes}
        onClose={() => setRuneModalOpen(false)}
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
