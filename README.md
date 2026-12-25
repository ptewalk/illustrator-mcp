# illustrator-mcp

[![CI](https://github.com/ptewalk/illustrator-mcp/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/ptewalk/illustrator-mcp/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/ptewalk/illustrator-mcp?label=release&display_name=tag&color=22c55e&v=0.1.0)](https://github.com/ptewalk/illustrator-mcp/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

An open-source, single-binary **Rust** Model Context Protocol (MCP) server, pure-Rust image palette extractor, and live hybrid bridge for **Adobe Illustrator** (2024–2027+, Windows & macOS).

Built so anyone with Adobe Illustrator and an AI assistant (Claude, Codex, Cursor, Windsurf, Antigravity) can construct editable, print- and web-ready vector artwork, brand systems, UI kits, icons, and posters directly from prompts — with zero cloud lock-in, zero runtime dependencies, and full MIT openness.

## Highlights

- **Single Native Rust Binary (~2.8 MB):** Zero Node.js or Python runtime dependencies. The CEP Live Panel and full dual-module ES3 Illustrator engine are embedded directly inside the binary.
- **16 MCP Tools & 149 Structured Operations across 19 Categories:** Covers documents, artboards, layers, shapes, Bezier & SVG paths, fills/strokes/gradients, swatches (RGB/CMYK/Spot/Gradient), typography, transforms & alignment, groups & clipping masks, placed images & native Image Trace, symbols, Live Effects XML, 9 Pathfinder boolean operations, menu commands, multi-format exports (`PNG`, `JPEG`, `SVG`, `PDF`, `EPS`), document QA auditing, and high-level vector design macros.
- **Native SVG `<path d="...">` to Illustrator Bezier Parser (`path.from_svg_d`):** Parses `M/m`, `L/l`, `H/h`, `V/v`, `C/c`, `S/s`, `Q/q`, `T/t`, and `Z/z` commands into editable native `PathItem` and multi-subpath `CompoundPathItem` vectors with exact anchor handles and top-down artboard coordinates.
- **Pure-Rust Reference Image Palette Extractor (`ai_extract_palette` / `illustrator-mcp palette`):** Extracts frequency-ranked dominant color palettes directly from PNG/JPEG reference imagery in Rust — or audits every fill, stroke, and text color inside the active Illustrator document.
- **Hybrid 2-Tier Adobe Illustrator Bridge:**
  1. **Live CEP Panel (`127.0.0.1:48731`)** — Sub-15 ms execution inside Adobe Illustrator with one-time per-session engine bootstrap, zero focus stealing, and automatic multi-version session routing (`2024`–`2027+`). Runs on port `48731` so it coexists seamlessly with [`ae-mcp`](https://github.com/ptewalk/ae-mcp) (`48721`).
  2. **Zero-Setup Native Host Fallback (Windows COM `Illustrator.Application.<major>.DoJavaScriptFile` / macOS `osascript`)** — Works immediately out of the box even before opening the CEP panel, targeting the exact Illustrator release year (e.g. Illustrator 2027 → major `31`).
- **Built-in Visual QA & Print/Web Auditing:**
  - `ai_render_preview` — Exports active or indexed artboards to PNG/JPEG with optional inline MCP `image` content blocks for vision models.
  - `ai_render_artboards_sheet` — Exports multiple or all artboards in one Illustrator call and stitches a contact-sheet grid natively in Rust.
  - `ai_audit_document` — Flags empty layers, missing linked images, overset area text frames, stray single-point paths, and complete font inventory.
- **6 Built-in Vector Design Macros (`design.*`):** Swiss guide grid layouts (`create_grid_layout`), full-artboard multi-stop gradient backdrops (`create_gradient_backdrop`), modern shadowed UI/poster cards (`create_card`), double-ring vector emblems (`create_badge`), labeled brand palette boards (`create_color_swatches_sheet`), and balanced brand mark + title + tagline lockups (`create_logo_lockup`).
- **Ergonomic Top-Down Coordinates & Safety:** Automatically translates intuitive top-left `(x, y)` artboard coordinates to Illustrator's bottom-up native space (with optional `coordSpace: "native"`), executes `ai_batch` atomically in a single round-trip, and keeps raw `ai_eval_script` disabled by default.

## Quick Start

### 1. Download Binary or Build from Source

Download a prebuilt Windows (`x86_64`) archive from [GitHub Releases](https://github.com/ptewalk/illustrator-mcp/releases), or build from source on Windows/macOS (Rust 1.80+):

```bash
git clone https://github.com/ptewalk/illustrator-mcp.git
cd illustrator-mcp
cargo build --release
```

Compiled binary paths:
- Windows: `target/release/illustrator-mcp.exe`
- macOS: `target/release/illustrator-mcp`

### 2. Install the Embedded Illustrator Bridge

```bash
illustrator-mcp install
```

This single command:
- Extracts the embedded CEP Live Panel (`com.illustratormcp.bridge`) into Adobe's per-user CEP extensions directory (no administrator privileges required).
- Enables `PlayerDebugMode=1` for `CSXS.9`–`CSXS.15` (Windows Registry / macOS `defaults`).

Restart Adobe Illustrator and open **Window → Extensions → Illustrator MCP Bridge** for sub-15 ms live execution (or use immediately via automatic Windows COM / macOS `osascript` fallback).

### 3. Configure Your AI Client

Generate or write the configuration automatically for Codex, Claude Desktop, Cursor, or Antigravity:

```bash
illustrator-mcp configure --client codex --illustrator-version 2027 --write
illustrator-mcp configure --client claude --illustrator-version 2027 --write
illustrator-mcp configure --client cursor --illustrator-version 2027 --write
illustrator-mcp configure --client antigravity --illustrator-version 2027 --write
```

Manual JSON configuration (Claude Desktop / Cursor / Antigravity):

```json
{
  "mcpServers": {
    "illustrator-mcp": {
      "command": "C:/path/to/illustrator-mcp.exe",
      "args": ["serve", "--illustrator-version", "2027", "--port", "48731"]
    }
  }
}
```

Manual TOML configuration (Codex `~/.codex/config.toml`):

```toml
[mcp_servers.illustrator_mcp]
command = "C:\\path\\to\\illustrator-mcp.exe"
args = ["serve", "--port", "48731", "--illustrator-version", "2027"]
```

### 4. Verify Installation & Extract a Palette

```bash
illustrator-mcp versions
illustrator-mcp doctor --illustrator-version 2027 --ping
illustrator-mcp palette ./reference.png --max-colors 6
```

## Example: Brand & Vector Poster Workflow

1. Call `ai_extract_palette` on a moodboard/reference image (`imagePath`) → receives ranked hex brand colors in pure Rust.
2. Call `ai_batch` to create an RGB or CMYK document (`doc.new`), generate a Swiss guide grid (`design.create_grid_layout`), lay down a multi-stop gradient backdrop (`design.create_gradient_backdrop`), import custom SVG vector iconography (`path.from_svg_d`), combine shapes with Pathfinder (`pathfinder.unite` / `pathfinder.minus_front`), build a logo lockup (`design.create_logo_lockup`), and add a labeled swatch board (`design.create_color_swatches_sheet`).
3. Call `ai_audit_document` to verify zero overset text, zero stray points, and zero missing links.
4. Call `ai_render_preview` or `ai_render_artboards_sheet` (`returnImage: true`) to inspect every artboard visually.
5. Call `ai_save_document` and `ai_export` (`svg`, `pdf`, `png`, `eps`) to deliver editable and production-ready outputs.

## MCP Tools (16)

| Tool | Description |
| :--- | :--- |
| `ai_status` | Live bridge status, connected CEP sessions, installed/running Illustrator versions, and optional live ping |
| `ai_set_target` | Switch target Illustrator version year (e.g. `2026`, `2027`), executable path, or transport (`auto`, `cep`, `cli`) |
| `ai_catalog` | Search all 149 structured operations and parameter schemas by keyword or category |
| `ai_document_info` | Active or named document metadata, color space, ruler units, artboards, layers, swatches, and selection count |
| `ai_open_document` | Validate and open an `.ai`, `.svg`, `.eps`, or `.pdf` file in Adobe Illustrator |
| `ai_save_document` | Save active `.ai` in place or Save As (creates parent directories automatically) |
| `ai_export` | Export active or specified artboard to `png`, `jpg`, `svg`, `pdf`, or `eps` |
| `ai_layer_tree` | Inspect full hierarchical layer, sublayer, and `pageItem` tree with bounds, fills, strokes, and text |
| `ai_selection_info` | Inspect all currently selected items with exact artboard-space bounds, fills, strokes, and typography |
| `ai_do` | Execute a single structured operation with automatic canvas redraw |
| `ai_batch` | Execute up to hundreds of Illustrator operations atomically in a single round-trip |
| `ai_render_preview` | Export an artboard to PNG or JPEG for visual QA with optional inline MCP `image` output |
| `ai_render_artboards_sheet` | Export multiple or all artboards and stitch a contact-sheet grid natively in Rust |
| `ai_audit_document` | Audit for empty layers, missing linked images, overset area text, stray points, and font inventory |
| `ai_extract_palette` | Extract dominant colors from a reference PNG/JPEG in pure Rust, or audit colors across the active document |
| `ai_eval_script` | Optional raw ExtendScript escape hatch (disabled unless started with `--allow-eval`) |

## Operation Categories (149 Operations across 19 Categories)

| Category | Count | Highlights |
| :--- | :---: | :--- |
| `doc` | 14 | `new`, `open`, `save`, `save_as_pdf`, `save_as_eps`, `close`, `activate`, `list`, `info`, `fit_artboard_to_artwork`, `rasterize`, `undo`, `redo`, `redraw` |
| `item` | 14 | `info`, `list`, `find`, `delete`, `duplicate`, `rename`, `set_props`, `move_to_layer`, `reorder`, `select`, `deselect_all`, `select_all`, `bounds`, `selection.info` |
| `path` | 11 | `create`, `from_svg_d`, `compound_create`, `compound_release`, `set_points`, `smooth`, `simplify`, `offset`, `join`, `close`, `reverse` |
| `text` | 11 | `create_point`, `create_area`, `create_on_path`, `set_content`, `set_style`, `set_range_style`, `create_outlines`, `fit_box`, `list_fonts`, `replace_font`, `check_overset` |
| `layer` | 10 | `list`, `tree`, `create`, `create_sublayer`, `delete`, `rename`, `set_props`, `reorder`, `duplicate`, `clear` |
| `transform` | 9 | `move`, `scale`, `rotate`, `reflect`, `shear`, `set_bounds`, `align_to_artboard`, `align_items`, `distribute_items` |
| `pathfinder` | 9 | `unite`, `minus_front`, `intersect`, `exclude`, `divide`, `trim`, `merge`, `outline`, `minus_back` |
| `artboard` | 8 | `list`, `add`, `remove`, `set_active`, `set_rect`, `rename`, `duplicate`, `fit_to_selection` |
| `shape` | 8 | `rect`, `rounded_rect`, `ellipse`, `polygon`, `star`, `line`, `arc`, `grid` |
| `style` | 8 | `set_fill`, `set_stroke`, `set_opacity`, `set_blend_mode`, `set_gradient_fill`, `clear_fill`, `clear_stroke`, `apply_graphic_style` |
| `swatch` | 8 | `list`, `create_rgb`, `create_cmyk`, `create_spot`, `create_gradient`, `delete`, `list_groups`, `create_group` |
| `effect` | 8 | `apply_drop_shadow`, `apply_gaussian_blur`, `apply_outer_glow`, `apply_inner_glow`, `apply_feather`, `apply_round_corners`, `apply_live_effect_xml`, `expand_appearance` |
| `export` | 6 | `png`, `jpg`, `svg`, `pdf`, `eps`, `all_artboards_png` |
| `design` | 6 | `create_grid_layout`, `create_gradient_backdrop`, `create_card`, `create_badge`, `create_color_swatches_sheet`, `create_logo_lockup` |
| `group` | 5 | `create`, `ungroup`, `add_items`, `clip_mask_create`, `clip_mask_release` |
| `image` | 5 | `place`, `embed`, `relink`, `list_placed`, `trace` (native Image Trace vectorization) |
| `symbol` | 5 | `list`, `create`, `place`, `break_link`, `delete` |
| `menu` | 2 | `execute`, `list_common` |
| `audit` | 2 | `document`, `palette` |

## Architecture

```text
AI Client (Codex / Claude / Cursor / Antigravity)
        │  MCP JSON-RPC 2.0 (stdio)
        ▼
┌──────────────────────────────────────────────────────────┐
│                 illustrator-mcp (Rust)                   │
│  ┌────────────┐  ┌──────────────────┐  ┌──────────────┐  │
│  │ MCP Server │  │ Contact Sheet QA │  │ Palette Rust │  │
│  └─────┬──────┘  └──────────────────┘  └──────────────┘  │
│        ▼                                                 │
│  ┌────────────────────────────────────────────────────┐  │
│  │                Hybrid Bridge Router                │  │
│  └───────────┬────────────────────────────┬───────────┘  │
└──────────────┼────────────────────────────┼──────────────┘
               │ HTTP 127.0.0.1:48731       │ COM DoJavaScriptFile / osascript
               ▼                            ▼
        CEP Live Panel              Zero-Setup Host Fallback
        (Sub-15 ms, cached)         (Targets exact Illustrator year)
               │                            │
               └─────────────┬──────────────┘
                             ▼
      Adobe Illustrator (Dual ES3 Engine + SVG Bezier Parser)
```

## CLI Reference

| Command | Description |
| :--- | :--- |
| `illustrator-mcp serve` | Start MCP stdio server and loopback CEP bridge |
| `illustrator-mcp install` | Install embedded CEP panel and enable CSXS debug mode |
| `illustrator-mcp uninstall` | Remove installed CEP bridge extension |
| `illustrator-mcp configure --client <name> [--write]` | Print or write client config (`codex`, `claude`, `cursor`, `antigravity`) |
| `illustrator-mcp versions` | List installed Adobe Illustrator versions and running state |
| `illustrator-mcp palette <image_path>` | Extract dominant hex color palette from a PNG/JPEG in pure Rust |
| `illustrator-mcp doctor [--ping]` | Verify installations, CEP panel, registry/defaults, and live Illustrator ping |

### `serve` Flags & Environment Variables

| Flag | Env Var | Default | Description |
| :--- | :--- | :--- | :--- |
| `--illustrator-version` | `ILLUSTRATOR_MCP_VERSION` | auto | Target Illustrator release year (e.g. `2027`) |
| `--illustrator-exe` | `ILLUSTRATOR_MCP_EXE` | auto | Explicit path to `Illustrator.exe` or macOS binary |
| `--port` | `ILLUSTRATOR_MCP_PORT` | `48731` | Loopback port for the CEP live bridge |
| `--transport` | `ILLUSTRATOR_MCP_TRANSPORT` | `auto` | Bridge transport (`auto`, `cep`, `cli`) |
| `--allow-eval` | `ILLUSTRATOR_MCP_ALLOW_EVAL` | `false` | Enable raw `ai_eval_script` tool |
| `--timeout-ms` | — | `60000` | Default operation timeout in milliseconds |

## Security

- The local CEP bridge binds strictly to `127.0.0.1` (loopback only).
- Raw `ai_eval_script` execution is disabled by default and requires explicit `--allow-eval` opt-in.
- All file writes and exports create missing parent directories safely and validate target inputs before invoking Illustrator.

## License

MIT License — see [LICENSE](LICENSE).
