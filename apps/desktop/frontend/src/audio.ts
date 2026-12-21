/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          SES EFEKTİ                                      */
/* ═══════════════════════════════════════════════════════════════════════════ */

import type { Rarity } from './types';

const order: Rarity[] = [
  'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Divine', 'Ancient',
];

let context: AudioContext | null = null;

/* ─────────────────── playRaritySound ─────────────────── */
export function playRaritySound(rarity: Rarity): void {
  const tier = order.indexOf(rarity);
  if (tier < 3) {
    return;
  }
  const legacy = window as unknown as { webkitAudioContext?: typeof AudioContext };
  const Constructor = window.AudioContext ?? legacy.webkitAudioContext;
  if (!Constructor) {
    return;
  }
  context ??= new Constructor();
  const audio = context;
  const start = audio.currentTime;
  const notes = tier >= 6
    ? [523.25, 659.25, 783.99, 1046.5]
    : tier >= 4
      ? [440.0, 554.37, 659.25]
      : [392.0, 523.25];

  notes.forEach((frequency, index) => {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const at = start + index * 0.09;
    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(0.13, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.36);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(at);
    oscillator.stop(at + 0.37);
  });
}
