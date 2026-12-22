/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          EKONOMİ                                         */
/* ═══════════════════════════════════════════════════════════════════════════ */

use serde::{Deserialize, Deserializer, Serialize, Serializer};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord)]
pub struct Money(pub i64);

impl Money {
    pub const MAX: Money = Money(1_000_000_000);

    pub fn from_units(value: f64) -> Self {
        if !value.is_finite() {
            return Money(0);
        }
        let amount = value.round() as i64;
        Money(amount.clamp(0, Money::MAX.0))
    }

    pub fn from_i64(value: i64) -> Self {
        Money(value.clamp(0, Money::MAX.0))
    }

    pub fn units(self) -> f64 {
        self.0 as f64
    }

    pub fn value(self) -> i64 {
        self.0
    }

    pub fn add(self, other: Money) -> Money {
        Money(self.0.saturating_add(other.0).min(Money::MAX.0))
    }

    pub fn spend(&mut self, cost: Money) -> bool {
        if self.0 < cost.0 {
            return false;
        }
        self.0 -= cost.0;
        true
    }
}

impl Serialize for Money {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_i64(self.0)
    }
}

impl<'de> Deserialize<'de> for Money {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let value = f64::deserialize(deserializer)?;
        Ok(Money::from_units(value))
    }
}

pub const ROLLS_PER_STAGE: u64 = 25;
pub const MAX_STAGE: u32 = 4;

/* ─────────────────── stage_for_rolls ─────────────────── */
pub fn stage_for_rolls(rolls: u64) -> u32 {
    ((rolls / ROLLS_PER_STAGE) as u32).min(MAX_STAGE)
}

/* ─────────────────── max_rarity_tier ─────────────────── */
pub fn max_rarity_tier(stage: u32) -> u32 {
    (3 + stage.min(MAX_STAGE)).min(7)
}

/* ─────────────────── roll_cost ─────────────────── */
pub fn roll_cost(stage: u32) -> Money {
    let stage = stage.min(MAX_STAGE);
    Money::from_i64(3 + stage as i64 * 2)
}
