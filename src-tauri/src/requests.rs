use serde::{Deserialize, Serialize};

use crate::games::{read_json, write_json};

#[derive(Serialize, Deserialize, Clone)]
pub struct Request {
    pub title: String,
    pub created: u64,
    #[serde(default = "one")]
    pub count: u64,
}

fn one() -> u64 {
    1
}

pub fn list() -> Vec<Request> {
    read_json("requests.json").unwrap_or_default()
}

pub fn add(title: &str) -> Result<Vec<Request>, String> {
    let title = title.trim();
    if title.chars().count() < 2 || title.chars().count() > 80 {
        return Err("Название игры: от 2 до 80 символов".into());
    }
    let mut items = list();
    // Повторная заявка не дублирует строку, а увеличивает счётчик голосов.
    if let Some(r) = items.iter_mut().find(|r| r.title.eq_ignore_ascii_case(title)) {
        r.count += 1;
        write_json("requests.json", &items)?;
        return Ok(items);
    }
    items.push(Request {
        title: title.to_string(),
        created: std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0),
        count: 1,
    });
    write_json("requests.json", &items)?;
    Ok(items)
}
