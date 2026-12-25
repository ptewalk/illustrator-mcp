use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::path::{Path, PathBuf};
use tokio::process::Command;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IllustratorInstallation {
    pub year: u16,
    pub major_version: u16,
    pub label: String,
    pub executable: PathBuf,
    pub support_dir: PathBuf,
    pub running: bool,
}

fn parse_year_from_dir_name(name: &str) -> Option<u16> {
    let rest = name.strip_prefix("Adobe Illustrator ")?.trim();
    let digits: String = rest.chars().take_while(|c| c.is_ascii_digit()).collect();
    if digits.len() == 4 {
        digits.parse::<u16>().ok()
    } else {
        None
    }
}

pub const fn year_to_major(year: u16) -> u16 {
    year.saturating_sub(1996)
}

pub fn discover_installations_sync() -> Vec<IllustratorInstallation> {
    let mut installs = Vec::new();
    #[cfg(target_os = "windows")]
    {
        let mut roots = Vec::new();
        if let Ok(pf) = std::env::var("ProgramFiles") {
            roots.push(PathBuf::from(pf).join("Adobe"));
        }
        let default_root = PathBuf::from(r"C:\Program Files\Adobe");
        if !roots.contains(&default_root) {
            roots.push(default_root);
        }
        for root in roots {
            let Ok(entries) = std::fs::read_dir(&root) else {
                continue;
            };
            for entry in entries.flatten() {
                let path = entry.path();
                if !path.is_dir() {
                    continue;
                }
                let name = entry.file_name().to_string_lossy().to_string();
                let Some(year) = parse_year_from_dir_name(&name) else {
                    continue;
                };
                let win_dir = path.join("Support Files").join("Contents").join("Windows");
                let exe = win_dir.join("Illustrator.exe");
                if exe.is_file() {
                    installs.push(IllustratorInstallation {
                        year,
                        major_version: year_to_major(year),
                        label: name,
                        executable: exe,
                        support_dir: path.join("Support Files"),
                        running: false,
                    });
                }
            }
        }
    }
    #[cfg(target_os = "macos")]
    {
        let apps = PathBuf::from("/Applications");
        if let Ok(entries) = std::fs::read_dir(&apps) {
            for entry in entries.flatten() {
                let path = entry.path();
                if !path.is_dir() {
                    continue;
                }
                let name = entry.file_name().to_string_lossy().to_string();
                let Some(year) = parse_year_from_dir_name(&name) else {
                    continue;
                };
                let exe = path
                    .join("Adobe Illustrator.app")
                    .join("Contents")
                    .join("MacOS")
                    .join("Adobe Illustrator");
                if exe.is_file() {
                    installs.push(IllustratorInstallation {
                        year,
                        major_version: year_to_major(year),
                        label: name,
                        executable: exe,
                        support_dir: path,
                        running: false,
                    });
                }
            }
        }
    }
    installs.sort_by_key(|a| std::cmp::Reverse(a.year));
    installs.dedup_by(|a, b| a.executable == b.executable);
    installs
}

async fn running_executable_paths() -> HashSet<String> {
    let mut paths = HashSet::new();
    #[cfg(target_os = "windows")]
    {
        if let Some(out) = Command::new("powershell")
            .args([
                "-NoProfile",
                "-Command",
                "Get-CimInstance Win32_Process -Filter \"Name='Illustrator.exe'\" -ErrorAction SilentlyContinue | ForEach-Object { $_.ExecutablePath }",
            ])
            .output()
            .await
            .ok()
            .filter(|o| o.status.success())
        {
            let text = String::from_utf8_lossy(&out.stdout);
            for line in text.lines() {
                let trimmed = line.trim();
                if !trimmed.is_empty() {
                    paths.insert(trimmed.to_ascii_lowercase());
                }
            }
        }
    }
    #[cfg(target_os = "macos")]
    {
        if let Some(out) = Command::new("ps")
            .args(["-axo", "command"])
            .output()
            .await
            .ok()
            .filter(|o| o.status.success())
        {
            let text = String::from_utf8_lossy(&out.stdout);
            for line in text.lines() {
                if line.contains("Adobe Illustrator") {
                    paths.insert(line.trim().to_ascii_lowercase());
                }
            }
        }
    }
    paths
}

pub async fn discover_installations() -> Vec<IllustratorInstallation> {
    let mut installs = discover_installations_sync();
    let active = running_executable_paths().await;
    for inst in &mut installs {
        let exe_lower = inst.executable.to_string_lossy().to_ascii_lowercase();
        inst.running = active.contains(&exe_lower) || active.iter().any(|p| p.contains(&exe_lower));
    }
    installs
}

pub async fn resolve_target_installation(
    target_year: Option<u16>,
    explicit_exe: Option<&Path>,
) -> Option<IllustratorInstallation> {
    if let Some(exe) = explicit_exe.filter(|p| p.is_file()) {
        let support_dir = exe
            .parent()
            .map(Path::to_path_buf)
            .unwrap_or_else(|| PathBuf::from("."));
        let label = exe
            .ancestors()
            .find_map(|p| {
                p.file_name()
                    .and_then(|n| n.to_str())
                    .filter(|n| n.starts_with("Adobe Illustrator "))
                    .map(String::from)
            })
            .unwrap_or_else(|| "Adobe Illustrator".to_string());
        let year = parse_year_from_dir_name(&label).unwrap_or_else(|| target_year.unwrap_or(0));
        let active = running_executable_paths().await;
        let exe_lower = exe.to_string_lossy().to_ascii_lowercase();
        let running = active.contains(&exe_lower);
        return Some(IllustratorInstallation {
            year,
            major_version: year_to_major(year),
            label,
            executable: exe.to_path_buf(),
            support_dir,
            running,
        });
    }
    let installs = discover_installations().await;
    if let Some(found) = target_year.and_then(|year| installs.iter().find(|i| i.year == year)) {
        return Some(found.clone());
    }
    if let Some(running) = installs.iter().find(|i| i.running) {
        return Some(running.clone());
    }
    installs.into_iter().next()
}

pub fn cep_extensions_dir() -> Option<PathBuf> {
    #[cfg(target_os = "windows")]
    {
        dirs::config_dir().map(|d| d.join("Adobe").join("CEP").join("extensions"))
    }
    #[cfg(target_os = "macos")]
    {
        dirs::home_dir().map(|d| {
            d.join("Library")
                .join("Application Support")
                .join("Adobe")
                .join("CEP")
                .join("extensions")
        })
    }
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        dirs::config_dir().map(|d| d.join("adobe").join("cep").join("extensions"))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_illustrator_directory_year() {
        assert_eq!(
            parse_year_from_dir_name("Adobe Illustrator 2027"),
            Some(2027)
        );
        assert_eq!(year_to_major(2027), 31);
        assert_eq!(year_to_major(2026), 30);
        assert_eq!(parse_year_from_dir_name("Adobe Photoshop 2026"), None);
    }
}
