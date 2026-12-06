(function () {
  "use strict";
  var cfg = (window.PLOVER && window.PLOVER.gameChecker) || {};
  var PASS = cfg.passMessage || "This is an RPG Maker XP game. It will work with Plover.";
  var MAX_INI = 65536;

  function $(id) { return document.getElementById(id); }
  function norm(p) { return String(p).replace(/\\/g, "/").toLowerCase(); }

  /* Pure detection: file paths (+ optional Game.ini text) -> verdict. */
  function detect(rawPaths, iniText) {
    var paths = rawPaths.map(norm), ev = [], lib = null, libGen = null;
    var count = function (re) { return paths.filter(function (p) { return re.test(p); }).length; };
    var rx = count(/(^|\/)data\/[^\/]+\.rxdata$/), rv = count(/(^|\/)data\/[^\/]+\.rvdata$/), rv2 = count(/(^|\/)data\/[^\/]+\.rvdata2$/);
    var aXP = count(/\.rgssad$/), aVX = count(/\.rgss2a$/), aAce = count(/\.rgss3a$/);
    if (iniText) {
      var m = /^\s*library\s*=\s*(.+?)\s*$/im.exec(iniText);
      if (m) { lib = m[1]; var d = /^rgss(\d)/i.exec(lib); if (d) libGen = d[1]; }
    }
    if (lib) ev.push("Game.ini names the library " + lib);
    if (rx) ev.push("Found " + rx + " .rxdata file" + (rx === 1 ? "" : "s") + " in Data (RPG Maker XP format)");
    if (aXP) ev.push("Found an encrypted XP archive (.rgssad)");
    if (rv) ev.push("Found " + rv + " .rvdata file" + (rv === 1 ? "" : "s") + " (RPG Maker VX format)");
    if (rv2) ev.push("Found " + rv2 + " .rvdata2 file" + (rv2 === 1 ? "" : "s") + " (RPG Maker VX Ace format)");
    if (aVX) ev.push("Found an encrypted VX archive (.rgss2a)");
    if (aAce) ev.push("Found an encrypted VX Ace archive (.rgss3a)");
    var kind = "unknown";
    if (libGen === "1") kind = "xp";
    else if (libGen === "2") kind = "vx";
    else if (libGen === "3") kind = "ace";
    else if (rx || aXP) kind = "xp";
    else if (rv || aVX) kind = "vx";
    else if (rv2 || aAce) kind = "ace";
    return { kind: kind, evidence: ev };
  }

  function show(res) {
    var box = $("check-result"), chip = $("cr-chip"), title = $("cr-title"), msg = $("cr-msg"), list = $("cr-evidence");
    box.hidden = false; box.setAttribute("data-state", res.kind);
    if (res.kind === "xp") {
      chip.setAttribute("data-status", "in-development"); chip.textContent = "RPG Maker XP";
      title.textContent = "Looks good."; msg.textContent = PASS;
    } else if (res.kind === "vx" || res.kind === "ace") {
      chip.setAttribute("data-status", "unknown"); chip.textContent = res.kind === "vx" ? "RPG Maker VX" : "RPG Maker VX Ace";
      title.textContent = "This is not an XP game.";
      msg.textContent = "Plover is built for RPG Maker XP, so this game is not supported.";
    } else if (res.kind === "error") {
      chip.setAttribute("data-status", "unknown"); chip.textContent = "Could not read";
      title.textContent = "That did not work."; msg.textContent = res.message || "The file could not be read.";
    } else {
      chip.setAttribute("data-status", "unknown"); chip.textContent = "Not recognised";
      title.textContent = "Does not look like an RPG Maker game.";
      msg.textContent = "No RPG Maker data files were found. Make sure you picked the game's main folder, the one containing Game.ini and a Data folder.";
    }
    list.textContent = "";
    res.evidence.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; list.appendChild(li); });
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function fail(m) { show({ kind: "error", message: m, evidence: [] }); }

  /* ---- Folder ---- */
  $("pick-dir").addEventListener("change", function (e) {
    var files = Array.prototype.slice.call(e.target.files || []);
    if (!files.length) return;
    var paths = files.map(function (f) { return f.webkitRelativePath || f.name; });
    var ini = null, depth = 1e9;
    files.forEach(function (f, i) {
      var p = norm(paths[i]);
      if (/(^|\/)game\.ini$/.test(p)) { var d = p.split("/").length; if (d < depth) { depth = d; ini = f; } }
    });
    var done = function (txt) { show(detect(paths, txt)); };
    if (ini && ini.size <= MAX_INI) ini.text().then(done, function () { done(null); }); else done(null);
  });

  /* ---- Zip (central directory parsed locally) ---- */
  function listZip(file) {
    var size = file.size;
    if (size < 22) return Promise.reject(new Error("That file is too small to be a zip."));
    var tailLen = Math.min(size, 65557);
    return file.slice(size - tailLen, size).arrayBuffer().then(function (buf) {
      var dv = new DataView(buf), eocd = -1;
      for (var i = tailLen - 22; i >= 0; i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
      if (eocd < 0) throw new Error("That does not look like a .zip file.");
      var total = dv.getUint16(eocd + 10, true), cdSize = dv.getUint32(eocd + 12, true), cdOff = dv.getUint32(eocd + 16, true);
      if (total === 0xFFFF || cdSize === 0xFFFFFFFF || cdOff === 0xFFFFFFFF) throw new Error("This zip is too large (Zip64). Extract it and pick the folder, or use a smaller zip.");
      if (cdOff + cdSize > size) throw new Error("This zip looks damaged.");
      return file.slice(cdOff, cdOff + cdSize).arrayBuffer();
    }).then(function (buf) {
      var cd = new DataView(buf), dec = new TextDecoder("utf-8"), entries = [], p = 0;
      while (p + 46 <= cd.byteLength && entries.length < 300000) {
        if (cd.getUint32(p, true) !== 0x02014b50) break;
        var flags = cd.getUint16(p + 8, true), nlen = cd.getUint16(p + 28, true), elen = cd.getUint16(p + 30, true), clen = cd.getUint16(p + 32, true);
        if (p + 46 + nlen > cd.byteLength) break;
        entries.push({
          name: dec.decode(new Uint8Array(buf, p + 46, nlen)), flags: flags,
          method: cd.getUint16(p + 10, true), csize: cd.getUint32(p + 20, true), usize: cd.getUint32(p + 24, true), lho: cd.getUint32(p + 42, true)
        });
        p += 46 + nlen + elen + clen;
      }
      return entries;
    });
  }
  function readEntry(file, e) {
    if (e.usize > MAX_INI || (e.flags & 1)) return Promise.resolve(null);
    return file.slice(e.lho, e.lho + 30).arrayBuffer().then(function (b) {
      var h = new DataView(b);
      if (h.getUint32(0, true) !== 0x04034b50) return null;
      var start = e.lho + 30 + h.getUint16(26, true) + h.getUint16(28, true);
      return file.slice(start, start + e.csize).arrayBuffer().then(function (data) {
        if (e.method === 0) return new TextDecoder("utf-8").decode(data);
        if (e.method === 8 && typeof DecompressionStream === "function") {
          var stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
          return new Response(stream).text();
        }
        return null;
      });
    }).catch(function () { return null; });
  }
  $("pick-zip").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    listZip(file).then(function (entries) {
      var names = entries.map(function (x) { return x.name; });
      var ini = null, depth = 1e9;
      entries.forEach(function (x) { var n = norm(x.name); if (/(^|\/)game\.ini$/.test(n)) { var d = n.split("/").length; if (d < depth) { depth = d; ini = x; } } });
      return (ini ? readEntry(file, ini) : Promise.resolve(null)).then(function (txt) { show(detect(names, txt)); });
    }).catch(function (err) { fail(err && err.message ? err.message : "That file could not be read."); });
  });
})();
