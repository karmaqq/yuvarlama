/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          STİLLER                                         */
/* ═══════════════════════════════════════════════════════════════════════════ */

use crate::Rarity;
use rand::distributions::{Distribution, WeightedIndex};
use rand::Rng;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum Style {
    Italic,
    Bold,
    Underline,
    Strikethrough,
    Rainbow,
    Celestial,
    Neon,
    Glitch,
}

impl Style {
    pub const ALL: [Style; 8] = [
        Style::Italic,
        Style::Bold,
        Style::Underline,
        Style::Strikethrough,
        Style::Rainbow,
        Style::Celestial,
        Style::Neon,
        Style::Glitch,
    ];

    pub const SPECIAL: [Style; 4] = [
        Style::Rainbow,
        Style::Celestial,
        Style::Neon,
        Style::Glitch,
    ];

    pub fn label(self) -> &'static str {
        match self {
            Style::Italic => "İtalik",
            Style::Bold => "Kalın",
            Style::Underline => "Altı Çizili",
            Style::Strikethrough => "Üstü Çizili",
            Style::Rainbow => "Rainbow",
            Style::Celestial => "Celestial",
            Style::Neon => "Neon",
            Style::Glitch => "Glitch",
        }
    }

    pub fn css(self) -> &'static str {
        match self {
            Style::Italic => "style-italic",
            Style::Bold => "style-bold",
            Style::Underline => "style-underline",
            Style::Strikethrough => "style-strikethrough",
            Style::Rainbow => "style-rainbow",
            Style::Celestial => "style-celestial",
            Style::Neon => "style-neon",
            Style::Glitch => "style-glitch",
        }
    }

    pub fn multiplier(self) -> f64 {
        match self {
            Style::Italic => 1.0,
            Style::Bold => 1.0,
            Style::Underline => 1.0,
            Style::Strikethrough => 1.0,
            Style::Rainbow => 3.0,
            Style::Celestial => 5.0,
            Style::Neon => 3.5,
            Style::Glitch => 3.5,
        }
    }

    fn base_weight(self) -> f64 {
        match self {
            Style::Italic => 46.0,
            Style::Bold => 32.0,
            Style::Underline => 3.0,
            Style::Strikethrough => 1.2,
            Style::Rainbow => 0.0015,
            Style::Celestial => 0.0003,
            Style::Neon => 0.0009,
            Style::Glitch => 0.0006,
        }
    }

    fn is_special(self) -> bool {
        matches!(
            self,
            Style::Rainbow | Style::Celestial | Style::Neon | Style::Glitch
        )
    }

}

/* ─────────────────── roll ─────────────────── */
pub fn roll(rarity: Rarity, luck: f64, rng: &mut impl Rng) -> Style {
    let tier = rarity.tier() as f64;
    let mut weights = Vec::with_capacity(8);
    for style in Style::ALL {
        let mut weight = style.base_weight();
        if style.is_special() {
            weight *= 1.0 + tier * 0.25 + luck * 0.5;
        }
        weights.push(weight);
    }
    let distribution = WeightedIndex::new(weights).expect("style weights");
    Style::ALL[distribution.sample(rng)]
}
