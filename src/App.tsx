import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomHud } from './components/BottomHud';
import { ChallengeOverlay } from './components/ChallengeOverlay';
import { ItemShopModal } from './components/ItemShopModal';
import { KeybindModal } from './components/KeybindModal';
import { RhythmBar } from './components/RhythmBar';
import { SandboxControls } from './components/SandboxControls';
import { TelemetryPanel } from './components/TelemetryPanel';
import { UnitBarsOverlay } from './components/UnitBarsOverlay';
import {
  DEFAULT_KEYBINDS,
  DEFAULT_SETTINGS,
  KEYBIND_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
} from './game/constants';
import { GameEngine } from './game/GameEngine';
import { GameSettings, HudSnapshot, ItemId, KeyBindings, TargetChampOnlyMode } from './types/game';

function loadInitialSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      equippedItems: Array.isArray(parsed.equippedItems) ? parsed.equippedItems.slice(0, 6) : [],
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
  const [itemShopOpen, setItemShopOpen] = useState(false);
  const [hud, setHud] = useState<HudSnapshot | null>(null);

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

  const handleSetEquippedItems = useCallback((items: ItemId[]) => {
    const clamped = items.slice(0, 6);
    setSettings((prev) => {
      const next = { ...prev, equippedItems: clamped };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      engineRef.current?.setEquippedItems(clamped);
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
        onUpdateSettings={handleUpdateSettings}
        onResetCooldowns={() => engineRef.current?.resetCooldowns()}
        onOpenShop={() => setItemShopOpen(true)}
        onToggleGuinsoo={handleToggleGuinsoo}
      />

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
          onOpenShop={() => setItemShopOpen(true)}
          onRemoveItemAt={handleRemoveItemAt}
          onToggleFullscreen={handleToggleFullscreen}
        />
      )}

      {/* Item Shop Modal */}
      <ItemShopModal
        open={itemShopOpen}
        equippedItems={settings.equippedItems}
        onEquipItem={handleEquipItem}
        onRemoveItemAt={handleRemoveItemAt}
        onApplyPreset={handleSetEquippedItems}
        onClose={() => setItemShopOpen(false)}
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
