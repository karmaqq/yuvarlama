/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          YETENEK AĞACI PANELİ                            */
/* ═══════════════════════════════════════════════════════════════════════════ */

import { money } from '../format';
import type { SkillView, Snapshot } from '../types';

interface SkillTreePanelProps {
  snapshot: Snapshot;
  onBuy: (id: string) => void;
}

/* ─────────────────── shortRequirement ─────────────────── */
function shortRequirement(requirement: string): string {
  if (requirement.startsWith('Otomatik')) {
    return 'Otomatik roll al';
  }
  if (requirement.includes('isim')) {
    return `${requirement} topla`;
  }
  if (requirement.includes('roll')) {
    return `${requirement} at`;
  }
  return requirement;
}

/* ─────────────────── SkillTreePanel ─────────────────── */
export function SkillTreePanel({ snapshot, onBuy }: SkillTreePanelProps) {
  const renderCard = (skill: SkillView) => {
    if (!skill.unlocked) {
      return (
        <div className="skill-card locked" key={skill.id}>
          <span className="skill-lock">🔒</span>
          <p className="skill-requirement">{shortRequirement(skill.requirement)}</p>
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

  const milestones = snapshot.skills.filter((skill) => skill.milestone);
  const repeatable = snapshot.skills.filter((skill) => !skill.milestone);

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
