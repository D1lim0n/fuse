use serde::{Deserialize, Serialize};

use crate::games::{read_json, write_json};

#[derive(Serialize, Deserialize, Clone)]
#[serde(default, rename_all = "camelCase")]
pub struct Settings {
    pub lang: String,
    pub close_to_tray: bool,
    pub sound_on: bool,
    pub sound_volume: u8,
    pub nsfw: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            lang: "ru".into(),
            close_to_tray: false,
            sound_on: true,
            sound_volume: 80,
            nsfw: false,
        }
    }
}

pub fn load() -> Settings {
    read_json("settings.json").unwrap_or_default()
}

pub fn save(s: &Settings) -> Result<(), String> {
    let mut s = s.clone();
    s.sound_volume = s.sound_volume.min(100);
    if !["ru", "en"].contains(&s.lang.as_str()) {
        s.lang = "ru".into();
    }
    write_json("settings.json", &s)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn defaults_are_safe() {
        let d = Settings::default();
        assert!(!d.nsfw, "18+ по умолчанию выключен");
    }
}
