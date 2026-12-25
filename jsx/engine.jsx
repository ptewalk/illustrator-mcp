(function (globalObj) {
  function isArr(v) {
    return v instanceof Array || Object.prototype.toString.call(v) === "[object Array]";
  }

  function escapeJsonString(str) {
    var out = '"';
    var s = String(str);
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      var code = s.charCodeAt(i);
      if (ch === '"') out += '\\"';
      else if (ch === "\\") out += "\\\\";
      else if (ch === "\b") out += "\\b";
      else if (ch === "\f") out += "\\f";
      else if (ch === "\n") out += "\\n";
      else if (ch === "\r") out += "\\r";
      else if (ch === "\t") out += "\\t";
      else if (code < 32) {
        var hex = code.toString(16);
        while (hex.length < 4) hex = "0" + hex;
        out += "\\u" + hex;
      } else {
        out += ch;
      }
    }
    return out + '"';
  }

  function jsonStringify(val) {
    if (val === null || val === undefined) return "null";
    var t = typeof val;
    if (t === "boolean") return val ? "true" : "false";
    if (t === "number") return (isNaN(val) || !isFinite(val)) ? "null" : String(val);
    if (t === "string") return escapeJsonString(val);
    if (isArr(val)) {
      var parts = [];
      for (var i = 0; i < val.length; i++) parts.push(jsonStringify(val[i]));
      return "[" + parts.join(",") + "]";
    }
    if (t === "object") {
      var pairs = [];
      for (var k in val) {
        if (val.hasOwnProperty(k) && val[k] !== undefined && typeof val[k] !== "function") {
          pairs.push(escapeJsonString(k) + ":" + jsonStringify(val[k]));
        }
      }
      return "{" + pairs.join(",") + "}";
    }
    return "null";
  }

  function jsonParse(text) {
    var s = String(text);
    var idx = 0;
    var len = s.length;

    function skipWs() {
      while (idx < len) {
        var c = s.charCodeAt(idx);
        if (c === 32 || c === 9 || c === 10 || c === 13) idx++;
        else break;
      }
    }

    function parseValue() {
      skipWs();
      if (idx >= len) throw new Error("Unexpected end of JSON");
      var ch = s.charAt(idx);
      if (ch === "{") return parseObject();
      if (ch === "[") return parseArray();
      if (ch === '"') return parseString();
      if (ch === "t") {
        if (s.substr(idx, 4) === "true") { idx += 4; return true; }
        throw new Error("Invalid token at " + idx);
      }
      if (ch === "f") {
        if (s.substr(idx, 5) === "false") { idx += 5; return false; }
        throw new Error("Invalid token at " + idx);
      }
      if (ch === "n") {
        if (s.substr(idx, 4) === "null") { idx += 4; return null; }
        throw new Error("Invalid token at " + idx);
      }
      return parseNumber();
    }

    function parseString() {
      idx++;
      var res = "";
      while (idx < len) {
        var ch = s.charAt(idx++);
        if (ch === '"') return res;
        if (ch === "\\") {
          if (idx >= len) throw new Error("Unterminated escape");
          var esc = s.charAt(idx++);
          if (esc === '"' || esc === "\\" || esc === "/") res += esc;
          else if (esc === "b") res += "\b";
          else if (esc === "f") res += "\f";
          else if (esc === "n") res += "\n";
          else if (esc === "r") res += "\r";
          else if (esc === "t") res += "\t";
          else if (esc === "u") {
            var hex = s.substr(idx, 4);
            idx += 4;
            res += String.fromCharCode(parseInt(hex, 16));
          } else {
            res += esc;
          }
        } else {
          res += ch;
        }
      }
      throw new Error("Unterminated string");
    }

    function parseNumber() {
      var start = idx;
      if (s.charAt(idx) === "-") idx++;
      while (idx < len && s.charAt(idx) >= "0" && s.charAt(idx) <= "9") idx++;
      if (idx < len && s.charAt(idx) === ".") {
        idx++;
        while (idx < len && s.charAt(idx) >= "0" && s.charAt(idx) <= "9") idx++;
      }
      if (idx < len && (s.charAt(idx) === "e" || s.charAt(idx) === "E")) {
        idx++;
        if (idx < len && (s.charAt(idx) === "+" || s.charAt(idx) === "-")) idx++;
        while (idx < len && s.charAt(idx) >= "0" && s.charAt(idx) <= "9") idx++;
      }
      var num = Number(s.slice(start, idx));
      if (isNaN(num)) throw new Error("Invalid number at " + start);
      return num;
    }

    function parseArray() {
      idx++;
      var arr = [];
      skipWs();
      if (idx < len && s.charAt(idx) === "]") { idx++; return arr; }
      while (idx < len) {
        arr.push(parseValue());
        skipWs();
        var ch = s.charAt(idx);
        if (ch === "]") { idx++; return arr; }
        if (ch !== ",") throw new Error("Expected , or ] at " + idx);
        idx++;
      }
      throw new Error("Unterminated array");
    }

    function parseObject() {
      idx++;
      var obj = {};
      skipWs();
      if (idx < len && s.charAt(idx) === "}") { idx++; return obj; }
      while (idx < len) {
        skipWs();
        if (s.charAt(idx) !== '"') throw new Error("Expected string key at " + idx);
        var key = parseString();
        skipWs();
        if (s.charAt(idx) !== ":") throw new Error("Expected : at " + idx);
        idx++;
        obj[key] = parseValue();
        skipWs();
        var ch = s.charAt(idx);
        if (ch === "}") { idx++; return obj; }
        if (ch !== ",") throw new Error("Expected , or } at " + idx);
        idx++;
      }
      throw new Error("Unterminated object");
    }

    return parseValue();
  }

  function ensureParentFolder(fsPath) {
    var f = new File(String(fsPath).replace(/\\/g, "/"));
    var parent = f.parent;
    if (parent && !parent.exists) parent.create();
    return f;
  }

  function parseYearFromVersion(verStr) {
    var major = parseInt(String(verStr || "").split(".")[0], 10);
    if (isNaN(major)) return 0;
    return 1996 + major;
  }

  function safeVal(v, depth) {
    var d = depth || 0;
    if (v === null || v === undefined) return null;
    var t = typeof v;
    if (t === "number" || t === "string" || t === "boolean") return v;
    if (d > 4) return String(v);
    if (isArr(v)) {
      var arr = [];
      for (var i = 0; i < v.length; i++) arr.push(safeVal(v[i], d + 1));
      return arr;
    }
    if (t === "object") {
      try {
        var obj = {};
        var count = 0;
        for (var k in v) {
          if (v.hasOwnProperty(k) && typeof v[k] !== "function") {
            obj[k] = safeVal(v[k], d + 1);
            count += 1;
            if (count >= 64) break;
          }
        }
        if (count > 0) return obj;
      } catch (e) {}
    }
    return String(v);
  }

  function activeDoc(ref) {
    if (!app.documents || app.documents.length === 0) {
      throw new Error("No open Illustrator document");
    }
    if (ref === undefined || ref === null || ref === "" || ref === "active") {
      return app.activeDocument;
    }
    if (typeof ref === "number") {
      if (ref < 0 || ref >= app.documents.length) throw new Error("Document index out of range: " + ref);
      return app.documents[ref];
    }
    var name = String(ref);
    for (var i = 0; i < app.documents.length; i++) {
      if (app.documents[i].name === name) return app.documents[i];
    }
    throw new Error("Document not found: " + name);
  }

  function getActiveArtboardRect(doc, abIndex) {
    var idx = (abIndex !== undefined && abIndex !== null)
      ? Number(abIndex)
      : doc.artboards.getActiveArtboardIndex();
    var r = doc.artboards[idx].artboardRect;
    return [r[0], r[1], r[2], r[3]];
  }

  function toNativePoint(doc, x, y, coordSpace, abIndex) {
    if (coordSpace === "native") return [Number(x), Number(y)];
    var ab = getActiveArtboardRect(doc, abIndex);
    return [ab[0] + Number(x), ab[1] - Number(y)];
  }

  function toArtboardBounds(doc, gb, abIndex) {
    var ab = getActiveArtboardRect(doc, abIndex);
    var left = gb[0] - ab[0];
    var top = ab[1] - gb[1];
    var right = gb[2] - ab[0];
    var bottom = ab[1] - gb[3];
    return {
      x: Math.round(left * 100) / 100,
      y: Math.round(top * 100) / 100,
      width: Math.round((right - left) * 100) / 100,
      height: Math.round((bottom - top) * 100) / 100,
      nativeBounds: [gb[0], gb[1], gb[2], gb[3]]
    };
  }

  function clamp255(n) {
    var v = Number(n);
    if (isNaN(v)) return 0;
    return Math.max(0, Math.min(255, v));
  }

  function hexByte(n) {
    var h = Math.round(clamp255(n)).toString(16);
    return h.length < 2 ? "0" + h : h;
  }

  function colorToInfo(c) {
    if (!c) return null;
    try {
      if (c.typename === "NoColor") return { type: "none" };
      if (c.typename === "RGBColor") {
        return {
          type: "rgb",
          r: Math.round(c.red),
          g: Math.round(c.green),
          b: Math.round(c.blue),
          hex: "#" + hexByte(c.red) + hexByte(c.green) + hexByte(c.blue)
        };
      }
      if (c.typename === "CMYKColor") {
        return { type: "cmyk", c: c.cyan, m: c.magenta, y: c.yellow, k: c.black };
      }
      if (c.typename === "GrayColor") {
        return { type: "gray", gray: c.gray };
      }
      if (c.typename === "SpotColor") {
        return { type: "spot", name: c.spot.name, tint: c.tint };
      }
      if (c.typename === "GradientColor") {
        return { type: "gradient", name: c.gradient ? c.gradient.name : "", angle: c.angle };
      }
      return { type: String(c.typename || "unknown") };
    } catch (e) {
      return null;
    }
  }

  function makeColor(doc, spec) {
    if (spec === null || spec === undefined || spec === "none") {
      return new NoColor();
    }
    if (typeof spec === "string") {
      var s = spec.replace(/^\s+|\s+$/g, "");
      if (s.toLowerCase() === "none") return new NoColor();
      if (s.charAt(0) === "#") s = s.slice(1);
      if (s.length === 3) {
        s = s.charAt(0) + s.charAt(0) + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2);
      }
      if (s.length === 6 && /^[0-9a-fA-F]{6}$/.test(s)) {
        var rgbH = new RGBColor();
        rgbH.red = parseInt(s.substr(0, 2), 16);
        rgbH.green = parseInt(s.substr(2, 2), 16);
        rgbH.blue = parseInt(s.substr(4, 2), 16);
        return rgbH;
      }
      if (doc) {
        try {
          return doc.swatches.getByName(spec).color;
        } catch (e) {}
      }
      throw new Error("Invalid color specification: " + spec);
    }
    if (isArr(spec)) {
      if (spec.length === 4) {
        var cmykA = new CMYKColor();
        cmykA.cyan = Number(spec[0]);
        cmykA.magenta = Number(spec[1]);
        cmykA.yellow = Number(spec[2]);
        cmykA.black = Number(spec[3]);
        return cmykA;
      }
      if (spec.length >= 3) {
        var r = Number(spec[0]), g = Number(spec[1]), b = Number(spec[2]);
        var isNorm = r <= 1 && g <= 1 && b <= 1 && ((r > 0 && r < 1) || (g > 0 && g < 1) || (b > 0 && b < 1));
        var rgbA = new RGBColor();
        rgbA.red = clamp255(isNorm ? r * 255 : r);
        rgbA.green = clamp255(isNorm ? g * 255 : g);
        rgbA.blue = clamp255(isNorm ? b * 255 : b);
        return rgbA;
      }
    }
    if (typeof spec === "object") {
      if (spec.swatch && doc) return doc.swatches.getByName(String(spec.swatch)).color;
      if (spec.hex) return makeColor(doc, String(spec.hex));
      if (spec.c !== undefined || spec.m !== undefined) {
        var cmykO = new CMYKColor();
        cmykO.cyan = Number(spec.c || 0);
        cmykO.magenta = Number(spec.m || 0);
        cmykO.yellow = Number(spec.y || 0);
        cmykO.black = Number(spec.k || 0);
        return cmykO;
      }
      if (spec.gray !== undefined) {
        var gr = new GrayColor();
        gr.gray = Number(spec.gray);
        return gr;
      }
      if (spec.r !== undefined || spec.g !== undefined || spec.b !== undefined) {
        var rgbO = new RGBColor();
        rgbO.red = clamp255(spec.r || 0);
        rgbO.green = clamp255(spec.g || 0);
        rgbO.blue = clamp255(spec.b || 0);
        return rgbO;
      }
    }
    throw new Error("Unsupported color format");
  }

  function resolveEnum(enumObj, candidates) {
    for (var i = 0; i < candidates.length; i++) {
      try {
        var v = enumObj[candidates[i]];
        if (v !== undefined) return v;
      } catch (e) {}
    }
    return undefined;
  }

  var BLEND_NAMES = {
    normal: ["NORMAL"],
    multiply: ["MULTIPLY"],
    screen: ["SCREEN"],
    overlay: ["OVERLAY"],
    soft_light: ["SOFTLIGHT"],
    hard_light: ["HARDLIGHT"],
    color_dodge: ["COLORDODGE"],
    color_burn: ["COLORBURN"],
    darken: ["DARKEN"],
    lighten: ["LIGHTEN"],
    difference: ["DIFFERENCE"],
    exclusion: ["EXCLUSION"],
    hue: ["HUE"],
    saturation: ["SATURATION"],
    color: ["COLORBLEND", "COLOR"],
    luminosity: ["LUMINOSITY"]
  };

  var JUST_NAMES = {
    left: ["LEFT"],
    right: ["RIGHT"],
    center: ["CENTER"],
    full_left: ["FULLJUSTIFYLASTLINELEFT"],
    full_right: ["FULLJUSTIFYLASTLINERIGHT"],
    full_center: ["FULLJUSTIFYLASTLINECENTER"],
    full: ["FULLJUSTIFY"]
  };

  function resolveBlendMode(name) {
    var bk = String(name || "").toLowerCase().replace(/\s+/g, "_");
    var candidates = BLEND_NAMES[bk];
    if (!candidates) return undefined;
    return resolveEnum(BlendModes, candidates);
  }

  function resolveJustification(name) {
    var jk = String(name || "").toLowerCase();
    var candidates = JUST_NAMES[jk];
    if (!candidates) return undefined;
    return resolveEnum(Justification, candidates);
  }

  function findLayer(doc, ref) {
    if (ref === undefined || ref === null || ref === "" || ref === "active") {
      if (doc.activeLayer && !doc.activeLayer.locked) return doc.activeLayer;
      for (var li = 0; li < doc.layers.length; li++) {
        if (!doc.layers[li].locked) {
          doc.activeLayer = doc.layers[li];
          return doc.layers[li];
        }
      }
      return doc.activeLayer;
    }
    if (typeof ref === "number") {
      if (ref < 0 || ref >= doc.layers.length) throw new Error("Layer index out of range: " + ref);
      return doc.layers[ref];
    }
    var name = String(ref);
    function searchLayers(collection) {
      for (var i = 0; i < collection.length; i++) {
        if (collection[i].name === name) return collection[i];
        if (collection[i].layers && collection[i].layers.length > 0) {
          var sub = searchLayers(collection[i].layers);
          if (sub) return sub;
        }
      }
      return null;
    }
    var found = searchLayers(doc.layers);
    if (!found) throw new Error("Layer not found: " + name);
    return found;
  }

  function findItem(doc, ref) {
    if (ref === undefined || ref === null || ref === "selection") {
      if (doc.selection && doc.selection.length > 0) return doc.selection[0];
      throw new Error("No item specified and selection is empty");
    }
    if (typeof ref === "number") {
      if (ref < 0 || ref >= doc.pageItems.length) throw new Error("Item index out of range: " + ref);
      return doc.pageItems[ref];
    }
    var target = String(ref);
    for (var i = 0; i < doc.pageItems.length; i++) {
      if (doc.pageItems[i].name === target) return doc.pageItems[i];
    }
    throw new Error("PageItem not found: " + target);
  }

  function resolveItems(doc, refs) {
    if (!refs || refs === "selection") {
      var sel = [];
      if (doc.selection) {
        for (var i = 0; i < doc.selection.length; i++) sel.push(doc.selection[i]);
      }
      return sel;
    }
    if (isArr(refs)) {
      var out = [];
      for (var j = 0; j < refs.length; j++) out.push(findItem(doc, refs[j]));
      return out;
    }
    return [findItem(doc, refs)];
  }

  function applyCommonStyle(doc, item, a) {
    if (!a) return;
    if (a.name !== undefined) item.name = String(a.name);
    if (a.opacity !== undefined) item.opacity = Number(a.opacity);
    if (a.blendMode !== undefined) {
      var bm = resolveBlendMode(a.blendMode);
      if (bm !== undefined) item.blendingMode = bm;
    }
    var targets = [];
    if (item.typename === "CompoundPathItem") {
      for (var ci = 0; ci < item.pathItems.length; ci++) targets.push(item.pathItems[ci]);
    } else if (item.typename === "PathItem") {
      targets.push(item);
    }
    for (var ti = 0; ti < targets.length; ti++) {
      var p = targets[ti];
      if (a.fill !== undefined) {
        if (a.fill === null || a.fill === "none" || a.fill === false) {
          p.filled = false;
        } else {
          p.filled = true;
          p.fillColor = makeColor(doc, a.fill);
        }
      }
      if (a.stroke !== undefined) {
        if (a.stroke === null || a.stroke === "none" || a.stroke === false) {
          p.stroked = false;
        } else {
          p.stroked = true;
          p.strokeColor = makeColor(doc, a.stroke);
        }
      }
      if (a.strokeWidth !== undefined) {
        p.stroked = true;
        p.strokeWidth = Number(a.strokeWidth);
      }
      if (a.strokeCap !== undefined) {
        var sc = String(a.strokeCap).toLowerCase();
        if (sc === "round") p.strokeCap = StrokeCap.ROUNDENDCAP;
        else if (sc === "projecting" || sc === "square") p.strokeCap = StrokeCap.PROJECTINGENDCAP;
        else p.strokeCap = StrokeCap.BUTTENDCAP;
      }
      if (a.strokeJoin !== undefined) {
        var sj = String(a.strokeJoin).toLowerCase();
        if (sj === "round") p.strokeJoin = StrokeJoin.ROUNDENDJOIN;
        else if (sj === "bevel") p.strokeJoin = StrokeJoin.BEVELENDJOIN;
        else p.strokeJoin = StrokeJoin.MITERENDJOIN;
      }
      if (a.strokeDashes !== undefined && isArr(a.strokeDashes)) {
        p.strokeDashes = a.strokeDashes;
      }
    }
  }

  function serializeItem(doc, it) {
    var row = {
      name: it.name,
      typename: it.typename,
      layer: it.layer ? it.layer.name : null,
      hidden: Boolean(it.hidden),
      locked: Boolean(it.locked),
      opacity: it.opacity,
      bounds: toArtboardBounds(doc, it.geometricBounds)
    };
    if (it.typename === "PathItem") {
      row.filled = it.filled;
      row.fill = it.filled ? colorToInfo(it.fillColor) : null;
      row.stroked = it.stroked;
      row.stroke = it.stroked ? colorToInfo(it.strokeColor) : null;
      row.strokeWidth = it.stroked ? it.strokeWidth : 0;
      row.closed = it.closed;
      row.pointCount = it.pathPoints.length;
    } else if (it.typename === "TextFrame") {
      row.contents = it.contents;
      row.kind = String(it.kind);
      try {
        var ca = it.textRange.characterAttributes;
        row.font = ca.textFont ? ca.textFont.name : null;
        row.fontSize = ca.size;
        row.fill = colorToInfo(ca.fillColor);
      } catch (e) {}
    } else if (it.typename === "GroupItem") {
      row.childCount = it.pageItems.length;
      row.clipped = Boolean(it.clipped);
    } else if (it.typename === "CompoundPathItem") {
      row.subpathCount = it.pathItems.length;
    }
    return row;
  }

  function serializeLayerTree(doc, layer, includeItems) {
    var sublayers = [];
    for (var i = 0; i < layer.layers.length; i++) {
      sublayers.push(serializeLayerTree(doc, layer.layers[i], includeItems));
    }
    var items = [];
    if (includeItems) {
      for (var j = 0; j < layer.pageItems.length; j++) {
        items.push(serializeItem(doc, layer.pageItems[j]));
      }
    }
    return {
      name: layer.name,
      visible: layer.visible,
      locked: layer.locked,
      printable: layer.printable,
      opacity: layer.opacity,
      itemCount: layer.pageItems.length,
      sublayers: sublayers,
      items: items
    };
  }

  function snapshotContext() {
    var docCount = 0;
    var active = null;
    try {
      docCount = app.documents ? app.documents.length : 0;
      if (docCount > 0) {
        var d = app.activeDocument;
        var abIdx = d.artboards.getActiveArtboardIndex();
        var ab = d.artboards[abIdx].artboardRect;
        var filePath = null;
        try { if (d.fullName) filePath = d.fullName.fsName; } catch (e) {}
        active = {
          name: d.name,
          file: filePath,
          saved: d.saved,
          colorSpace: String(d.documentColorSpace),
          artboardCount: d.artboards.length,
          activeArtboard: abIdx,
          artboardWidth: Math.round((ab[2] - ab[0]) * 100) / 100,
          artboardHeight: Math.round((ab[1] - ab[3]) * 100) / 100,
          layerCount: d.layers.length,
          activeLayer: d.activeLayer ? d.activeLayer.name : null,
          selectionCount: d.selection ? d.selection.length : 0
        };
      }
    } catch (e) {}
    return {
      appVersion: String(app.version || ""),
      year: parseYearFromVersion(app.version),
      documentCount: docCount,
      activeDocument: active
    };
  }

  function parseSvgPathData(dStr) {
    var tokens = [];
    var re = /([a-zA-Z])|([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/g;
    var m;
    while ((m = re.exec(dStr)) !== null) {
      if (m[1]) tokens.push(m[1]);
      else tokens.push(parseFloat(m[2]));
    }
    var subpaths = [];
    var curSub = null;
    var cx = 0, cy = 0, sx = 0, sy = 0;
    var lastCtrlX = 0, lastCtrlY = 0;
    var lastCmd = "";
    var i = 0;

    function nextNum() {
      if (i >= tokens.length || typeof tokens[i] !== "number") {
        throw new Error("Expected number in SVG path near token " + i);
      }
      return tokens[i++];
    }

    function hasNum() {
      return i < tokens.length && typeof tokens[i] === "number";
    }

    function startSub(x, y) {
      curSub = {
        points: [{ ax: x, ay: y, lx: x, ly: y, rx: x, ry: y }],
        closed: false
      };
      subpaths.push(curSub);
      cx = x; cy = y; sx = x; sy = y;
    }

    function lineTo(x, y) {
      if (!curSub) startSub(cx, cy);
      curSub.points.push({ ax: x, ay: y, lx: x, ly: y, rx: x, ry: y });
      cx = x; cy = y;
    }

    function cubicTo(x1, y1, x2, y2, x, y) {
      if (!curSub) startSub(cx, cy);
      var prev = curSub.points[curSub.points.length - 1];
      prev.rx = x1;
      prev.ry = y1;
      curSub.points.push({ ax: x, ay: y, lx: x2, ly: y2, rx: x, ry: y });
      lastCtrlX = x2;
      lastCtrlY = y2;
      cx = x; cy = y;
    }

    while (i < tokens.length) {
      var cmd = typeof tokens[i] === "string" ? tokens[i++] : lastCmd;
      if (cmd === "M" || cmd === "m") {
        var relM = cmd === "m";
        var mx = nextNum() + (relM ? cx : 0);
        var my = nextNum() + (relM ? cy : 0);
        startSub(mx, my);
        lastCmd = relM ? "l" : "L";
        while (hasNum()) {
          var lx = nextNum() + (relM ? cx : 0);
          var ly = nextNum() + (relM ? cy : 0);
          lineTo(lx, ly);
        }
      } else if (cmd === "L" || cmd === "l") {
        var relL = cmd === "l";
        while (hasNum()) {
          lineTo(nextNum() + (relL ? cx : 0), nextNum() + (relL ? cy : 0));
        }
        lastCmd = cmd;
      } else if (cmd === "H" || cmd === "h") {
        var relH = cmd === "h";
        while (hasNum()) {
          lineTo(nextNum() + (relH ? cx : 0), cy);
        }
        lastCmd = cmd;
      } else if (cmd === "V" || cmd === "v") {
        var relV = cmd === "v";
        while (hasNum()) {
          lineTo(cx, nextNum() + (relV ? cy : 0));
        }
        lastCmd = cmd;
      } else if (cmd === "C" || cmd === "c") {
        var relC = cmd === "c";
        while (hasNum()) {
          var ox = relC ? cx : 0, oy = relC ? cy : 0;
          var x1 = nextNum() + ox, y1 = nextNum() + oy;
          var x2 = nextNum() + ox, y2 = nextNum() + oy;
          var x = nextNum() + ox, y = nextNum() + oy;
          cubicTo(x1, y1, x2, y2, x, y);
        }
        lastCmd = cmd;
      } else if (cmd === "S" || cmd === "s") {
        var relS = cmd === "s";
        while (hasNum()) {
          var oxS = relS ? cx : 0, oyS = relS ? cy : 0;
          var sx1 = (lastCmd === "C" || lastCmd === "c" || lastCmd === "S" || lastCmd === "s") ? (2 * cx - lastCtrlX) : cx;
          var sy1 = (lastCmd === "C" || lastCmd === "c" || lastCmd === "S" || lastCmd === "s") ? (2 * cy - lastCtrlY) : cy;
          var sx2 = nextNum() + oxS, sy2 = nextNum() + oyS;
          var sxE = nextNum() + oxS, syE = nextNum() + oyS;
          cubicTo(sx1, sy1, sx2, sy2, sxE, syE);
          lastCmd = cmd;
        }
      } else if (cmd === "Q" || cmd === "q") {
        var relQ = cmd === "q";
        while (hasNum()) {
          var oxQ = relQ ? cx : 0, oyQ = relQ ? cy : 0;
          var qx = nextNum() + oxQ, qy = nextNum() + oyQ;
          var ex = nextNum() + oxQ, ey = nextNum() + oyQ;
          var c1x = cx + (2 / 3) * (qx - cx);
          var c1y = cy + (2 / 3) * (qy - cy);
          var c2x = ex + (2 / 3) * (qx - ex);
          var c2y = ey + (2 / 3) * (qy - ey);
          cubicTo(c1x, c1y, c2x, c2y, ex, ey);
          lastCtrlX = qx;
          lastCtrlY = qy;
          lastCmd = cmd;
        }
      } else if (cmd === "T" || cmd === "t") {
        var relT = cmd === "t";
        while (hasNum()) {
          var oxT = relT ? cx : 0, oyT = relT ? cy : 0;
          var tqx = (lastCmd === "Q" || lastCmd === "q" || lastCmd === "T" || lastCmd === "t") ? (2 * cx - lastCtrlX) : cx;
          var tqy = (lastCmd === "Q" || lastCmd === "q" || lastCmd === "T" || lastCmd === "t") ? (2 * cy - lastCtrlY) : cy;
          var tex = nextNum() + oxT, tey = nextNum() + oyT;
          var tc1x = cx + (2 / 3) * (tqx - cx);
          var tc1y = cy + (2 / 3) * (tqy - cy);
          var tc2x = tex + (2 / 3) * (tqx - tex);
          var tc2y = tey + (2 / 3) * (tqy - tey);
          cubicTo(tc1x, tc1y, tc2x, tc2y, tex, tey);
          lastCtrlX = tqx;
          lastCtrlY = tqy;
          lastCmd = cmd;
        }
      } else if (cmd === "Z" || cmd === "z") {
        if (curSub) {
          curSub.closed = true;
          if (curSub.points.length > 1) {
            var firstP = curSub.points[0];
            var lastP = curSub.points[curSub.points.length - 1];
            if (Math.abs(firstP.ax - lastP.ax) < 1e-4 && Math.abs(firstP.ay - lastP.ay) < 1e-4) {
              firstP.lx = lastP.lx;
              firstP.ly = lastP.ly;
              curSub.points.pop();
            }
          }
          cx = sx; cy = sy;
        }
        lastCmd = cmd;
      } else {
        throw new Error("Unsupported SVG path command: " + cmd);
      }
    }
    return subpaths;
  }

  var HANDLERS = {};

  HANDLERS["doc.new"] = function (a) {
    var w = Number((a && a.width) || 1920);
    var h = Number((a && a.height) || 1080);
    var abCount = Number((a && a.artboards) || 1);
    var cs = (a && String(a.colorSpace || "rgb").toLowerCase() === "cmyk")
      ? DocumentColorSpace.CMYK
      : DocumentColorSpace.RGB;
    var doc = app.documents.add(cs, w, h, abCount);
    if (a && a.artboardName) doc.artboards[0].name = String(a.artboardName);
    return { name: doc.name, width: w, height: h, artboards: doc.artboards.length, colorSpace: String(doc.documentColorSpace) };
  };

  HANDLERS["doc.open"] = function (a) {
    var f = new File(String(a.path).replace(/\\/g, "/"));
    if (!f.exists) throw new Error("Document file not found: " + f.fsName);
    var doc = app.open(f);
    return { name: doc.name, path: f.fsName, artboards: doc.artboards.length };
  };

  HANDLERS["doc.save"] = function (a) {
    var doc = activeDoc(a && a.doc);
    if (a && a.path) {
      var f = ensureParentFolder(a.path);
      var opts = new IllustratorSaveOptions();
      if (a.pdfCompatible !== undefined) opts.pdfCompatible = Boolean(a.pdfCompatible);
      if (a.compressed !== undefined) opts.compressed = Boolean(a.compressed);
      doc.saveAs(f, opts);
      return { saved: f.fsName };
    }
    doc.save();
    return { saved: doc.fullName ? doc.fullName.fsName : doc.name };
  };

  HANDLERS["doc.save_as_pdf"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var f = ensureParentFolder(a.path);
    var opts = new PDFSaveOptions();
    if (a.preset) opts.pDFPreset = String(a.preset);
    if (a.preserveEditability !== undefined) opts.preserveEditability = Boolean(a.preserveEditability);
    doc.saveAs(f, opts);
    return { saved: f.fsName };
  };

  HANDLERS["doc.save_as_eps"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var f = ensureParentFolder(a.path);
    var opts = new EPSSaveOptions();
    doc.saveAs(f, opts);
    return { saved: f.fsName };
  };

  HANDLERS["doc.close"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var name = doc.name;
    var mode = (a && a.save) ? SaveOptions.SAVECHANGES : SaveOptions.DONOTSAVECHANGES;
    doc.close(mode);
    return { closed: name };
  };

  HANDLERS["doc.activate"] = function (a) {
    var doc = activeDoc(a.doc);
    doc.activate();
    return { active: doc.name };
  };

  HANDLERS["doc.list"] = function () {
    var out = [];
    for (var i = 0; i < app.documents.length; i++) {
      var d = app.documents[i];
      var fp = null;
      try { if (d.fullName) fp = d.fullName.fsName; } catch (e) {}
      out.push({ index: i, name: d.name, file: fp, saved: d.saved, artboards: d.artboards.length, layers: d.layers.length });
    }
    return { count: out.length, documents: out };
  };

  HANDLERS["doc.info"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var abs = [];
    for (var i = 0; i < doc.artboards.length; i++) {
      var r = doc.artboards[i].artboardRect;
      abs.push({
        index: i,
        name: doc.artboards[i].name,
        width: Math.round((r[2] - r[0]) * 100) / 100,
        height: Math.round((r[1] - r[3]) * 100) / 100,
        rect: [r[0], r[1], r[2], r[3]]
      });
    }
    var layers = [];
    for (var j = 0; j < doc.layers.length; j++) {
      var l = doc.layers[j];
      layers.push({ index: j, name: l.name, visible: l.visible, locked: l.locked, itemCount: l.pageItems.length });
    }
    var filePath = null;
    try { if (doc.fullName) filePath = doc.fullName.fsName; } catch (e) {}
    return {
      name: doc.name,
      file: filePath,
      saved: doc.saved,
      colorSpace: String(doc.documentColorSpace),
      rulerUnits: String(doc.rulerUnits),
      activeArtboard: doc.artboards.getActiveArtboardIndex(),
      artboards: abs,
      layers: layers,
      pageItemCount: doc.pageItems.length,
      swatchCount: doc.swatches.length,
      symbolCount: doc.symbols.length,
      selectionCount: doc.selection ? doc.selection.length : 0
    };
  };

  HANDLERS["doc.fit_artboard_to_artwork"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var idx = a && a.artboardIndex !== undefined ? Number(a.artboardIndex) : doc.artboards.getActiveArtboardIndex();
    var ok = doc.fitArtboardToSelectedArt ? doc.artboards.setActiveArtboardIndex(idx) : false;
    var res = doc.fitArtboardToSelectedArt ? doc.fitArtboardToSelectedArt(idx) : false;
    return { artboardIndex: idx, fitted: Boolean(res || ok) };
  };

  HANDLERS["doc.rasterize"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var it = findItem(doc, a.item);
    var opts = new RasterizeOptions();
    opts.resolution = Number(a.resolution || 300);
    opts.transparency = a.transparency !== false;
    opts.antiAliasingMethod = AntiAliasingMethod.ARTOPTIMIZED;
    var r = doc.rasterize(it, it.geometricBounds, opts);
    if (a.name) r.name = String(a.name);
    return { name: r.name, typename: r.typename };
  };

  HANDLERS["doc.undo"] = function () {
    app.undo();
    return { undone: true };
  };

  HANDLERS["doc.redo"] = function () {
    app.redo();
    return { redone: true };
  };

  HANDLERS["doc.redraw"] = function () {
    app.redraw();
    return { redrawn: true };
  };

  HANDLERS["artboard.list"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var active = doc.artboards.getActiveArtboardIndex();
    var out = [];
    for (var i = 0; i < doc.artboards.length; i++) {
      var r = doc.artboards[i].artboardRect;
      out.push({
        index: i,
        name: doc.artboards[i].name,
        active: i === active,
        width: Math.round((r[2] - r[0]) * 100) / 100,
        height: Math.round((r[1] - r[3]) * 100) / 100,
        rect: [r[0], r[1], r[2], r[3]]
      });
    }
    return { count: out.length, activeIndex: active, artboards: out };
  };

  HANDLERS["artboard.add"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var last = doc.artboards[doc.artboards.length - 1].artboardRect;
    var w = Number(a.width || (last[2] - last[0]));
    var h = Number(a.height || (last[1] - last[3]));
    var gap = Number(a.gap !== undefined ? a.gap : 100);
    var left = a.left !== undefined ? Number(a.left) : (last[2] + gap);
    var top = a.top !== undefined ? Number(a.top) : last[1];
    var ab = doc.artboards.add([left, top, left + w, top - h]);
    if (a.name) ab.name = String(a.name);
    return { index: doc.artboards.length - 1, name: ab.name, width: w, height: h };
  };

  HANDLERS["artboard.remove"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var idx = Number(a.index);
    doc.artboards.remove(idx);
    return { remaining: doc.artboards.length };
  };

  HANDLERS["artboard.set_active"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var idx = Number(a.index);
    doc.artboards.setActiveArtboardIndex(idx);
    return { activeIndex: idx, name: doc.artboards[idx].name };
  };

  HANDLERS["artboard.set_rect"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var idx = a.index !== undefined ? Number(a.index) : doc.artboards.getActiveArtboardIndex();
    var ab = doc.artboards[idx];
    if (a.rect && isArr(a.rect)) {
      ab.artboardRect = a.rect;
    } else {
      var cur = ab.artboardRect;
      var w = Number(a.width || (cur[2] - cur[0]));
      var h = Number(a.height || (cur[1] - cur[3]));
      ab.artboardRect = [cur[0], cur[1], cur[0] + w, cur[1] - h];
    }
    return { index: idx, rect: ab.artboardRect };
  };

  HANDLERS["artboard.rename"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var idx = a.index !== undefined ? Number(a.index) : doc.artboards.getActiveArtboardIndex();
    doc.artboards[idx].name = String(a.name);
    return { index: idx, name: doc.artboards[idx].name };
  };

  HANDLERS["artboard.duplicate"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var idx = a.index !== undefined ? Number(a.index) : doc.artboards.getActiveArtboardIndex();
    var r = doc.artboards[idx].artboardRect;
    var w = r[2] - r[0];
    var h = r[1] - r[3];
    var gap = Number(a.gap !== undefined ? a.gap : 100);
    var last = doc.artboards[doc.artboards.length - 1].artboardRect;
    var ab = doc.artboards.add([last[2] + gap, last[1], last[2] + gap + w, last[1] - h]);
    ab.name = String(a.name || (doc.artboards[idx].name + " Copy"));
    return { index: doc.artboards.length - 1, name: ab.name };
  };

  HANDLERS["artboard.fit_to_selection"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var idx = a && a.index !== undefined ? Number(a.index) : doc.artboards.getActiveArtboardIndex();
    var ok = doc.fitArtboardToSelectedArt(idx);
    return { index: idx, fitted: Boolean(ok) };
  };

  HANDLERS["layer.list"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var out = [];
    for (var i = 0; i < doc.layers.length; i++) {
      var l = doc.layers[i];
      out.push({ index: i, name: l.name, visible: l.visible, locked: l.locked, printable: l.printable, opacity: l.opacity, itemCount: l.pageItems.length });
    }
    return { count: out.length, layers: out };
  };

  HANDLERS["layer.tree"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var includeItems = !a || a.includeItems !== false;
    var tree = [];
    for (var i = 0; i < doc.layers.length; i++) {
      tree.push(serializeLayerTree(doc, doc.layers[i], includeItems));
    }
    return { document: doc.name, layerCount: tree.length, layers: tree };
  };

  HANDLERS["layer.create"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var l = doc.layers.add();
    if (a.name) l.name = String(a.name);
    if (a.visible !== undefined) l.visible = Boolean(a.visible);
    if (a.locked !== undefined) l.locked = Boolean(a.locked);
    if (a.printable !== undefined) l.printable = Boolean(a.printable);
    if (a.opacity !== undefined) l.opacity = Number(a.opacity);
    if (a.atBottom) l.zOrder(ZOrderMethod.SENDTOBACK);
    return { name: l.name, visible: l.visible, locked: l.locked };
  };

  HANDLERS["layer.create_sublayer"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var parent = findLayer(doc, a.parent);
    var sub = parent.layers.add();
    if (a.name) sub.name = String(a.name);
    return { name: sub.name, parent: parent.name };
  };

  HANDLERS["layer.delete"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var l = findLayer(doc, a.layer);
    var name = l.name;
    l.locked = false;
    l.remove();
    return { deleted: name };
  };

  HANDLERS["layer.rename"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var l = findLayer(doc, a.layer);
    l.name = String(a.name);
    return { name: l.name };
  };

  HANDLERS["layer.set_props"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var l = findLayer(doc, a.layer);
    if (a.name !== undefined) l.name = String(a.name);
    if (a.visible !== undefined) l.visible = Boolean(a.visible);
    if (a.locked !== undefined) l.locked = Boolean(a.locked);
    if (a.printable !== undefined) l.printable = Boolean(a.printable);
    if (a.opacity !== undefined) l.opacity = Number(a.opacity);
    if (a.blendMode !== undefined) {
      var bm = resolveBlendMode(a.blendMode);
      if (bm !== undefined) l.blendingMode = bm;
    }
    return { name: l.name, visible: l.visible, locked: l.locked, opacity: l.opacity };
  };

  HANDLERS["layer.reorder"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var l = findLayer(doc, a.layer);
    var pos = String(a.position || "front").toLowerCase();
    if (pos === "front") l.zOrder(ZOrderMethod.BRINGTOFRONT);
    else if (pos === "back") l.zOrder(ZOrderMethod.SENDTOBACK);
    else if (pos === "forward") l.zOrder(ZOrderMethod.BRINGFORWARD);
    else if (pos === "backward") l.zOrder(ZOrderMethod.SENDBACKWARD);
    return { layer: l.name, position: pos };
  };

  HANDLERS["layer.duplicate"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var src = findLayer(doc, a.layer);
    var dst = doc.layers.add();
    dst.name = String(a.newName || (src.name + " Copy"));
    for (var i = src.pageItems.length - 1; i >= 0; i--) {
      src.pageItems[i].duplicate(dst, ElementPlacement.PLACEATBEGINNING);
    }
    return { name: dst.name, itemCount: dst.pageItems.length };
  };

  HANDLERS["layer.clear"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var l = findLayer(doc, a.layer);
    var wasLocked = l.locked;
    l.locked = false;
    var count = l.pageItems.length;
    while (l.pageItems.length > 0) l.pageItems[0].remove();
    l.locked = wasLocked;
    return { layer: l.name, removedItems: count };
  };

  HANDLERS["shape.rect"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var layer = findLayer(doc, a.layer);
    var pt = toNativePoint(doc, a.x || 0, a.y || 0, a.coordSpace, a.artboardIndex);
    var item = layer.pathItems.rectangle(pt[1], pt[0], Number(a.width || 100), Number(a.height || 100));
    applyCommonStyle(doc, item, a);
    return serializeItem(doc, item);
  };

  HANDLERS["shape.rounded_rect"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var layer = findLayer(doc, a.layer);
    var pt = toNativePoint(doc, a.x || 0, a.y || 0, a.coordSpace, a.artboardIndex);
    var r = Number(a.radius !== undefined ? a.radius : 12);
    var item = layer.pathItems.roundedRectangle(pt[1], pt[0], Number(a.width || 100), Number(a.height || 100), Number(a.radiusX || r), Number(a.radiusY || r));
    applyCommonStyle(doc, item, a);
    return serializeItem(doc, item);
  };

  HANDLERS["shape.ellipse"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var layer = findLayer(doc, a.layer);
    var w = Number(a.width || (a.radius ? Number(a.radius) * 2 : 100));
    var h = Number(a.height || (a.radius ? Number(a.radius) * 2 : 100));
    var x = a.cx !== undefined ? (Number(a.cx) - w / 2) : Number(a.x || 0);
    var y = a.cy !== undefined ? (Number(a.cy) - h / 2) : Number(a.y || 0);
    var pt = toNativePoint(doc, x, y, a.coordSpace, a.artboardIndex);
    var item = layer.pathItems.ellipse(pt[1], pt[0], w, h);
    applyCommonStyle(doc, item, a);
    return serializeItem(doc, item);
  };

  HANDLERS["shape.polygon"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var layer = findLayer(doc, a.layer);
    var pt = toNativePoint(doc, a.cx !== undefined ? a.cx : (a.x || 0), a.cy !== undefined ? a.cy : (a.y || 0), a.coordSpace, a.artboardIndex);
    var item = layer.pathItems.polygon(pt[0], pt[1], Number(a.radius || 50), Number(a.sides || 6));
    applyCommonStyle(doc, item, a);
    return serializeItem(doc, item);
  };

  HANDLERS["shape.star"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var layer = findLayer(doc, a.layer);
    var pt = toNativePoint(doc, a.cx !== undefined ? a.cx : (a.x || 0), a.cy !== undefined ? a.cy : (a.y || 0), a.coordSpace, a.artboardIndex);
    var outer = Number(a.outerRadius || a.radius || 60);
    var inner = Number(a.innerRadius || outer * 0.45);
    var item = layer.pathItems.star(pt[0], pt[1], outer, inner, Number(a.points || 5));
    applyCommonStyle(doc, item, a);
    return serializeItem(doc, item);
  };

  HANDLERS["shape.line"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var layer = findLayer(doc, a.layer);
    var p1 = toNativePoint(doc, a.x1 || 0, a.y1 || 0, a.coordSpace, a.artboardIndex);
    var p2 = toNativePoint(doc, a.x2 || 100, a.y2 || 0, a.coordSpace, a.artboardIndex);
    var item = layer.pathItems.add();
    item.setEntirePath([p1, p2]);
    item.filled = false;
    item.stroked = true;
    applyCommonStyle(doc, item, a);
    return serializeItem(doc, item);
  };

  HANDLERS["shape.arc"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var layer = findLayer(doc, a.layer);
    var cx = Number(a.cx || 0), cy = Number(a.cy || 0);
    var r = Number(a.radius || 80);
    var startDeg = Number(a.startAngle || 0);
    var endDeg = Number(a.endAngle || 180);
    var steps = Math.max(4, Number(a.segments || 24));
    var pts = [];
    for (var i = 0; i <= steps; i++) {
      var rad = (startDeg + (endDeg - startDeg) * (i / steps)) * Math.PI / 180;
      pts.push(toNativePoint(doc, cx + r * Math.cos(rad), cy + r * Math.sin(rad), a.coordSpace, a.artboardIndex));
    }
    var item = layer.pathItems.add();
    item.setEntirePath(pts);
    item.closed = Boolean(a.closed);
    item.filled = Boolean(a.fill);
    item.stroked = a.stroke !== false;
    applyCommonStyle(doc, item, a);
    return serializeItem(doc, item);
  };

  HANDLERS["shape.grid"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var layer = findLayer(doc, a.layer);
    var grp = layer.groupItems.add();
    grp.name = String(a.name || "VectorGrid");
    var x = Number(a.x || 0), y = Number(a.y || 0);
    var w = Number(a.width || 400), h = Number(a.height || 400);
    var cols = Math.max(1, Number(a.cols || 4));
    var rows = Math.max(1, Number(a.rows || 4));
    for (var c = 0; c <= cols; c++) {
      var lx = x + (w / cols) * c;
      var vl = grp.pathItems.add();
      vl.setEntirePath([toNativePoint(doc, lx, y, a.coordSpace, a.artboardIndex), toNativePoint(doc, lx, y + h, a.coordSpace, a.artboardIndex)]);
      vl.filled = false;
      vl.stroked = true;
      applyCommonStyle(doc, vl, a);
    }
    for (var r = 0; r <= rows; r++) {
      var ly = y + (h / rows) * r;
      var hl = grp.pathItems.add();
      hl.setEntirePath([toNativePoint(doc, x, ly, a.coordSpace, a.artboardIndex), toNativePoint(doc, x + w, ly, a.coordSpace, a.artboardIndex)]);
      hl.filled = false;
      hl.stroked = true;
      applyCommonStyle(doc, hl, a);
    }
    return serializeItem(doc, grp);
  };

  HANDLERS["path.create"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var layer = findLayer(doc, a.layer);
    var item = layer.pathItems.add();
    var pts = a.points || [];
    for (var i = 0; i < pts.length; i++) {
      var spec = pts[i];
      var pp = item.pathPoints.add();
      if (isArr(spec)) {
        var an = toNativePoint(doc, spec[0], spec[1], a.coordSpace, a.artboardIndex);
        pp.anchor = an;
        pp.leftDirection = an;
        pp.rightDirection = an;
        pp.pointType = PointType.CORNER;
      } else {
        var anchor = toNativePoint(doc, spec.anchor[0], spec.anchor[1], a.coordSpace, a.artboardIndex);
        var ld = spec.left ? toNativePoint(doc, spec.left[0], spec.left[1], a.coordSpace, a.artboardIndex) : anchor;
        var rd = spec.right ? toNativePoint(doc, spec.right[0], spec.right[1], a.coordSpace, a.artboardIndex) : anchor;
        pp.anchor = anchor;
        pp.leftDirection = ld;
        pp.rightDirection = rd;
        pp.pointType = spec.smooth ? PointType.SMOOTH : PointType.CORNER;
      }
    }
    item.closed = a.closed !== false;
    applyCommonStyle(doc, item, a);
    return serializeItem(doc, item);
  };

  HANDLERS["path.from_svg_d"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var layer = findLayer(doc, a.layer);
    var subpaths = parseSvgPathData(String(a.d || ""));
    if (subpaths.length === 0) throw new Error("SVG path data produced zero subpaths");
    var ox = Number(a.offsetX || 0);
    var oy = Number(a.offsetY || 0);
    var sc = Number(a.scale || 1);

    function buildPathIn(container, sp) {
      var p = container.pathItems.add();
      for (var j = 0; j < sp.points.length; j++) {
        var pt = sp.points[j];
        var pp = p.pathPoints.add();
        pp.anchor = toNativePoint(doc, ox + pt.ax * sc, oy + pt.ay * sc, a.coordSpace, a.artboardIndex);
        pp.leftDirection = toNativePoint(doc, ox + pt.lx * sc, oy + pt.ly * sc, a.coordSpace, a.artboardIndex);
        pp.rightDirection = toNativePoint(doc, ox + pt.rx * sc, oy + pt.ry * sc, a.coordSpace, a.artboardIndex);
        pp.pointType = PointType.CORNER;
      }
      p.closed = sp.closed;
      return p;
    }

    var created;
    if (subpaths.length === 1) {
      created = buildPathIn(layer, subpaths[0]);
    } else {
      created = layer.compoundPathItems.add();
      for (var k = 0; k < subpaths.length; k++) {
        buildPathIn(created, subpaths[k]);
      }
    }
    applyCommonStyle(doc, created, a);
    return serializeItem(doc, created);
  };

  HANDLERS["path.compound_create"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items);
    doc.selection = items;
    app.executeMenuCommand("compoundPath");
    var res = doc.selection && doc.selection.length > 0 ? doc.selection[0] : null;
    if (res && a.name) res.name = String(a.name);
    return res ? serializeItem(doc, res) : { created: true };
  };

  HANDLERS["path.compound_release"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var it = findItem(doc, a.item);
    doc.selection = [it];
    app.executeMenuCommand("noCompoundPath");
    return { released: true, selectionCount: doc.selection ? doc.selection.length : 0 };
  };

  HANDLERS["path.set_points"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var it = findItem(doc, a.item);
    var pts = [];
    for (var i = 0; i < a.points.length; i++) {
      pts.push(toNativePoint(doc, a.points[i][0], a.points[i][1], a.coordSpace, a.artboardIndex));
    }
    it.setEntirePath(pts);
    if (a.closed !== undefined) it.closed = Boolean(a.closed);
    return serializeItem(doc, it);
  };

  HANDLERS["path.smooth"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var it = findItem(doc, a.item);
    var tension = Number(a.tension || 0.25);
    var pts = it.pathPoints;
    var n = pts.length;
    if (n < 3) return serializeItem(doc, it);
    for (var i = 0; i < n; i++) {
      if (!it.closed && (i === 0 || i === n - 1)) continue;
      var prev = pts[(i - 1 + n) % n].anchor;
      var cur = pts[i].anchor;
      var next = pts[(i + 1) % n].anchor;
      var dx = (next[0] - prev[0]) * tension;
      var dy = (next[1] - prev[1]) * tension;
      pts[i].leftDirection = [cur[0] - dx, cur[1] - dy];
      pts[i].rightDirection = [cur[0] + dx, cur[1] + dy];
      pts[i].pointType = PointType.SMOOTH;
    }
    return serializeItem(doc, it);
  };

  HANDLERS["path.simplify"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var it = findItem(doc, a.item);
    doc.selection = [it];
    app.executeMenuCommand("simplify menu item");
    return serializeItem(doc, it);
  };

  HANDLERS["path.offset"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var it = findItem(doc, a.item);
    var amt = Number(a.offset || 10);
    var join = Number(a.joinType || 2);
    var miter = Number(a.miterLimit || 4);
    var xml = '<LiveEffect name="Adobe Offset Path"><Dict data="R mlim ' + miter + ' R ofst ' + amt + ' I jntp ' + join + ' "/></LiveEffect>';
    it.applyEffect(xml);
    if (a.expand) {
      doc.selection = [it];
      app.executeMenuCommand("expandStyle");
    }
    return { item: it.name, offset: amt };
  };

  HANDLERS["path.join"] = function (a) {
    var doc = activeDoc(a && a.doc);
    doc.selection = resolveItems(doc, a.items);
    app.executeMenuCommand("join");
    return { joined: true };
  };

  HANDLERS["path.close"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var it = findItem(doc, a.item);
    it.closed = a.closed !== false;
    return { item: it.name, closed: it.closed };
  };

  HANDLERS["path.reverse"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var it = findItem(doc, a.item);
    var saved = [];
    for (var i = it.pathPoints.length - 1; i >= 0; i--) {
      var pp = it.pathPoints[i];
      saved.push({ anchor: pp.anchor, left: pp.rightDirection, right: pp.leftDirection, pt: pp.pointType });
    }
    for (var j = 0; j < saved.length; j++) {
      it.pathPoints[j].anchor = saved[j].anchor;
      it.pathPoints[j].leftDirection = saved[j].left;
      it.pathPoints[j].rightDirection = saved[j].right;
      it.pathPoints[j].pointType = saved[j].pt;
    }
    return { item: it.name, pointCount: saved.length };
  };

  HANDLERS["style.set_fill"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items || a.item);
    for (var i = 0; i < items.length; i++) applyCommonStyle(doc, items[i], { fill: a.color });
    return { updated: items.length };
  };

  HANDLERS["style.set_stroke"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items || a.item);
    for (var i = 0; i < items.length; i++) {
      applyCommonStyle(doc, items[i], {
        stroke: a.color,
        strokeWidth: a.width,
        strokeCap: a.cap,
        strokeJoin: a.join,
        strokeDashes: a.dashes
      });
    }
    return { updated: items.length };
  };

  HANDLERS["style.set_opacity"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items || a.item);
    for (var i = 0; i < items.length; i++) items[i].opacity = Number(a.opacity);
    return { updated: items.length, opacity: Number(a.opacity) };
  };

  HANDLERS["style.set_blend_mode"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items || a.item);
    var bk = String(a.mode || "normal").toLowerCase().replace(/\s+/g, "_");
    var mode = resolveBlendMode(bk);
    if (mode === undefined) throw new Error("Unknown blend mode: " + a.mode);
    for (var i = 0; i < items.length; i++) items[i].blendingMode = mode;
    return { updated: items.length, mode: bk };
  };

  HANDLERS["style.set_gradient_fill"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var it = findItem(doc, a.item);
    var grad = doc.gradients.add();
    grad.name = String(a.name || ("Gradient_" + new Date().getTime()));
    grad.type = String(a.type || "linear").toLowerCase() === "radial" ? GradientType.RADIAL : GradientType.LINEAR;
    var stops = a.stops || [{ color: "#000000", position: 0 }, { color: "#FFFFFF", position: 100 }];
    while (grad.gradientStops.length < stops.length) grad.gradientStops.add();
    for (var i = 0; i < stops.length; i++) {
      var st = grad.gradientStops[i];
      st.color = makeColor(doc, stops[i].color);
      st.rampPoint = Number(stops[i].position !== undefined ? stops[i].position : (i * 100 / Math.max(1, stops.length - 1)));
      if (stops[i].opacity !== undefined) st.opacity = Number(stops[i].opacity);
      if (stops[i].midPoint !== undefined) st.midPoint = Number(stops[i].midPoint);
    }
    var gc = new GradientColor();
    gc.gradient = grad;
    gc.angle = Number(a.angle !== undefined ? a.angle : 0);
    if (it.typename === "CompoundPathItem") {
      for (var c = 0; c < it.pathItems.length; c++) {
        it.pathItems[c].filled = true;
        it.pathItems[c].fillColor = gc;
      }
    } else {
      it.filled = true;
      it.fillColor = gc;
    }
    return { item: it.name, gradient: grad.name, type: String(grad.type), angle: gc.angle };
  };

  HANDLERS["style.clear_fill"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items || a.item);
    for (var i = 0; i < items.length; i++) applyCommonStyle(doc, items[i], { fill: false });
    return { updated: items.length };
  };

  HANDLERS["style.clear_stroke"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items || a.item);
    for (var i = 0; i < items.length; i++) applyCommonStyle(doc, items[i], { stroke: false });
    return { updated: items.length };
  };

  HANDLERS["style.apply_graphic_style"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var gs = doc.graphicStyles.getByName(String(a.styleName));
    var items = resolveItems(doc, a.items || a.item);
    for (var i = 0; i < items.length; i++) gs.applyTo(items[i]);
    return { style: gs.name, updated: items.length };
  };

  HANDLERS["swatch.list"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var out = [];
    for (var i = 0; i < doc.swatches.length; i++) {
      var sw = doc.swatches[i];
      out.push({ name: sw.name, color: colorToInfo(sw.color) });
    }
    return { count: out.length, swatches: out };
  };

  HANDLERS["swatch.create_rgb"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var sw = doc.swatches.add();
    sw.name = String(a.name);
    sw.color = makeColor(doc, a.color || [a.r || 0, a.g || 0, a.b || 0]);
    return { name: sw.name, color: colorToInfo(sw.color) };
  };

  HANDLERS["swatch.create_cmyk"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var sw = doc.swatches.add();
    sw.name = String(a.name);
    var c = new CMYKColor();
    c.cyan = Number(a.c || 0);
    c.magenta = Number(a.m || 0);
    c.yellow = Number(a.y || 0);
    c.black = Number(a.k || 0);
    sw.color = c;
    return { name: sw.name, color: colorToInfo(sw.color) };
  };

  HANDLERS["swatch.create_spot"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var spot = doc.spots.add();
    spot.name = String(a.name);
    spot.color = makeColor(doc, a.color);
    spot.colorType = ColorModel.SPOT;
    return { name: spot.name, color: colorToInfo(spot.color) };
  };

  HANDLERS["swatch.create_gradient"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var grad = doc.gradients.add();
    grad.name = String(a.name);
    grad.type = String(a.type || "linear").toLowerCase() === "radial" ? GradientType.RADIAL : GradientType.LINEAR;
    var stops = a.stops || [];
    while (grad.gradientStops.length < stops.length) grad.gradientStops.add();
    for (var i = 0; i < stops.length; i++) {
      grad.gradientStops[i].color = makeColor(doc, stops[i].color);
      grad.gradientStops[i].rampPoint = Number(stops[i].position);
    }
    return { name: grad.name, stops: grad.gradientStops.length };
  };

  HANDLERS["swatch.delete"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var sw = doc.swatches.getByName(String(a.name));
    sw.remove();
    return { deleted: String(a.name) };
  };

  HANDLERS["swatch.list_groups"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var out = [];
    for (var i = 0; i < doc.swatchGroups.length; i++) {
      out.push({ index: i, name: doc.swatchGroups[i].name });
    }
    return { count: out.length, groups: out };
  };

  HANDLERS["swatch.create_group"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var grp = doc.swatchGroups.add();
    grp.name = String(a.name);
    if (isArr(a.swatches)) {
      for (var i = 0; i < a.swatches.length; i++) {
        grp.addSwatch(doc.swatches.getByName(String(a.swatches[i])));
      }
    }
    return { name: grp.name };
  };

  function applyTextStyle(doc, tf, a) {
    var tr = tf.textRange;
    var ca = tr.characterAttributes;
    var pa = tr.paragraphAttributes;
    if (a.font) {
      try {
        ca.textFont = app.textFonts.getByName(String(a.font));
      } catch (e) {
        var q = String(a.font).toLowerCase();
        for (var i = 0; i < app.textFonts.length; i++) {
          if (app.textFonts[i].name.toLowerCase().indexOf(q) !== -1 || app.textFonts[i].family.toLowerCase().indexOf(q) !== -1) {
            ca.textFont = app.textFonts[i];
            break;
          }
        }
      }
    }
    if (a.fontSize !== undefined) ca.size = Number(a.fontSize);
    if (a.fill !== undefined) ca.fillColor = makeColor(doc, a.fill);
    if (a.stroke !== undefined) ca.strokeColor = makeColor(doc, a.stroke);
    if (a.strokeWidth !== undefined) ca.strokeWeight = Number(a.strokeWidth);
    if (a.tracking !== undefined) ca.tracking = Number(a.tracking);
    if (a.leading !== undefined) { ca.autoLeading = false; ca.leading = Number(a.leading); }
    if (a.horizontalScale !== undefined) ca.horizontalScale = Number(a.horizontalScale);
    if (a.verticalScale !== undefined) ca.verticalScale = Number(a.verticalScale);
    if (a.baselineShift !== undefined) ca.baselineShift = Number(a.baselineShift);
    if (a.allCaps) ca.capitalization = FontCapsOption.ALLCAPS;
    if (a.justification !== undefined) {
      var jk = resolveJustification(a.justification);
      if (jk !== undefined) pa.justification = jk;
    }
  }

  HANDLERS["text.create_point"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var layer = findLayer(doc, a.layer);
    var pt = toNativePoint(doc, a.x || 0, a.y || 0, a.coordSpace, a.artboardIndex);
    var tf = layer.textFrames.pointText(pt);
    tf.contents = String(a.text || "");
    if (a.name) tf.name = String(a.name);
    applyTextStyle(doc, tf, a);
    if (a.opacity !== undefined) tf.opacity = Number(a.opacity);
    return serializeItem(doc, tf);
  };

  HANDLERS["text.create_area"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var layer = findLayer(doc, a.layer);
    var pt = toNativePoint(doc, a.x || 0, a.y || 0, a.coordSpace, a.artboardIndex);
    var box = layer.pathItems.rectangle(pt[1], pt[0], Number(a.width || 400), Number(a.height || 160));
    var tf = layer.textFrames.areaText(box);
    tf.contents = String(a.text || "");
    if (a.name) tf.name = String(a.name);
    applyTextStyle(doc, tf, a);
    if (a.opacity !== undefined) tf.opacity = Number(a.opacity);
    return serializeItem(doc, tf);
  };

  HANDLERS["text.create_on_path"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var layer = findLayer(doc, a.layer);
    var pathItem = findItem(doc, a.pathItem);
    var tf = layer.textFrames.pathText(pathItem);
    tf.contents = String(a.text || "");
    if (a.name) tf.name = String(a.name);
    applyTextStyle(doc, tf, a);
    return serializeItem(doc, tf);
  };

  HANDLERS["text.set_content"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var tf = findItem(doc, a.item);
    tf.contents = String(a.text || "");
    return serializeItem(doc, tf);
  };

  HANDLERS["text.set_style"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var tf = findItem(doc, a.item);
    if (a.text !== undefined) tf.contents = String(a.text);
    applyTextStyle(doc, tf, a);
    return serializeItem(doc, tf);
  };

  HANDLERS["text.set_range_style"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var tf = findItem(doc, a.item);
    var start = Number(a.start || 0);
    var end = Number(a.end || tf.characters.length);
    for (var i = start; i < end && i < tf.characters.length; i++) {
      var ca = tf.characters[i].characterAttributes;
      if (a.fontSize !== undefined) ca.size = Number(a.fontSize);
      if (a.fill !== undefined) ca.fillColor = makeColor(doc, a.fill);
      if (a.tracking !== undefined) ca.tracking = Number(a.tracking);
      if (a.font) {
        try { ca.textFont = app.textFonts.getByName(String(a.font)); } catch (e) {}
      }
    }
    return { item: tf.name, start: start, end: end };
  };

  HANDLERS["text.create_outlines"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var tf = findItem(doc, a.item);
    var outlined = tf.createOutline();
    if (a.name) outlined.name = String(a.name);
    return serializeItem(doc, outlined);
  };

  HANDLERS["text.fit_box"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var tf = findItem(doc, a.item);
    if (tf.textPath) {
      var maxW = Number(a.maxWidth || 600);
      var b = tf.geometricBounds;
      var w = b[2] - b[0];
      if (w > maxW && w > 0) {
        var ratio = (maxW / w) * 100;
        tf.resize(ratio, ratio);
      }
    }
    return serializeItem(doc, tf);
  };

  HANDLERS["text.list_fonts"] = function (a) {
    var q = a && a.query ? String(a.query).toLowerCase() : "";
    var limit = Number((a && a.limit) || 120);
    var out = [];
    for (var i = 0; i < app.textFonts.length; i++) {
      var f = app.textFonts[i];
      if (!q || f.name.toLowerCase().indexOf(q) !== -1 || f.family.toLowerCase().indexOf(q) !== -1) {
        out.push({ name: f.name, family: f.family, style: f.style });
        if (out.length >= limit) break;
      }
    }
    return { count: out.length, totalInstalled: app.textFonts.length, fonts: out };
  };

  HANDLERS["text.replace_font"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var fromFont = String(a.fromFont);
    var toFont = app.textFonts.getByName(String(a.toFont));
    var updated = 0;
    for (var i = 0; i < doc.textFrames.length; i++) {
      var tf = doc.textFrames[i];
      var ca = tf.textRange.characterAttributes;
      if (ca.textFont && ca.textFont.name === fromFont) {
        ca.textFont = toFont;
        updated += 1;
      }
    }
    return { fromFont: fromFont, toFont: toFont.name, updatedFrames: updated };
  };

  HANDLERS["text.check_overset"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var overset = [];
    for (var i = 0; i < doc.textFrames.length; i++) {
      var tf = doc.textFrames[i];
      if (tf.kind === TextType.AREATEXT) {
        var totalChars = tf.contents.length;
        var visibleChars = 0;
        for (var l = 0; l < tf.lines.length; l++) visibleChars += tf.lines[l].characters.length;
        if (totalChars > visibleChars + tf.lines.length) {
          overset.push({ name: tf.name, totalChars: totalChars, visibleChars: visibleChars });
        }
      }
    }
    return { count: overset.length, oversetFrames: overset };
  };

  HANDLERS["transform.move"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items || a.item);
    var dx = Number(a.dx || 0);
    var dy = a.coordSpace === "native" ? Number(a.dy || 0) : -Number(a.dy || 0);
    for (var i = 0; i < items.length; i++) items[i].translate(dx, dy);
    return { moved: items.length, dx: dx, dy: dy };
  };

  HANDLERS["transform.scale"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items || a.item);
    var sx = Number(a.scaleX !== undefined ? a.scaleX : (a.scale || 100));
    var sy = Number(a.scaleY !== undefined ? a.scaleY : (a.scale || 100));
    var scaleStrokes = a.scaleStrokes !== false;
    for (var i = 0; i < items.length; i++) {
      items[i].resize(sx, sy, true, true, true, true, scaleStrokes ? ((sx + sy) / 2) : 100, Transformation.CENTER);
    }
    return { scaled: items.length, scaleX: sx, scaleY: sy };
  };

  HANDLERS["transform.rotate"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items || a.item);
    var deg = Number(a.angle || 0);
    for (var i = 0; i < items.length; i++) items[i].rotate(deg, true, true, true, true, Transformation.CENTER);
    return { rotated: items.length, angle: deg };
  };

  HANDLERS["transform.reflect"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items || a.item);
    var axis = String(a.axis || "horizontal").toLowerCase() === "vertical" ? -100 : 100;
    var mat = app.getScaleMatrix(axis === 100 ? -100 : 100, axis);
    for (var i = 0; i < items.length; i++) items[i].transform(mat, true, true, true, true, 1, Transformation.CENTER);
    return { reflected: items.length };
  };

  HANDLERS["transform.shear"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items || a.item);
    var angle = Number(a.angle || 15);
    var rad = angle * Math.PI / 180;
    var mat = new Matrix();
    mat.mValueA = 1;
    mat.mValueB = 0;
    mat.mValueC = Math.tan(rad);
    mat.mValueD = 1;
    mat.mValueTX = 0;
    mat.mValueTY = 0;
    for (var i = 0; i < items.length; i++) items[i].transform(mat, true, true, true, true, 1, Transformation.CENTER);
    return { sheared: items.length, angle: angle };
  };

  HANDLERS["transform.set_bounds"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var it = findItem(doc, a.item);
    var pt = toNativePoint(doc, a.x || 0, a.y || 0, a.coordSpace, a.artboardIndex);
    if (a.width !== undefined) it.width = Number(a.width);
    if (a.height !== undefined) it.height = Number(a.height);
    it.left = pt[0];
    it.top = pt[1];
    return serializeItem(doc, it);
  };

  HANDLERS["transform.align_to_artboard"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items || a.item);
    var ab = getActiveArtboardRect(doc, a.artboardIndex);
    var abW = ab[2] - ab[0];
    var abH = ab[1] - ab[3];
    var h = String(a.horizontal || "none").toLowerCase();
    var v = String(a.vertical || "none").toLowerCase();
    var pad = Number(a.margin || 0);
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var gb = it.geometricBounds;
      var iw = gb[2] - gb[0];
      var ih = gb[1] - gb[3];
      var dx = 0, dy = 0;
      if (h === "left") dx = (ab[0] + pad) - gb[0];
      else if (h === "center") dx = (ab[0] + (abW - iw) / 2) - gb[0];
      else if (h === "right") dx = (ab[2] - pad - iw) - gb[0];
      if (v === "top") dy = (ab[1] - pad) - gb[1];
      else if (v === "center" || v === "middle") dy = (ab[1] - (abH - ih) / 2) - gb[1];
      else if (v === "bottom") dy = (ab[3] + pad + ih) - gb[1];
      it.translate(dx, dy);
    }
    return { aligned: items.length, horizontal: h, vertical: v };
  };

  HANDLERS["transform.align_items"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items);
    if (items.length < 2) return { aligned: 0 };
    var minX = Infinity, maxX = -Infinity, maxY = -Infinity, minY = Infinity;
    for (var i = 0; i < items.length; i++) {
      var g = items[i].geometricBounds;
      if (g[0] < minX) minX = g[0];
      if (g[2] > maxX) maxX = g[2];
      if (g[1] > maxY) maxY = g[1];
      if (g[3] < minY) minY = g[3];
    }
    var mode = String(a.mode || "center_x").toLowerCase();
    for (var j = 0; j < items.length; j++) {
      var b = items[j].geometricBounds;
      var iw = b[2] - b[0];
      var ih = b[1] - b[3];
      if (mode === "left") items[j].translate(minX - b[0], 0);
      else if (mode === "right") items[j].translate((maxX - iw) - b[0], 0);
      else if (mode === "center_x") items[j].translate(((minX + maxX - iw) / 2) - b[0], 0);
      else if (mode === "top") items[j].translate(0, maxY - b[1]);
      else if (mode === "bottom") items[j].translate(0, (minY + ih) - b[1]);
      else if (mode === "center_y") items[j].translate(0, ((maxY + minY + ih) / 2) - b[1]);
    }
    return { aligned: items.length, mode: mode };
  };

  HANDLERS["transform.distribute_items"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items);
    if (items.length < 2) return { distributed: 0 };
    var axis = String(a.axis || "horizontal").toLowerCase();
    var gap = a.gap !== undefined ? Number(a.gap) : null;
    if (axis === "horizontal") {
      items.sort(function (x, y) { return x.geometricBounds[0] - y.geometricBounds[0]; });
      var cursorX = items[0].geometricBounds[2];
      if (gap !== null) {
        for (var i = 1; i < items.length; i++) {
          var b = items[i].geometricBounds;
          items[i].translate((cursorX + gap) - b[0], 0);
          cursorX = items[i].geometricBounds[2];
        }
      } else {
        var firstC = (items[0].geometricBounds[0] + items[0].geometricBounds[2]) / 2;
        var lastC = (items[items.length - 1].geometricBounds[0] + items[items.length - 1].geometricBounds[2]) / 2;
        var stepX = (lastC - firstC) / (items.length - 1);
        for (var j = 1; j < items.length - 1; j++) {
          var curC = (items[j].geometricBounds[0] + items[j].geometricBounds[2]) / 2;
          items[j].translate((firstC + stepX * j) - curC, 0);
        }
      }
    } else {
      items.sort(function (x, y) { return y.geometricBounds[1] - x.geometricBounds[1]; });
      var cursorY = items[0].geometricBounds[3];
      if (gap !== null) {
        for (var k = 1; k < items.length; k++) {
          var by = items[k].geometricBounds;
          items[k].translate(0, (cursorY - gap) - by[1]);
          cursorY = items[k].geometricBounds[3];
        }
      } else {
        var firstY = (items[0].geometricBounds[1] + items[0].geometricBounds[3]) / 2;
        var lastY = (items[items.length - 1].geometricBounds[1] + items[items.length - 1].geometricBounds[3]) / 2;
        var stepY = (lastY - firstY) / (items.length - 1);
        for (var m = 1; m < items.length - 1; m++) {
          var curY = (items[m].geometricBounds[1] + items[m].geometricBounds[3]) / 2;
          items[m].translate(0, (firstY + stepY * m) - curY);
        }
      }
    }
    return { distributed: items.length, axis: axis };
  };

  HANDLERS["group.create"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var layer = findLayer(doc, a.layer);
    var items = resolveItems(doc, a.items);
    var grp = layer.groupItems.add();
    if (a.name) grp.name = String(a.name);
    for (var i = items.length - 1; i >= 0; i--) {
      items[i].move(grp, ElementPlacement.PLACEATBEGINNING);
    }
    return serializeItem(doc, grp);
  };

  HANDLERS["group.ungroup"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var grp = findItem(doc, a.item);
    var parent = grp.parent;
    var moved = 0;
    while (grp.pageItems.length > 0) {
      grp.pageItems[0].move(parent, ElementPlacement.PLACEBEFORE);
      moved += 1;
    }
    grp.remove();
    return { ungroupedItems: moved };
  };

  HANDLERS["group.add_items"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var grp = findItem(doc, a.group);
    var items = resolveItems(doc, a.items);
    for (var i = 0; i < items.length; i++) items[i].move(grp, ElementPlacement.PLACEATEND);
    return { group: grp.name, added: items.length };
  };

  HANDLERS["group.clip_mask_create"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var layer = findLayer(doc, a.layer);
    var maskItem = findItem(doc, a.maskItem);
    var contents = resolveItems(doc, a.items);
    var grp = layer.groupItems.add();
    if (a.name) grp.name = String(a.name);
    for (var i = contents.length - 1; i >= 0; i--) {
      contents[i].move(grp, ElementPlacement.PLACEATBEGINNING);
    }
    maskItem.move(grp, ElementPlacement.PLACEATBEGINNING);
    maskItem.clipping = true;
    grp.clipped = true;
    return serializeItem(doc, grp);
  };

  HANDLERS["group.clip_mask_release"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var grp = findItem(doc, a.item);
    grp.clipped = false;
    for (var i = 0; i < grp.pageItems.length; i++) {
      try { grp.pageItems[i].clipping = false; } catch (e) {}
    }
    return serializeItem(doc, grp);
  };

  HANDLERS["item.info"] = function (a) {
    var doc = activeDoc(a && a.doc);
    return serializeItem(doc, findItem(doc, a.item));
  };

  HANDLERS["item.list"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var scope = (a && a.layer) ? findLayer(doc, a.layer).pageItems : doc.pageItems;
    var limit = Number((a && a.limit) || 200);
    var out = [];
    for (var i = 0; i < scope.length && i < limit; i++) out.push(serializeItem(doc, scope[i]));
    return { count: out.length, total: scope.length, items: out };
  };

  HANDLERS["item.find"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var q = String((a && a.query) || "").toLowerCase();
    var t = a && a.typename ? String(a.typename).toLowerCase() : "";
    var out = [];
    for (var i = 0; i < doc.pageItems.length; i++) {
      var it = doc.pageItems[i];
      var nameOk = !q || it.name.toLowerCase().indexOf(q) !== -1;
      var typeOk = !t || it.typename.toLowerCase() === t;
      if (nameOk && typeOk) out.push(serializeItem(doc, it));
    }
    return { count: out.length, items: out };
  };

  HANDLERS["item.delete"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items || a.item);
    var count = items.length;
    for (var i = 0; i < items.length; i++) items[i].remove();
    return { deleted: count };
  };

  HANDLERS["item.duplicate"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var it = findItem(doc, a.item);
    var dup = it.duplicate();
    if (a.newName) dup.name = String(a.newName);
    if (a.dx !== undefined || a.dy !== undefined) {
      var dy = a.coordSpace === "native" ? Number(a.dy || 0) : -Number(a.dy || 0);
      dup.translate(Number(a.dx || 0), dy);
    }
    return serializeItem(doc, dup);
  };

  HANDLERS["item.rename"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var it = findItem(doc, a.item);
    it.name = String(a.name);
    return { name: it.name };
  };

  HANDLERS["item.set_props"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var it = findItem(doc, a.item);
    if (a.name !== undefined) it.name = String(a.name);
    if (a.hidden !== undefined) it.hidden = Boolean(a.hidden);
    if (a.locked !== undefined) it.locked = Boolean(a.locked);
    if (a.opacity !== undefined) it.opacity = Number(a.opacity);
    return serializeItem(doc, it);
  };

  HANDLERS["item.move_to_layer"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items || a.item);
    var layer = findLayer(doc, a.layer);
    for (var i = 0; i < items.length; i++) items[i].move(layer, ElementPlacement.PLACEATBEGINNING);
    return { moved: items.length, layer: layer.name };
  };

  HANDLERS["item.reorder"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var it = findItem(doc, a.item);
    var pos = String(a.position || "front").toLowerCase();
    if (pos === "front") it.zOrder(ZOrderMethod.BRINGTOFRONT);
    else if (pos === "back") it.zOrder(ZOrderMethod.SENDTOBACK);
    else if (pos === "forward") it.zOrder(ZOrderMethod.BRINGFORWARD);
    else if (pos === "backward") it.zOrder(ZOrderMethod.SENDBACKWARD);
    return { item: it.name, position: pos };
  };

  HANDLERS["item.select"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var items = resolveItems(doc, a.items || a.item);
    doc.selection = items;
    return { selected: items.length };
  };

  HANDLERS["item.deselect_all"] = function (a) {
    var doc = activeDoc(a && a.doc);
    doc.selection = null;
    return { selected: 0 };
  };

  HANDLERS["item.select_all"] = function (a) {
    var doc = activeDoc(a && a.doc);
    app.executeMenuCommand("selectall");
    return { selected: doc.selection ? doc.selection.length : 0 };
  };

  HANDLERS["item.bounds"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var it = findItem(doc, a.item);
    return {
      item: it.name,
      geometric: toArtboardBounds(doc, it.geometricBounds, a.artboardIndex),
      visible: toArtboardBounds(doc, it.visibleBounds, a.artboardIndex)
    };
  };

  HANDLERS["selection.info"] = function (a) {
    var doc = activeDoc(a && a.doc);
    var out = [];
    if (doc.selection) {
      for (var i = 0; i < doc.selection.length; i++) {
        out.push(serializeItem(doc, doc.selection[i]));
      }
    }
    return { count: out.length, items: out };
  };

  function executeSingle(op, args) {
    var fn = HANDLERS[op];
    if (!fn) throw new Error("UNKNOWN_OPERATION: " + op);
    return fn(args || {});
  }

  function handleRequest(payloadJson) {
    var started = new Date().getTime();
    try {
      var req = jsonParse(payloadJson);
      var mode = req.mode || "single";
      var shouldRedraw = req.redraw !== false;

      if (mode === "eval") {
        var evalOut = eval(String(req.code || ""));
        if (shouldRedraw) { try { app.redraw(); } catch (e) {} }
        return jsonStringify({
          ok: true,
          result: safeVal(evalOut),
          context: snapshotContext(),
          durationMs: new Date().getTime() - started
        });
      }

      if (mode === "batch") {
        var ops = req.operations || [];
        var stopOnError = req.stopOnError !== false;
        var results = [];
        var failed = 0;
        for (var i = 0; i < ops.length; i++) {
          var item = ops[i];
          try {
            var res = executeSingle(item.operation, item.args || {});
            results.push({ index: i, operation: item.operation, ok: true, result: res });
          } catch (opErr) {
            failed += 1;
            results.push({ index: i, operation: item.operation, ok: false, error: String(opErr.message || opErr) });
            if (stopOnError) break;
          }
        }
        if (shouldRedraw) { try { app.redraw(); } catch (e) {} }
        return jsonStringify({
          ok: failed === 0,
          total: ops.length,
          executed: results.length,
          failed: failed,
          results: results,
          context: snapshotContext(),
          durationMs: new Date().getTime() - started
        });
      }

      var op = String(req.operation || "");
      var singleRes = executeSingle(op, req.args || {});
      var readOnly = op === "doc.info" || op === "doc.list" || op === "layer.list" || op === "layer.tree" ||
                     op === "artboard.list" || op === "item.info" || op === "item.list" || op === "selection.info" ||
                     op === "swatch.list" || op === "audit.document" || op === "audit.palette";
      if (shouldRedraw && !readOnly) { try { app.redraw(); } catch (e) {} }
      return jsonStringify({
        ok: true,
        operation: op,
        result: singleRes,
        context: snapshotContext(),
        durationMs: new Date().getTime() - started
      });
    } catch (err) {
      return jsonStringify({
        ok: false,
        error: String(err && err.message ? err.message : err),
        line: err && err.line ? err.line : null,
        context: snapshotContext(),
        durationMs: new Date().getTime() - started
      });
    }
  }

  globalObj.__ILMCP__ = {
    version: "0.1.0",
    handle: handleRequest,
    stringify: jsonStringify,
    parse: jsonParse,
    register: function (name, fn) {
      HANDLERS[name] = fn;
    },
    listOps: function () {
      var names = [];
      for (var k in HANDLERS) {
        if (HANDLERS.hasOwnProperty(k)) names.push(k);
      }
      return names;
    },
    util: {
      isArr: isArr,
      activeDoc: activeDoc,
      getActiveArtboardRect: getActiveArtboardRect,
      toNativePoint: toNativePoint,
      toArtboardBounds: toArtboardBounds,
      makeColor: makeColor,
      colorToInfo: colorToInfo,
      findLayer: findLayer,
      findItem: findItem,
      resolveItems: resolveItems,
      applyCommonStyle: applyCommonStyle,
      applyTextStyle: applyTextStyle,
      serializeItem: serializeItem,
      ensureParentFolder: ensureParentFolder,
      safeVal: safeVal
    }
  };
})($.global);
