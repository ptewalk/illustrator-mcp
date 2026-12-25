(function (globalObj) {
  var core = globalObj.__ILMCP__;
  if (!core || !core.register) {
    return;
  }
  var U = core.util;
  var reg = core.register;

  reg("image.place", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var layer = U.findLayer(doc, a.layer);
    var f = new File(String(a.path).replace(/\\/g, "/"));
    if (!f.exists) throw new Error("Image file not found: " + f.fsName);
    var placed = layer.placedItems.add();
    placed.file = f;
    if (a.name) placed.name = String(a.name);
    if (a.width !== undefined && a.height !== undefined) {
      placed.width = Number(a.width);
      placed.height = Number(a.height);
    } else if (a.width !== undefined) {
      var ratioW = Number(a.width) / Math.max(1, placed.width);
      placed.width = Number(a.width);
      placed.height = placed.height * ratioW;
    } else if (a.height !== undefined) {
      var ratioH = Number(a.height) / Math.max(1, placed.height);
      placed.height = Number(a.height);
      placed.width = placed.width * ratioH;
    }
    if (a.x !== undefined || a.y !== undefined) {
      var pt = U.toNativePoint(doc, a.x || 0, a.y || 0, a.coordSpace, a.artboardIndex);
      placed.left = pt[0];
      placed.top = pt[1];
    }
    if (a.embed) {
      placed.embed();
      return { embedded: true, path: f.fsName };
    }
    return U.serializeItem(doc, placed);
  });

  reg("image.embed", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var it = U.findItem(doc, a.item);
    it.embed();
    return { embedded: true };
  });

  reg("image.relink", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var it = U.findItem(doc, a.item);
    var f = new File(String(a.path).replace(/\\/g, "/"));
    if (!f.exists) throw new Error("Relink file not found: " + f.fsName);
    it.file = f;
    return { item: it.name, file: f.fsName };
  });

  reg("image.list_placed", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var out = [];
    for (var i = 0; i < doc.placedItems.length; i++) {
      var p = doc.placedItems[i];
      var fp = null;
      var missing = false;
      try { fp = p.file.fsName; missing = !p.file.exists; } catch (e) { missing = true; }
      out.push({ index: i, name: p.name, file: fp, missing: missing, bounds: U.toArtboardBounds(doc, p.geometricBounds) });
    }
    return { count: out.length, placedItems: out };
  });

  reg("image.trace", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var it = U.findItem(doc, a.item);
    var traced = it.trace();
    var opts = traced.tracing.tracingOptions;
    if (a.preset) {
      try { opts.loadFromPreset(String(a.preset)); } catch (e) {}
    }
    if (a.maxColors !== undefined) opts.maxColors = Number(a.maxColors);
    if (a.threshold !== undefined) opts.threshold = Number(a.threshold);
    if (a.ignoreWhite !== undefined) opts.ignoreWhite = Boolean(a.ignoreWhite);
    if (a.fills !== undefined) opts.fills = Boolean(a.fills);
    if (a.strokes !== undefined) opts.strokes = Boolean(a.strokes);
    app.redraw();
    if (a.expand !== false) {
      var grp = traced.tracing.expandTracing();
      if (a.name) grp.name = String(a.name);
      return U.serializeItem(doc, grp);
    }
    return U.serializeItem(doc, traced);
  });

  reg("symbol.list", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var out = [];
    for (var i = 0; i < doc.symbols.length; i++) out.push({ index: i, name: doc.symbols[i].name });
    return { count: out.length, symbols: out };
  });

  reg("symbol.create", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var it = U.findItem(doc, a.item);
    var sym = doc.symbols.add(it);
    if (a.name) sym.name = String(a.name);
    return { name: sym.name };
  });

  reg("symbol.place", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var layer = U.findLayer(doc, a.layer);
    var sym = doc.symbols.getByName(String(a.symbol));
    var inst = layer.symbolItems.add(sym);
    if (a.name) inst.name = String(a.name);
    if (a.x !== undefined || a.y !== undefined) {
      var pt = U.toNativePoint(doc, a.x || 0, a.y || 0, a.coordSpace, a.artboardIndex);
      inst.left = pt[0];
      inst.top = pt[1];
    }
    return U.serializeItem(doc, inst);
  });

  reg("symbol.break_link", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var it = U.findItem(doc, a.item);
    it.breakLink();
    return { broken: true };
  });

  reg("symbol.delete", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var sym = doc.symbols.getByName(String(a.name));
    sym.remove();
    return { deleted: String(a.name) };
  });

  reg("effect.apply_drop_shadow", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var items = U.resolveItems(doc, a.items || a.item);
    var blur = Number(a.blur !== undefined ? a.blur : 10);
    var dx = Number(a.dx !== undefined ? a.dx : 0);
    var dy = Number(a.dy !== undefined ? a.dy : 8);
    var opac = Number(a.opacity !== undefined ? a.opacity : 0.45);
    var xml = '<LiveEffect name="Adobe Drop Shadow"><Dict data="R blur ' + blur + ' R horz ' + dx + ' R vert ' + dy + ' R opac ' + opac + ' I blnd 0 B pair 0 I dark 0 "/></LiveEffect>';
    for (var i = 0; i < items.length; i++) items[i].applyEffect(xml);
    return { applied: items.length, effect: "Adobe Drop Shadow" };
  });

  reg("effect.apply_gaussian_blur", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var items = U.resolveItems(doc, a.items || a.item);
    var r = Number(a.radius !== undefined ? a.radius : 12);
    var xml = '<LiveEffect name="Adobe Gaussian Blur"><Dict data="R blrr ' + r + ' "/></LiveEffect>';
    for (var i = 0; i < items.length; i++) items[i].applyEffect(xml);
    return { applied: items.length, radius: r };
  });

  reg("effect.apply_outer_glow", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var items = U.resolveItems(doc, a.items || a.item);
    var blur = Number(a.blur !== undefined ? a.blur : 14);
    var opac = Number(a.opacity !== undefined ? a.opacity : 0.75);
    var xml = '<LiveEffect name="Adobe Outer Glow"><Dict data="R blur ' + blur + ' R opac ' + opac + ' I blnd 1 "/></LiveEffect>';
    for (var i = 0; i < items.length; i++) items[i].applyEffect(xml);
    return { applied: items.length, blur: blur };
  });

  reg("effect.apply_inner_glow", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var items = U.resolveItems(doc, a.items || a.item);
    var blur = Number(a.blur !== undefined ? a.blur : 10);
    var opac = Number(a.opacity !== undefined ? a.opacity : 0.6);
    var xml = '<LiveEffect name="Adobe Inner Glow"><Dict data="R blur ' + blur + ' R opac ' + opac + ' I blnd 1 I cent 0 "/></LiveEffect>';
    for (var i = 0; i < items.length; i++) items[i].applyEffect(xml);
    return { applied: items.length, blur: blur };
  });

  reg("effect.apply_feather", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var items = U.resolveItems(doc, a.items || a.item);
    var r = Number(a.radius !== undefined ? a.radius : 8);
    var xml = '<LiveEffect name="Adobe Feather"><Dict data="R fthr ' + r + ' "/></LiveEffect>';
    for (var i = 0; i < items.length; i++) items[i].applyEffect(xml);
    return { applied: items.length, radius: r };
  });

  reg("effect.apply_round_corners", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var items = U.resolveItems(doc, a.items || a.item);
    var r = Number(a.radius !== undefined ? a.radius : 12);
    var xml = '<LiveEffect name="Adobe Round Corners"><Dict data="R radius ' + r + ' "/></LiveEffect>';
    for (var i = 0; i < items.length; i++) items[i].applyEffect(xml);
    return { applied: items.length, radius: r };
  });

  reg("effect.apply_live_effect_xml", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var items = U.resolveItems(doc, a.items || a.item);
    var xml = String(a.xml);
    for (var i = 0; i < items.length; i++) items[i].applyEffect(xml);
    return { applied: items.length };
  });

  reg("effect.expand_appearance", function (a) {
    var doc = U.activeDoc(a && a.doc);
    doc.selection = U.resolveItems(doc, a.items || a.item);
    app.executeMenuCommand("expandStyle");
    return { expanded: true };
  });

  function runPathfinder(a, cmd) {
    var doc = U.activeDoc(a && a.doc);
    var items = U.resolveItems(doc, a.items);
    if (items.length < 2) throw new Error("Pathfinder requires at least 2 items");
    doc.selection = items;
    app.executeMenuCommand(cmd);
    if (a.expand !== false && cmd.indexOf("Live Pathfinder") === 0) {
      app.executeMenuCommand("expandStyle");
    }
    return { command: cmd, resultSelectionCount: doc.selection ? doc.selection.length : 0 };
  }

  reg("pathfinder.unite", function (a) { return runPathfinder(a, "Live Pathfinder Add"); });
  reg("pathfinder.minus_front", function (a) { return runPathfinder(a, "Live Pathfinder Subtract"); });
  reg("pathfinder.intersect", function (a) { return runPathfinder(a, "Live Pathfinder Intersect"); });
  reg("pathfinder.exclude", function (a) { return runPathfinder(a, "Live Pathfinder Exclude"); });
  reg("pathfinder.divide", function (a) { return runPathfinder(a, "Live Pathfinder Divide"); });
  reg("pathfinder.trim", function (a) { return runPathfinder(a, "Live Pathfinder Trim"); });
  reg("pathfinder.merge", function (a) { return runPathfinder(a, "Live Pathfinder Merge"); });
  reg("pathfinder.outline", function (a) { return runPathfinder(a, "Live Pathfinder Outline"); });
  reg("pathfinder.minus_back", function (a) { return runPathfinder(a, "Live Pathfinder Minus Back"); });

  reg("menu.execute", function (a) {
    var cmd = String(a.command);
    app.executeMenuCommand(cmd);
    return { executed: cmd };
  });

  reg("menu.list_common", function () {
    return {
      commands: [
        "selectall", "deselectall", "group", "ungroup", "compoundPath", "noCompoundPath",
        "makeMask", "releaseMask", "outline", "expandStyle", "fitin", "fitall", "join",
        "Live Pathfinder Add", "Live Pathfinder Subtract", "Live Pathfinder Intersect",
        "Live Pathfinder Exclude", "Live Pathfinder Divide", "Live Pathfinder Trim",
        "Live Pathfinder Merge", "Live Pathfinder Outline", "Live Pathfinder Minus Back"
      ]
    };
  });

  reg("export.png", function (a) {
    var doc = U.activeDoc(a && a.doc);
    if (a.artboardIndex !== undefined) doc.artboards.setActiveArtboardIndex(Number(a.artboardIndex));
    var f = U.ensureParentFolder(a.outPath);
    var opts = new ExportOptionsPNG24();
    opts.artBoardClipping = a.artboardClipping !== false;
    opts.transparency = a.transparency !== false;
    opts.antiAliasing = a.antiAliasing !== false;
    var sc = Number(a.scale || 100);
    opts.horizontalScale = sc;
    opts.verticalScale = sc;
    doc.exportFile(f, ExportType.PNG24, opts);
    return { path: f.fsName, exists: f.exists, scale: sc };
  });

  reg("export.jpg", function (a) {
    var doc = U.activeDoc(a && a.doc);
    if (a.artboardIndex !== undefined) doc.artboards.setActiveArtboardIndex(Number(a.artboardIndex));
    var f = U.ensureParentFolder(a.outPath);
    var opts = new ExportOptionsJPEG();
    opts.artBoardClipping = a.artboardClipping !== false;
    opts.qualitySetting = Number(a.quality || 92);
    opts.antiAliasing = true;
    var sc = Number(a.scale || 100);
    opts.horizontalScale = sc;
    opts.verticalScale = sc;
    doc.exportFile(f, ExportType.JPEG, opts);
    return { path: f.fsName, exists: f.exists, quality: opts.qualitySetting };
  });

  reg("export.svg", function (a) {
    var doc = U.activeDoc(a && a.doc);
    if (a.artboardIndex !== undefined) doc.artboards.setActiveArtboardIndex(Number(a.artboardIndex));
    var f = U.ensureParentFolder(a.outPath);
    var opts = new ExportOptionsSVG();
    opts.embedRasterImages = a.embedRasterImages !== false;
    try {
      opts.fontSubsetting = SVGFontSubsetting.None;
    } catch (e) {
      try { opts.fontSubsetting = SVGFontSubsetting.NONE; } catch (e2) {}
    }
    opts.coordinatePrecision = Number(a.precision || 3);
    doc.exportFile(f, ExportType.SVG, opts);
    return { path: f.fsName, exists: f.exists };
  });

  reg("export.pdf", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var f = U.ensureParentFolder(a.outPath);
    var opts = new PDFSaveOptions();
    if (a.preset) opts.pDFPreset = String(a.preset);
    if (a.preserveEditability !== undefined) opts.preserveEditability = Boolean(a.preserveEditability);
    doc.saveAs(f, opts);
    return { path: f.fsName, exists: f.exists };
  });

  reg("export.eps", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var f = U.ensureParentFolder(a.outPath);
    var opts = new EPSSaveOptions();
    doc.saveAs(f, opts);
    return { path: f.fsName, exists: f.exists };
  });

  reg("export.all_artboards_png", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var origAb = doc.artboards.getActiveArtboardIndex();
    var items = a.artboards;
    var sc = Number(a.scale || 100);
    var saved = [];
    for (var i = 0; i < items.length; i++) {
      var entry = items[i];
      var abIdx = Number(entry.index);
      doc.artboards.setActiveArtboardIndex(abIdx);
      var f = U.ensureParentFolder(entry.outPath);
      var opts = new ExportOptionsPNG24();
      opts.artBoardClipping = true;
      opts.transparency = a.transparency !== false;
      opts.antiAliasing = true;
      opts.horizontalScale = sc;
      opts.verticalScale = sc;
      doc.exportFile(f, ExportType.PNG24, opts);
      saved.push({ index: abIdx, name: doc.artboards[abIdx].name, path: f.fsName, exists: f.exists });
    }
    doc.artboards.setActiveArtboardIndex(origAb);
    return { count: saved.length, artboards: saved };
  });

  reg("audit.document", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var emptyLayers = [];
    for (var i = 0; i < doc.layers.length; i++) {
      if (doc.layers[i].pageItems.length === 0 && doc.layers[i].layers.length === 0) {
        emptyLayers.push(doc.layers[i].name);
      }
    }
    var missingLinks = [];
    for (var j = 0; j < doc.placedItems.length; j++) {
      var p = doc.placedItems[j];
      try {
        if (!p.file || !p.file.exists) missingLinks.push(p.name || ("PlacedItem_" + j));
      } catch (e) {
        missingLinks.push(p.name || ("PlacedItem_" + j));
      }
    }
    var oversetText = [];
    var usedFonts = {};
    for (var k = 0; k < doc.textFrames.length; k++) {
      var tf = doc.textFrames[k];
      try {
        var fn = tf.textRange.characterAttributes.textFont.name;
        usedFonts[fn] = (usedFonts[fn] || 0) + 1;
      } catch (e) {}
      if (tf.kind === TextType.AREATEXT) {
        var vis = 0;
        for (var li = 0; li < tf.lines.length; li++) vis += tf.lines[li].characters.length;
        if (tf.contents.length > vis + tf.lines.length) {
          oversetText.push(tf.name || ("TextFrame_" + k));
        }
      }
    }
    var strayPoints = 0;
    for (var pi = 0; pi < doc.pathItems.length; pi++) {
      if (doc.pathItems[pi].pathPoints.length === 1) strayPoints += 1;
    }
    var fontList = [];
    for (var fk in usedFonts) {
      if (usedFonts.hasOwnProperty(fk)) fontList.push({ font: fk, count: usedFonts[fk] });
    }
    return {
      document: doc.name,
      colorSpace: String(doc.documentColorSpace),
      artboardCount: doc.artboards.length,
      layerCount: doc.layers.length,
      pageItemCount: doc.pageItems.length,
      emptyLayers: emptyLayers,
      missingLinks: missingLinks,
      oversetTextFrames: oversetText,
      straySinglePointPaths: strayPoints,
      usedFonts: fontList,
      issueCount: emptyLayers.length + missingLinks.length + oversetText.length + (strayPoints > 0 ? 1 : 0)
    };
  });

  reg("audit.palette", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var map = {};
    function record(ci) {
      if (!ci || ci.type === "none") return;
      var key = ci.hex || (ci.type + ":" + core.stringify(ci));
      if (!map[key]) map[key] = { color: ci, count: 0 };
      map[key].count += 1;
    }
    for (var i = 0; i < doc.pathItems.length; i++) {
      var p = doc.pathItems[i];
      if (p.filled) record(U.colorToInfo(p.fillColor));
      if (p.stroked) record(U.colorToInfo(p.strokeColor));
    }
    for (var j = 0; j < doc.textFrames.length; j++) {
      try { record(U.colorToInfo(doc.textFrames[j].textRange.characterAttributes.fillColor)); } catch (e) {}
    }
    var list = [];
    for (var k in map) {
      if (map.hasOwnProperty(k)) list.push({ key: k, count: map[k].count, color: map[k].color });
    }
    list.sort(function (x, y) { return y.count - x.count; });
    return { uniqueColors: list.length, colors: list };
  });

  reg("design.create_grid_layout", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var ab = U.getActiveArtboardRect(doc, a.artboardIndex);
    var abW = ab[2] - ab[0];
    var abH = ab[1] - ab[3];
    var cols = Math.max(1, Number(a.cols || 12));
    var rows = Math.max(1, Number(a.rows || 6));
    var margin = Number(a.margin !== undefined ? a.margin : 64);
    var gutter = Number(a.gutter !== undefined ? a.gutter : 24);
    var prevLayer = doc.activeLayer;
    var layer = doc.layers.add();
    layer.name = String(a.layerName || "Guides");
    var colW = (abW - margin * 2 - gutter * (cols - 1)) / cols;
    var rowH = (abH - margin * 2 - gutter * (rows - 1)) / rows;

    function addGuideLine(x1, y1, x2, y2) {
      var gl = layer.pathItems.add();
      gl.setEntirePath([U.toNativePoint(doc, x1, y1, "artboard", a.artboardIndex), U.toNativePoint(doc, x2, y2, "artboard", a.artboardIndex)]);
      gl.guides = true;
    }
    for (var c = 0; c < cols; c++) {
      var gx = margin + c * (colW + gutter);
      addGuideLine(gx, 0, gx, abH);
      addGuideLine(gx + colW, 0, gx + colW, abH);
    }
    for (var r = 0; r < rows; r++) {
      var gy = margin + r * (rowH + gutter);
      addGuideLine(0, gy, abW, gy);
      addGuideLine(0, gy + rowH, abW, gy + rowH);
    }
    layer.locked = true;
    if (prevLayer && !prevLayer.locked) {
      try { doc.activeLayer = prevLayer; } catch (e) {}
    }
    return { layer: layer.name, cols: cols, rows: rows, colWidth: Math.round(colW * 100) / 100, rowHeight: Math.round(rowH * 100) / 100 };
  });

  reg("design.create_gradient_backdrop", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var ab = U.getActiveArtboardRect(doc, a.artboardIndex);
    var abW = ab[2] - ab[0];
    var abH = ab[1] - ab[3];
    var prevLayer = doc.activeLayer;
    var layer = doc.layers.add();
    layer.name = String(a.layerName || "Background");
    layer.zOrder(ZOrderMethod.SENDTOBACK);
    var rect = layer.pathItems.rectangle(ab[1], ab[0], abW, abH);
    rect.name = "Backdrop";
    rect.stroked = false;
    var grad = doc.gradients.add();
    grad.name = "BackdropGrad_" + new Date().getTime();
    grad.type = String(a.type || "linear").toLowerCase() === "radial" ? GradientType.RADIAL : GradientType.LINEAR;
    var stops = a.stops || [{ color: "#0B0D14", position: 0 }, { color: "#1B1528", position: 100 }];
    while (grad.gradientStops.length < stops.length) grad.gradientStops.add();
    for (var i = 0; i < stops.length; i++) {
      grad.gradientStops[i].color = U.makeColor(doc, stops[i].color);
      grad.gradientStops[i].rampPoint = Number(stops[i].position);
    }
    var gc = new GradientColor();
    gc.gradient = grad;
    gc.angle = Number(a.angle !== undefined ? a.angle : -45);
    rect.filled = true;
    rect.fillColor = gc;
    if (a.lock !== false) layer.locked = true;
    if (prevLayer && !prevLayer.locked) {
      try { doc.activeLayer = prevLayer; } catch (e) {}
    }
    return { layer: layer.name, width: abW, height: abH };
  });

  reg("design.create_card", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var layer = U.findLayer(doc, a.layer);
    var x = Number(a.x || 120), y = Number(a.y || 120);
    var w = Number(a.width || 420), h = Number(a.height || 260);
    var r = Number(a.radius !== undefined ? a.radius : 18);
    var grp = layer.groupItems.add();
    grp.name = String(a.name || "UI_Card");
    var pt = U.toNativePoint(doc, x, y, a.coordSpace, a.artboardIndex);
    var bg = grp.pathItems.roundedRectangle(pt[1], pt[0], w, h, r, r);
    bg.name = "CardSurface";
    U.applyCommonStyle(doc, bg, {
      fill: a.fill || "#161822",
      stroke: a.stroke || "#353B52",
      strokeWidth: a.strokeWidth !== undefined ? a.strokeWidth : 1.5
    });
    if (a.shadow !== false) {
      bg.applyEffect('<LiveEffect name="Adobe Drop Shadow"><Dict data="R blur 18 R horz 0 R vert 12 R opac 0.45 I blnd 0 B pair 0 I dark 0 "/></LiveEffect>');
    }
    if (a.title) {
      var tPt = U.toNativePoint(doc, x + 28, y + 54, a.coordSpace, a.artboardIndex);
      var title = grp.textFrames.pointText(tPt);
      title.name = "CardTitle";
      title.contents = String(a.title);
      U.applyTextStyle(doc, title, {
        font: a.titleFont || "SegoeUI-Bold",
        fontSize: Number(a.titleSize || 26),
        fill: a.titleColor || "#F8FAFC"
      });
    }
    if (a.subtitle) {
      var sPt = U.toNativePoint(doc, x + 28, y + 92, a.coordSpace, a.artboardIndex);
      var sub = grp.textFrames.pointText(sPt);
      sub.name = "CardSubtitle";
      sub.contents = String(a.subtitle);
      U.applyTextStyle(doc, sub, {
        font: a.subtitleFont || "SegoeUI",
        fontSize: Number(a.subtitleSize || 15),
        fill: a.subtitleColor || "#94A3B8"
      });
    }
    return U.serializeItem(doc, grp);
  });

  reg("design.create_badge", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var layer = U.findLayer(doc, a.layer);
    var cx = Number(a.cx || 300), cy = Number(a.cy || 300);
    var rad = Number(a.radius || 120);
    var grp = layer.groupItems.add();
    grp.name = String(a.name || "VectorBadge");

    var oPt = U.toNativePoint(doc, cx - rad, cy - rad, a.coordSpace, a.artboardIndex);
    var outer = grp.pathItems.ellipse(oPt[1], oPt[0], rad * 2, rad * 2);
    outer.name = "OuterRing";
    U.applyCommonStyle(doc, outer, {
      fill: a.fill || "#12141C",
      stroke: a.accent || "#FF9A00",
      strokeWidth: Number(a.strokeWidth || 6)
    });

    var ir = rad * 0.86;
    var iPt = U.toNativePoint(doc, cx - ir, cy - ir, a.coordSpace, a.artboardIndex);
    var inner = grp.pathItems.ellipse(iPt[1], iPt[0], ir * 2, ir * 2);
    inner.name = "InnerRing";
    U.applyCommonStyle(doc, inner, {
      fill: false,
      stroke: a.accent || "#FF9A00",
      strokeWidth: 1.5
    });

    if (a.label) {
      var lPt = U.toNativePoint(doc, cx, cy + Number(a.fontSize || 34) * 0.32, a.coordSpace, a.artboardIndex);
      var txt = grp.textFrames.pointText(lPt);
      txt.name = "BadgeLabel";
      txt.contents = String(a.label);
      U.applyTextStyle(doc, txt, {
        font: a.font || "SegoeUI-Bold",
        fontSize: Number(a.fontSize || 34),
        fill: a.textColor || "#FFFFFF",
        justification: "center",
        tracking: 80
      });
    }
    return U.serializeItem(doc, grp);
  });

  reg("design.create_color_swatches_sheet", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var colors = a.colors || ["#0F172A", "#1E293B", "#FF9A00", "#38BDF8", "#22C55E"];
    var layer = U.findLayer(doc, a.layer);
    var startX = Number(a.x || 80), startY = Number(a.y || 80);
    var chipW = Number(a.chipWidth || 150), chipH = Number(a.chipHeight || 190);
    var gap = Number(a.gap || 24);
    var grp = layer.groupItems.add();
    grp.name = String(a.name || "BrandPaletteSheet");

    for (var i = 0; i < colors.length; i++) {
      var colSpec = colors[i];
      var hex = typeof colSpec === "string" ? colSpec : String(colSpec.hex || "#888888");
      var label = typeof colSpec === "string" ? hex.toUpperCase() : String(colSpec.name || hex.toUpperCase());
      var cx = startX + i * (chipW + gap);
      var pt = U.toNativePoint(doc, cx, startY, a.coordSpace, a.artboardIndex);
      var card = grp.pathItems.roundedRectangle(pt[1], pt[0], chipW, chipH, 12, 12);
      U.applyCommonStyle(doc, card, { fill: "#181920", stroke: "#2F3242", strokeWidth: 1 });
      var swPt = U.toNativePoint(doc, cx + 10, startY + 10, a.coordSpace, a.artboardIndex);
      var chip = grp.pathItems.roundedRectangle(swPt[1], swPt[0], chipW - 20, chipH - 64, 8, 8);
      U.applyCommonStyle(doc, chip, { fill: hex, stroke: false });
      var tPt = U.toNativePoint(doc, cx + 14, startY + chipH - 22, a.coordSpace, a.artboardIndex);
      var tf = grp.textFrames.pointText(tPt);
      tf.contents = label;
      U.applyTextStyle(doc, tf, { font: "SegoeUI-Bold", fontSize: 13, fill: "#E2E8F0" });
    }
    return U.serializeItem(doc, grp);
  });

  reg("design.create_logo_lockup", function (a) {
    var doc = U.activeDoc(a && a.doc);
    var layer = U.findLayer(doc, a.layer);
    var x = Number(a.x || 160), y = Number(a.y || 240);
    var markSize = Number(a.markSize || 96);
    var grp = layer.groupItems.add();
    grp.name = String(a.name || "LogoLockup");

    var mPt = U.toNativePoint(doc, x, y, a.coordSpace, a.artboardIndex);
    var mark = grp.pathItems.roundedRectangle(mPt[1], mPt[0], markSize, markSize, markSize * 0.24, markSize * 0.24);
    mark.name = "LogoMark";
    U.applyCommonStyle(doc, mark, { fill: a.accent || "#FF9A00", stroke: false });

    var tx = x + markSize + 28;
    var titlePt = U.toNativePoint(doc, tx, y + markSize * 0.56, a.coordSpace, a.artboardIndex);
    var title = grp.textFrames.pointText(titlePt);
    title.name = "BrandTitle";
    title.contents = String(a.brand || "BRAND");
    U.applyTextStyle(doc, title, {
      font: a.font || "SegoeUI-Bold",
      fontSize: Number(a.titleSize || 52),
      fill: a.titleColor || "#FFFFFF",
      tracking: 40
    });

    if (a.tagline) {
      var subPt = U.toNativePoint(doc, tx + 2, y + markSize * 0.88, a.coordSpace, a.artboardIndex);
      var sub = grp.textFrames.pointText(subPt);
      sub.name = "BrandTagline";
      sub.contents = String(a.tagline);
      U.applyTextStyle(doc, sub, {
        font: a.taglineFont || "SegoeUI",
        fontSize: Number(a.taglineSize || 18),
        fill: a.taglineColor || "#94A3B8",
        tracking: 120
      });
    }
    return U.serializeItem(doc, grp);
  });
})($.global);
