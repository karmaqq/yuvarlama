/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          MODEL                                           */
/* ═══════════════════════════════════════════════════════════════════════════ */

use crate::{Money, Rarity, Style};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct NameRecord {
    pub id: u64,
    pub name: String,
    pub rarity: Rarity,
    pub style: Style,
    pub price: Money,
    pub created_at: u64,
    pub equipped: bool,
    pub fuse_count: u32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Player {
    pub money: Money,
    pub stage: u32,
    pub rolls: u64,
    pub pity: u32,
    pub best_value: Money,
    #[serde(default)]
    pub auto_sell_enabled: bool,
    #[serde(default)]
    pub auto_sell_ranks: Vec<Rarity>,
    #[serde(default = "default_auto_sell_price")]
    pub auto_sell_price: i64,
    #[serde(default)]
    pub autoroll_enabled: bool,
    pub skills: BTreeMap<String, u8>,
}

/* ─────────────────── default_auto_sell_price ─────────────────── */
fn default_auto_sell_price() -> i64 {
    100
}

impl Default for Player {
    fn default() -> Self {
        Player {
            money: Money(10),
            stage: 0,
            rolls: 0,
            pity: 0,
            best_value: Money::default(),
            auto_sell_enabled: false,
            auto_sell_ranks: Vec::new(),
            auto_sell_price: default_auto_sell_price(),
            autoroll_enabled: false,
            skills: BTreeMap::new(),
        }
    }
}
