/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          OYUN ÇALIŞMA ZAMANI                             */
/* ═══════════════════════════════════════════════════════════════════════════ */

use rand::{rngs::StdRng, Rng, SeedableRng};
use serde::{Deserialize, Serialize};
use std::{
    path::PathBuf,
    time::{Duration, Instant, SystemTime, UNIX_EPOCH},
};
use yuvarlama_core::{
    economy, fusion, generator, skill, valuation, FusionMode, Money, NameRecord, Player, Rarity,
};

pub const TRANSMUTE_COUNT: usize = 25;
const SAVE_VERSION: u8 = 5;

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct SaveData {
    #[serde(default)]
    pub version: u8,
    pub player: Player,
    pub records: Vec<NameRecord>,
    pub next_id: u64,
}

impl Default for SaveData {
    fn default() -> Self {
        SaveData {
            version: SAVE_VERSION,
            player: Player::default(),
            records: Vec::new(),
            next_id: 1,
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum ClientCommand {
    Roll,
    Sell { id: u64 },
    SellAll,
    SellBelow { rarity: Rarity },
    Clear,
    Equip { id: u64 },
    EquipBest,
    Unequip,
    BuySkill { id: String },
    Fuse { target: u64, sacrifices: Vec<u64>, mode: FusionMode },
    Transmute { rarity: Rarity },
    ConfigureAutoSell { enabled: bool, ranks: Vec<Rarity>, max_price: i64 },
    SetAutoroll { enabled: bool },
}

#[derive(Clone, Debug, Serialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum GameEvent {
    Rolled { record: NameRecord, cost: i64, balance: i64, luck: f64, reveal_ms: u64 },
    Sold { id: u64, gained: i64, balance: i64 },
    BulkSold { count: u32, gained: i64, balance: i64 },
    Cleared { count: u32 },
    Equipped { id: Option<u64>, luck: f64 },
    SkillBought { id: String, rank: u8, balance: i64, interval_ms: u64 },
    Fused { record: NameRecord, mode: FusionMode, success: bool, chance: f64, balance: i64 },
    Transmuted { record: NameRecord, source: Rarity, count: u32, balance: i64 },
    Income { gained: i64, balance: i64 },
    Notice { message: String },
    Error { message: String },
}

#[derive(Clone, Debug, Serialize)]
pub struct SkillView {
    pub id: String,
    pub name: String,
    pub icon: String,
    pub description: String,
    pub requirement: String,
    pub max: u8,
    pub rank: u8,
    pub cost: i64,
    pub milestone: bool,
    pub unlocked: bool,
}

#[derive(Clone, Debug, Serialize)]
pub struct Unlocks {
    pub registry: bool,
    pub fusion: bool,
    pub skills: bool,
    pub transmute: bool,
    pub autoroll: bool,
}

#[derive(Clone, Debug, Serialize)]
pub struct RarityCount {
    pub rarity: Rarity,
    pub count: usize,
}

#[derive(Clone, Debug, Serialize)]
pub struct Snapshot {
    pub player: Player,
    pub records: Vec<NameRecord>,
    pub skills: Vec<SkillView>,
    pub unlocks: Unlocks,
    pub rarity_counts: Vec<RarityCount>,
    pub interval_ms: u64,
    pub reveal_ms: u64,
    pub vault_capacity: usize,
    pub income_rate: i64,
    pub luck: f64,
    pub focus: f64,
    pub pity_threshold: u32,
    pub roll_cost: i64,
    pub equipped_value: i64,
    pub equip_slots: u8,
    pub auto_sell_enabled: bool,
    pub auto_sell_ranks: Vec<Rarity>,
    pub auto_sell_price: i64,
    pub transmute_cost: usize,
    pub autoroll: bool,
}

pub struct Game {
    save: SaveData,
    path: PathBuf,
    rng: StdRng,
    last_tick: Instant,
    last_income: Instant,
    reveal_until: Option<Instant>,
}

impl Game {
    /* ─────────────────── load ─────────────────── */
    pub fn load(path: PathBuf) -> Self {
        let seed = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_nanos() as u64;
        let mut save: SaveData = yuvarlama_state::load_or_default(&path);
        if save.version != SAVE_VERSION {
            save = SaveData::default();
        }
        Game {
            save,
            path,
            rng: StdRng::seed_from_u64(seed),
            last_tick: Instant::now(),
            last_income: Instant::now(),
            reveal_until: None,
        }
    }

    /* ─────────────────── snapshot ─────────────────── */
    pub fn snapshot(&self) -> Snapshot {
        let equipped_value = self.equipped_value();
        let record_count = self.save.records.len();
        let skills = skill::all()
            .into_iter()
            .map(|def| {
                let rank = skill::rank(&self.save.player, &def.id);
                let cost = if rank >= def.max {
                    0
                } else {
                    skill::upgrade_cost(&def, rank).value()
                };
                SkillView {
                    id: def.id.clone(),
                    name: def.name,
                    icon: def.icon,
                    description: def.description,
                    requirement: def.requirement,
                    max: def.max,
                    rank,
                    cost,
                    milestone: def.milestone,
                    unlocked: skill::requirement_met(&def.id, &self.save.player, record_count),
                }
            })
            .collect();

        let rarity_counts = Rarity::ALL
            .iter()
            .map(|rarity| RarityCount {
                rarity: *rarity,
                count: self.save.records.iter().filter(|record| record.rarity == *rarity).count(),
            })
            .collect();

        let autoroll = skill::rank(&self.save.player, "autoroll") > 0
            && self.save.player.autoroll_enabled;

        Snapshot {
            player: self.save.player.clone(),
            records: self.save.records.clone(),
            skills,
            unlocks: Unlocks {
                registry: self.save.player.rolls >= 1,
                fusion: record_count >= 8,
                skills: self.save.player.rolls >= 3,
                transmute: skill::rank(&self.save.player, "transmute") > 0,
                autoroll,
            },
            rarity_counts,
            interval_ms: skill::interval_ms(&self.save.player).max(skill::reveal_ms(&self.save.player)),
            reveal_ms: skill::reveal_ms(&self.save.player),
            vault_capacity: skill::vault_capacity(&self.save.player),
            income_rate: skill::income_rate(&self.save.player),
            luck: skill::luck_bonus(&self.save.player, equipped_value),
            focus: skill::focus(&self.save.player),
            pity_threshold: skill::pity_threshold(&self.save.player),
            roll_cost: economy::roll_cost(self.save.player.stage).value(),
            equipped_value: equipped_value.value(),
            equip_slots: skill::equip_slots(&self.save.player),
            auto_sell_enabled: self.save.player.auto_sell_enabled,
            auto_sell_ranks: self.save.player.auto_sell_ranks.clone(),
            auto_sell_price: self.save.player.auto_sell_price,
            transmute_cost: TRANSMUTE_COUNT,
            autoroll,
        }
    }

    /* ─────────────────── tick_due ─────────────────── */
    pub fn tick_due(&mut self) -> Vec<GameEvent> {
        let mut events = Vec::new();
        let rate = skill::income_rate(&self.save.player);
        if rate > 0 && self.last_income.elapsed().as_millis() >= 4000 {
            self.last_income = Instant::now();
            let gained = Money::from_i64(rate);
            self.save.player.money = self.save.player.money.add(gained);
            events.push(GameEvent::Income {
                gained: gained.value(),
                balance: self.save.player.money.value(),
            });
        }
        if !self.save.player.autoroll_enabled || skill::rank(&self.save.player, "autoroll") == 0 {
            self.last_tick = Instant::now();
        } else {
            let interval =
                skill::interval_ms(&self.save.player).max(skill::reveal_ms(&self.save.player));
            if self.last_tick.elapsed().as_millis() >= interval as u128 {
                self.last_tick = Instant::now();
                self.roll(&mut events);
            }
        }
        if !events.is_empty() {
            self.persist();
        }
        events
    }

    /* ─────────────────── apply ─────────────────── */
    pub fn apply(&mut self, command: ClientCommand) -> Vec<GameEvent> {
        let mut events = Vec::new();
        match command {
            ClientCommand::Roll => self.roll(&mut events),
            ClientCommand::Sell { id } => self.sell(id, &mut events),
            ClientCommand::SellAll => self.sell_all(&mut events),
            ClientCommand::SellBelow { rarity } => self.sell_below(rarity, &mut events),
            ClientCommand::Clear => self.clear(&mut events),
            ClientCommand::Equip { id } => self.equip(Some(id), &mut events),
            ClientCommand::EquipBest => self.equip_best(&mut events),
            ClientCommand::Unequip => self.equip(None, &mut events),
            ClientCommand::BuySkill { id } => self.buy_skill(&id, &mut events),
            ClientCommand::Fuse { target, sacrifices, mode } => {
                self.fuse(target, sacrifices, mode, &mut events)
            }
            ClientCommand::Transmute { rarity } => self.transmute(rarity, &mut events),
            ClientCommand::ConfigureAutoSell { enabled, ranks, max_price } => {
                self.configure_auto_sell(enabled, ranks, max_price, &mut events)
            }
            ClientCommand::SetAutoroll { enabled } => self.set_autoroll(enabled, &mut events),
        }
        self.persist();
        events
    }

    fn equipped_value(&self) -> Money {
        self.save
            .records
            .iter()
            .filter(|record| record.equipped)
            .fold(Money::default(), |total, record| total.add(record.price))
    }

    /* ─────────────────── roll ─────────────────── */
    fn roll(&mut self, events: &mut Vec<GameEvent>) {
        if self.reveal_until.map_or(false, |until| Instant::now() < until) {
            return;
        }
        let luck = skill::luck_bonus(&self.save.player, self.equipped_value());
        let focus = skill::focus(&self.save.player);
        let pity = self.save.player.pity;
        let reveal_ms = skill::reveal_ms(&self.save.player);
        let stage = economy::stage_for_rolls(self.save.player.rolls);
        let cost = economy::roll_cost(stage);

        let capacity = skill::vault_capacity(&self.save.player);
        while self.save.records.len() >= capacity {
            let cheapest = self
                .save
                .records
                .iter()
                .enumerate()
                .filter(|(_, record)| !record.equipped)
                .min_by(|a, b| a.1.price.cmp(&b.1.price))
                .map(|(index, _)| index);
            match cheapest {
                Some(index) => {
                    let id = self.save.records[index].id;
                    let (count, gained) = self.sell_indices(vec![index]);
                    if count == 0 {
                        break;
                    }
                    events.push(GameEvent::Sold {
                        id,
                        gained,
                        balance: self.save.player.money.value(),
                    });
                }
                None => break,
            }
        }

        let player = &mut self.save.player;

        if !player.money.spend(cost) {
            events.push(GameEvent::Error {
                message: "Kasa boş. Bir isim sat.".into(),
            });
            return;
        }

        let (name, rarity, style) = generator::generate(&mut self.rng, luck, focus, pity, stage);
        let price = valuation::evaluate(&name, rarity, style);
        let record = NameRecord {
            id: self.save.next_id,
            name,
            rarity,
            style,
            price,
            created_at: now_secs(),
            equipped: false,
            fuse_count: 0,
        };
        self.save.next_id += 1;
        self.save.records.push(record.clone());

        player.stage = economy::stage_for_rolls(player.rolls);
        if rarity.tier() >= 3 {
            player.pity = 0;
        } else {
            player.pity += 1;
        }
        player.rolls += 1;
        if price > player.best_value {
            player.best_value = price;
        }

        events.push(GameEvent::Rolled {
            record,
            cost: cost.value(),
            balance: player.money.value(),
            luck,
            reveal_ms,
        });
        self.reveal_until = Some(Instant::now() + Duration::from_millis(reveal_ms));
        self.auto_sell(events);
    }

    /* ─────────────────── sell_indices ─────────────────── */
    fn sell_indices(&mut self, mut indices: Vec<usize>) -> (u32, i64) {
        indices.sort_unstable_by(|a, b| b.cmp(a));
        indices.dedup();
        let multiplier = skill::sell_multiplier(&self.save.player);
        let mut gained = Money::default();
        let mut count = 0u32;
        for index in indices {
            if index >= self.save.records.len() {
                continue;
            }
            let record = &self.save.records[index];
            if record.equipped {
                continue;
            }
            gained = gained.add(Money::from_units(record.price.units() * multiplier));
            self.save.records.remove(index);
            count += 1;
        }
        self.save.player.money = self.save.player.money.add(gained);
        (count, gained.value())
    }

    fn sell(&mut self, id: u64, events: &mut Vec<GameEvent>) {
        let Some(index) = self.save.records.iter().position(|record| record.id == id) else {
            events.push(GameEvent::Error { message: "İsim bulunamadı.".into() });
            return;
        };
        if self.save.records[index].equipped {
            events.push(GameEvent::Error { message: "Kuşanılan isim satılamaz.".into() });
            return;
        }
        let (count, gained) = self.sell_indices(vec![index]);
        if count > 0 {
            events.push(GameEvent::Sold {
                id,
                gained,
                balance: self.save.player.money.value(),
            });
        }
    }

    fn sell_all(&mut self, events: &mut Vec<GameEvent>) {
        let indices: Vec<usize> = self
            .save
            .records
            .iter()
            .enumerate()
            .filter(|(_, record)| !record.equipped)
            .map(|(index, _)| index)
            .collect();
        let (count, gained) = self.sell_indices(indices);
        events.push(GameEvent::BulkSold {
            count,
            gained,
            balance: self.save.player.money.value(),
        });
    }

    fn sell_below(&mut self, rarity: Rarity, events: &mut Vec<GameEvent>) {
        let indices: Vec<usize> = self
            .save
            .records
            .iter()
            .enumerate()
            .filter(|(_, record)| !record.equipped && record.rarity.tier() < rarity.tier())
            .map(|(index, _)| index)
            .collect();
        let (count, gained) = self.sell_indices(indices);
        events.push(GameEvent::BulkSold {
            count,
            gained,
            balance: self.save.player.money.value(),
        });
    }

    fn auto_sell(&mut self, events: &mut Vec<GameEvent>) {
        if !self.save.player.auto_sell_enabled || self.save.player.auto_sell_ranks.is_empty() {
            return;
        }
        let ranks = self.save.player.auto_sell_ranks.clone();
        let max_price = self.save.player.auto_sell_price;
        let indices: Vec<usize> = self
            .save
            .records
            .iter()
            .enumerate()
            .filter(|(_, record)| {
                !record.equipped
                    && ranks.contains(&record.rarity)
                    && record.price.units() < max_price as f64
            })
            .map(|(index, _)| index)
            .collect();
        if indices.is_empty() {
            return;
        }
        let (count, gained) = self.sell_indices(indices);
        events.push(GameEvent::BulkSold {
            count,
            gained,
            balance: self.save.player.money.value(),
        });
    }

    fn clear(&mut self, events: &mut Vec<GameEvent>) {
        let before = self.save.records.len();
        self.save.records.retain(|record| record.equipped);
        events.push(GameEvent::Cleared {
            count: (before - self.save.records.len()) as u32,
        });
    }

    /* ─────────────────── equip ─────────────────── */
    fn equip(&mut self, id: Option<u64>, events: &mut Vec<GameEvent>) {
        let Some(wanted) = id else {
            for record in &mut self.save.records {
                record.equipped = false;
            }
            let luck = skill::luck_bonus(&self.save.player, self.equipped_value());
            events.push(GameEvent::Equipped { id: None, luck });
            return;
        };

        let Some(index) = self.save.records.iter().position(|record| record.id == wanted) else {
            events.push(GameEvent::Error { message: "İsim bulunamadı.".into() });
            return;
        };

        if self.save.records[index].equipped {
            self.save.records[index].equipped = false;
            let luck = skill::luck_bonus(&self.save.player, self.equipped_value());
            events.push(GameEvent::Equipped { id: None, luck });
            return;
        } else {
            let equipped_count = self.save.records.iter().filter(|record| record.equipped).count() as u8;
            if equipped_count >= skill::equip_slots(&self.save.player) {
                events.push(GameEvent::Error { message: "Kuşanma slotu dolu. Yetenek ağacından artır.".into() });
                return;
            }
            self.save.records[index].equipped = true;
        }

        let luck = skill::luck_bonus(&self.save.player, self.equipped_value());
        events.push(GameEvent::Equipped { id, luck });
    }

    fn equip_best(&mut self, events: &mut Vec<GameEvent>) {
        let slots = skill::equip_slots(&self.save.player) as usize;
        for record in &mut self.save.records {
            record.equipped = false;
        }
        let mut indices: Vec<usize> = (0..self.save.records.len()).collect();
        indices.sort_unstable_by(|a, b| {
            self.save.records[*b].price.cmp(&self.save.records[*a].price)
        });
        for index in indices.into_iter().take(slots) {
            self.save.records[index].equipped = true;
        }
        let luck = skill::luck_bonus(&self.save.player, self.equipped_value());
        events.push(GameEvent::Equipped { id: None, luck });
    }

    /* ─────────────────── buy_skill ─────────────────── */
    fn buy_skill(&mut self, id: &str, events: &mut Vec<GameEvent>) {
        let Some(def) = skill::all().into_iter().find(|def| def.id == id) else {
            events.push(GameEvent::Error { message: "Yetenek bulunamadı.".into() });
            return;
        };
        if !skill::requirement_met(id, &self.save.player, self.save.records.len()) {
            events.push(GameEvent::Notice {
                message: format!("{} henüz kilitli: {}", def.name, def.requirement),
            });
            return;
        }
        let current = skill::rank(&self.save.player, id);
        if current >= def.max {
            events.push(GameEvent::Error { message: "Yetenek zaten maksimum.".into() });
            return;
        }
        let cost = skill::upgrade_cost(&def, current);
        let player = &mut self.save.player;
        if !player.money.spend(cost) {
            events.push(GameEvent::Error { message: "Bu yükseltme için para yok.".into() });
            return;
        }
        player.skills.insert(id.to_string(), current + 1);
        events.push(GameEvent::SkillBought {
            id: id.to_string(),
            rank: current + 1,
            balance: player.money.value(),
            interval_ms: skill::interval_ms(player),
        });
    }

    /* ─────────────────── fuse ─────────────────── */
    fn fuse(&mut self, target_id: u64, sacrifices: Vec<u64>, mode: FusionMode, events: &mut Vec<GameEvent>) {
        let Some(target_index) = self.save.records.iter().position(|r| r.id == target_id) else {
            events.push(GameEvent::Error { message: "Hedef isim bulunamadı.".into() });
            return;
        };
        if self.save.records[target_index].equipped {
            events.push(GameEvent::Error { message: "Kuşanılan isim füzyona giremez.".into() });
            return;
        }
        let mut unique: Vec<u64> = sacrifices;
        unique.sort_unstable();
        unique.dedup();
        unique.retain(|id| *id != target_id);

        let positions: Vec<usize> = unique
            .iter()
            .filter_map(|id| self.save.records.iter().position(|r| r.id == *id && !r.equipped))
            .collect();
        if positions.is_empty() {
            events.push(GameEvent::Error { message: "En az bir feda isim gerekli.".into() });
            return;
        }

        let player = self.save.player.clone();
        let target = self.save.records[target_index].clone();
        let fed: Vec<NameRecord> = positions.iter().map(|i| self.save.records[*i].clone()).collect();
        let chance = fusion::chance(&player, &target, &fed);
        let success = self.rng.gen_bool(chance);
        let result = if success {
            fusion::apply(&player, &target, &fed, mode, &mut self.rng)
        } else {
            target.clone()
        };
        self.save.records[target_index] = result.clone();

        let mut to_remove = positions;
        to_remove.sort_unstable_by(|a, b| b.cmp(a));
        for index in to_remove {
            self.save.records.remove(index);
        }

        events.push(GameEvent::Fused {
            record: result,
            mode,
            success,
            chance,
            balance: self.save.player.money.value(),
        });
    }

    /* ─────────────────── transmute ─────────────────── */
    fn transmute(&mut self, rarity: Rarity, events: &mut Vec<GameEvent>) {
        if skill::rank(&self.save.player, "transmute") == 0 {
            events.push(GameEvent::Notice { message: "Yıldız Toplayıcı yeteneği kilitli.".into() });
            return;
        }
        let mut positions: Vec<usize> = self
            .save
            .records
            .iter()
            .enumerate()
            .filter(|(_, record)| record.rarity == rarity && !record.equipped)
            .map(|(index, _)| index)
            .collect();
        if positions.len() < TRANSMUTE_COUNT {
            events.push(GameEvent::Error {
                message: format!("{} isim gerekli, {} var.", TRANSMUTE_COUNT, positions.len()),
            });
            return;
        }
        positions.truncate(TRANSMUTE_COUNT);
        positions.sort_unstable_by(|a, b| b.cmp(a));
        for index in positions {
            self.save.records.remove(index);
        }

        let luck = skill::luck_bonus(&self.save.player, self.equipped_value());
        let focus = skill::focus(&self.save.player);
        let pity = self.save.player.pity;
        let stage = economy::stage_for_rolls(self.save.player.rolls);
        let (name, _, style) = generator::generate(&mut self.rng, luck, focus, pity, stage);
        let upgraded = rarity.next();
        let price = valuation::evaluate(&name, upgraded, style);
        let record = NameRecord {
            id: self.save.next_id,
            name,
            rarity: upgraded,
            style,
            price,
            created_at: now_secs(),
            equipped: false,
            fuse_count: 0,
        };
        self.save.next_id += 1;
        self.save.records.push(record.clone());
        events.push(GameEvent::Transmuted {
            record,
            source: rarity,
            count: TRANSMUTE_COUNT as u32,
            balance: self.save.player.money.value(),
        });
    }

    /* ─────────────────── configure_auto_sell ─────────────────── */
    fn configure_auto_sell(
        &mut self,
        enabled: bool,
        ranks: Vec<Rarity>,
        max_price: i64,
        events: &mut Vec<GameEvent>,
    ) {
        let max_price = max_price.clamp(100, 1_000_000_000);
        self.save.player.auto_sell_enabled = enabled;
        self.save.player.auto_sell_ranks = ranks;
        self.save.player.auto_sell_price = max_price;
        events.push(GameEvent::Notice {
            message: if enabled {
                format!("Otomatik satış açıldı: {} altı.", max_price)
            } else {
                "Otomatik satış kapalı.".into()
            },
        });
        if enabled {
            self.auto_sell(events);
        }
    }

    /* ─────────────────── set_autoroll ─────────────────── */
    fn set_autoroll(&mut self, enabled: bool, events: &mut Vec<GameEvent>) {
        if enabled && skill::rank(&self.save.player, "autoroll") == 0 {
            events.push(GameEvent::Notice {
                message: "Otomatik Roll yeteneği kilitli.".into(),
            });
            return;
        }
        self.save.player.autoroll_enabled = enabled;
        events.push(GameEvent::Notice {
            message: if enabled {
                "Otomatik roll açıldı.".into()
            } else {
                "Otomatik roll kapalı.".into()
            },
        });
    }

    fn persist(&self) {
        if let Err(error) = yuvarlama_state::save(&self.path, &self.save) {
            eprintln!("Kayıt yazılamadı: {error}");
        }
    }
}

/* ─────────────────── now_secs ─────────────────── */
fn now_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}
