function __ilm_host_meta__() {
  var ver = String(app.version || "");
  var major = parseInt(ver.split(".")[0], 10);
  var year = isNaN(major) ? 0 : (1996 + major);
  var docName = "";
  try {
    if (app.documents && app.documents.length > 0) {
      docName = app.activeDocument.name;
    }
  } catch (e) {}
  var esc = function (s) {
    return String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  };
  return '{"appVersion":"' + esc(ver) + '","major":' + (isNaN(major) ? 0 : major) + ',"year":' + year + ',"documentName":"' + esc(docName) + '"}';
}

function __ilm_handle__(payloadJson) {
  if (typeof $.global.__ILMCP__ === "undefined") {
    return '{"ok":false,"error":"ENGINE_NOT_LOADED"}';
  }
  return $.global.__ILMCP__.handle(payloadJson);
}
