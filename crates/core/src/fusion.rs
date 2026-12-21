/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          FÜZYON                                          */
/* ═══════════════════════════════════════════════════════════════════════════ */

use crate::{skill, NameRecord, Player, Style};
use rand::{seq::SliceRandom, Rng};
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum FusionMode {
    Rank,
    Style,
}

pub fn chance(player: &Player, target: &NameRecord, sacrifices: &[NameRecord]) -> f64 {
    let junk: f64 = sacrifices.iter().map(|record| record.price.units()).sum();
    let ratio = junk / target.price.units().max(1.0);
    (0.3 + skill::fusion_bonus(player) + (ratio * 0.12).min(0.35)).min(0.95)
}

/* ─────────────────── apply ─────────────────── */
pub fn apply(
    _player: &Player,
    target: &NameRecord,
    _sacrifices: &[NameRecord],
    mode: FusionMode,
    rng: &mut impl Rng,
) -> NameRecord {
    let mut result = target.clone();
    result.fuse_count += 1;
    match mode {
        FusionMode::Rank => {
            result.rarity = result.rarity.next();
            result.price = crate::valuation::evaluate(&result.name, result.rarity, result.style);
        }
        FusionMode::Style => {
            let choices: Vec<Style> = Style::SPECIAL
                .into_iter()
                .filter(|style| *style != result.style)
                .collect();
            if let Some(style) = choices.choose(rng) {
                result.style = *style;
            }
            result.price = crate::valuation::evaluate(&result.name, result.rarity, result.style);
        }
    }
    result
}
