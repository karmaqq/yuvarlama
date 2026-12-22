/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          TARAYICI DEMO MOTORU                            */
/* ═══════════════════════════════════════════════════════════════════════════ */

import { rarityOrder, rarityWeight } from './format';
import type {
  ClientCommand,
  GameEvent,
  NameRecord,
  Rarity,
  SkillView,
  Snapshot,
  Style,
} from './types';

const rarityMultiplier: Record<Rarity, number> = {
  Common: 1,
  Uncommon: 1.5,
  Rare: 2.5,
  Epic: 4,
  Legendary: 7,
  Mythic: 12,
  Divine: 20,
  Ancient: 35,
};

const styles: Style[] = [
  'Italic', 'Bold', 'Underline', 'Strikethrough', 'Rainbow', 'Celestial', 'Neon', 'Glitch',
];

const styleWeight: Record<Style, number> = {
  Italic: 46,
  Bold: 32,
  Underline: 3,
  Strikethrough: 1.2,
  Rainbow: 0.0015,
  Celestial: 0.0003,
  Neon: 0.0009,
  Glitch: 0.0006,
};

const styleMultiplier: Record<Style, number> = {
  Italic: 1,
  Bold: 1,
  Underline: 1,
  Strikethrough: 1,
  Rainbow: 2,
  Celestial: 3,
  Neon: 2,
  Glitch: 2,
};

const specialStyles: Style[] = ['Rainbow', 'Celestial', 'Neon', 'Glitch'];

const skillDefinitions: SkillView[] = [
  { id: 'clover', name: 'Yonca', icon: '🍀', description: '+%5 şans', requirement: 'Açık', max: 5, rank: 0, cost: 8, milestone: false, unlocked: true },
  { id: 'hunter', name: 'İsim Avcısı', icon: '🎯', description: '+%12 üst rank şansı', requirement: 'Açık', max: 5, rank: 0, cost: 14, milestone: false, unlocked: true },
  { id: 'bargain', name: 'Pazarlık', icon: '💼', description: '+%10 satış', requirement: 'Açık', max: 5, rank: 0, cost: 10, milestone: false, unlocked: true },
  { id: 'fate', name: 'Kader Demi', icon: '🔮', description: 'Pity −3', requirement: '10 roll', max: 3, rank: 0, cost: 40, milestone: false, unlocked: false },
  { id: 'collector', name: 'Koleksiyoner', icon: '🗂️', description: 'Kuşanlı değer +%20', requirement: '10 roll', max: 5, rank: 0, cost: 30, milestone: false, unlocked: false },
  { id: 'quick_reveal', name: 'Hızlı Geliştirme', icon: '⏩', description: 'Oluşum −400 ms', requirement: '3 roll', max: 5, rank: 0, cost: 35, milestone: false, unlocked: false },
  { id: 'vault', name: 'Kayıt Hazinesi', icon: '📦', description: 'Kayıt +5', requirement: '5 isim', max: 3, rank: 0, cost: 50, milestone: false, unlocked: false },
  { id: 'income', name: 'Akış', icon: '💰', description: 'Pasif +1 / 4 sn', requirement: '10 roll', max: 5, rank: 0, cost: 90, milestone: false, unlocked: false },
  { id: 'equip_slots', name: 'Kuşanma Slots', icon: '💠', description: 'Kuşanma +1', requirement: '3 roll', max: 3, rank: 0, cost: 60, milestone: true, unlocked: false },
  { id: 'autoroll', name: 'Otomatik Roll', icon: '⚙️', description: 'Otomatik roll', requirement: '15 roll', max: 1, rank: 0, cost: 180, milestone: true, unlocked: false },
  { id: 'fast_hands', name: 'Hızlı Parmaklar', icon: '⚡', description: 'Oto roll −400 ms', requirement: 'Otomatik roll', max: 5, rank: 0, cost: 45, milestone: false, unlocked: false },
  { id: 'fusion_master', name: 'Füzyon Ustası', icon: '🧪', description: '+%6 füzyon', requirement: '8 isim', max: 5, rank: 0, cost: 55, milestone: false, unlocked: false },
  { id: 'transmute', name: 'Yıldız Toplayıcı', icon: '✨', description: '25 → 1 üst rank', requirement: '15 isim', max: 1, rank: 0, cost: 350, milestone: true, unlocked: false },
];

let records: NameRecord[] = [];
let nextId = 1;
let wallet = 10;
let pity = 0;
let rolls = 0;
let bestValue = 0;
let stage = 0;
let ranks: Record<string, number> = {};
let autoSellEnabled = false;
let autoSellRanks: Rarity[] = [];
let autoSellPrice = 100;
let autorollEnabled = false;
let revealUntil = 0;

function rank(id: string): number {
  return ranks[id] ?? 0;
}

function equippedValue(): number {
  return records
    .filter((record) => record.equipped)
    .reduce((sum, record) => sum + record.price, 0);
}

function luck(): number {
  const collector = 1 + rank('collector') * 0.2;
  return rank('clover') * 0.05 + Math.min(equippedValue() / 2000, 0.3) * collector;
}

function focus(): number {
  return rank('hunter') * 0.12;
}

function rollCost(): number {
  return 1 + stage * 2;
}

function intervalMs(): number {
  return Math.max(revealMs(), Math.max(1800, 4000 - rank('fast_hands') * 400));
}

function revealMs(): number {
  return Math.max(2000, 4000 - rank('quick_reveal') * 400);
}

function vaultCapacity(): number {
  return 10 + rank('vault') * 5;
}

function incomeRate(): number {
  return rank('income');
}

function slotCount(): number {
  return Math.min(4, 1 + rank('equip_slots'));
}

function isUnlocked(id: string): boolean {
  switch (id) {
    case 'fate':
    case 'collector':
      return rolls >= 10;
    case 'equip_slots':
    case 'quick_reveal':
      return rolls >= 3;
    case 'vault':
      return records.length >= 5;
    case 'income':
      return rolls >= 10;
    case 'autoroll':
      return rolls >= 15;
    case 'fast_hands':
      return rank('autoroll') > 0;
    case 'fusion_master':
      return records.length >= 8;
    case 'transmute':
      return records.length >= 15;
    default:
      return true;
  }
}

function pickRarity(): Rarity {
  const boost = luck() + focus() + (pity / 25) * 0.8;
  const cap = 3 + stage;
  const weights = rarityOrder.map((rarity, index) => {
    if (index > cap) {
      return 0;
    }
    const base = rarityWeight[rarity];
    return index >= 3 ? base * (1 + boost * (index - 2) * 0.9) : base;
  });
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let cursor = Math.random() * total;
  for (let index = 0; index < rarityOrder.length; index += 1) {
    cursor -= weights[index] as number;
    if (cursor <= 0) {
      return rarityOrder[index] as Rarity;
    }
  }
  return 'Common';
}

function pickStyle(rarity: Rarity): Style {
  const tier = rarityOrder.indexOf(rarity);
  const boost = luck();
  const weights = styles.map((style) =>
    specialStyles.includes(style)
      ? styleWeight[style] * (1 + tier * 0.25 + boost * 0.5)
      : styleWeight[style],
  );
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let cursor = Math.random() * total;
  for (let index = 0; index < styles.length; index += 1) {
    cursor -= weights[index] as number;
    if (cursor <= 0) {
      return styles[index] as Style;
    }
  }
  return 'Italic';
}

function makeName(): string {
  const digits = '0123456789';
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  const length = Math.random() < 0.06 ? 11 + Math.floor(Math.random() * 2) : 3 + Math.floor(Math.random() * 8);
  const digitChance = Math.min(0.4, 0.18 + luck() * 0.06 + focus() * 0.04);
  let body = '';
  for (let index = 0; index < length; index += 1) {
    const source = Math.random() < digitChance ? digits : letters;
    body += source[Math.floor(Math.random() * source.length)];
  }
  return `@${body}`;
}

function longestRun(chars: string[], match: (current: string, next: string) => boolean): number {
  let best = 1;
  let current = 1;
  for (let index = 0; index < chars.length - 1; index += 1) {
    if (match(chars[index] as string, chars[index + 1] as string)) {
      current += 1;
      best = Math.max(best, current);
    } else {
      current = 1;
    }
  }
  return best;
}

function evaluate(name: string, rarity: Rarity, style: Style): number {
  const chars = name.slice(1).toLowerCase().split('');
  const unique = new Set(chars);
  let value = 2 + chars.length * 1.2 + unique.size * 0.6;
  if (chars.some((char) => /\d/.test(char))) {
    value *= 1.2;
  }
  if (chars.length >= 4 && unique.size === chars.length) {
    value *= 1.3;
  }

  const allDigits = chars.every((char) => /\d/.test(char));
  const allSame = chars.every((char) => char === chars[0]);
  let pattern = 1;
  if (allDigits) {
    pattern *= 1.5;
  }

  const digitRun = longestRun(chars, (a, b) => /\d/.test(a) && /\d/.test(b) && Number(b) === Number(a) + 1);
  if (digitRun >= 3) {
    pattern *= 2 ** Math.min(digitRun - 2, 8);
    if (digitRun === chars.length) {
      pattern *= 2;
    }
  }

  const letterRun = longestRun(chars, (a, b) => /[a-z]/.test(a) && /[a-z]/.test(b) && b.charCodeAt(0) === a.charCodeAt(0) + 1);
  if (letterRun >= 3) {
    pattern *= 1.8 ** Math.min(letterRun - 2, 8);
    if (letterRun >= 4 && chars.length >= 6) {
      pattern *= 2;
    }
  }

  const repeatRun = longestRun(chars, (a, b) => a === b);
  if (repeatRun >= 3) {
    pattern *= 1.8 ** Math.min(repeatRun - 2, 8);
  }
  if (allSame) {
    pattern *= 2;
  }
  if (chars.length >= 4 && chars.join('') === [...chars].reverse().join('')) {
    pattern *= 1.5;
  }

  value *= Math.min(pattern, 12);
  value *= rarityMultiplier[rarity] * styleMultiplier[style];
  return Math.round(Math.min(1_000_000_000, value));
}

function autoSellEvents(): GameEvent[] {
  if (!autoSellEnabled || autoSellRanks.length === 0) {
    return [];
  }
  const doomed = records.filter(
    (record) =>
      !record.equipped &&
      autoSellRanks.includes(record.rarity) &&
      record.price < autoSellPrice,
  );
  if (doomed.length === 0) {
    return [];
  }
  const ids = new Set(doomed.map((record) => record.id));
  const multiplier = 1 + rank('bargain') * 0.1;
  const gained = Math.round(doomed.reduce((sum, record) => sum + record.price * multiplier, 0));
  records = records.filter((record) => !ids.has(record.id));
  wallet = Math.min(1_000_000_000, wallet + gained);
  return [{ kind: 'bulk_sold', count: doomed.length, gained, balance: wallet }];
}

/* ─────────────────── demoRoll ─────────────────── */
export function demoRoll(): GameEvent {
  if (Date.now() < revealUntil) {
    return { kind: 'notice', message: 'İsim henüz oluşuyor…' };
  }
  while (records.length >= vaultCapacity()) {
    const cheapest = records
      .filter((record) => !record.equipped)
      .sort((a, b) => a.price - b.price)[0];
    if (!cheapest) {
      break;
    }
    records = records.filter((record) => record.id !== cheapest.id);
    wallet = Math.min(
      1_000_000_000,
      wallet + Math.round(cheapest.price * (1 + rank('bargain') * 0.1)),
    );
  }
  const cost = rollCost();
  if (wallet < cost) {
    return { kind: 'error', message: 'Kasa boş. Bir isim sat.' };
  }
  const rarity = pickRarity();
  const style = pickStyle(rarity);
  const name = makeName();
  const price = evaluate(name, rarity, style);
  const record: NameRecord = {
    id: nextId,
    name,
    rarity,
    style,
    price,
    created_at: Date.now(),
    equipped: false,
    fuse_count: 0,
  };
  nextId += 1;
  records.push(record);
  wallet -= cost;
  pity = rarityOrder.indexOf(rarity) >= 3 ? 0 : pity + 1;
  rolls += 1;
  stage = Math.min(4, Math.floor(rolls / 25));
  bestValue = Math.max(bestValue, price);
  const duration = revealMs();
  revealUntil = Date.now() + duration;
  return { kind: 'rolled', record, cost, balance: wallet, luck: luck(), reveal_ms: duration };
}

/* ─────────────────── demoSnapshot ─────────────────── */
export function demoSnapshot(): Snapshot {
  const skillViews = skillDefinitions.map((definition) => {
    const current = rank(definition.id);
    return {
      ...definition,
      rank: current,
      unlocked: isUnlocked(definition.id),
      cost: current >= definition.max ? 0 : Math.round(definition.cost * (current + 1) ** 2),
    };
  });
  return {
    player: {
      money: wallet,
      stage,
      rolls,
      pity,
      best_value: bestValue,
      auto_sell_enabled: autoSellEnabled,
      auto_sell_ranks: [...autoSellRanks],
      auto_sell_price: autoSellPrice,
      autoroll_enabled: autorollEnabled,
      skills: { ...ranks },
    },
    records: [...records],
    skills: skillViews,
    unlocks: {
      registry: rolls >= 1,
      fusion: records.length >= 8,
      skills: rolls >= 3,
      transmute: rank('transmute') > 0,
      autoroll: rank('autoroll') > 0,
    },
    rarity_counts: rarityOrder.map((rarity) => ({
      rarity,
      count: records.filter((record) => record.rarity === rarity).length,
    })),
    interval_ms: intervalMs(),
    reveal_ms: revealMs(),
    vault_capacity: vaultCapacity(),
    income_rate: incomeRate(),
    luck: luck(),
    focus: focus(),
    pity_threshold: Math.max(10, 25 - rank('fate') * 3),
    roll_cost: rollCost(),
    equipped_value: equippedValue(),
    equip_slots: slotCount(),
    auto_sell_enabled: autoSellEnabled,
    auto_sell_ranks: [...autoSellRanks],
    auto_sell_price: autoSellPrice,
    transmute_cost: 25,
    autoroll: rank('autoroll') > 0 && autorollEnabled,
  };
}

/* ─────────────────── demoCommand ─────────────────── */
export function demoCommand(command: ClientCommand): GameEvent[] {
  if (command.kind === 'roll') {
    return [demoRoll(), ...autoSellEvents()];
  }

  if (command.kind === 'sell' || command.kind === 'sell_all' || command.kind === 'sell_below') {
    const multiplier = 1 + rank('bargain') * 0.1;
    let doomed: NameRecord[] = [];
    if (command.kind === 'sell') {
      doomed = records.filter((record) => record.id === command.id && !record.equipped);
    } else if (command.kind === 'sell_all') {
      doomed = records.filter((record) => !record.equipped);
    } else {
      const threshold = rarityOrder.indexOf(command.rarity);
      doomed = records.filter(
        (record) => !record.equipped && rarityOrder.indexOf(record.rarity) < threshold,
      );
    }
    if (doomed.length === 0) {
      return [{ kind: 'error', message: 'Satılabilir isim yok.' }];
    }
    const ids = new Set(doomed.map((record) => record.id));
    const gained = Math.round(
      doomed.reduce((sum, record) => sum + record.price * multiplier, 0),
    );
    records = records.filter((record) => !ids.has(record.id));
    wallet = Math.min(1_000_000_000, wallet + gained);
    if (command.kind === 'sell') {
      return [{ kind: 'sold', id: command.id, gained, balance: wallet }];
    }
    return [{ kind: 'bulk_sold', count: doomed.length, gained, balance: wallet }];
  }

  if (command.kind === 'clear') {
    const before = records.length;
    records = records.filter((record) => record.equipped);
    return [{ kind: 'cleared', count: before - records.length }];
  }

  if (command.kind === 'equip_best') {
    const chosen = [...records].sort((a, b) => b.price - a.price).slice(0, slotCount());
    const ids = new Set(chosen.map((record) => record.id));
    records = records.map((record) => ({ ...record, equipped: ids.has(record.id) }));
    return [{ kind: 'equipped', id: null, luck: luck() }];
  }

  if (command.kind === 'equip' || command.kind === 'unequip') {
    if (command.kind === 'unequip') {
      records = records.map((record) => ({ ...record, equipped: false }));
      return [{ kind: 'equipped', id: null, luck: luck() }];
    }
    const chosen = records.find((record) => record.id === command.id);
    if (!chosen) {
      return [{ kind: 'error', message: 'Kuşanacak isim yok.' }];
    }
    if (chosen.equipped) {
      records = records.map((record) =>
        record.id === chosen.id ? { ...record, equipped: false } : record,
      );
      return [{ kind: 'equipped', id: null, luck: luck() }];
    }
    if (records.filter((record) => record.equipped).length >= slotCount()) {
      return [{ kind: 'error', message: 'Kuşanma slotu dolu. Yetenek ağacından artır.' }];
    }
    records = records.map((record) =>
      record.id === chosen.id ? { ...record, equipped: true } : record,
    );
    return [{ kind: 'equipped', id: chosen.id, luck: luck() }];
  }

  if (command.kind === 'buy_skill') {
    const definition = skillDefinitions.find((item) => item.id === command.id);
    if (!definition || !isUnlocked(definition.id)) {
      return [{ kind: 'notice', message: `${definition?.name ?? 'Yetenek'} henüz kilitli.` }];
    }
    const current = rank(definition.id);
    if (current >= definition.max) {
      return [{ kind: 'error', message: 'Yetenek zaten maksimum.' }];
    }
    const price = Math.round(definition.cost * (current + 1) ** 2);
    if (wallet < price) {
      return [{ kind: 'error', message: 'Bu yükseltme için para yok.' }];
    }
    wallet -= price;
    ranks[definition.id] = current + 1;
    return [
      {
        kind: 'skill_bought',
        id: definition.id,
        rank: current + 1,
        balance: wallet,
        interval_ms: intervalMs(),
      },
    ];
  }

  if (command.kind === 'configure_auto_sell') {
    autoSellEnabled = command.enabled;
    autoSellRanks = [...command.ranks];
    autoSellPrice = Math.max(100, Math.min(1_000_000_000, Math.round(command.max_price)));
    return [
      {
        kind: 'notice',
        message: autoSellEnabled ? 'Otomatik satış güncellendi.' : 'Otomatik satış kapalı.',
      },
      ...autoSellEvents(),
    ];
  }

  if (command.kind === 'set_autoroll') {
    if (command.enabled && rank('autoroll') === 0) {
      return [{ kind: 'notice', message: 'Otomatik Roll yeteneği kilitli.' }];
    }
    autorollEnabled = command.enabled;
    return [
      {
        kind: 'notice',
        message: autorollEnabled ? 'Otomatik roll açıldı.' : 'Otomatik roll kapalı.',
      },
    ];
  }

  if (command.kind === 'transmute') {
    if (rank('transmute') === 0) {
      return [{ kind: 'notice', message: 'Yıldız Toplayıcı kilitli.' }];
    }
    const pool = records
      .filter((record) => record.rarity === command.rarity && !record.equipped)
      .slice(0, 25);
    if (pool.length < 25) {
      return [{ kind: 'error', message: `25 isim gerekli, ${pool.length} var.` }];
    }
    const ids = new Set(pool.map((record) => record.id));
    records = records.filter((record) => !ids.has(record.id));
    const upgraded = rarityOrder[Math.min(rarityOrder.indexOf(command.rarity) + 1, 7)] as Rarity;
    const style = pickStyle(upgraded);
    const name = makeName();
    const price = evaluate(name, upgraded, style);
    const record: NameRecord = {
      id: nextId,
      name,
      rarity: upgraded,
      style,
      price,
      created_at: Date.now(),
      equipped: false,
      fuse_count: 0,
    };
    nextId += 1;
    records.push(record);
    stage = Math.min(4, Math.floor(rolls / 25));
    bestValue = Math.max(bestValue, price);
    return [{ kind: 'transmuted', record, source: command.rarity, count: 25, balance: wallet }];
  }

  const target = records.find((record) => record.id === command.target);
  if (!target || target.equipped) {
    return [{ kind: 'error', message: 'Hedef isim geçersiz.' }];
  }
  const sacrifices = records.filter(
    (record) =>
      command.sacrifices.includes(record.id) && record.id !== target.id && !record.equipped,
  );
  if (sacrifices.length === 0) {
    return [{ kind: 'error', message: 'En az bir feda isim gerekli.' }];
  }
  const junk = sacrifices.reduce((sum, record) => sum + record.price, 0);
  const chance = Math.min(
    0.95,
    0.3 + rank('fusion_master') * 0.06 + Math.min((junk / Math.max(target.price, 1)) * 0.12, 0.35),
  );
  const success = Math.random() < chance;
  const specialPool = specialStyles.filter((style) => style !== target.style);
  const fusionStyle = specialPool[Math.floor(Math.random() * specialPool.length)] as Style;
  const updated: NameRecord = {
    ...target,
    fuse_count: target.fuse_count + 1,
    rarity: success && command.mode === 'rank'
      ? rarityOrder[Math.min(rarityOrder.indexOf(target.rarity) + 1, 7)] as Rarity
      : target.rarity,
    style: success && command.mode === 'style' ? fusionStyle : target.style,
  };
  updated.price = evaluate(updated.name, updated.rarity, updated.style);
  const ids = new Set(sacrifices.map((record) => record.id));
  records = records
    .filter((record) => record.id === target.id || !ids.has(record.id))
    .map((record) => (record.id === target.id ? updated : record));
  bestValue = Math.max(bestValue, updated.price);
  return [{ kind: 'fused', record: updated, mode: command.mode, success, chance, balance: wallet }];
}

/* ─────────────────── demoIncome ─────────────────── */
export function demoIncome(): GameEvent[] {
  const gained = incomeRate();
  if (gained <= 0) {
    return [];
  }
  wallet = Math.min(1_000_000_000, wallet + gained);
  return [{ kind: 'income', gained, balance: wallet }];
}
