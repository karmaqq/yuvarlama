/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          İSİM ÜRETİCİ                                    */
/* ═══════════════════════════════════════════════════════════════════════════ */

use crate::{rarity, style, Rarity, Style};
use rand::Rng;

const LETTERS: &[u8] = b"abcdefghijklmnopqrstuvwxyz";
const DIGITS: &[u8] = b"0123456789";

/* ─────────────────── generate ─────────────────── */
pub fn generate(
    rng: &mut impl Rng,
    luck: f64,
    focus: f64,
    pity: u32,
    pity_threshold: u32,
    stage: u32,
) -> (String, Rarity, Style) {
    let rarity = rarity::roll(luck, focus, pity, pity_threshold, stage, rng);
    let selection = style::roll(rarity, luck, rng);

    let length = if rng.gen_bool(0.06) {
        rng.gen_range(11..=12)
    } else {
        rng.gen_range(3..=10)
    };
    let digit_chance = (0.18 + luck * 0.06 + focus * 0.04).clamp(0.05, 0.4);

    let mut body = String::with_capacity(length);
    for _ in 0..length {
        let byte = if rng.gen_bool(digit_chance) {
            DIGITS[rng.gen_range(0..DIGITS.len())]
        } else {
            LETTERS[rng.gen_range(0..LETTERS.len())]
        };
        body.push(byte as char);
    }
    (format!("@{}", body), rarity, selection)
}
