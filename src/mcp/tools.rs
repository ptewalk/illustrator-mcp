use crate::bridge::{IllustratorBridge, TransportPreference};
use crate::catalog::{operation_count, query_catalog};
use crate::error::{IllustratorMcpError, Result};
use crate::imaging::{convert_png_to_jpeg, extract_image_palette, stitch_contact_sheet};
use base64::Engine;
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use uuid::Uuid;

pub fn list_tools() -> Vec<Value> {
    vec![
        json!({
            "name": "ai_status",
            "description": "Inspect live bridge status, connected CEP panels, installed/running Adobe Illustrator versions, and active target.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "ping": { "type": "boolean", "description": "If true, also query the active Illustrator session for open documents." }
                }
            }
        }),
        json!({
            "name": "ai_set_target",
            "description": "Switch the targeted Adobe Illustrator version year (e.g. 2026 or 2027), explicit executable path, or bridge transport.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "version": { "type": "integer", "description": "Target Illustrator release year (e.g. 2025, 2026, 2027)." },
                    "executable": { "type": "string", "description": "Optional explicit path to Illustrator.exe or Adobe Illustrator binary." },
                    "transport": { "type": "string", "enum": ["auto", "cep", "cli"] }
                }
            }
        }),
        json!({
            "name": "ai_catalog",
            "description": "Search all 148+ structured Adobe Illustrator operations supported by ai_do and ai_batch with their parameter schemas.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "query": { "type": "string" },
                    "category": { "type": "string", "description": "Optional category filter (doc, artboard, layer, shape, path, style, swatch, text, transform, group, item, image, symbol, effect, pathfinder, menu, export, audit, design)." }
                }
            }
        }),
        json!({
            "name": "ai_document_info",
            "description": "Return active or named document metadata, color space, ruler units, artboards, layers, swatches, symbols, and selection count.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "doc": { "description": "Optional document name or 0-based index." }
                }
            }
        }),
        json!({
            "name": "ai_open_document",
            "description": "Validate and open an .ai, .svg, .eps, or .pdf document in Adobe Illustrator.",
            "inputSchema": {
                "type": "object",
                "required": ["path"],
                "properties": {
                    "path": { "type": "string" }
                }
            }
        }),
        json!({
            "name": "ai_save_document",
            "description": "Save the active Illustrator document in place or Save As to a target .ai path.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "doc": {},
                    "path": { "type": "string" },
                    "pdfCompatible": { "type": "boolean" },
                    "compressed": { "type": "boolean" }
                }
            }
        }),
        json!({
            "name": "ai_export",
            "description": "Export active or specified artboard to png, jpg, svg, pdf, or eps.",
            "inputSchema": {
                "type": "object",
                "required": ["format", "outPath"],
                "properties": {
                    "doc": {},
                    "format": { "type": "string", "enum": ["png", "jpg", "jpeg", "svg", "pdf", "eps"] },
                    "outPath": { "type": "string" },
                    "artboardIndex": { "type": "integer" },
                    "scale": { "type": "number", "description": "Export scale percentage for PNG/JPEG (default 100; 200 = 2x retina)." },
                    "quality": { "type": "integer", "description": "JPEG quality 1-100 (default 92)." },
                    "transparency": { "type": "boolean" },
                    "preset": { "type": "string" }
                }
            }
        }),
        json!({
            "name": "ai_layer_tree",
            "description": "Inspect the full hierarchical layer, sublayer, and pageItem tree with bounds, fills, strokes, and text contents.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "doc": {},
                    "includeItems": { "type": "boolean" }
                }
            }
        }),
        json!({
            "name": "ai_selection_info",
            "description": "Inspect all currently selected items with exact artboard-space bounds, fills, strokes, and typography.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "doc": {}
                }
            }
        }),
        json!({
            "name": "ai_do",
            "description": "Execute a single structured Illustrator operation (with automatic canvas redraw). Use ai_catalog to browse all operations.",
            "inputSchema": {
                "type": "object",
                "required": ["operation"],
                "properties": {
                    "operation": { "type": "string" },
                    "args": { "type": "object" },
                    "redraw": { "type": "boolean" },
                    "timeoutMs": { "type": "integer" }
                }
            }
        }),
        json!({
            "name": "ai_batch",
            "description": "Execute up to hundreds of Illustrator operations atomically in a single undo step and single round-trip.",
            "inputSchema": {
                "type": "object",
                "required": ["operations"],
                "properties": {
                    "operations": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "required": ["operation"],
                            "properties": {
                                "operation": { "type": "string" },
                                "args": { "type": "object" }
                            }
                        }
                    },
                    "stopOnError": { "type": "boolean" },
                    "redraw": { "type": "boolean" },
                    "timeoutMs": { "type": "integer" }
                }
            }
        }),
        json!({
            "name": "ai_render_preview",
            "description": "Export an artboard directly to PNG or JPEG for visual QA, with optional inline MCP image content block.",
            "inputSchema": {
                "type": "object",
                "required": ["outPath"],
                "properties": {
                    "doc": {},
                    "artboardIndex": { "type": "integer" },
                    "outPath": { "type": "string" },
                    "scale": { "type": "number" },
                    "transparency": { "type": "boolean" },
                    "jpegQuality": { "type": "integer" },
                    "returnImage": { "type": "boolean" }
                }
            }
        }),
        json!({
            "name": "ai_render_artboards_sheet",
            "description": "Export multiple or all artboards and stitch a contact-sheet grid natively in Rust, with optional inline MCP image return.",
            "inputSchema": {
                "type": "object",
                "required": ["outPath"],
                "properties": {
                    "doc": {},
                    "artboardIndices": { "type": "array", "items": { "type": "integer" }, "description": "Optional list of 0-based artboard indices. Omit to capture every artboard." },
                    "outPath": { "type": "string" },
                    "columns": { "type": "integer" },
                    "tileWidth": { "type": "integer" },
                    "scale": { "type": "number" },
                    "returnImage": { "type": "boolean" }
                }
            }
        }),
        json!({
            "name": "ai_audit_document",
            "description": "Audit active document for print/web issues: empty layers, missing linked images, overset text frames, stray single-point paths, and font inventory.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "doc": {}
                }
            }
        }),
        json!({
            "name": "ai_extract_palette",
            "description": "Extract a frequency-ranked color palette from the active Illustrator document OR directly from a reference image file (PNG/JPEG) in pure Rust.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "doc": {},
                    "imagePath": { "type": "string", "description": "Optional path to a PNG/JPEG reference image for pure-Rust dominant palette extraction." },
                    "maxColors": { "type": "integer", "description": "Maximum colors to extract when imagePath is provided (default 8)." }
                }
            }
        }),
        json!({
            "name": "ai_eval_script",
            "description": "Execute raw ExtendScript inside Adobe Illustrator (disabled by default; requires launching with --allow-eval).",
            "inputSchema": {
                "type": "object",
                "required": ["code"],
                "properties": {
                    "code": { "type": "string" },
                    "timeoutMs": { "type": "integer" }
                }
            }
        }),
    ]
}

fn text_result(value: Value, is_error: bool) -> Value {
    let text = serde_json::to_string_pretty(&value).unwrap_or_else(|_| value.to_string());
    json!({
        "content": [{ "type": "text", "text": text }],
        "isError": is_error
    })
}

fn is_host_error(val: &Value) -> bool {
    !val.get("ok").and_then(Value::as_bool).unwrap_or(false)
}

pub async fn call_tool(name: &str, args: Value, bridge: &IllustratorBridge) -> Result<Value> {
    match name {
        "ai_status" => {
            let status = bridge.status().await;
            let mut out = json!({
                "ok": true,
                "serverVersion": env!("CARGO_PKG_VERSION"),
                "operationCount": operation_count(),
                "bridge": status
            });
            if args.get("ping").and_then(Value::as_bool).unwrap_or(false) {
                match bridge
                    .execute(
                        "doc.list",
                        json!({"mode": "single", "operation": "doc.list", "args": {}}),
                        Some(20_000),
                    )
                    .await
                {
                    Ok(live) => out["liveSession"] = live,
                    Err(e) => out["liveSession"] = json!({"ok": false, "error": e.to_string()}),
                }
            }
            Ok(text_result(out, false))
        }
        "ai_set_target" => {
            let year = args
                .get("version")
                .and_then(Value::as_u64)
                .map(|v| v as u16);
            let exe = args
                .get("executable")
                .and_then(Value::as_str)
                .map(PathBuf::from);
            let transport = match args.get("transport").and_then(Value::as_str) {
                Some("auto") => Some(TransportPreference::Auto),
                Some("cep") => Some(TransportPreference::Cep),
                Some("cli") => Some(TransportPreference::Cli),
                Some(other) => {
                    return Err(IllustratorMcpError::InvalidParams(format!(
                        "Unknown transport: {other}"
                    )))
                }
                None => None,
            };
            bridge.set_target(year, exe, transport).await;
            let status = bridge.status().await;
            Ok(text_result(json!({"ok": true, "bridge": status}), false))
        }
        "ai_catalog" => {
            let query = args.get("query").and_then(Value::as_str);
            let category = args.get("category").and_then(Value::as_str);
            let ops = query_catalog(query, category);
            Ok(text_result(
                json!({
                    "ok": true,
                    "totalOperations": operation_count(),
                    "matched": ops.len(),
                    "operations": ops
                }),
                false,
            ))
        }
        "ai_document_info" => {
            let res = bridge
                .execute(
                    "doc.info",
                    json!({"mode": "single", "operation": "doc.info", "args": args}),
                    None,
                )
                .await?;
            Ok(text_result(res.clone(), is_host_error(&res)))
        }
        "ai_open_document" => {
            let path = args.get("path").and_then(Value::as_str).ok_or_else(|| {
                IllustratorMcpError::InvalidParams("path is required".to_string())
            })?;
            if !Path::new(path).is_file() {
                return Err(IllustratorMcpError::InvalidParams(format!(
                    "Document file does not exist: {path}"
                )));
            }
            let res = bridge
                .execute(
                    "doc.open",
                    json!({"mode": "single", "operation": "doc.open", "args": {"path": path}}),
                    None,
                )
                .await?;
            Ok(text_result(res.clone(), is_host_error(&res)))
        }
        "ai_save_document" => {
            let res = bridge
                .execute(
                    "doc.save",
                    json!({"mode": "single", "operation": "doc.save", "args": args}),
                    None,
                )
                .await?;
            Ok(text_result(res.clone(), is_host_error(&res)))
        }
        "ai_export" => handle_export(args, bridge).await,
        "ai_layer_tree" => {
            let res = bridge
                .execute(
                    "layer.tree",
                    json!({"mode": "single", "operation": "layer.tree", "args": args}),
                    None,
                )
                .await?;
            Ok(text_result(res.clone(), is_host_error(&res)))
        }
        "ai_selection_info" => {
            let res = bridge
                .execute(
                    "selection.info",
                    json!({"mode": "single", "operation": "selection.info", "args": args}),
                    None,
                )
                .await?;
            Ok(text_result(res.clone(), is_host_error(&res)))
        }
        "ai_do" => {
            let op = args
                .get("operation")
                .and_then(Value::as_str)
                .ok_or_else(|| {
                    IllustratorMcpError::InvalidParams("operation is required".to_string())
                })?;
            let op_args = args.get("args").cloned().unwrap_or_else(|| json!({}));
            let redraw = args.get("redraw").and_then(Value::as_bool).unwrap_or(true);
            let timeout = args.get("timeoutMs").and_then(Value::as_u64);
            let res = bridge
                .execute(
                    op,
                    json!({"mode": "single", "operation": op, "args": op_args, "redraw": redraw}),
                    timeout,
                )
                .await?;
            Ok(text_result(res.clone(), is_host_error(&res)))
        }
        "ai_batch" => {
            let ops = args
                .get("operations")
                .and_then(Value::as_array)
                .ok_or_else(|| {
                    IllustratorMcpError::InvalidParams("operations array is required".to_string())
                })?;
            let stop_on_error = args
                .get("stopOnError")
                .and_then(Value::as_bool)
                .unwrap_or(true);
            let redraw = args.get("redraw").and_then(Value::as_bool).unwrap_or(true);
            let timeout = args.get("timeoutMs").and_then(Value::as_u64);
            let res = bridge
                .execute(
                    "batch",
                    json!({
                        "mode": "batch",
                        "operations": ops,
                        "stopOnError": stop_on_error,
                        "redraw": redraw
                    }),
                    timeout,
                )
                .await?;
            Ok(text_result(res.clone(), is_host_error(&res)))
        }
        "ai_render_preview" => handle_render_preview(args, bridge).await,
        "ai_render_artboards_sheet" => handle_render_artboards_sheet(args, bridge).await,
        "ai_audit_document" => {
            let res = bridge
                .execute(
                    "audit.document",
                    json!({"mode": "single", "operation": "audit.document", "args": args}),
                    None,
                )
                .await?;
            Ok(text_result(res.clone(), is_host_error(&res)))
        }
        "ai_extract_palette" => handle_extract_palette(args, bridge).await,
        "ai_eval_script" => {
            if !bridge.allow_eval().await {
                return Err(IllustratorMcpError::EvalDisabled);
            }
            let code = args.get("code").and_then(Value::as_str).ok_or_else(|| {
                IllustratorMcpError::InvalidParams("code is required".to_string())
            })?;
            let timeout = args.get("timeoutMs").and_then(Value::as_u64);
            let res = bridge
                .execute("eval", json!({"mode": "eval", "code": code}), timeout)
                .await?;
            Ok(text_result(res.clone(), is_host_error(&res)))
        }
        other => Err(IllustratorMcpError::InvalidParams(format!(
            "Unknown tool: {other}"
        ))),
    }
}

async fn handle_export(args: Value, bridge: &IllustratorBridge) -> Result<Value> {
    let fmt = args
        .get("format")
        .and_then(Value::as_str)
        .ok_or_else(|| IllustratorMcpError::InvalidParams("format is required".to_string()))?
        .to_ascii_lowercase();
    let op = match fmt.as_str() {
        "png" => "export.png",
        "jpg" | "jpeg" => "export.jpg",
        "svg" => "export.svg",
        "pdf" => "export.pdf",
        "eps" => "export.eps",
        _ => {
            return Err(IllustratorMcpError::InvalidParams(format!(
                "Unsupported export format: {fmt}"
            )))
        }
    };
    let res = bridge
        .execute(
            op,
            json!({"mode": "single", "operation": op, "args": args}),
            Some(120_000),
        )
        .await?;
    Ok(text_result(res.clone(), is_host_error(&res)))
}

async fn handle_render_preview(args: Value, bridge: &IllustratorBridge) -> Result<Value> {
    let out_str = args
        .get("outPath")
        .and_then(Value::as_str)
        .ok_or_else(|| IllustratorMcpError::InvalidParams("outPath is required".to_string()))?;
    let scale = args.get("scale").and_then(Value::as_f64).unwrap_or(100.0);
    let transparency = args
        .get("transparency")
        .and_then(Value::as_bool)
        .unwrap_or(false);
    let return_image = args
        .get("returnImage")
        .and_then(Value::as_bool)
        .unwrap_or(false);
    let quality = args
        .get("jpegQuality")
        .and_then(Value::as_u64)
        .unwrap_or(92)
        .clamp(1, 100) as u8;

    let out_path = PathBuf::from(out_str);
    let ext = out_path
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("png")
        .to_ascii_lowercase();
    let wants_jpeg = ext == "jpg" || ext == "jpeg";
    let png_target = if wants_jpeg {
        std::env::temp_dir().join(format!("ilmcp_preview_{}.png", Uuid::new_v4()))
    } else {
        out_path.clone()
    };

    let mut op_args = json!({
        "outPath": png_target.to_string_lossy(),
        "scale": scale,
        "transparency": transparency,
        "artboardClipping": true
    });
    if let Some(d) = args.get("doc") {
        op_args["doc"] = d.clone();
    }
    if let Some(ab) = args.get("artboardIndex") {
        op_args["artboardIndex"] = ab.clone();
    }

    let res = bridge
        .execute(
            "export.png",
            json!({"mode": "single", "operation": "export.png", "args": op_args}),
            Some(120_000),
        )
        .await?;
    if is_host_error(&res) {
        return Ok(text_result(res, true));
    }

    if wants_jpeg {
        convert_png_to_jpeg(&png_target, &out_path, quality)?;
        let _ = std::fs::remove_file(&png_target);
    }

    let summary = json!({
        "ok": true,
        "path": out_path.to_string_lossy(),
        "format": if wants_jpeg { "jpeg" } else { "png" },
        "scale": scale,
        "transport": res.get("transport"),
        "roundtripMs": res.get("roundtripMs")
    });

    if return_image {
        let bytes = std::fs::read(&out_path)?;
        let b64 = base64::engine::general_purpose::STANDARD.encode(bytes);
        let mime = if wants_jpeg {
            "image/jpeg"
        } else {
            "image/png"
        };
        return Ok(json!({
            "content": [
                { "type": "text", "text": serde_json::to_string_pretty(&summary).unwrap_or_default() },
                { "type": "image", "data": b64, "mimeType": mime }
            ],
            "isError": false
        }));
    }

    Ok(text_result(summary, false))
}

async fn handle_render_artboards_sheet(args: Value, bridge: &IllustratorBridge) -> Result<Value> {
    let out_str = args
        .get("outPath")
        .and_then(Value::as_str)
        .ok_or_else(|| IllustratorMcpError::InvalidParams("outPath is required".to_string()))?;
    let cols = args.get("columns").and_then(Value::as_u64).unwrap_or(3) as u32;
    let tile_w = args.get("tileWidth").and_then(Value::as_u64).unwrap_or(480) as u32;
    let scale = args.get("scale").and_then(Value::as_f64).unwrap_or(100.0);
    let return_image = args
        .get("returnImage")
        .and_then(Value::as_bool)
        .unwrap_or(false);

    let indices: Vec<u64> = if let Some(arr) = args.get("artboardIndices").and_then(Value::as_array)
    {
        arr.iter().filter_map(Value::as_u64).collect()
    } else {
        let ab_info = bridge
            .execute(
                "artboard.list",
                json!({"mode": "single", "operation": "artboard.list", "args": {"doc": args.get("doc")}}),
                None,
            )
            .await?;
        if is_host_error(&ab_info) {
            return Ok(text_result(ab_info, true));
        }
        let count = ab_info["result"]["count"].as_u64().unwrap_or(1);
        (0..count).collect()
    };

    if indices.is_empty() {
        return Err(IllustratorMcpError::InvalidParams(
            "No artboards found to render".to_string(),
        ));
    }

    let tmp_dir = std::env::temp_dir().join(format!("ilmcp_sheet_{}", Uuid::new_v4()));
    std::fs::create_dir_all(&tmp_dir)?;
    let mut specs = Vec::with_capacity(indices.len());
    let mut png_paths = Vec::with_capacity(indices.len());
    for (i, ab_idx) in indices.iter().enumerate() {
        let p = tmp_dir.join(format!("ab_{i:03}.png"));
        specs.push(json!({"index": ab_idx, "outPath": p.to_string_lossy()}));
        png_paths.push(p);
    }

    let res = bridge
        .execute(
            "export.all_artboards_png",
            json!({
                "mode": "single",
                "operation": "export.all_artboards_png",
                "args": {
                    "doc": args.get("doc"),
                    "artboards": specs,
                    "scale": scale,
                    "transparency": false
                }
            }),
            Some(180_000),
        )
        .await?;

    if is_host_error(&res) {
        let _ = std::fs::remove_dir_all(&tmp_dir);
        return Ok(text_result(res, true));
    }

    let out_path = Path::new(out_str);
    let (w, h) = stitch_contact_sheet(&png_paths, out_path, cols, tile_w, 92)?;
    let _ = std::fs::remove_dir_all(&tmp_dir);

    let summary = json!({
        "ok": true,
        "path": out_str,
        "artboardCount": png_paths.len(),
        "width": w,
        "height": h,
        "transport": res.get("transport"),
        "roundtripMs": res.get("roundtripMs")
    });

    if return_image {
        let bytes = std::fs::read(out_path)?;
        let b64 = base64::engine::general_purpose::STANDARD.encode(bytes);
        let mime = if out_str.to_ascii_lowercase().ends_with(".png") {
            "image/png"
        } else {
            "image/jpeg"
        };
        return Ok(json!({
            "content": [
                { "type": "text", "text": serde_json::to_string_pretty(&summary).unwrap_or_default() },
                { "type": "image", "data": b64, "mimeType": mime }
            ],
            "isError": false
        }));
    }

    Ok(text_result(summary, false))
}

async fn handle_extract_palette(args: Value, bridge: &IllustratorBridge) -> Result<Value> {
    if let Some(img_path) = args.get("imagePath").and_then(Value::as_str) {
        let path_owned = img_path.to_string();
        let max_c = args.get("maxColors").and_then(Value::as_u64).unwrap_or(8) as usize;
        let colors = tokio::task::spawn_blocking(move || {
            extract_image_palette(Path::new(&path_owned), max_c)
        })
        .await
        .map_err(|e| IllustratorMcpError::Image(format!("Palette task panicked: {e}")))??;
        return Ok(text_result(
            json!({
                "ok": true,
                "source": "image",
                "path": img_path,
                "count": colors.len(),
                "colors": colors
            }),
            false,
        ));
    }

    let res = bridge
        .execute(
            "audit.palette",
            json!({"mode": "single", "operation": "audit.palette", "args": args}),
            None,
        )
        .await?;
    Ok(text_result(res.clone(), is_host_error(&res)))
}
