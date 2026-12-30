/* Σχεδίαση και έλεγχος διαγραμμάτων (ΔΡΔ, ΔΜΚ, ΔΔΠ, κλάσεις) σε SVG.
   Γράφημα: { w, h, n: [κόμβοι], e: [ακμές] }
   Κόμβος:  { id, k, t, x, y, w?, h? }   k: ext | proc | store | state | start | end | mod | cls | pt (αόρατο άκρο ροής)
   Ακμή:    { id, a, b, t, c?, s?, ma?, mb?, dn?, up? }
            c = καμπυλότητα, s = arrow | inherit | agg (ρόμβος στο a) | assoc | dep, ma/mb = πολλαπλότητες στα άκρα a/b,
            dn/up = δεδομένα που κατεβαίνουν/ανεβαίνουν στο ΔΔΠ */
(function () {
  "use strict";
  var SIZE = { ext: [124, 46], proc: [124, 74], store: [132, 40], state: [132, 48], start: [20, 20], end: [26, 26], mod: [86, 34], cls: [140, 40], pt: [2, 2] };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function size(n) {
    var d = SIZE[n.k], w = n.w || d[0], h = n.h || d[1];
    if (n.k === "cls" && (n.at || n.me)) h = 30 + ((n.at || []).length + (n.me || []).length) * 17 + 14;
    return [w, h];
  }
  function wrap(t, max) {
    var out = [];
    String(t || "").split("\n").forEach(function (part) {
      var line = "";
      part.split(" ").forEach(function (w) {
        if (line && (line + " " + w).length > max) { out.push(line); line = w; } else line = line ? line + " " + w : w;
      });
      out.push(line);
    });
    return out;
  }
  function text(x, y, lines, lh, cls) {
    var y0 = y - (lines.length - 1) * lh / 2;
    return '<text class="' + (cls || "") + '" text-anchor="middle" dominant-baseline="central">' + lines.map(function (l, i) {
      return '<tspan x="' + x.toFixed(1) + '" y="' + (y0 + i * lh).toFixed(1) + '">' + esc(l) + "</tspan>";
    }).join("") + "</text>";
  }
  // σημείο στο περίγραμμα του κόμβου προς το (tx, ty)
  function border(n, tx, ty) {
    var s = size(n), dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy) || 1, rx = s[0] / 2, ry = s[1] / 2, k;
    if (n.k === "pt") return [n.x, n.y];
    if (n.k === "proc" || n.k === "start" || n.k === "end") k = 1 / Math.sqrt(dx * dx / (rx * rx) + dy * dy / (ry * ry) || 1);
    else k = Math.min(dx ? rx / Math.abs(dx) : 1e9, dy ? ry / Math.abs(dy) : 1e9);
    return [n.x + dx * k, n.y + dy * k, d];
  }
  function drawNode(n) {
    var s = size(n), w = s[0], h = s[1], x = n.x, y = n.y, l = x - w / 2, t = y - h / 2, o = "";
    if (n.k === "pt") return "";
    if (n.k === "start") return '<circle class="ink" cx="' + x + '" cy="' + y + '" r="10"/>';
    if (n.k === "end") return '<circle class="shape" cx="' + x + '" cy="' + y + '" r="13"/><circle class="ink" cx="' + x + '" cy="' + y + '" r="7"/>';
    if (n.k === "proc") o = '<ellipse class="shape" cx="' + x + '" cy="' + y + '" rx="' + w / 2 + '" ry="' + h / 2 + '"/>';
    else if (n.k === "store") o = '<rect class="bgfill" x="' + l + '" y="' + t + '" width="' + w + '" height="' + h + '"/><path class="lines" d="M' + l + " " + t + "h" + w + "M" + l + " " + (t + h) + "h" + w + '"/>';
    else o = '<rect class="shape" x="' + l + '" y="' + t + '" width="' + w + '" height="' + h + '" rx="' + (n.k === "state" ? 14 : 3) + '"/>';
    if (n.k === "cls" && (n.at || n.me)) {
      var yy = t + 15, at = n.at || [], me = n.me || [];
      o += text(x, yy, [n.t], 14, "nm");
      o += '<path class="thin" d="M' + l + " " + (t + 30) + "h" + w + "M" + l + " " + (t + 37 + at.length * 17) + "h" + w + '"/>';
      at.concat(me).forEach(function (r, i) {
        o += '<text class="sm" x="' + (l + 8) + '" y="' + (t + 42 + i * 17 + (i >= at.length ? 6 : 0)) + '" dominant-baseline="central">' + esc(r) + "</text>";
      });
      return o;
    }
    return o + text(x, y, wrap(n.t || ";", Math.max(5, Math.floor((w - (n.k === "proc" ? 22 : 10)) / 7.1))), 15, n.t ? "nm" : "nm q");
  }
  function head(x, y, ux, uy, len, half, cls) {
    var bx = x - ux * len, by = y - uy * len;
    return '<path class="' + cls + '" d="M' + x + " " + y + "L" + (bx - uy * half) + " " + (by + ux * half) + "L" + (bx + uy * half) + " " + (by - ux * half) + 'Z"/>';
  }
  function drawEdge(g, e, off) {
    var a = byId(g, e.a), b = byId(g, e.b), s = e.s || "arrow", o = "", p, q, m, c = e.c == null ? off : e.c;
    if (!a || !b) return "";
    if (a === b) {   // μετάβαση στην ίδια κατάσταση
      var sz = size(a), x1 = a.x - 22, x2 = a.x + 22, y = a.y - sz[1] / 2;
      var d0 = "M" + x1 + " " + y + "C" + (x1 - 16) + " " + (y - 48) + " " + (x2 + 16) + " " + (y - 48) + " " + x2 + " " + y;
      return '<path class="hit" d="' + d0 + '"/><path class="ln" d="' + d0 + '"/>' + head(x2, y, -.25, .97, 10, 5, "ah") + (e.t ? text(a.x, y - 48, wrap(e.t, 22), 14, "lb") : "");
    }
    var dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    m = [(a.x + b.x) / 2 + nx * c * 2, (a.y + b.y) / 2 + ny * c * 2];
    p = border(a, m[0], m[1]); q = border(b, m[0], m[1]);
    var ux = q[0] - m[0], uy = q[1] - m[1], ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
    var vx = p[0] - m[0], vy = p[1] - m[1], vl = Math.hypot(vx, vy) || 1; vx /= vl; vy /= vl;
    var q2 = s === "inherit" ? [q[0] - ux * 15, q[1] - uy * 15] : q, p2 = s === "agg" ? [p[0] - vx * 20, p[1] - vy * 20] : p;
    var d = "M" + p2[0].toFixed(1) + " " + p2[1].toFixed(1) + "Q" + m[0].toFixed(1) + " " + m[1].toFixed(1) + " " + q2[0].toFixed(1) + " " + q2[1].toFixed(1);
    o += '<path class="hit" d="' + d + '"/><path class="ln' + (s === "dep" ? " dash" : "") + '" d="' + d + '"/>';
    if (s === "arrow") o += head(q[0], q[1], ux, uy, 11, 5, "ah");
    if (s === "inherit") o += head(q[0], q[1], ux, uy, 16, 9, "tri");
    if (s === "dep") o += '<path class="ln" d="M' + (q[0] - ux * 12 - uy * 6) + " " + (q[1] - uy * 12 + ux * 6) + "L" + q[0] + " " + q[1] + "L" + (q[0] - ux * 12 + uy * 6) + " " + (q[1] - uy * 12 - ux * 6) + '"/>';
    if (s === "agg") o += '<path class="tri" d="M' + p[0] + " " + p[1] + "L" + (p[0] - vx * 10 - vy * 6) + " " + (p[1] - vy * 10 + vx * 6) + "L" + (p[0] - vx * 20) + " " + (p[1] - vy * 20) + "L" + (p[0] - vx * 10 + vy * 6) + " " + (p[1] - vy * 10 - vx * 6) + 'Z"/>';
    var mid = [(p[0] + 2 * m[0] + q[0]) / 4, (p[1] + 2 * m[1] + q[1]) / 4];
    if (e.t) o += text(mid[0] + (e.lx || 0), mid[1] + (e.ly || 0), wrap(e.t, e.lw || 18), 14, "lb");
    function mult(v, pt, wx, wy, back) {
      if (!v) return "";
      return text(pt[0] - wx * back + wy * 13, pt[1] - wy * back - wx * 13, [v], 14, "lb mu");
    }
    o += mult(e.ma, p, vx, vy, s === "agg" ? 30 : 16) + mult(e.mb, q, ux, uy, s === "inherit" ? 26 : 16);
    // ζεύγη δεδομένων του ΔΔΠ: βελάκια δίπλα στη γραμμή κλήσης
    function couple(lbl, side, down) {
      if (lbl == null) return "";
      var lx = (q[0] - p[0]), ly = (q[1] - p[1]), ll = Math.hypot(lx, ly) || 1; lx /= ll; ly /= ll;
      var cx0 = p[0] + lx * ll * .62 - ly * 11 * side, cy0 = p[1] + ly * ll * .62 + lx * 11 * side, r = Math.min(17, ll * .22), z = down ? 1 : -1;
      var x1 = cx0 - lx * r * z, y1 = cy0 - ly * r * z, x2 = cx0 + lx * r * z, y2 = cy0 + ly * r * z;
      return '<path class="cp" d="M' + x1 + " " + y1 + "L" + x2 + " " + y2 + '"/>' + head(x2, y2, lx * z, ly * z, 8, 4, "cph") +
        text(cx0 - ly * (9 + 4 * lbl.length) * side, cy0 + lx * 13 * side, [lbl], 13, "lb cpt");
    }
    return o + couple(e.dn, e.up != null && e.dn != null ? 1 : (dx < 0 ? 1 : -1), true) + couple(e.up, e.up != null && e.dn != null ? -1 : (dx < 0 ? 1 : -1), false);
  }
  function byId(g, id) { for (var i = 0; i < g.n.length; i++) if (g.n[i].id === id) return g.n[i]; return null; }
  // cls(id) -> επιπλέον κλάση για κόμβο/ακμή· tab: true -> εστιάζονται με το πληκτρολόγιο
  function draw(g, o) {
    o = o || {};
    var pair = {}, seen = {};
    g.e.forEach(function (e) { var k = [e.a, e.b].sort().join("|"); pair[k] = (pair[k] || 0) + 1; });
    function wrapG(kind, x, inner, label) {
      return '<g class="' + kind + " k-" + (x.k || x.s || "arrow") + " " + ((o.cls && o.cls(x.id)) || "") + '" data-id="' + esc(x.id) + '"' +
        (o.tab && inner ? ' tabindex="0" role="button" aria-label="' + esc(label) + '"' : "") + ">" + inner + "</g>";
    }
    var edges = g.e.map(function (e) {
      var k = [e.a, e.b].sort().join("|"), off = 0;
      if (pair[k] > 1 && e.a !== e.b) { var i = seen[k] = (seen[k] || 0) + 1; off = (i - (pair[k] + 1) / 2) * 26 * (e.a < e.b ? 1 : -1); }
      var A = byId(g, e.a), B = byId(g, e.b);
      return wrapG("ge", e, drawEdge(g, e, off), "Γραμμή " + (e.t || "χωρίς όνομα") + (A && B ? " από " + (A.t || A.k) + " προς " + (B.t || B.k) : ""));
    }).join("");
    return '<svg class="gsvg" viewBox="0 0 ' + g.w + " " + g.h + '" style="max-width:' + (o.max || g.w * 1.15) + 'px" role="' + (o.tab ? "group" : "img") + '" aria-label="' + esc(o.label || "Διάγραμμα") + '">' +
      edges + g.n.map(function (n) { return wrapG("gn", n, drawNode(n), n.t || n.k); }).join("") + (o.extra || "") + "</svg>";
  }

  /* ---------- κανόνες ΔΡΔ ---------- */
  function plain(s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); }
  var NM = { ext: "εξωτερική οντότητα", proc: "μετασχηματισμός", store: "αποθήκη", state: "κατάσταση", start: "αρχή", end: "τέλος", cls: "κλάση" };
  function q(n) { return "«" + (n.t || "χωρίς όνομα") + "»"; }
  // επιστρέφει [{ lv: "err" | "warn", ids, s }]
  function lintDFD(g) {
    var r = [], io = {}, dir = {};
    function add(lv, ids, s) { r.push({ lv: lv, ids: ids, s: s }); }
    g.n.forEach(function (n) { io[n.id] = { i: 0, o: 0 }; });
    g.e.forEach(function (e) {
      var a = byId(g, e.a), b = byId(g, e.b);
      io[e.a].o++; io[e.b].i++;
      if (a.k !== "proc" && b.k !== "proc") add("err", [e.id], "Η ροή " + q(a) + " → " + q(b) + " δεν περνά από μετασχηματισμό. Πηγές, αποδέκτες και αποθήκες συνδέονται μόνο με μετασχηματισμούς.");
      if (!e.t) add("err", [e.id], "Η ροή " + q(a) + " → " + q(b) + " δεν γράφει ποιο δεδομένο μεταφέρει.");
      var k = e.a + ">" + e.b; if (dir[k]) add("warn", [e.id, dir[k]], "Δύο ροές ίδιας κατεύθυνσης από " + q(a) + " προς " + q(b) + ": ένωσέ τες σε μία."); dir[k] = e.id;
    });
    var nums = {};
    g.n.forEach(function (n) {
      var x = io[n.id], p = plain(n.t);
      if (!n.t) add("err", [n.id], "Υπάρχει " + NM[n.k] + " χωρίς όνομα.");
      if (n.k === "proc") {
        if (!x.i) add("err", [n.id], "Ο μετασχηματισμός " + q(n) + " δεν έχει ροή εισόδου.");
        if (!x.o) add("err", [n.id], "Ο μετασχηματισμός " + q(n) + " δεν έχει ροή εξόδου.");
        var m = /^P?(\d+(\.\d+)*)/i.exec(n.t || "");
        if (n.t && !m) add("warn", [n.id], "Ο μετασχηματισμός " + q(n) + " δεν έχει αρίθμηση (π.χ. 1.1).");
        if (m) { if (nums[m[1]]) add("err", [n.id, nums[m[1]]], "Ο αριθμός " + m[1] + " υπάρχει σε δύο μετασχηματισμούς."); nums[m[1]] = n.id; }
      }
      if (n.k === "ext") {
        if (!x.i && !x.o) add("err", [n.id], "Η εξωτερική οντότητα " + q(n) + " δεν συνδέεται πουθενά.");
        if (/^χρηστ/.test(p)) add("warn", [n.id], "Απόφυγε το όνομα «Χρήστης»: γράψε τον ρόλο (π.χ. Πελάτης, Υπάλληλος).");
        if (/^(οθονη|fax|φαξ|τηλεφωνο|η\/υ|υπολογιστης|εκτυπωτης|πληκτρολογιο|email)/.test(p)) add("warn", [n.id], "Το " + q(n) + " είναι μέσο. Ποιος βρίσκεται πίσω από αυτό;");
      }
      if (n.k === "store") {
        if (!x.i && !x.o) add("err", [n.id], "Η αποθήκη " + q(n) + " δεν συνδέεται πουθενά.");
        else if (!x.o) add("warn", [n.id], "Στην αποθήκη " + q(n) + " μόνο γράφουμε. Ποιος τη διαβάζει;");
        else if (!x.i) add("warn", [n.id], "Από την αποθήκη " + q(n) + " μόνο διαβάζουμε. Ποιος τη γεμίζει;");
      }
    });
    return r;
  }
  /* ---------- σύγκριση με τη λύση ---------- */
  function compare(g, sol, mode) {
    var out = [], bad = [];
    function nm(n) { return n.k === "start" ? "αρχή" : n.k === "end" ? "τέλος" : n.t; }
    function key(gr, id) { return nm(byId(gr, id)); }
    var need = {}; sol.n.forEach(function (n) { need[nm(n)] = n.k; });
    var have = {}, un = 0;
    g.n.forEach(function (n) {
      var t = nm(n);
      if (!t) { un++; bad.push(n.id); return; }
      if (!need[t]) { out.push("Το «" + t + "» δεν ανήκει σε αυτό το διάγραμμα."); bad.push(n.id); }
      else if (need[t] !== n.k) { out.push("Το «" + t + "» δεν σχεδιάζεται ως " + NM[n.k] + "."); bad.push(n.id); }
      else { if (have[t] && n.k !== "ext") { out.push("Το «" + t + "» υπάρχει δύο φορές."); bad.push(n.id); } have[t] = 1; }
    });
    if (un) out.push(un === 1 ? "Ένα σύμβολο δεν έχει όνομα." : un + " σύμβολα δεν έχουν όνομα.");
    var miss = {}; Object.keys(need).forEach(function (t) { if (!have[t]) miss[need[t]] = (miss[need[t]] || 0) + 1; });
    Object.keys(miss).forEach(function (k) { out.push("Λείπει: " + NM[k] + (miss[k] > 1 ? " (" + miss[k] + ")" : "") + "."); });
    var left = sol.e.slice();
    function take(f) { for (var i = 0; i < left.length; i++) if (f(left[i])) return left.splice(i, 1)[0]; return null; }
    var pend = [];
    function ends(e, s, rev) { var a = key(g, e.a), b = key(g, e.b), x = key(sol, s.a), y = key(sol, s.b); return rev ? a === y && b === x : a === x && b === y; }
    function same(e, s) {
      var und = s.s === "assoc", fwd = ends(e, s), rev = und && ends(e, s, true);
      if (!fwd && !rev) return false;
      if ((e.t || "") !== (s.t || "") && s.t) return false;
      if (mode !== "class") return true;
      if ((e.s || "assoc") !== s.s) return false;
      var ma = fwd ? e.ma : e.mb, mb = fwd ? e.mb : e.ma;
      return (!s.ma || s.ma === ma) && (!s.mb || s.mb === mb);
    }
    g.e.forEach(function (e) { if (!take(function (s) { return same(e, s); })) pend.push(e); });
    pend.forEach(function (e) {
      var A = key(g, e.a) || "…", B = key(g, e.b) || "…", w = "«" + A + "» → «" + B + "»", s;
      bad.push(e.id);
      if ((s = take(function (s) { return ends(e, s) || (s.s === "assoc" && ends(e, s, true)); }))) {
        if (mode === "class" && (e.s || "assoc") !== s.s) out.push("Η σχέση " + w + " δεν είναι αυτού του είδους.");
        else if (s.t && (e.t || "") !== s.t) out.push((mode === "dfd" ? "Η ροή " : mode === "std" ? "Η μετάβαση " : "Η συσχέτιση ") + w + (e.t ? " έχει λάθος όνομα." : " δεν έχει όνομα."));
        else out.push("Η πολλαπλότητα στη σχέση " + w + " δεν ταιριάζει με την εκφώνηση.");
      } else if ((s = take(function (s) { return ends(e, s, true); }))) out.push("Η σύνδεση " + w + " έχει ανάποδη φορά.");
      else out.push("Η σύνδεση " + w + " δεν προκύπτει από την εκφώνηση.");
    });
    if (left.length) out.push((left.length === 1 ? "Λείπει ακόμα 1 σύνδεση" : "Λείπουν ακόμα " + left.length + " συνδέσεις") + (have[key(sol, left[0].a)] ? ", π.χ. μία που ξεκινά από το «" + key(sol, left[0].a) + "»." : "."));
    return { ok: !out.length, msgs: out, bad: bad };
  }

  /* ---------- παραγωγή ΔΔΠ από ΔΡΔ ----------
     S = ids του κεντρικού μετασχηματισμού· επιστρέφει τη ρίζα και τις μονάδες της */
  function ddp(g, S, center) {
    function nm(id) { return byId(g, id).t; }
    var inS = function (id) { return S.indexOf(id) >= 0; }, mods = [];
    g.e.forEach(function (e) { if (inS(e.b) && !inS(e.a)) mods.push({ t: "Get" + e.t, k: "get", up: e.t }); });
    g.n.forEach(function (n) {
      if (!inS(n.id)) return;
      function fl(f) { return g.e.filter(f).map(function (e) { return e.t; }).join(","); }
      mods.push({ t: "Calc" + n.t, k: "calc", dn: fl(function (e) { return e.b === n.id; }), up: center || fl(function (e) { return e.a === n.id; }) });
    });
    g.e.forEach(function (e) { if (inS(e.a) && !inS(e.b)) mods.push(center ? { t: "Exec" + nm(e.b), k: "exec", dn: e.t } : { t: "Put" + e.t, k: "put", dn: e.t }); });
    var root = "ExecM" + S.map(function (id) { return nm(id).replace("M", ""); }).sort().join("_");
    return { root: root, mods: mods };
  }
  function tree(root, mods, w) {
    w = w || 760;
    var n = mods.length, g = { w: w, h: 210, n: [{ id: "root", k: "mod", t: root, x: w / 2, y: 28, w: Math.max(92, root.length * 9 + 16) }], e: [] };
    mods.forEach(function (m, i) {
      var x = n === 1 ? w / 2 : 50 + i * (w - 100) / (n - 1);
      g.n.push({ id: "m" + i, k: "mod", t: m.t, x: x, y: 178 });
      g.e.push({ id: "c" + i, a: "root", b: "m" + i, dn: m.dn, up: m.up });
    });
    return g;
  }
  window.G = { draw: draw, size: size, byId: byId, lintDFD: lintDFD, compare: compare, ddp: ddp, tree: tree, esc: esc, plain: plain, NM: NM };
})();
