/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          ANA UYGULAMA                                    */
/* ═══════════════════════════════════════════════════════════════════════════ */

import { useCallback, useEffect, useState } from 'react';
import { getSnapshot, isDemoMode, listenEvents, sendCommand } from './api';
import { playRaritySound } from './audio';
import { demoIncome } from './demo';
import { money, rarityCss, rarityLabel, rarityOrder } from './format';
import { FusionPanel } from './components/FusionPanel';
import { RegistryPanel } from './components/RegistryPanel';
import { RollStage } from './components/RollStage';
import { SkillTreePanel } from './components/SkillTreePanel';
import type { ClientCommand, GameEvent, NameRecord, Rarity, Snapshot } from './types';

type Tab = 'stage' | 'registry' | 'fusion' | 'skills';

const tabs: Array<{ id: Tab; label: string; icon: string }> = [
  { id: 'stage', label: 'Roll Sahnesi', icon: '🎲' },
  { id: 'registry', label: 'Kayıt Defteri', icon: '📒' },
  { id: 'skills', label: 'Yetenek Ağacı', icon: '🌳' },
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

const priceStops = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000];

export default function App() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [reveal, setReveal] = useState<NameRecord | null>(null);
  const [revealMs, setRevealMs] = useState(4000);
  const [revealed, setRevealed] = useState(true);
  const [revealKey, setRevealKey] = useState(0);
  const [floats, setFloats] = useState<Array<{ id: number; amount: number }>>([]);
  const [tab, setTab] = useState<Tab>('stage');
  const [sellOpen, setSellOpen] = useState(false);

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

  const setAutoSell = useCallback(
    (patch: { enabled?: boolean; ranks?: Rarity[]; maxPrice?: number }) => {
      if (!snapshot) {
        return;
      }
      void act({
        kind: 'configure_auto_sell',
        enabled: patch.enabled ?? snapshot.auto_sell_enabled,
        ranks: patch.ranks ?? snapshot.auto_sell_ranks,
        max_price: patch.maxPrice ?? snapshot.auto_sell_price,
      });
    },
    [act, snapshot],
  );

  if (!snapshot) {
    return <div className="loading">Yükleniyor…</div>;
  }

  const autorollSkill = snapshot.skills.find((skill) => skill.id === 'autoroll');
  const autorollUnlocked = Boolean(autorollSkill && autorollSkill.unlocked);
  const autoSellCount = snapshot.auto_sell_ranks.length;
  const nearestStop = priceStops.reduce((best, stop) =>
    Math.abs(stop - snapshot.auto_sell_price) < Math.abs(best - snapshot.auto_sell_price) ? stop : best,
  );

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
        <div className="header-right" />
      </header>

      <div className="app-body">
        <main className="workspace">
          <div className="page" key={tab}>
            {tab === 'stage' && (
              <RollStage
                key={revealKey}
                snapshot={snapshot}
                reveal={reveal}
                revealMs={revealMs}
                revealed={revealed}
              />
            )}
            {tab === 'registry' && (
              <RegistryPanel snapshot={snapshot} onCommand={(command) => void act(command)} />
            )}
            {tab === 'fusion' && (
              <FusionPanel snapshot={snapshot} onCommand={(command) => void act(command)} />
            )}
            {tab === 'skills' && (
              <SkillTreePanel snapshot={snapshot} onBuy={(id) => void act({ kind: 'buy_skill', id })} />
            )}
          </div>
        </main>
      </div>

      <footer className="control-bar">
        <div className="balance-box">
          <span className="wallet-coin">🪙</span>
          <div className="balance-copy">
            <small>BAKİYE</small>
            <strong>{money(snapshot.player.money)}</strong>
          </div>
          {floats.map((float) => (
            <span className="income-float" key={float.id}>
              +{float.amount}
            </span>
          ))}
        </div>

        <div className="roll-controls">
          <button
            type="button"
            className="roll-button"
            onClick={() => void act({ kind: 'roll' })}
            disabled={!revealed || snapshot.player.money < snapshot.roll_cost}
          >
            <span className="roll-button-icon">⟳</span>
            <span>
              <strong>{revealed ? 'ROLL AT' : 'OLUŞUYOR…'}</strong>
              <small>🪙 {money(snapshot.roll_cost)}</small>
            </span>
          </button>
          {autorollUnlocked && (
            <button
              type="button"
              className={snapshot.autoroll ? 'auto-roll-button active' : 'auto-roll-button'}
              onClick={() => void act({ kind: 'set_autoroll', enabled: !snapshot.autoroll })}
            >
              <span className="auto-roll-dot" />
              <span>{snapshot.autoroll ? 'Otomatik Açık' : 'Otomatik Kapalı'}</span>
            </button>
          )}
        </div>

        <div className="auto-sell-wrap">
          <button
            type="button"
            className={snapshot.auto_sell_enabled ? 'auto-sell-button active' : 'auto-sell-button'}
            onClick={() => setSellOpen((value) => !value)}
          >
            <span>🧹</span>
            <span>
              <strong>Otomatik Satış</strong>
              <small>
                {snapshot.auto_sell_enabled ? `${autoSellCount} rank • ${money(snapshot.auto_sell_price)} altı` : 'Kapalı'}
              </small>
            </span>
          </button>
          {sellOpen && (
            <>
              <button
                type="button"
                className="modal-backdrop"
                aria-label="Kapat"
                onClick={() => setSellOpen(false)}
              />
              <div className="auto-sell-modal">
                <div className="modal-head">
                  <div>
                    <h3>Otomatik Satış</h3>
                    <p>Seçili ranklar fiyat sınırının altındaysa anında satılır.</p>
                  </div>
                  <button
                    type="button"
                    className={snapshot.auto_sell_enabled ? 'toggle-pill on' : 'toggle-pill'}
                    onClick={() => setAutoSell({ enabled: !snapshot.auto_sell_enabled })}
                  >
                    {snapshot.auto_sell_enabled ? 'Açık' : 'Kapalı'}
                  </button>
                </div>

                <div className="rank-toggles">
                  {rarityOrder.map((rarity) => {
                    const active = snapshot.auto_sell_ranks.includes(rarity);
                    return (
                      <button
                        key={rarity}
                        type="button"
                        className={`rank-toggle ${rarityCss(rarity)} ${active ? 'active' : ''}`}
                        onClick={() => {
                          const next = active
                            ? snapshot.auto_sell_ranks.filter((item) => item !== rarity)
                            : [...snapshot.auto_sell_ranks, rarity];
                          setAutoSell({ ranks: next });
                        }}
                      >
                        {rarityLabel(rarity)}
                      </button>
                    );
                  })}
                </div>

                <div className="price-filter">
                  <div className="price-filter-head">
                    <span>FİYAT SINIRI</span>
                    <strong>{money(snapshot.auto_sell_price)} altı</strong>
                  </div>
                  <input
                    className="price-range"
                    type="range"
                    min={0}
                    max={priceStops.length - 1}
                    step={1}
                    value={priceStops.indexOf(nearestStop)}
                    onChange={(event) => setAutoSell({ maxPrice: priceStops[Number(event.target.value)] ?? 100 })}
                  />
                  <div className="price-stops">
                    {priceStops.map((stop) => (
                      <span key={stop} className={stop === nearestStop ? 'active' : ''}>
                        {money(stop)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
