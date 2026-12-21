/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          YETENEK AĞACI PANELİ                            */
/* ═══════════════════════════════════════════════════════════════════════════ */

import { money } from '../format';
import type { Snapshot } from '../types';

interface SkillTreePanelProps {
  snapshot: Snapshot;
  onBuy: (id: string) => void;
}

/* ─────────────────── SkillTreePanel ─────────────────── */
export function SkillTreePanel({ snapshot, onBuy }: SkillTreePanelProps) {
  const milestones = snapshot.skills.filter((skill) => skill.milestone);
  const repeatable = snapshot.skills.filter((skill) => !skill.milestone);

  const renderCard = (skill: Snapshot['skills'][number]) => {
    if (!skill.unlocked) {
      return (
        <div className="skill-card locked" key={skill.id}>
          <span className="skill-lock">🔒</span>
        </div>
      );
    }
    const maxed = skill.rank >= skill.max;
    const affordable = snapshot.player.money >= skill.cost;
    return (
      <div
        className={['skill-card', maxed ? 'maxed' : ''].filter(Boolean).join(' ')}
        key={skill.id}
      >
        <div className="skill-top">
          <span className="skill-icon">{skill.icon}</span>
          <span className="skill-rank">{skill.rank}/{skill.max}</span>
        </div>
        <h3>{skill.name}</h3>
        <p>{skill.description}</p>
        <div className="skill-pips">
          {Array.from({ length: skill.max }, (_, index) => (
            <span key={index} className={index < skill.rank ? 'pip filled' : 'pip'} />
          ))}
        </div>
        <button
          type="button"
          onClick={() => onBuy(skill.id)}
          disabled={maxed || !affordable}
          className={maxed ? 'skill-button done' : 'skill-button'}
        >
          {maxed ? 'MAKSİMUM' : money(skill.cost)}
        </button>
      </div>
    );
  };

  return (
    <div className="panel-card">
      <div className="panel-head">
        <div>
          <p className="eyebrow">YETENEKLER</p>
          <h2>Ağaç</h2>
        </div>
        <span className="count-pill">{money(snapshot.player.money)}</span>
      </div>
      <div className="section-label">AÇANLAR</div>
      <div className="skill-grid">{milestones.map(renderCard)}</div>
      <div className="section-label">BONUSLAR</div>
      <div className="skill-grid">{repeatable.map(renderCard)}</div>
    </div>
  );
}
