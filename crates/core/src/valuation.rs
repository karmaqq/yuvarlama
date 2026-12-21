/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          DEĞERLEME                                       */
/* ═══════════════════════════════════════════════════════════════════════════ */

use crate::{Money, Rarity, Style};
use std::collections::BTreeSet;

fn body_of(name: &str) -> &str {
    name.trim_start_matches('@')
}

fn longest_digit_run(chars: &[char]) -> usize {
    let mut best = 1;
    let mut current = 1;
    for pair in chars.windows(2) {
        let previous = pair[0] as u8;
        let next = pair[1] as u8;
        if pair[0].is_ascii_digit() && pair[1].is_ascii_digit() && next == previous + 1 {
            current += 1;
            best = best.max(current);
        } else {
            current = 1;
        }
    }
    best
}

fn longest_letter_run(chars: &[char]) -> usize {
    let mut best = 1;
    let mut current = 1;
    for pair in chars.windows(2) {
        let previous = pair[0].to_ascii_lowercase() as u8;
        let next = pair[1].to_ascii_lowercase() as u8;
        if pair[0].is_ascii_alphabetic()
            && pair[1].is_ascii_alphabetic()
            && next == previous + 1
        {
            current += 1;
            best = best.max(current);
        } else {
            current = 1;
        }
    }
    best
}

fn longest_repeat_run(chars: &[char]) -> usize {
    let mut best = 1;
    let mut current = 1;
    for pair in chars.windows(2) {
        if pair[0].to_ascii_lowercase() == pair[1].to_ascii_lowercase() {
            current += 1;
            best = best.max(current);
        } else {
            current = 1;
        }
    }
    best
}

/* ─────────────────── pattern_multiplier ─────────────────── */
pub fn pattern_multiplier(name: &str) -> f64 {
    let body = body_of(name);
    let chars: Vec<char> = body.chars().filter(|c| c.is_ascii_alphanumeric()).collect();
    if chars.len() < 3 {
        return 1.0;
    }
    let mut multiplier = 1.0;
    let all_digits = chars.iter().all(|c| c.is_ascii_digit());
    let all_same = chars.iter().all(|c| c.to_ascii_lowercase() == chars[0].to_ascii_lowercase());

    if all_digits {
        multiplier *= 1.5;
    }
    let digit_run = longest_digit_run(&chars);
    if digit_run >= 3 {
        multiplier *= 2f64.powi((digit_run - 2).min(8) as i32);
        if digit_run == chars.len() {
            multiplier *= 2.0;
        }
    }
    let letter_run = longest_letter_run(&chars);
    if letter_run >= 3 {
        multiplier *= 1.8f64.powi((letter_run - 2).min(8) as i32);
        if letter_run >= 4 && chars.len() >= 6 {
            multiplier *= 2.0;
        }
    }
    let repeat_run = longest_repeat_run(&chars);
    if repeat_run >= 3 {
        multiplier *= 1.8f64.powi((repeat_run - 2).min(8) as i32);
    }
    if all_same {
        multiplier *= 2.0;
    }
    if chars.len() >= 4 && chars == chars.iter().rev().copied().collect::<Vec<char>>() {
        multiplier *= 1.5;
    }
    multiplier.min(12.0)
}

/* ─────────────────── evaluate ─────────────────── */
pub fn evaluate(name: &str, rarity: Rarity, style: Style) -> Money {
    let body = body_of(name);
    let chars: Vec<char> = body.chars().filter(|c| c.is_ascii_alphanumeric()).collect();
    let length = chars.len();
    let unique: BTreeSet<char> = chars.iter().map(|c| c.to_ascii_lowercase()).collect();
    let digits = chars.iter().filter(|c| c.is_ascii_digit()).count();

    let mut value = 2.0 + length as f64 * 1.2 + unique.len() as f64 * 0.6;
    if digits > 0 {
        value *= 1.2;
    }
    if length >= 4 && unique.len() == length {
        value *= 1.3;
    }
    value *= pattern_multiplier(name);
    value *= rarity.value_multiplier();
    value *= style.multiplier();
    Money::from_units(value)
}
