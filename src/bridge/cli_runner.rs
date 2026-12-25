use crate::bridge::discovery::IllustratorInstallation;
use crate::bridge::payload::build_cli_runner_script;
use crate::error::{IllustratorMcpError, Result};
use serde_json::Value;
use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::time::{Duration, Instant};
use tokio::process::Command;
use uuid::Uuid;

fn ipc_dir() -> Result<PathBuf> {
    let dir = std::env::temp_dir().join("illustrator-mcp-ipc");
    std::fs::create_dir_all(&dir)?;
    Ok(dir)
}

pub async fn run_via_host_fallback(
    install: &IllustratorInstallation,
    payload: &Value,
    timeout: Duration,
) -> Result<(String, &'static str)> {
    let dir = ipc_dir()?;
    let job_id = Uuid::new_v4().to_string();
    let script_path = dir.join(format!("job_{job_id}.jsx"));
    let result_path = dir.join(format!("res_{job_id}.json"));
    let script = build_cli_runner_script(payload, &result_path);
    tokio::fs::write(&script_path, script.as_bytes()).await?;

    #[cfg(target_os = "windows")]
    {
        let used_com = try_windows_com(install, &script_path).await;
        if !used_com {
            let mut child = Command::new(&install.executable)
                .arg(&script_path)
                .stdin(Stdio::null())
                .stdout(Stdio::null())
                .stderr(Stdio::null())
                .spawn()?;
            tokio::spawn(async move {
                let _ = child.wait().await;
            });
        }
        let data = wait_for_result_file(&result_path, &script_path, timeout).await?;
        Ok((data, if used_com { "com" } else { "cli" }))
    }

    #[cfg(target_os = "macos")]
    {
        let apple_script = format!(
            "tell application \"Adobe Illustrator\" to do javascript file POSIX file \"{}\"",
            script_path.to_string_lossy()
        );
        let mut child = Command::new("osascript")
            .args(["-e", &apple_script])
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()?;
        tokio::spawn(async move {
            let _ = child.wait().await;
        });
        let data = wait_for_result_file(&result_path, &script_path, timeout).await?;
        Ok((data, "osascript"))
    }

    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        let _ = (install, timeout);
        let _ = tokio::fs::remove_file(&script_path).await;
        Err(IllustratorMcpError::Config(
            "CLI fallback is only supported on Windows and macOS".to_string(),
        ))
    }
}

#[cfg(target_os = "windows")]
async fn try_windows_com(install: &IllustratorInstallation, script_path: &Path) -> bool {
    let prog_id = if install.major_version > 0 {
        format!("Illustrator.Application.{}", install.major_version)
    } else {
        "Illustrator.Application".to_string()
    };
    let escaped = script_path.to_string_lossy().replace('\'', "''");
    let ps_cmd = format!(
        "$ErrorActionPreference='Stop'; try {{ $a = New-Object -ComObject '{prog_id}' }} catch {{ $a = New-Object -ComObject 'Illustrator.Application' }}; $null = $a.DoJavaScriptFile('{escaped}')"
    );
    let mut child = match Command::new("powershell")
        .args(["-NoProfile", "-Command", &ps_cmd])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
    {
        Ok(c) => c,
        Err(_) => return false,
    };
    if install.running {
        tokio::spawn(async move {
            let _ = child.wait().await;
        });
        return true;
    }
    match tokio::time::timeout(Duration::from_secs(2), child.wait()).await {
        Ok(Ok(status)) => status.success(),
        _ => {
            tokio::spawn(async move {
                let _ = child.wait().await;
            });
            true
        }
    }
}

async fn wait_for_result_file(
    result_path: &Path,
    cleanup_script: &Path,
    timeout: Duration,
) -> Result<String> {
    let deadline = Instant::now() + timeout;
    while Instant::now() < deadline {
        if result_path.is_file() {
            let data = tokio::fs::read_to_string(result_path).await?;
            let _ = tokio::fs::remove_file(result_path).await;
            let _ = tokio::fs::remove_file(cleanup_script).await;
            return Ok(data);
        }
        tokio::time::sleep(Duration::from_millis(25)).await;
    }
    let _ = tokio::fs::remove_file(cleanup_script).await;
    Err(IllustratorMcpError::BridgeTimeout(
        timeout.as_millis() as u64
    ))
}
