/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          FÜZYON PANELİ                                   */
/* ═══════════════════════════════════════════════════════════════════════════ */

import { useState } from 'react';
import {
  money,
  rarityCss,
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

/* ─────────────────── FusionPanel ─────────────────── */
export function FusionPanel({ snapshot, onCommand }: FusionPanelProps) {
  const [targetId, setTargetId] = useState<number | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [mode, setMode] = useState<FusionMode>('rank');
  const [source, setSource] = useState<Rarity>('Common');

  const available = snapshot.records.filter((record) => !record.equipped);
  const sorted = [...available].sort((a, b) => b.price - a.price);
  const target = sorted.find((record) => record.id === targetId) ?? sorted[0] ?? null;
  const fodder = [...available]
    .filter((record) => record.id !== target?.id)
    .sort((a, b) => a.price - b.price)
    .slice(0, 12);

  const toggle = (id: number) => {
    setSelected((previous) =>
      previous.includes(id) ? previous.filter((value) => value !== id) : [...previous, id],
    );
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
        <div>
          <p className="eyebrow">DÖNÜŞÜM</p>
          <h2>Füzyon</h2>
        </div>
        <span className="count-pill">{snapshot.records.length}/{snapshot.vault_capacity}</span>
      </div>

      <div className="section-label">İSİM FÜZYONU</div>

      <label className="field-label">HEDEF İSİM • ADI KORUNUR</label>
      <select
        className="select-field"
        value={target?.id ?? ''}
        onChange={(event) => {
          setTargetId(Number(event.target.value));
          setSelected([]);
        }}
      >
        {sorted.map((record) => (
          <option key={record.id} value={record.id}>
            {record.name} • {money(record.price)}
          </option>
        ))}
      </select>

      {target && (
        <div className={`fusion-preview ${rarityCss(target.rarity)}`}>
          <span className={styleCss(target.style)}>{target.name}</span>
          <small>
            {rarityLabel(target.rarity)} • {styleLabel(target.style)}
          </small>
        </div>
      )}

      <div className="mode-switch">
        <button
          type="button"
          className={mode === 'rank' ? 'active' : ''}
          onClick={() => setMode('rank')}
        >
          Sınıf Yükselt
        </button>
        <button
          type="button"
          className={mode === 'style' ? 'active' : ''}
          onClick={() => setMode('style')}
        >
          Stil Değiştir
        </button>
      </div>

      <div className="toolbar compact">
        <label className="field-label grow">FEDA EDİLECEKLER</label>
        <button
          type="button"
          className="tool-button"
          onClick={() => setSelected(fodder.map((record) => record.id))}
          disabled={fodder.length === 0}
        >
          Toplu Ekle
        </button>
        <button type="button" className="tool-button" onClick={() => setSelected([])}>
          Temizle
        </button>
      </div>

      <div className="fodder-list">
        {fodder.length === 0 && <div className="empty-row">Feda edilecek isim yok.</div>}
        {fodder.map((record) => (
          <label className="fodder-row" key={record.id}>
            <input
              type="checkbox"
              checked={selected.includes(record.id)}
              onChange={() => toggle(record.id)}
            />
            <span className={styleCss(record.style)}>{record.name}</span>
            <span className={`tiny-chip ${rarityCss(record.rarity)}`}>
              {rarityLabel(record.rarity)}
            </span>
            <strong>{money(record.price)}</strong>
          </label>
        ))}
      </div>

      <button
        type="button"
        className="primary-button"
        onClick={submit}
        disabled={!target || selected.length === 0}
      >
        FÜZYONU BAŞLAT
      </button>
      <p className="hint">Başarısızlıkta fedalar yanar; hedefin adı hep korunur. Kuşanlılar girmez.</p>

      <div className="section-label transmute-title">YILDIZ DÖNÜŞÜMÜ</div>
      {snapshot.unlocks.transmute ? (
        <div className="transmute-row">
          <label className="inline-field grow">
            <span>KAYNAK RANK</span>
            <select
              className="select-field"
              value={source}
              onChange={(event) => setSource(event.target.value as Rarity)}
            >
              {rarityOrder.slice(0, -1).map((rarity) => {
                const count = snapshot.rarity_counts.find((item) => item.rarity === rarity)?.count ?? 0;
                return (
                  <option key={rarity} value={rarity}>
                    {rarityLabel(rarity)} • {count}/{snapshot.transmute_cost}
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
            25 → 1 ÜST RANK
          </button>
        </div>
      ) : (
        <div className="locked-panel">🔒 Yıldız Toplayıcı yeteneği ile 25 aynı rank → 1 üst rank.</div>
      )}
      <p className="hint">Dönüşümde yeni isim üretilir; kuşanılan isimler sayılmaz.</p>
    </div>
  );
}
