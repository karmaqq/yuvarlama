/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          FÜZYON PANELİ                                   */
/* ═══════════════════════════════════════════════════════════════════════════ */

import { useEffect, useState } from 'react';
import {
  money,
  rarityCss,
  rarityIndex,
  rarityLabel,
  rarityOrder,
  styleCss,
  styleLabel,
} from '../format';
import type { ClientCommand, FusionMode, Rarity, Snapshot } from '../types';

interface FusionPanelProps {
  snapshot: Snapshot;
  onCommand: (command: ClientCommand) => void;
}

const MAX_SACRIFICES = 10;

/* ─────────────────── FusionPanel ─────────────────── */
export function FusionPanel({ snapshot, onCommand }: FusionPanelProps) {
  const [targetId, setTargetId] = useState<number | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [mode, setMode] = useState<FusionMode>('rank');
  const [source, setSource] = useState<Rarity>('Common');

  const sorted = [...snapshot.records].sort((a, b) => {
    return b.price - a.price || rarityIndex(b.rarity) - rarityIndex(a.rarity) || b.id - a.id;
  });
  const target = sorted.find((record) => record.id === targetId) ?? sorted[0] ?? null;

  useEffect(() => {
    if (target && targetId !== target.id) {
      setTargetId(target.id);
    }
    if (!target && targetId !== null) {
      setTargetId(null);
    }
  }, [target, targetId]);

  useEffect(() => {
    setSelected((previous) =>
      previous.filter((id) => {
        const record = snapshot.records.find((item) => item.id === id);
        return Boolean(record && !record.equipped && record.id !== target?.id);
      }),
    );
  }, [snapshot.records, target?.id]);

  const fodder = sorted.filter((record) => record.id !== target?.id && !record.equipped);

  const toggle = (id: number) => {
    setSelected((previous) => {
      if (previous.includes(id)) {
        return previous.filter((value) => value !== id);
      }
      if (previous.length >= MAX_SACRIFICES) {
        return previous;
      }
      return [...previous, id];
    });
  };

  const submit = () => {
    if (!target || selected.length === 0) {
      return;
    }
    onCommand({ kind: 'fuse', target: target.id, sacrifices: selected, mode });
    setSelected([]);
  };

  const sourceCount = snapshot.rarity_counts.find((item) => item.rarity === source)?.count ?? 0;
  const canTransmute = snapshot.unlocks.transmute && sourceCount >= snapshot.transmute_cost;

  return (
    <div className="panel-card">
      <div className="panel-head">
        <h2>Füzyon</h2>
        <span className="count-pill">{snapshot.records.length}/{snapshot.vault_capacity}</span>
      </div>

      <div className="fusion-target-row">
        <button
          type="button"
          className={`fusion-target-slot ${target ? rarityCss(target.rarity) : ''}`}
          onClick={() => {
            if (target) {
              setTargetId(target.id);
            }
          }}
        >
          {target ? <span className={styleCss(target.style)}>{target.name}</span> : <span className="slot-empty">BOŞ</span>}
        </button>
        <div className="fusion-target-meta">
          <div className="field-label">HEDEF</div>
          {target ? (
            <>
              <strong className={styleCss(target.style)}>{target.name}</strong>
              <small className={rarityCss(target.rarity)}>
                {rarityLabel(target.rarity)} · {styleLabel(target.style)} · {money(target.price)}
              </small>
            </>
          ) : (
            <small>İsim yok</small>
          )}
        </div>
        <div className="mode-switch">
          <button type="button" className={mode === 'rank' ? 'active' : ''} onClick={() => setMode('rank')}>
            Sınıf
          </button>
          <button type="button" className={mode === 'style' ? 'active' : ''} onClick={() => setMode('style')}>
            Stil
          </button>
        </div>
      </div>

      <div className="toolbar compact">
        <label className="field-label grow">FEDA LİSTESİ ({selected.length}/{MAX_SACRIFICES})</label>
        <button type="button" className="tool-button" onClick={() => setSelected([])} disabled={selected.length === 0}>
          Temizle
        </button>
      </div>

      <div className="fodder-grid">
        {sorted.length === 0 && <div className="empty-row">İsim yok.</div>}
        {sorted.map((record) => {
          const isTarget = target?.id === record.id;
          const isSelected = selected.includes(record.id);
          const blocked = record.equipped || isTarget;
          return (
            <button
              type="button"
              key={record.id}
              className={[
                'fodder-card',
                rarityCss(record.rarity),
                isSelected ? 'selected' : '',
                isTarget ? 'is-target' : '',
                blocked ? 'blocked' : '',
              ].join(' ')}
              onClick={() => {
                if (isTarget) {
                  return;
                }
                if (record.equipped) {
                  setTargetId(record.id);
                  setSelected((previous) => previous.filter((id) => id !== record.id));
                  return;
                }
                toggle(record.id);
              }}
              onDoubleClick={() => {
                setTargetId(record.id);
                setSelected((previous) => previous.filter((id) => id !== record.id));
              }}
              title={isTarget ? 'Hedef' : record.equipped ? 'Kuşanılmış' : 'Feda için seç'}
            >
              <span className={`fodder-name ${styleCss(record.style)}`}>{record.name}</span>
              <span className="fodder-meta">
                <span className={`tiny-chip ${rarityCss(record.rarity)}`}>{rarityLabel(record.rarity)}</span>
                <strong>{money(record.price)}</strong>
              </span>
              {record.equipped && <span className="fodder-badge">KUŞANILI</span>}
              {isTarget && <span className="fodder-badge target">HEDEF</span>}
            </button>
          );
        })}
      </div>

      <button type="button" className="primary-button" onClick={submit} disabled={!target || selected.length === 0}>
        FÜZYON
      </button>

      {snapshot.unlocks.transmute ? (
        <div className="transmute-row">
          <label className="inline-field grow">
            <span>DÖNÜŞÜM</span>
            <select className="select-field" value={source} onChange={(event) => setSource(event.target.value as Rarity)}>
              {rarityOrder.slice(0, -1).map((rarity) => {
                const count = snapshot.rarity_counts.find((item) => item.rarity === rarity)?.count ?? 0;
                return (
                  <option key={rarity} value={rarity}>
                    {rarityLabel(rarity)} · {count}/{snapshot.transmute_cost}
                  </option>
                );
              })}
            </select>
          </label>
          <button
            type="button"
            className="tool-button accent"
            onClick={() => onCommand({ kind: 'transmute', rarity: source })}
            disabled={!canTransmute}
          >
            25 → 1
          </button>
        </div>
      ) : (
        <div className="locked-panel">🔒</div>
      )}
    </div>
  );
}
