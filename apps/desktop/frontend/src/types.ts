/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          TİPLER                                          */
/* ═══════════════════════════════════════════════════════════════════════════ */

export type Rarity =
  | 'Common'
  | 'Uncommon'
  | 'Rare'
  | 'Epic'
  | 'Legendary'
  | 'Mythic'
  | 'Divine'
  | 'Ancient';

export type Style =
  | 'Italic'
  | 'Bold'
  | 'Underline'
  | 'Strikethrough'
  | 'Rainbow'
  | 'Celestial'
  | 'Neon'
  | 'Glitch';

export interface NameRecord {
  id: number;
  name: string;
  rarity: Rarity;
  style: Style;
  price: number;
  created_at: number;
  equipped: boolean;
  fuse_count: number;
}

export interface Player {
  money: number;
  stage: number;
  rolls: number;
  pity: number;
  best_value: number;
  auto_sell_enabled: boolean;
  auto_sell_ranks: Rarity[];
  auto_sell_price: number;
  autoroll_enabled: boolean;
  skills: Record<string, number>;
}

export interface SkillView {
  id: string;
  name: string;
  icon: string;
  description: string;
  requirement: string;
  max: number;
  rank: number;
  cost: number;
  milestone: boolean;
  unlocked: boolean;
}

export interface Unlocks {
  registry: boolean;
  fusion: boolean;
  skills: boolean;
  transmute: boolean;
  autoroll: boolean;
}

export interface RarityCount {
  rarity: Rarity;
  count: number;
}

export interface Snapshot {
  player: Player;
  records: NameRecord[];
  skills: SkillView[];
  unlocks: Unlocks;
  rarity_counts: RarityCount[];
  interval_ms: number;
  reveal_ms: number;
  vault_capacity: number;
  income_rate: number;
  luck: number;
  focus: number;
  pity_threshold: number;
  roll_cost: number;
  equipped_value: number;
  equip_slots: number;
  auto_sell_enabled: boolean;
  auto_sell_ranks: Rarity[];
  auto_sell_price: number;
  transmute_cost: number;
  autoroll: boolean;
}

export type FusionMode = 'rank' | 'style';

export type ClientCommand =
  | { kind: 'roll' }
  | { kind: 'sell'; id: number }
  | { kind: 'sell_all' }
  | { kind: 'sell_below'; rarity: Rarity }
  | { kind: 'clear' }
  | { kind: 'equip'; id: number }
  | { kind: 'equip_best' }
  | { kind: 'unequip' }
  | { kind: 'buy_skill'; id: string }
  | { kind: 'fuse'; target: number; sacrifices: number[]; mode: FusionMode }
  | { kind: 'transmute'; rarity: Rarity }
  | { kind: 'configure_auto_sell'; enabled: boolean; ranks: Rarity[]; max_price: number }
  | { kind: 'set_autoroll'; enabled: boolean };

export type GameEvent =
  | { kind: 'rolled'; record: NameRecord; cost: number; balance: number; luck: number; reveal_ms: number }
  | { kind: 'sold'; id: number; gained: number; balance: number }
  | { kind: 'bulk_sold'; count: number; gained: number; balance: number }
  | { kind: 'cleared'; count: number }
  | { kind: 'equipped'; id: number | null; luck: number }
  | { kind: 'skill_bought'; id: string; rank: number; balance: number; interval_ms: number }
  | { kind: 'fused'; record: NameRecord; mode: FusionMode; success: boolean; chance: number; balance: number }
  | { kind: 'transmuted'; record: NameRecord; source: Rarity; count: number; balance: number }
  | { kind: 'income'; gained: number; balance: number }
  | { kind: 'notice'; message: string }
  | { kind: 'error'; message: string };
