/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          YETENEK AĞACI                                   */
/* ═══════════════════════════════════════════════════════════════════════════ */

use crate::{Money, Player};
use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct SkillDef {
    pub id: String,
    pub name: String,
    pub icon: String,
    pub description: String,
    pub requirement: String,
    pub max: u8,
    pub base_cost: i64,
    pub milestone: bool,
}

pub fn all() -> Vec<SkillDef> {
    vec![
        SkillDef {
            id: "clover".into(),
            name: "Yonca".into(),
            icon: "🍀".into(),
            description: "+%5 şans".into(),
            requirement: "Açık".into(),
            max: 5,
            base_cost: 8,
            milestone: false,
        },
        SkillDef {
            id: "hunter".into(),
            name: "İsim Avcısı".into(),
            icon: "🎯".into(),
            description: "+%12 üst rank şansı".into(),
            requirement: "Açık".into(),
            max: 5,
            base_cost: 14,
            milestone: false,
        },
        SkillDef {
            id: "bargain".into(),
            name: "Pazarlık".into(),
            icon: "💼".into(),
            description: "+%10 satış".into(),
            requirement: "Açık".into(),
            max: 5,
            base_cost: 10,
            milestone: false,
        },
        SkillDef {
            id: "fate".into(),
            name: "Kader Demi".into(),
            icon: "🔮".into(),
            description: "Pity −3".into(),
            requirement: "10 roll".into(),
            max: 3,
            base_cost: 40,
            milestone: false,
        },
        SkillDef {
            id: "collector".into(),
            name: "Koleksiyoner".into(),
            icon: "🗂️".into(),
            description: "Kuşanlı değer +%20".into(),
            requirement: "10 roll".into(),
            max: 5,
            base_cost: 30,
            milestone: false,
        },
        SkillDef {
            id: "quick_reveal".into(),
            name: "Hızlı Geliştirme".into(),
            icon: "⏩".into(),
            description: "Oluşum −400 ms".into(),
            requirement: "3 roll".into(),
            max: 5,
            base_cost: 35,
            milestone: false,
        },
        SkillDef {
            id: "vault".into(),
            name: "Kayıt Hazinesi".into(),
            icon: "📦".into(),
            description: "Kayıt +5".into(),
            requirement: "5 isim".into(),
            max: 3,
            base_cost: 50,
            milestone: false,
        },
        SkillDef {
            id: "income".into(),
            name: "Akış".into(),
            icon: "💰".into(),
            description: "Pasif +2 / 4 sn".into(),
            requirement: "10 roll".into(),
            max: 5,
            base_cost: 180,
            milestone: false,
        },
        SkillDef {
            id: "fortune".into(),
            name: "Kasa Akışı".into(),
            icon: "🏦".into(),
            description: "Pasif +1 / 4 sn".into(),
            requirement: "20 roll".into(),
            max: 5,
            base_cost: 120,
            milestone: false,
        },
        SkillDef {
            id: "equip_slots".into(),
            name: "Kuşanma Slots".into(),
            icon: "💠".into(),
            description: "Kuşanma +1".into(),
            requirement: "3 roll".into(),
            max: 3,
            base_cost: 60,
            milestone: true,
        },
        SkillDef {
            id: "autoroll".into(),
            name: "Otomatik Roll".into(),
            icon: "⚙️".into(),
            description: "Otomatik roll".into(),
            requirement: "15 roll".into(),
            max: 1,
            base_cost: 180,
            milestone: true,
        },
        SkillDef {
            id: "fast_hands".into(),
            name: "Hızlı Parmaklar".into(),
            icon: "⚡".into(),
            description: "Oto roll −400 ms".into(),
            requirement: "Otomatik roll".into(),
            max: 5,
            base_cost: 45,
            milestone: false,
        },
        SkillDef {
            id: "fusion_master".into(),
            name: "Füzyon Ustası".into(),
            icon: "🧪".into(),
            description: "+%6 füzyon".into(),
            requirement: "8 isim".into(),
            max: 5,
            base_cost: 55,
            milestone: false,
        },
        SkillDef {
            id: "transmute".into(),
            name: "Yıldız Toplayıcı".into(),
            icon: "✨".into(),
            description: "25 → 1 üst rank".into(),
            requirement: "15 isim".into(),
            max: 1,
            base_cost: 350,
            milestone: true,
        },
    ]
}

pub fn rank(player: &Player, id: &str) -> u8 {
    player.skills.get(id).copied().unwrap_or(0)
}

pub fn interval_ms(player: &Player) -> u64 {
    (4000 - rank(player, "fast_hands") as u64 * 400).max(1800)
}

pub fn reveal_ms(player: &Player) -> u64 {
    (4000 - rank(player, "quick_reveal") as u64 * 400).max(2000)
}

pub fn vault_capacity(player: &Player) -> usize {
    10 + rank(player, "vault") as usize * 5
}

pub fn income_rate(player: &Player) -> i64 {
    rank(player, "income") as i64 * 2 + rank(player, "fortune") as i64
}

pub fn luck_bonus(player: &Player, equipped_value: Money) -> f64 {
    let clover = rank(player, "clover") as f64 * 0.05;
    let collector = 1.0 + rank(player, "collector") as f64 * 0.2;
    let collection = (equipped_value.units() / 2_000.0).min(0.3) * collector;
    clover + collection
}

pub fn focus(player: &Player) -> f64 {
    rank(player, "hunter") as f64 * 0.12
}

pub fn fusion_bonus(player: &Player) -> f64 {
    rank(player, "fusion_master") as f64 * 0.06
}

pub fn sell_multiplier(player: &Player) -> f64 {
    1.0 + rank(player, "bargain") as f64 * 0.1
}

pub fn pity_threshold(player: &Player) -> u32 {
    (25 - rank(player, "fate") as u32 * 3).max(10)
}

pub fn equip_slots(player: &Player) -> u8 {
    (1 + rank(player, "equip_slots")).min(4)
}

pub fn upgrade_cost(def: &SkillDef, current: u8) -> Money {
    Money::from_i64(def.base_cost * 3 * (current as i64 + 1).pow(2))
}

/* ─────────────────── requirement_met ─────────────────── */
pub fn requirement_met(id: &str, player: &Player, record_count: usize) -> bool {
    match id {
        "fate" | "collector" | "income" => player.rolls >= 10,
        "quick_reveal" | "equip_slots" => player.rolls >= 3,
        "vault" => record_count >= 5,
        "autoroll" => player.rolls >= 15,
        "fast_hands" => rank(player, "autoroll") > 0,
        "fortune" => player.rolls >= 20,
        "fusion_master" => record_count >= 8,
        "transmute" => record_count >= 15,
        _ => true,
    }
}
