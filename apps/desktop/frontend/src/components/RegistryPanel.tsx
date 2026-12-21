/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          KAYIT DEFTERİ                                   */
/* ═══════════════════════════════════════════════════════════════════════════ */

import { useState } from 'react';
import {
  money,
  rarityCss,
  rarityIndex,
  rarityLabel,
  rarityOrder,
  styleCss,
} from '../format';
import type { ClientCommand, Rarity, Snapshot } from '../types';

type SortMode = 'value' | 'rank' | 'newest' | 'name';

interface RegistryPanelProps {
  snapshot: Snapshot;
  onCommand: (command: ClientCommand) => void;
}

/* ─────────────────── RegistryPanel ─────────────────── */
export function RegistryPanel({ snapshot, onCommand }: RegistryPanelProps) {
  const [sort, setSort] = useState<SortMode>('value');
  const [threshold, setThreshold] = useState<Rarity>('Rare');

  const records = [...snapshot.records].sort((a, b) => {
    switch (sort) {
      case 'rank':
        return rarityIndex(b.rarity) - rarityIndex(a.rarity) || b.price - a.price;
      case 'newest':
        return b.created_at - a.created_at || b.id - a.id;
      case 'name':
        return a.name.localeCompare(b.name);
      default:
        return b.price - a.price;
    }
  });
  const equipped = snapshot.records.filter((record) => record.equipped);
  const sellable = snapshot.records.filter((record) => !record.equipped).length;

  return (
    <div className="panel-card">
      <div className="panel-head">
        <div>
          <p className="eyebrow">KOLEKSİYON</p>
          <h2>Kayıt Defteri</h2>
        </div>
        <span className="count-pill">{records.length}/{snapshot.vault_capacity}</span>
      </div>

      <div className="slot-row">
        {Array.from({ length: 4 }, (_, index) => {
          const open = index < snapshot.equip_slots;
          const worn = equipped[index];
          if (!open) {
            return <div className="slot locked" key={index}>🔒</div>;
          }
          return (
            <button
              type="button"
              key={index}
              className={worn ? 'slot filled' : 'slot'}
              onClick={() => worn && onCommand({ kind: 'equip', id: worn.id })}
              title={worn ? 'Sök' : undefined}
            >
              <span className="slot-index">{index + 1}</span>
              <strong className={worn ? styleCss(worn.style) : ''}>{worn ? worn.name : 'BOŞ'}</strong>
              {worn && <small>{money(worn.price)}</small>}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="primary-button hero-equip"
        onClick={() => onCommand({ kind: 'equip_best' })}
        disabled={records.length === 0}
      >
        ★ EN İYİSİNİ KUŞAN
      </button>

      <div className="toolbar">
        <button
          type="button"
          className="tool-button"
          onClick={() => onCommand({ kind: 'sell_all' })}
          disabled={sellable === 0}
        >
          Toplu Sat
        </button>
        <button
          type="button"
          className="tool-button"
          onClick={() => onCommand({ kind: 'clear' })}
          disabled={records.length === 0}
        >
          Temizle
        </button>
      </div>

      <div className="toolbar compact">
        <label className="inline-field">
          <span>SIRALA</span>
          <select
            className="select-field"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortMode)}
          >
            <option value="value">Değer</option>
            <option value="rank">Rank</option>
            <option value="newest">Yeni</option>
            <option value="name">İsim</option>
          </select>
        </label>
        <label className="inline-field">
          <span>ALTINI SAT</span>
          <select
            className="select-field"
            value={threshold}
            onChange={(event) => setThreshold(event.target.value as Rarity)}
          >
            {rarityOrder.slice(1).map((rarity) => (
              <option key={rarity} value={rarity}>
                {rarityLabel(rarity)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="tool-button"
          onClick={() => onCommand({ kind: 'sell_below', rarity: threshold })}
          disabled={sellable === 0}
        >
          Sat
        </button>
      </div>

      {snapshot.unlocks.autosell && (
        <div className="auto-sell-row">
          <label className="inline-field grow">
            <span>OTOMATİK SATIŞ</span>
            <select
              className="select-field"
              value={snapshot.auto_sell_threshold ?? ''}
              onChange={(event) =>
                onCommand({
                  kind: 'set_auto_sell',
                  rarity: event.target.value === '' ? null : (event.target.value as Rarity),
                })
              }
            >
              <option value="">Kapalı</option>
              {rarityOrder.slice(1).map((rarity) => (
                <option key={rarity} value={rarity}>
                  {rarityLabel(rarity)}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      <div className="record-list">
        {records.length === 0 && <div className="empty-row">Kayıt yok.</div>}
        {records.map((record) => (
          <div className={`record-row ${rarityCss(record.rarity)}`} key={record.id}>
            <div className="record-main">
              <span className={`record-name ${styleCss(record.style)}`}>{record.name}</span>
              <span className="record-meta">
                <span className={`tiny-chip ${rarityCss(record.rarity)}`}>
                  {rarityLabel(record.rarity)}
                </span>
                {record.equipped && <span className="tiny-chip worn">KUŞANLI</span>}
              </span>
            </div>
            <div className="record-side">
              <strong>{money(record.price)}</strong>
              <div className="row-actions">
                <button
                  type="button"
                  onClick={() => onCommand({ kind: 'equip', id: record.id })}
                  className={record.equipped ? 'icon-button active' : 'icon-button'}
                  title={record.equipped ? 'Sök' : 'Kuşan'}
                >
                  ★
                </button>
                <button
                  type="button"
                  onClick={() => onCommand({ kind: 'sell', id: record.id })}
                  className="icon-button"
                  title="Sat"
                  disabled={record.equipped}
                >
                  SAT
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
