/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          ROLL SAHNESİ                                    */
/* ═══════════════════════════════════════════════════════════════════════════ */

import { useEffect, useState } from 'react';
import {
  detectPattern,
  luckShare,
  money,
  rarityCss,
  rarityLabel,
  styleCss,
  styleLabel,
} from '../format';
import type { NameRecord, Snapshot } from '../types';

const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';

interface RollStageProps {
  snapshot: Snapshot;
  reveal: NameRecord | null;
  revealMs: number;
  revealed: boolean;
  onRoll: () => void;
}

/* ─────────────────── take ─────────────────── */
function take(pool: string): string {
  return pool[Math.floor(Math.random() * pool.length)] as string;
}

/* ─────────────────── phaseLabel ─────────────────── */
function phaseLabel(progress: number, length: number, patterned: boolean): string {
  if (progress < 0.12) {
    return `${length} KARAKTER`;
  }
  if (progress < 0.55) {
    return 'HARFLER DÖNÜYOR';
  }
  if (progress < 0.85) {
    return patterned ? 'ÖRÜNTÜ SİNYALİ' : 'YERİNE OTURUYOR';
  }
  return 'SON DOKUNUŞ';
}

/* ─────────────────── RollStage ─────────────────── */
export function RollStage({ snapshot, reveal, revealMs, revealed, onRoll }: RollStageProps) {
  const [display, setDisplay] = useState<string[]>([]);
  const [formed, setFormed] = useState(0);
  const [progress, setProgress] = useState(0);

  const chars = reveal ? reveal.name.slice(1).split('') : [];
  const pattern = reveal ? detectPattern(reveal.name) : null;
  const forming = Boolean(reveal) && !revealed;
  const nameStyle = reveal && revealed ? styleCss(reveal.style) : '';

  useEffect(() => {
    if (!reveal || revealed) {
      setDisplay([]);
      setFormed(0);
      setProgress(0);
      return;
    }
    const finalChars = reveal.name.slice(1).split('');
    const detected = detectPattern(reveal.name);
    const pool = LETTERS + DIGITS;
    const repeatChar =
      detected?.kind === 'same' || detected?.kind === 'repeat' ? take(pool) : '';
    const started = performance.now();
    let frame = 0;
    let lastSpin = 0;

    const spin = () => {
      const values = finalChars.map(() => take(pool));
      if (repeatChar) {
        return values.map(() => repeatChar);
      }
      if (detected?.kind === 'digits') {
        return finalChars.map(() => take(DIGITS));
      }
      if (detected?.kind === 'letters') {
        return finalChars.map(() => take(LETTERS));
      }
      if (detected?.kind === 'mirror') {
        return values.map((_, index) => values[values.length - 1 - index] as string);
      }
      return values;
    };

    const tick = (now: number) => {
      const ratio = Math.min(1, (now - started) / revealMs);
      const locked = Math.max(0, Math.floor(((ratio - 0.12) / 0.88) * finalChars.length));
      setProgress(ratio);
      setFormed(locked);
      if (ratio >= 0.12 && now - lastSpin > 45 + ratio * 110) {
        lastSpin = now;
        setDisplay(spin());
      }
      if (ratio < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setDisplay(finalChars);
        setFormed(finalChars.length);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reveal, revealMs, revealed]);

  const shown =
    !reveal || revealed
      ? chars
      : chars.map((final, index) =>
          progress < 0.12 ? '·' : index < formed ? final : (display[index] ?? '·'),
        );

  const tier = reveal && revealed ? rarityCss(reveal.rarity) : '';
  const special = Boolean(reveal && revealed && ['Epic', 'Legendary', 'Mythic', 'Divine', 'Ancient'].includes(reveal.rarity));
  const collectorRank = snapshot.skills.find((skill) => skill.id === 'collector')?.rank ?? 0;

  return (
    <div className={`roll-stage ${forming ? 'is-rolling' : ''}`}>
      <div className="stage-head">
        <div>
          <h2>Roll Sahnesi</h2>
        </div>
        <div className="clover-meter">
          <span className="clover-icon">🍀</span>
          <div>
            <small>ŞANS</small>
            <strong>+{(snapshot.luck * 100).toFixed(1)}%</strong>
          </div>
        </div>
      </div>

      <div className={`card-zone ${special ? 'is-special' : ''}`}>
        <div className="orbit orbit-one" />
        <div className="orbit orbit-two" />
        {reveal ? (
          <article
            className={[
              'name-card',
              tier,
              revealed ? 'is-revealed' : '',
              forming ? 'is-forming' : '',
              pattern ? `pattern-${pattern.kind}` : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <div className="card-shine" />
            <div className="card-topline">
              <span className={`rarity-chip ${tier}`}>{revealed ? rarityLabel(reveal.rarity) : '???'}</span>
              <span className="card-serial">#{reveal.id.toString().padStart(4, '0')}</span>
            </div>
            <div className={`name-text ${nameStyle}`}>
              @
              {shown.map((char, index) => (
                <span
                  key={index}
                  className={`scramble-char ${index < formed && forming ? 'locked' : ''}`}
                >
                  {char}
                </span>
              ))}
            </div>
            {forming && (
              <div className="reveal-meter">
                <div className="reveal-meter-top">
                  <span>{pattern ? `⚡ ${pattern.label}` : 'OLUŞUYOR'}</span>
                  <span>%{Math.round(progress * 100)}</span>
                </div>
                <div className="reveal-bar">
                  <div
                    className={`reveal-bar-fill ${pattern ? 'patterned' : ''}`}
                    style={{ width: `${progress * 100}%` }}
                  />
                </div>
                <p>{phaseLabel(progress, chars.length, Boolean(pattern))}</p>
              </div>
            )}
            {pattern && !forming && (
              <div className={`pattern-note pattern-${pattern.kind}`}>
                ⚡ {pattern.label} <span>{pattern.strength} kat</span>
              </div>
            )}
            <div className="card-bottomline">
              <span className="style-chip">{revealed ? styleLabel(reveal.style) : 'STİL ?'}</span>
              <div className="card-stats">
                <span className={`stat-chip luck ${revealed ? '' : 'pending'}`}>
                  🍀 {revealed ? luckShare(reveal.price, collectorRank) : '???'}
                </span>
                <span className={`stat-chip coin ${revealed ? '' : 'pending'}`}>
                  🪙 {revealed ? money(reveal.price) : '???'}
                </span>
              </div>
            </div>
          </article>
        ) : (
          <div className="empty-card">
            <div className="ghost-name">@········</div>
          </div>
        )}
      </div>

      <button
        type="button"
        className="roll-button"
        onClick={onRoll}
        disabled={!revealed || snapshot.player.money < snapshot.roll_cost}
      >
        <span className="roll-button-icon">⟳</span>
        <span>
          <strong>{revealed ? 'ROLL AT' : 'OLUŞUYOR…'}</strong>
          <small>🪙 {money(snapshot.roll_cost)}</small>
        </span>
      </button>
    </div>
  );
}
