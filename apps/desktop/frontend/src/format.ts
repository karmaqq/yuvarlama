/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          BİÇİMLENDİRME                                  */
/* ═══════════════════════════════════════════════════════════════════════════ */

import type { Rarity, Style } from './types';

export const rarityOrder: Rarity[] = [
  'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Divine', 'Ancient',
];

const rarityLabels: Record<Rarity, string> = {
  Common: 'Sıradan',
  Uncommon: 'Sıradışı',
  Rare: 'Nadir',
  Epic: 'Epik',
  Legendary: 'Efsanevi',
  Mythic: 'Mitik',
  Divine: 'Kutsal',
  Ancient: 'Kadim',
};

export const rarityWeight: Record<Rarity, number> = {
  Common: 60,
  Uncommon: 25,
  Rare: 10,
  Epic: 3.5,
  Legendary: 1,
  Mythic: 0.35,
  Divine: 0.1,
  Ancient: 0.05,
};

const styleLabels: Record<Style, string> = {
  Italic: 'İtalik',
  Bold: 'Kalın',
  Underline: 'Altı Çizili',
  Strikethrough: 'Üstü Çizili',
  Rainbow: 'Rainbow',
  Celestial: 'Celestial',
  Neon: 'Neon',
  Glitch: 'Glitch',
};

/* ─────────────────── money ─────────────────── */
export function money(value: number): string {
  return Math.round(value).toLocaleString('tr-TR', { maximumFractionDigits: 0 });
}

/* ─────────────────── rarityLabel ─────────────────── */
export function rarityLabel(rarity: Rarity): string {
  return rarityLabels[rarity];
}

/* ─────────────────── styleLabel ─────────────────── */
export function styleLabel(style: Style): string {
  return styleLabels[style];
}

/* ─────────────────── rarityCss ─────────────────── */
export function rarityCss(rarity: Rarity): string {
  return `rank-${rarity.toLowerCase()}`;
}

/* ─────────────────── styleCss ─────────────────── */
export function styleCss(style: Style): string {
  return `style-${style.toLowerCase()}`;
}

/* ─────────────────── luckShare ─────────────────── */
export function luckShare(price: number, collectorRank: number): string {
  const collector = 1 + collectorRank * 0.2;
  const share = Math.min(price / 2000, 0.3) * collector;
  return `+${(share * 100).toFixed(1)}%`;
}

/* ─────────────────── rarityIndex ─────────────────── */
export function rarityIndex(rarity: Rarity): number {
  return rarityOrder.indexOf(rarity);
}

export type PatternKind = 'same' | 'digits' | 'letters' | 'repeat' | 'mirror';

export interface PatternInfo {
  kind: PatternKind;
  label: string;
  strength: number;
}

function longestRun(
  chars: string[],
  match: (current: string, next: string) => boolean,
): number {
  let best = 1;
  let current = 1;
  for (let index = 0; index < chars.length - 1; index += 1) {
    const left = chars[index] as string;
    const right = chars[index + 1] as string;
    if (match(left, right)) {
      current += 1;
      best = Math.max(best, current);
    } else {
      current = 1;
    }
  }
  return best;
}

/* ─────────────────── detectPattern ─────────────────── */
export function detectPattern(name: string): PatternInfo | null {
  const chars = name.slice(1).split('');
  if (chars.length < 3) {
    return null;
  }
  const allSame = chars.every((char) => char === (chars[0] as string));
  const digitRun = longestRun(
    chars,
    (a, b) => /\d/.test(a) && /\d/.test(b) && Number(b) === Number(a) + 1,
  );
  const letterRun = longestRun(
    chars,
    (a, b) => /[a-z]/.test(a) && /[a-z]/.test(b) && b.charCodeAt(0) === a.charCodeAt(0) + 1,
  );
  const repeatRun = longestRun(chars, (a, b) => a === b);
  const mirrored = chars.join('') === [...chars].reverse().join('');

  if (allSame) {
    return { kind: 'same', label: 'TAM TEKRAR', strength: 3 };
  }
  if (digitRun >= 3) {
    return { kind: 'digits', label: 'RAKAM SERİSİ', strength: Math.min(digitRun - 2, 8) };
  }
  if (letterRun >= 3) {
    return { kind: 'letters', label: 'HARF SERİSİ', strength: Math.min(letterRun - 2, 8) };
  }
  if (repeatRun >= 3) {
    return { kind: 'repeat', label: 'TEKRAR SERİSİ', strength: Math.min(repeatRun - 2, 8) };
  }
  if (chars.length >= 4 && mirrored) {
    return { kind: 'mirror', label: 'AYNA İSİM', strength: 2 };
  }
  return null;
}
