# Changelog

All notable changes to `illustrator-mcp` are documented in this file.

## [0.1.0] - 2026-12-25

### Added
- Native single-binary Rust MCP server (`illustrator-mcp`) with zero runtime dependencies.
- 16 MCP tools (`ai_status`, `ai_set_target`, `ai_catalog`, `ai_document_info`, `ai_open_document`, `ai_save_document`, `ai_export`, `ai_layer_tree`, `ai_selection_info`, `ai_do`, `ai_batch`, `ai_render_preview`, `ai_render_artboards_sheet`, `ai_audit_document`, `ai_extract_palette`, `ai_eval_script`).
- 149 structured Illustrator operations across 19 categories via dual ES3 ExtendScript engine (`jsx/engine.jsx` + `jsx/engine_ext.jsx`).
- Native SVG `<path d="...">` parser (`M/L/H/V/C/S/Q/T/Z`) creating editable Illustrator `PathItem` and `CompoundPathItem` vectors in top-down artboard coordinates.
- Pure-Rust image palette extractor (`ai_extract_palette` & `illustrator-mcp palette`) and artboard contact-sheet stitcher (`ai_render_artboards_sheet`).
- Hybrid 2-tier Illustrator bridge: embedded live CEP panel (`com.illustratormcp.bridge` on loopback port `48731`) plus zero-setup Windows COM (`Illustrator.Application.<major>.DoJavaScriptFile`) and macOS `osascript` fallback.
- Auto-discovery of Adobe Illustrator installations (including Illustrator 2027 / major `31`), one-command `install` / `uninstall` / `configure` / `doctor` CLI, and Windows CI/Release automation.
