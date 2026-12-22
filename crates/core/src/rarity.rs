/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          RANKLAR                                         */
/* ═══════════════════════════════════════════════════════════════════════════ */

use rand::distributions::{Distribution, WeightedIndex};
use rand::Rng;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
pub enum Rarity {
    Common,
    Uncommon,
    Rare,
    Epic,
    Legendary,
    Mythic,
    Divine,
    Ancient,
}

impl Rarity {
    pub const ALL: [Rarity; 8] = [
        Rarity::Common,
        Rarity::Uncommon,
        Rarity::Rare,
        Rarity::Epic,
        Rarity::Legendary,
        Rarity::Mythic,
        Rarity::Divine,
        Rarity::Ancient,
    ];

    pub fn label(self) -> &'static str {
        match self {
            Rarity::Common => "Sıradan",
            Rarity::Uncommon => "Sıradışı",
            Rarity::Rare => "Nadir",
            Rarity::Epic => "Epik",
            Rarity::Legendary => "Efsanevi",
            Rarity::Mythic => "Mitik",
            Rarity::Divine => "Kutsal",
            Rarity::Ancient => "Kadim",
        }
    }

    pub fn tier(self) -> u32 {
        match self {
            Rarity::Common => 0,
            Rarity::Uncommon => 1,
            Rarity::Rare => 2,
            Rarity::Epic => 3,
            Rarity::Legendary => 4,
            Rarity::Mythic => 5,
            Rarity::Divine => 6,
            Rarity::Ancient => 7,
        }
    }

    pub fn base_weight(self) -> f64 {
        match self {
            Rarity::Common => 60.0,
            Rarity::Uncommon => 25.0,
            Rarity::Rare => 10.0,
            Rarity::Epic => 3.5,
            Rarity::Legendary => 1.0,
            Rarity::Mythic => 0.35,
            Rarity::Divine => 0.1,
            Rarity::Ancient => 0.05,
        }
    }

    pub fn value_multiplier(self) -> f64 {
        match self {
            Rarity::Common => 0.7,
            Rarity::Uncommon => 1.1,
            Rarity::Rare => 2.0,
            Rarity::Epic => 3.8,
            Rarity::Legendary => 7.0,
            Rarity::Mythic => 13.0,
            Rarity::Divine => 28.0,
            Rarity::Ancient => 55.0,
        }
    }

    pub fn css(self) -> &'static str {
        match self {
            Rarity::Common => "rank-common",
            Rarity::Uncommon => "rank-uncommon",
            Rarity::Rare => "rank-rare",
            Rarity::Epic => "rank-epic",
            Rarity::Legendary => "rank-legendary",
            Rarity::Mythic => "rank-mythic",
            Rarity::Divine => "rank-divine",
            Rarity::Ancient => "rank-ancient",
        }
    }

    pub fn next(self) -> Rarity {
        match self {
            Rarity::Common => Rarity::Uncommon,
            Rarity::Uncommon => Rarity::Rare,
            Rarity::Rare => Rarity::Epic,
            Rarity::Epic => Rarity::Legendary,
            Rarity::Legendary => Rarity::Mythic,
            Rarity::Mythic => Rarity::Divine,
            Rarity::Divine => Rarity::Ancient,
            Rarity::Ancient => Rarity::Ancient,
        }
    }
}

/* ─────────────────── roll ─────────────────── */
pub fn roll(
    luck: f64,
    focus: f64,
    pity: u32,
    pity_threshold: u32,
    stage: u32,
    rng: &mut impl Rng,
) -> Rarity {
    let cap = crate::economy::max_rarity_tier(stage);
    let mut weights = Vec::with_capacity(8);
    for rarity in Rarity::ALL {
        let tier = rarity.tier() as f64;
        if rarity.tier() > cap {
            weights.push(0.0);
            continue;
        }
        let mut weight = rarity.base_weight();
        if tier >= 3.0 {
            let lift = tier - 2.0;
            weight *= 1.0 + luck * lift * 1.8 + focus * lift * 1.4;
        }
        if tier >= 2.0 && pity > 0 {
            let threshold = pity_threshold.max(1) as f64;
            weight *= 1.0 + (pity as f64 / threshold) * (tier - 1.0) * 1.2;
        }
        weights.push(weight.max(0.00001));
    }
    let distribution = WeightedIndex::new(weights).expect("rarity weights");
    Rarity::ALL[distribution.sample(rng)]
}
