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
    pub auto_sell_threshold: Option<Rarity>,
    pub skills: BTreeMap<String, u8>,
}

impl Default for Player {
    fn default() -> Self {
        Player {
            money: Money(10),
            stage: 0,
            rolls: 0,
            pity: 0,
            best_value: Money::default(),
            auto_sell_threshold: None,
            skills: BTreeMap::new(),
        }
    }
}
