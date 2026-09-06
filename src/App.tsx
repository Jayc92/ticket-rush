import { useCallback, useState } from 'react';
import type { SaveData } from './game/types';
import { loadSave, persistSave, resetSave } from './game/storage';
import { MainMenu } from './components/MainMenu';
import { GameShell } from './components/GameShell';
import { TrainingShell } from './components/TrainingShell';
import { EndlessShell } from './components/EndlessShell';

/** What the user is currently doing. */
type ActiveMode =
  | { kind: 'menu' }
  | { kind: 'campaign'; levelId: number }
  | { kind: 'training' }
  | { kind: 'endless' };

/** Top-level router between the menu and an active shift. */
export default function App(): React.JSX.Element {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [active, setActive] = useState<ActiveMode>({ kind: 'menu' });

  const handleSaveChange = useCallback((next: SaveData) => {
    setSave(next);
    persistSave(next);
  }, []);

  const handleReset = useCallback(() => {
    setSave(resetSave());
    setActive({ kind: 'menu' });
  }, []);

  const backToMenu = useCallback(() => setActive({ kind: 'menu' }), []);

  if (active.kind === 'campaign') {
    return (
      <GameShell
        key={active.levelId}
        levelId={active.levelId}
        save={save}
        onSaveChange={handleSaveChange}
        onExit={backToMenu}
        onNextLevel={(nextLevelId) => setActive({ kind: 'campaign', levelId: nextLevelId })}
      />
    );
  }
  if (active.kind === 'training') {
    return (
      <TrainingShell
        save={save}
        onSaveChange={handleSaveChange}
        onExit={backToMenu}
      />
    );
  }
  if (active.kind === 'endless') {
    return (
      <EndlessShell
        save={save}
        onSaveChange={handleSaveChange}
        onExit={backToMenu}
      />
    );
  }
  return (
    <MainMenu
      save={save}
      onSaveChange={handleSaveChange}
      onPlayLevel={(levelId) => setActive({ kind: 'campaign', levelId })}
      onPlayTraining={() => setActive({ kind: 'training' })}
      onPlayEndless={() => setActive({ kind: 'endless' })}
      onReset={handleReset}
    />
  );
}
