/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          ANA UYGULAMA                                    */
/* ═══════════════════════════════════════════════════════════════════════════ */

import { useCallback, useEffect, useState } from 'react';
import { getSnapshot, isDemoMode, listenEvents, sendCommand } from './api';
import { playRaritySound } from './audio';
import { demoIncome } from './demo';
import { money } from './format';
import { FusionPanel } from './components/FusionPanel';
import { RegistryPanel } from './components/RegistryPanel';
import { RollStage } from './components/RollStage';
import { SkillTreePanel } from './components/SkillTreePanel';
import type { ClientCommand, GameEvent, NameRecord, Snapshot } from './types';

type Tab = 'stage' | 'registry' | 'fusion' | 'skills';

const tabs: Array<{ id: Tab; label: string; icon: string }> = [
  { id: 'stage', label: 'Roll', icon: '🎲' },
  { id: 'registry', label: 'Kayıt', icon: '📒' },
  { id: 'skills', label: 'Yetenek', icon: '🌳' },
  { id: 'fusion', label: 'Füzyon', icon: '🧪' },
];

let floatId = 0;

/* ─────────────────── isTabOpen ─────────────────── */
function isTabOpen(tab: Tab, snapshot: Snapshot): boolean {
  switch (tab) {
    case 'stage':
      return true;
    case 'registry':
      return snapshot.unlocks.registry;
    case 'skills':
      return snapshot.unlocks.skills;
    case 'fusion':
      return snapshot.unlocks.fusion;
  }
}

export default function App() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [reveal, setReveal] = useState<NameRecord | null>(null);
  const [revealMs, setRevealMs] = useState(4000);
  const [revealed, setRevealed] = useState(true);
  const [revealKey, setRevealKey] = useState(0);
  const [floats, setFloats] = useState<Array<{ id: number; amount: number }>>([]);
  const [tab, setTab] = useState<Tab>('stage');

  const refresh = useCallback(async () => {
    setSnapshot(await getSnapshot());
  }, []);

  const beginReveal = useCallback((record: NameRecord, duration: number) => {
    setReveal(record);
    setRevealMs(duration);
    setRevealed(false);
    setRevealKey((value) => value + 1);
  }, []);

  const showIncome = useCallback((event: GameEvent) => {
    if (event.kind !== 'income') {
      return;
    }
    const id = (floatId += 1);
    setFloats((previous) => [...previous, { id, amount: event.gained }]);
    window.setTimeout(() => {
      setFloats((previous) => previous.filter((float) => float.id !== id));
    }, 1100);
  }, []);

  useEffect(() => {
    let stopped = false;
    let dispose = () => {};
    void (async () => {
      await refresh();
      dispose = await listenEvents((event) => {
        if (stopped) {
          return;
        }
        showIncome(event);
        if (event.kind === 'rolled') {
          beginReveal(event.record, event.reveal_ms);
        }
        void refresh();
      });
    })();
    return () => {
      stopped = true;
      dispose();
    };
  }, [beginReveal, refresh, showIncome]);

  useEffect(() => {
    if (revealed || !reveal) {
      return;
    }
    const timer = window.setTimeout(() => {
      setRevealed(true);
      playRaritySound(reveal.rarity);
    }, revealMs);
    return () => window.clearTimeout(timer);
  }, [reveal, revealMs, revealed, revealKey]);

  const act = useCallback(
    async (command: ClientCommand) => {
      const result = await sendCommand(command);
      for (const event of result) {
        showIncome(event);
        if (event.kind === 'rolled') {
          beginReveal(event.record, event.reveal_ms);
        }
      }
      await refresh();
    },
    [beginReveal, refresh, showIncome],
  );

  useEffect(() => {
    if (!snapshot || isTabOpen(tab, snapshot)) {
      return;
    }
    setTab('stage');
  }, [snapshot, tab]);

  useEffect(() => {
    if (!isDemoMode() || !snapshot || snapshot.income_rate <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      for (const event of demoIncome()) {
        showIncome(event);
      }
      void refresh();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [snapshot?.income_rate, refresh, showIncome]);

  useEffect(() => {
    if (!snapshot?.autoroll || !isDemoMode()) {
      return;
    }
    const timer = window.setInterval(
      () => void act({ kind: 'roll' }),
      snapshot.interval_ms + 80,
    );
    return () => window.clearInterval(timer);
  }, [snapshot?.autoroll, snapshot?.interval_ms, act]);

  if (!snapshot) {
    return <div className="loading">Yükleniyor…</div>;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">@</span>
          <div>
            <h1>YUVARLAMA</h1>
            <p>İsim Avı</p>
          </div>
        </div>
        <div className="wallet">
          <span className="wallet-coin">🪙</span>
          <strong>{money(snapshot.player.money)}</strong>
          {floats.map((float) => (
            <span className="income-float" key={float.id}>
              +{float.amount}
            </span>
          ))}
        </div>
        {isDemoMode() ? (
          <div className="demo-badge">DEMO</div>
        ) : (
          <div className="live-badge">CANLI</div>
        )}
      </header>

      <div className="app-body">
      <nav className="tabs">
        {tabs.map((item) => {
          const locked = !isTabOpen(item.id, snapshot);
          return (
            <button
              key={item.id}
              className={tab === item.id ? 'tab active' : locked ? 'tab locked' : 'tab'}
              onClick={() => setTab(item.id)}
              disabled={locked}
              type="button"
            >
              <span>{locked ? '🔒' : item.icon}</span>
              {!locked && item.label}
            </button>
          );
        })}
      </nav>

        <main className={tab === 'stage' ? 'workspace solo' : 'workspace'}>
          <section className="stage-column">
            <RollStage
              key={revealKey}
              snapshot={snapshot}
              reveal={reveal}
              revealMs={revealMs}
              revealed={revealed}
              onRoll={() => void act({ kind: 'roll' })}
            />
          </section>
          {tab !== 'stage' && (
            <aside className="panel-column">
              {tab === 'registry' && (
                <RegistryPanel snapshot={snapshot} onCommand={(command) => void act(command)} />
              )}
              {tab === 'fusion' && (
                <FusionPanel snapshot={snapshot} onCommand={(command) => void act(command)} />
              )}
              {tab === 'skills' && (
                <SkillTreePanel snapshot={snapshot} onBuy={(id) => void act({ kind: 'buy_skill', id })} />
              )}
            </aside>
          )}
        </main>
      </div>
    </div>
  );
}
