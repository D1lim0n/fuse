use argon2::password_hash::{rand_core::OsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString};
use argon2::Argon2;
use rand::Rng;
use serde::{Deserialize, Serialize};

use crate::games::{data_dir, read_json, write_json};

#[derive(Serialize, Deserialize, Clone)]
pub struct Account {
    pub id: String,
    pub username: String,
    pub nick: String,
    pub avatar: u32,
    salt: String,
    hash: String,
    pub created: u64,
}

#[derive(Deserialize)]
pub struct PublicAccount {
    pub id: String,
    pub username: String,
    pub nick: String,
    pub avatar: u32,
}

impl From<Account> for PublicAccount {
    fn from(a: Account) -> Self {
        Self {
            id: a.id,
            username: a.username,
            nick: a.nick,
            avatar: a.avatar,
        }
    }
}

pub fn load() -> Option<Account> {
    read_json::<Account>("account.json")
}

fn save(a: &Account) -> Result<(), String> {
    write_json("account.json", a)
}

fn hash_password(password: &str) -> Result<(String, String), String> {
    let salt = SaltString::generate(&mut OsRng);
    let hash = Argon2::default()
        .hash_password(password.as_bytes(), &salt)
        .map_err(|e| e.to_string())?
        .to_string();
    Ok((salt.to_string(), hash))
}

pub fn validate_password(p: &str) -> Result<(), String> {
    if p.chars().count() < 8 {
        return Err("Пароль должен быть не короче 8 символов".into());
    }
    if p.chars().count() > 128 {
        return Err("Пароль слишком длинный".into());
    }
    Ok(())
}

pub fn validate_username(u: &str) -> Result<(), String> {
    let n = u.chars().count();
    if !(3..=24).contains(&n) {
        return Err("Логин: от 3 до 24 символов".into());
    }
    if !u.chars().all(|c| c.is_alphanumeric() || c == '_' || c == '.') {
        return Err("Логин: только буквы, цифры, «_» и «.»".into());
    }
    Ok(())
}

pub fn register(username: &str, password: &str) -> Result<PublicAccount, String> {
    validate_username(username)?;
    validate_password(password)?;
    if data_dir().join("account.json").exists() {
        return Err("На этом устройстве аккаунт уже создан".into());
    }
    let (salt, hash) = hash_password(password)?;
    let mut rng = rand::thread_rng();
    let id: u64 = rng.gen_range(10_000_000_000_000_000u64..99_999_999_999_999_999u64);
    let acc = Account {
        id: id.to_string(),
        username: username.to_string(),
        nick: username.to_string(),
        avatar: rng.gen_range(0..250),
        salt,
        hash,
        created: std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0),
    };
    save(&acc)?;
    Ok(acc.into())
}

pub fn login(username: &str, password: &str) -> Result<PublicAccount, String> {
    let acc = load().ok_or("Аккаунт не найден. Создайте его.")?;
    if !acc.username.eq_ignore_ascii_case(username) {
        return Err("Неверный логин или пароль".into());
    }
    let parsed = PasswordHash::new(&acc.hash).map_err(|_| "Повреждён профиль")?;
    Argon2::default()
        .verify_password(password.as_bytes(), &parsed)
        .map_err(|_| "Неверный логин или пароль")?;
    Ok(acc.into())
}

pub fn update<F: FnOnce(&mut Account) -> Result<(), String>>(f: F) -> Result<PublicAccount, String> {
    let mut acc = load().ok_or("Аккаунт не найден")?;
    f(&mut acc)?;
    save(&acc)?;
    Ok(acc.into())
}

pub fn delete_account(password: &str) -> Result<(), String> {
    let acc = load().ok_or("Аккаунт не найден")?;
    let parsed = PasswordHash::new(&acc.hash).map_err(|_| "Повреждён профиль")?;
    Argon2::default()
        .verify_password(password.as_bytes(), &parsed)
        .map_err(|_| "Неверный пароль")?;
    std::fs::remove_file(data_dir().join("account.json")).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hashes_are_verifiable() {
        let (salt, hash) = hash_password("correct horse").unwrap();
        let acc = Account {
            id: "1".into(),
            username: "u".into(),
            nick: "u".into(),
            avatar: 0,
            salt,
            hash,
            created: 0,
        };
        let parsed = PasswordHash::new(&acc.hash).unwrap();
        assert!(Argon2::default().verify_password(b"correct horse", &parsed).is_ok());
        assert!(Argon2::default().verify_password(b"wrong", &parsed).is_err());
    }

    #[test]
    fn username_rules() {
        assert!(validate_username("ab").is_err());
        assert!(validate_username("bad name").is_err());
        assert!(validate_username("good_name.1").is_ok());
        assert!(validate_password("short").is_err());
    }
}
