use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
pub struct OperationSpec {
    pub operation: &'static str,
    pub category: &'static str,
    pub summary: &'static str,
    pub args: &'static str,
}

const OPERATIONS: &[OperationSpec] = &[
    OperationSpec { operation: "doc.new", category: "doc", summary: "Create new RGB or CMYK Illustrator document", args: "{ width?, height?, artboards?, colorSpace?: rgb|cmyk, artboardName? }" },
    OperationSpec { operation: "doc.open", category: "doc", summary: "Open existing .ai, .svg, .eps, or .pdf file", args: "{ path: string }" },
    OperationSpec { operation: "doc.save", category: "doc", summary: "Save active document or Save As .ai", args: "{ doc?, path?, pdfCompatible?: bool, compressed?: bool }" },
    OperationSpec { operation: "doc.save_as_pdf", category: "doc", summary: "Save active document as Adobe PDF", args: "{ doc?, path: string, preset?, preserveEditability?: bool }" },
    OperationSpec { operation: "doc.save_as_eps", category: "doc", summary: "Save active document as Illustrator EPS", args: "{ doc?, path: string }" },
    OperationSpec { operation: "doc.close", category: "doc", summary: "Close active or named document", args: "{ doc?, save?: bool }" },
    OperationSpec { operation: "doc.activate", category: "doc", summary: "Switch active open document", args: "{ doc: string|number }" },
    OperationSpec { operation: "doc.list", category: "doc", summary: "List all open Illustrator documents", args: "{}" },
    OperationSpec { operation: "doc.info", category: "doc", summary: "Return full document metadata, artboards, and layers", args: "{ doc? }" },
    OperationSpec { operation: "doc.fit_artboard_to_artwork", category: "doc", summary: "Fit artboard bounds to selected artwork", args: "{ doc?, artboardIndex? }" },
    OperationSpec { operation: "doc.rasterize", category: "doc", summary: "Rasterize page item in place", args: "{ doc?, item, resolution?, transparency?: bool, name? }" },
    OperationSpec { operation: "doc.undo", category: "doc", summary: "Undo last Illustrator operation", args: "{}" },
    OperationSpec { operation: "doc.redo", category: "doc", summary: "Redo last undone Illustrator operation", args: "{}" },
    OperationSpec { operation: "doc.redraw", category: "doc", summary: "Force immediate canvas redraw", args: "{}" },

    OperationSpec { operation: "artboard.list", category: "artboard", summary: "List all artboards and bounds", args: "{ doc? }" },
    OperationSpec { operation: "artboard.add", category: "artboard", summary: "Add a new artboard next to existing ones", args: "{ doc?, width?, height?, gap?, left?, top?, name? }" },
    OperationSpec { operation: "artboard.remove", category: "artboard", summary: "Delete artboard by index", args: "{ doc?, index: number }" },
    OperationSpec { operation: "artboard.set_active", category: "artboard", summary: "Select active artboard index", args: "{ doc?, index: number }" },
    OperationSpec { operation: "artboard.set_rect", category: "artboard", summary: "Resize or reposition artboard rectangle", args: "{ doc?, index?, width?, height?, rect?: [l,t,r,b] }" },
    OperationSpec { operation: "artboard.rename", category: "artboard", summary: "Rename artboard", args: "{ doc?, index?, name: string }" },
    OperationSpec { operation: "artboard.duplicate", category: "artboard", summary: "Create identically sized artboard copy", args: "{ doc?, index?, gap?, name? }" },
    OperationSpec { operation: "artboard.fit_to_selection", category: "artboard", summary: "Fit artboard tightly to current selection", args: "{ doc?, index? }" },

    OperationSpec { operation: "layer.list", category: "layer", summary: "List top-level layers and counts", args: "{ doc? }" },
    OperationSpec { operation: "layer.tree", category: "layer", summary: "Return nested layer, sublayer, and pageItem hierarchy", args: "{ doc?, includeItems?: bool }" },
    OperationSpec { operation: "layer.create", category: "layer", summary: "Create new top-level layer", args: "{ doc?, name?, visible?, locked?, printable?, opacity?, atBottom?: bool }" },
    OperationSpec { operation: "layer.create_sublayer", category: "layer", summary: "Create nested sublayer inside parent layer", args: "{ doc?, parent, name? }" },
    OperationSpec { operation: "layer.delete", category: "layer", summary: "Remove layer and its items", args: "{ doc?, layer }" },
    OperationSpec { operation: "layer.rename", category: "layer", summary: "Rename layer", args: "{ doc?, layer, name: string }" },
    OperationSpec { operation: "layer.set_props", category: "layer", summary: "Set visibility, lock, printable, opacity, and blend mode", args: "{ doc?, layer, name?, visible?, locked?, printable?, opacity?, blendMode? }" },
    OperationSpec { operation: "layer.reorder", category: "layer", summary: "Change layer z-order (front, back, forward, backward)", args: "{ doc?, layer, position: front|back|forward|backward }" },
    OperationSpec { operation: "layer.duplicate", category: "layer", summary: "Duplicate layer and all items inside it", args: "{ doc?, layer, newName? }" },
    OperationSpec { operation: "layer.clear", category: "layer", summary: "Remove all items inside a layer", args: "{ doc?, layer }" },

    OperationSpec { operation: "shape.rect", category: "shape", summary: "Create rectangle in top-down artboard or native space", args: "{ doc?, layer?, x, y, width, height, fill?, stroke?, strokeWidth?, opacity?, blendMode?, name?, coordSpace? }" },
    OperationSpec { operation: "shape.rounded_rect", category: "shape", summary: "Create rounded rectangle with corner radius", args: "{ doc?, layer?, x, y, width, height, radius?, radiusX?, radiusY?, fill?, stroke?, strokeWidth?, name? }" },
    OperationSpec { operation: "shape.ellipse", category: "shape", summary: "Create circle or ellipse by center (cx,cy,radius) or box (x,y,width,height)", args: "{ doc?, layer?, cx?, cy?, radius?, x?, y?, width?, height?, fill?, stroke?, strokeWidth?, name? }" },
    OperationSpec { operation: "shape.polygon", category: "shape", summary: "Create regular N-sided polygon", args: "{ doc?, layer?, cx, cy, radius, sides?, fill?, stroke?, strokeWidth?, name? }" },
    OperationSpec { operation: "shape.star", category: "shape", summary: "Create N-pointed vector star", args: "{ doc?, layer?, cx, cy, outerRadius, innerRadius?, points?, fill?, stroke?, strokeWidth?, name? }" },
    OperationSpec { operation: "shape.line", category: "shape", summary: "Create vector line segment between two points", args: "{ doc?, layer?, x1, y1, x2, y2, stroke?, strokeWidth?, strokeCap?, strokeDashes?, name? }" },
    OperationSpec { operation: "shape.arc", category: "shape", summary: "Create curved vector arc between startAngle and endAngle", args: "{ doc?, layer?, cx, cy, radius, startAngle, endAngle, segments?, closed?, fill?, stroke?, strokeWidth?, name? }" },
    OperationSpec { operation: "shape.grid", category: "shape", summary: "Create grouped vector grid of rows and columns", args: "{ doc?, layer?, x, y, width, height, cols, rows, stroke?, strokeWidth?, name? }" },

    OperationSpec { operation: "path.create", category: "path", summary: "Create custom editable Bezier PathItem from anchor and handle points", args: "{ doc?, layer?, points: ([x,y]|{anchor,left?,right?,smooth?})[], closed?: bool, fill?, stroke?, strokeWidth?, name? }" },
    OperationSpec { operation: "path.from_svg_d", category: "path", summary: "Parse SVG path d string (M/L/H/V/C/S/Q/T/Z) into native Illustrator Bezier paths or CompoundPath", args: "{ doc?, layer?, d: string, offsetX?, offsetY?, scale?, fill?, stroke?, strokeWidth?, name? }" },
    OperationSpec { operation: "path.compound_create", category: "path", summary: "Combine selected/listed paths into a CompoundPathItem", args: "{ doc?, items, name? }" },
    OperationSpec { operation: "path.compound_release", category: "path", summary: "Release a CompoundPathItem back into separate paths", args: "{ doc?, item }" },
    OperationSpec { operation: "path.set_points", category: "path", summary: "Replace all points on an existing PathItem", args: "{ doc?, item, points: [x,y][], closed? }" },
    OperationSpec { operation: "path.smooth", category: "path", summary: "Smooth corner anchors into Catmull-style smooth Bezier handles", args: "{ doc?, item, tension? }" },
    OperationSpec { operation: "path.simplify", category: "path", summary: "Run Illustrator simplify on path", args: "{ doc?, item }" },
    OperationSpec { operation: "path.offset", category: "path", summary: "Apply Offset Path live effect with optional expand", args: "{ doc?, item, offset: number, joinType?, miterLimit?, expand?: bool }" },
    OperationSpec { operation: "path.join", category: "path", summary: "Join open endpoints of listed paths", args: "{ doc?, items }" },
    OperationSpec { operation: "path.close", category: "path", summary: "Close or open path contour", args: "{ doc?, item, closed?: bool }" },
    OperationSpec { operation: "path.reverse", category: "path", summary: "Reverse anchor point direction along path", args: "{ doc?, item }" },

    OperationSpec { operation: "style.set_fill", category: "style", summary: "Set fill color (hex, RGB, CMYK, swatch, or none)", args: "{ doc?, item?, items?, color }" },
    OperationSpec { operation: "style.set_stroke", category: "style", summary: "Set stroke color, width, cap, join, and dash pattern", args: "{ doc?, item?, items?, color?, width?, cap?, join?, dashes? }" },
    OperationSpec { operation: "style.set_opacity", category: "style", summary: "Set item opacity (0-100)", args: "{ doc?, item?, items?, opacity: number }" },
    OperationSpec { operation: "style.set_blend_mode", category: "style", summary: "Set item blend mode (normal, multiply, screen, overlay, etc.)", args: "{ doc?, item?, items?, mode: string }" },
    OperationSpec { operation: "style.set_gradient_fill", category: "style", summary: "Create and assign multi-stop linear or radial gradient fill", args: "{ doc?, item, name?, type?: linear|radial, angle?, stops: { color, position, opacity?, midPoint? }[] }" },
    OperationSpec { operation: "style.clear_fill", category: "style", summary: "Remove fill from items", args: "{ doc?, item?, items? }" },
    OperationSpec { operation: "style.clear_stroke", category: "style", summary: "Remove stroke from items", args: "{ doc?, item?, items? }" },
    OperationSpec { operation: "style.apply_graphic_style", category: "style", summary: "Apply named Graphic Style to items", args: "{ doc?, item?, items?, styleName: string }" },

    OperationSpec { operation: "swatch.list", category: "swatch", summary: "List all document swatches and color values", args: "{ doc? }" },
    OperationSpec { operation: "swatch.create_rgb", category: "swatch", summary: "Create named RGB swatch", args: "{ doc?, name: string, color?: string|[r,g,b], r?, g?, b? }" },
    OperationSpec { operation: "swatch.create_cmyk", category: "swatch", summary: "Create named CMYK print swatch", args: "{ doc?, name: string, c, m, y, k }" },
    OperationSpec { operation: "swatch.create_spot", category: "swatch", summary: "Create named Spot color swatch", args: "{ doc?, name: string, color }" },
    OperationSpec { operation: "swatch.create_gradient", category: "swatch", summary: "Create reusable multi-stop gradient swatch", args: "{ doc?, name: string, type?: linear|radial, stops: { color, position }[] }" },
    OperationSpec { operation: "swatch.delete", category: "swatch", summary: "Delete swatch by name", args: "{ doc?, name: string }" },
    OperationSpec { operation: "swatch.list_groups", category: "swatch", summary: "List swatch color groups", args: "{ doc? }" },
    OperationSpec { operation: "swatch.create_group", category: "swatch", summary: "Create swatch group from swatch names", args: "{ doc?, name: string, swatches?: string[] }" },

    OperationSpec { operation: "text.create_point", category: "text", summary: "Create styled point text frame", args: "{ doc?, layer?, x, y, text: string, font?, fontSize?, fill?, stroke?, strokeWidth?, tracking?, leading?, justification?, allCaps?, name? }" },
    OperationSpec { operation: "text.create_area", category: "text", summary: "Create wrapping paragraph area text frame", args: "{ doc?, layer?, x, y, width, height, text: string, font?, fontSize?, fill?, leading?, justification?, name? }" },
    OperationSpec { operation: "text.create_on_path", category: "text", summary: "Flow text along an existing PathItem", args: "{ doc?, layer?, pathItem, text: string, font?, fontSize?, fill?, name? }" },
    OperationSpec { operation: "text.set_content", category: "text", summary: "Update text frame string content", args: "{ doc?, item, text: string }" },
    OperationSpec { operation: "text.set_style", category: "text", summary: "Update font, size, color, tracking, leading, and alignment", args: "{ doc?, item, text?, font?, fontSize?, fill?, stroke?, strokeWidth?, tracking?, leading?, horizontalScale?, verticalScale?, baselineShift?, allCaps?, justification? }" },
    OperationSpec { operation: "text.set_range_style", category: "text", summary: "Style character index range inside text frame", args: "{ doc?, item, start: number, end: number, font?, fontSize?, fill?, tracking? }" },
    OperationSpec { operation: "text.create_outlines", category: "text", summary: "Convert live text frame into editable vector outlines", args: "{ doc?, item, name? }" },
    OperationSpec { operation: "text.fit_box", category: "text", summary: "Scale text down proportionally to fit maxWidth", args: "{ doc?, item, maxWidth: number }" },
    OperationSpec { operation: "text.list_fonts", category: "text", summary: "Search installed Illustrator text fonts", args: "{ query?: string, limit?: number }" },
    OperationSpec { operation: "text.replace_font", category: "text", summary: "Replace PostScript font across all text frames in document", args: "{ doc?, fromFont: string, toFont: string }" },
    OperationSpec { operation: "text.check_overset", category: "text", summary: "Detect overflowing area text frames", args: "{ doc? }" },

    OperationSpec { operation: "transform.move", category: "transform", summary: "Translate items by (dx, dy) in artboard or native space", args: "{ doc?, item?, items?, dx, dy, coordSpace? }" },
    OperationSpec { operation: "transform.scale", category: "transform", summary: "Scale items by percentage around center", args: "{ doc?, item?, items?, scale?, scaleX?, scaleY?, scaleStrokes?: bool }" },
    OperationSpec { operation: "transform.rotate", category: "transform", summary: "Rotate items by degrees around center", args: "{ doc?, item?, items?, angle: number }" },
    OperationSpec { operation: "transform.reflect", category: "transform", summary: "Mirror items horizontally or vertically", args: "{ doc?, item?, items?, axis?: horizontal|vertical }" },
    OperationSpec { operation: "transform.shear", category: "transform", summary: "Apply skew/shear transform angle", args: "{ doc?, item?, items?, angle: number }" },
    OperationSpec { operation: "transform.set_bounds", category: "transform", summary: "Set exact position and width/height on item", args: "{ doc?, item, x, y, width?, height? }" },
    OperationSpec { operation: "transform.align_to_artboard", category: "transform", summary: "Align items relative to artboard edges or center", args: "{ doc?, item?, items?, horizontal?: left|center|right|none, vertical?: top|center|bottom|none, margin? }" },
    OperationSpec { operation: "transform.align_items", category: "transform", summary: "Align multiple items to shared edge or center", args: "{ doc?, items, mode: left|right|center_x|top|bottom|center_y }" },
    OperationSpec { operation: "transform.distribute_items", category: "transform", summary: "Distribute items evenly or with fixed gap", args: "{ doc?, items, axis?: horizontal|vertical, gap? }" },

    OperationSpec { operation: "group.create", category: "group", summary: "Group items into a named GroupItem", args: "{ doc?, layer?, items, name? }" },
    OperationSpec { operation: "group.ungroup", category: "group", summary: "Ungroup GroupItem children back to parent", args: "{ doc?, item }" },
    OperationSpec { operation: "group.add_items", category: "group", summary: "Move additional items into an existing group", args: "{ doc?, group, items }" },
    OperationSpec { operation: "group.clip_mask_create", category: "group", summary: "Create clipping mask group from maskItem and content items", args: "{ doc?, layer?, maskItem, items, name? }" },
    OperationSpec { operation: "group.clip_mask_release", category: "group", summary: "Release clipping mask on group", args: "{ doc?, item }" },

    OperationSpec { operation: "item.info", category: "item", summary: "Inspect detailed geometry, fill, stroke, and text info for one item", args: "{ doc?, item }" },
    OperationSpec { operation: "item.list", category: "item", summary: "List pageItems in document or specific layer", args: "{ doc?, layer?, limit? }" },
    OperationSpec { operation: "item.find", category: "item", summary: "Search pageItems by name substring and/or typename", args: "{ doc?, query?, typename? }" },
    OperationSpec { operation: "item.delete", category: "item", summary: "Delete one or multiple pageItems", args: "{ doc?, item?, items? }" },
    OperationSpec { operation: "item.duplicate", category: "item", summary: "Duplicate item with optional rename and offset", args: "{ doc?, item, newName?, dx?, dy? }" },
    OperationSpec { operation: "item.rename", category: "item", summary: "Rename pageItem", args: "{ doc?, item, name: string }" },
    OperationSpec { operation: "item.set_props", category: "item", summary: "Set hidden, locked, opacity, or name on item", args: "{ doc?, item, name?, hidden?, locked?, opacity? }" },
    OperationSpec { operation: "item.move_to_layer", category: "item", summary: "Move items into target layer", args: "{ doc?, item?, items?, layer }" },
    OperationSpec { operation: "item.reorder", category: "item", summary: "Change item stacking order (front, back, forward, backward)", args: "{ doc?, item, position: front|back|forward|backward }" },
    OperationSpec { operation: "item.select", category: "item", summary: "Select specified items", args: "{ doc?, item?, items? }" },
    OperationSpec { operation: "item.deselect_all", category: "item", summary: "Clear document selection", args: "{ doc? }" },
    OperationSpec { operation: "item.select_all", category: "item", summary: "Select all unlocked items", args: "{ doc? }" },
    OperationSpec { operation: "item.bounds", category: "item", summary: "Read geometric and visible bounds in artboard space", args: "{ doc?, item, artboardIndex? }" },
    OperationSpec { operation: "selection.info", category: "item", summary: "Inspect all currently selected items", args: "{ doc? }" },

    OperationSpec { operation: "image.place", category: "image", summary: "Place raster/vector image on canvas with optional resize and embed", args: "{ doc?, layer?, path: string, x?, y?, width?, height?, embed?: bool, name? }" },
    OperationSpec { operation: "image.embed", category: "image", summary: "Embed linked PlacedItem into document", args: "{ doc?, item }" },
    OperationSpec { operation: "image.relink", category: "image", summary: "Relink PlacedItem to new file path", args: "{ doc?, item, path: string }" },
    OperationSpec { operation: "image.list_placed", category: "image", summary: "List all linked images and missing link status", args: "{ doc? }" },
    OperationSpec { operation: "image.trace", category: "image", summary: "Vectorize placed/raster image via native Illustrator Image Trace", args: "{ doc?, item, preset?, maxColors?, threshold?, ignoreWhite?: bool, fills?: bool, strokes?: bool, expand?: bool, name? }" },

    OperationSpec { operation: "symbol.list", category: "symbol", summary: "List all symbols in document", args: "{ doc? }" },
    OperationSpec { operation: "symbol.create", category: "symbol", summary: "Register artwork item as reusable Symbol", args: "{ doc?, item, name? }" },
    OperationSpec { operation: "symbol.place", category: "symbol", summary: "Place instance of named Symbol at coordinates", args: "{ doc?, layer?, symbol: string, x?, y?, name? }" },
    OperationSpec { operation: "symbol.break_link", category: "symbol", summary: "Break symbol instance link to edit vector artwork", args: "{ doc?, item }" },
    OperationSpec { operation: "symbol.delete", category: "symbol", summary: "Delete symbol definition by name", args: "{ doc?, name: string }" },

    OperationSpec { operation: "effect.apply_drop_shadow", category: "effect", summary: "Apply live Adobe Drop Shadow effect", args: "{ doc?, item?, items?, blur?, dx?, dy?, opacity? }" },
    OperationSpec { operation: "effect.apply_gaussian_blur", category: "effect", summary: "Apply live Adobe Gaussian Blur effect", args: "{ doc?, item?, items?, radius? }" },
    OperationSpec { operation: "effect.apply_outer_glow", category: "effect", summary: "Apply live Adobe Outer Glow effect", args: "{ doc?, item?, items?, blur?, opacity? }" },
    OperationSpec { operation: "effect.apply_inner_glow", category: "effect", summary: "Apply live Adobe Inner Glow effect", args: "{ doc?, item?, items?, blur?, opacity? }" },
    OperationSpec { operation: "effect.apply_feather", category: "effect", summary: "Apply live Adobe Feather edge softening", args: "{ doc?, item?, items?, radius? }" },
    OperationSpec { operation: "effect.apply_round_corners", category: "effect", summary: "Apply live Adobe Round Corners effect", args: "{ doc?, item?, items?, radius? }" },
    OperationSpec { operation: "effect.apply_live_effect_xml", category: "effect", summary: "Apply any Illustrator LiveEffect XML string directly", args: "{ doc?, item?, items?, xml: string }" },
    OperationSpec { operation: "effect.expand_appearance", category: "effect", summary: "Expand live appearance and effects into native paths", args: "{ doc?, item?, items? }" },

    OperationSpec { operation: "pathfinder.unite", category: "pathfinder", summary: "Boolean unite / merge overlapping shapes", args: "{ doc?, items, expand?: bool }" },
    OperationSpec { operation: "pathfinder.minus_front", category: "pathfinder", summary: "Boolean subtract front shapes from back shape", args: "{ doc?, items, expand?: bool }" },
    OperationSpec { operation: "pathfinder.intersect", category: "pathfinder", summary: "Boolean keep intersection of shapes", args: "{ doc?, items, expand?: bool }" },
    OperationSpec { operation: "pathfinder.exclude", category: "pathfinder", summary: "Boolean exclude overlapping regions", args: "{ doc?, items, expand?: bool }" },
    OperationSpec { operation: "pathfinder.divide", category: "pathfinder", summary: "Split overlapping artwork into separate faces", args: "{ doc?, items, expand?: bool }" },
    OperationSpec { operation: "pathfinder.trim", category: "pathfinder", summary: "Remove hidden overlapping artwork areas", args: "{ doc?, items, expand?: bool }" },
    OperationSpec { operation: "pathfinder.merge", category: "pathfinder", summary: "Merge adjacent areas of identical fill color", args: "{ doc?, items, expand?: bool }" },
    OperationSpec { operation: "pathfinder.outline", category: "pathfinder", summary: "Convert artwork into hairline stroke outline segments", args: "{ doc?, items, expand?: bool }" },
    OperationSpec { operation: "pathfinder.minus_back", category: "pathfinder", summary: "Subtract back shapes from front shape", args: "{ doc?, items, expand?: bool }" },

    OperationSpec { operation: "menu.execute", category: "menu", summary: "Execute any Illustrator menu command string", args: "{ command: string }" },
    OperationSpec { operation: "menu.list_common", category: "menu", summary: "List commonly used Illustrator menu command strings", args: "{}" },

    OperationSpec { operation: "export.png", category: "export", summary: "Export active or specified artboard to PNG24", args: "{ doc?, artboardIndex?, outPath: string, scale?, transparency?: bool, artboardClipping?: bool }" },
    OperationSpec { operation: "export.jpg", category: "export", summary: "Export active or specified artboard to JPEG", args: "{ doc?, artboardIndex?, outPath: string, scale?, quality?: number }" },
    OperationSpec { operation: "export.svg", category: "export", summary: "Export clean vector SVG", args: "{ doc?, artboardIndex?, outPath: string, embedRasterImages?: bool, precision? }" },
    OperationSpec { operation: "export.pdf", category: "export", summary: "Export press or web PDF", args: "{ doc?, outPath: string, preset?, preserveEditability?: bool }" },
    OperationSpec { operation: "export.eps", category: "export", summary: "Export vector EPS", args: "{ doc?, outPath: string }" },
    OperationSpec { operation: "export.all_artboards_png", category: "export", summary: "Export multiple artboards to PNGs in one call", args: "{ doc?, artboards: { index: number, outPath: string }[], scale?, transparency?: bool }" },

    OperationSpec { operation: "audit.document", category: "audit", summary: "Audit document for empty layers, missing links, overset text, stray points, and font usage", args: "{ doc? }" },
    OperationSpec { operation: "audit.palette", category: "audit", summary: "Extract frequency-ranked color palette from all fills, strokes, and text", args: "{ doc? }" },

    OperationSpec { operation: "design.create_grid_layout", category: "design", summary: "Generate locked Swiss column/row guide grid on artboard", args: "{ doc?, artboardIndex?, cols?, rows?, margin?, gutter?, layerName? }" },
    OperationSpec { operation: "design.create_gradient_backdrop", category: "design", summary: "Create full-artboard multi-stop gradient background layer", args: "{ doc?, artboardIndex?, type?: linear|radial, angle?, stops?, layerName?, lock?: bool }" },
    OperationSpec { operation: "design.create_card", category: "design", summary: "Create modern rounded UI/poster card with drop shadow, title, and subtitle", args: "{ doc?, layer?, x, y, width, height, radius?, fill?, stroke?, shadow?: bool, title?, subtitle?, name? }" },
    OperationSpec { operation: "design.create_badge", category: "design", summary: "Create double-ring vector emblem/badge with centered label", args: "{ doc?, layer?, cx, cy, radius?, fill?, accent?, strokeWidth?, label?, font?, fontSize?, name? }" },
    OperationSpec { operation: "design.create_color_swatches_sheet", category: "design", summary: "Generate labeled visual brand palette board with hex chips", args: "{ doc?, layer?, colors: (string|{hex,name})[], x?, y?, chipWidth?, chipHeight?, gap?, name? }" },
    OperationSpec { operation: "design.create_logo_lockup", category: "design", summary: "Create balanced brand mark + title + tagline lockup group", args: "{ doc?, layer?, x?, y?, markSize?, accent?, brand, tagline?, font?, titleSize?, name? }" },
];

pub fn query_catalog(query: Option<&str>, category: Option<&str>) -> Vec<OperationSpec> {
    let q = query.map(|s| s.to_ascii_lowercase());
    let cat = category.map(|s| s.to_ascii_lowercase());
    OPERATIONS
        .iter()
        .filter(|op| {
            let cat_ok = cat
                .as_deref()
                .is_none_or(|c| op.category.eq_ignore_ascii_case(c));
            let q_ok = q.as_deref().is_none_or(|needle| {
                op.operation.to_ascii_lowercase().contains(needle)
                    || op.summary.to_ascii_lowercase().contains(needle)
                    || op.category.to_ascii_lowercase().contains(needle)
            });
            cat_ok && q_ok
        })
        .cloned()
        .collect()
}

pub const fn operation_count() -> usize {
    OPERATIONS.len()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn catalog_contains_over_140_operations() {
        assert!(operation_count() >= 140);
        assert!(!query_catalog(Some("from_svg_d"), None).is_empty());
        assert!(!query_catalog(None, Some("pathfinder")).is_empty());
        assert!(!query_catalog(None, Some("design")).is_empty());
    }
}
