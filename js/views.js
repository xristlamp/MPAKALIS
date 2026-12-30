/* Οι οθόνες των ασκήσεων, μία για κάθε type του lab.js.
   VIEWS[type](box, e, ctx)   ctx: { work(v?) αποθηκευμένη δουλειά, solved() } */
(function () {
  "use strict";
  var esc = G.esc, LET = "αβγδεζηθικλμν", V = window.VIEWS = {};
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  // σταθερό ανακάτεμα (ίδιο σε κάθε άνοιγμα), για να μην είναι η σωστή πάντα πρώτη
  function mix(a, seed) { return a.map(function (x, i) { return [hash(seed + "·" + x + i), x]; }).sort(function (p, q) { return p[0] - q[0]; }).map(function (p) { return p[1]; }); }
  function options(it, e) {
    if (!it.opts) return e.opts;
    if (it.opts.length < 3 || it.opts.some(function (o) { return /^(Η έκδοση|Δεν μπορ|\d|M\d|[ΑΒΓ]$|Στο πάνω)/.test(o) || /^(Καταρράκτη|Επικοινωνίας|Γεγονός)$/.test(o); })) return it.opts;
    return mix(it.opts, it.q);
  }
  function isRight(it, v) {
    if (!Array.isArray(it.a)) return v === it.a;
    return Array.isArray(v) && v.length === it.a.length && it.a.every(function (x) { return v.indexOf(x) >= 0; });
  }
  function given(v) { return Array.isArray(v) ? v.length > 0 : v != null && v !== ""; }
  function lines(a) { return a.map(function (x) { return '<div class="' + x[0] + '">' + esc(x[1]) + "</div>"; }).join(""); }
  function fig(g, o) { return '<div class="gwrap">' + G.draw(g, o) + "</div>"; }
  window.QZ = { options: options, isRight: isRight, given: given, mix: mix };

  // κοινή εργαλειοθήκη: έλεγχος, υπόδειξη, από την αρχή, και μετά από 2 αποτυχίες «Δείξε τη λύση»
  function shell(box, e, inner, h) {
    box.innerHTML = '<div class="sticker sl-card">' + inner + '<div class="sl-hint" hidden>💡 ' + esc(e.hint || "") + '</div><div class="sl-tools">' +
      (h.check ? '<button type="button" class="btn go" data-act="check">✔ Έλεγχος</button>' : "") +
      (e.hint ? '<button type="button" class="btn check" data-act="hint">💡 Υπόδειξη</button>' : "") +
      '<button type="button" class="btn check" data-act="reveal"' + (h.revealNow ? "" : " hidden") + ">" + (h.revealText || "👀 Δείξε τη λύση") + "</button>" +
      '<button type="button" class="btn check" data-act="reset">↺ Από την αρχή</button></div><div class="sl-out" aria-live="polite"></div></div>';
    var card = box.firstChild, out = card.querySelector(".sl-out"), fails = 0;
    var api = {
      card: card, $: function (s) { return card.querySelector(s); },
      say: function (a) { out.innerHTML = lines(a); },
      fail: function (a) { api.say(a); if (++fails >= 2 && h.reveal) card.querySelector('[data-act="reveal"]').hidden = false; }
    };
    card.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-act]"); if (!b) return;
      var a = b.dataset.act;
      if (a === "hint") { var x = card.querySelector(".sl-hint"); x.hidden = !x.hidden; b.textContent = x.hidden ? "💡 Υπόδειξη" : "🙈 Κρύψε την υπόδειξη"; }
      else if (h[a]) h[a](api);
    });
    return api;
  }

  /* ---------- κουίζ ---------- */
  function itemHTML(it, i, e, v) {
    var multi = Array.isArray(it.a);
    return '<li data-i="' + i + '"><div class="sl-q"><b>' + LET[i % LET.length] + ".</b> " + esc(it.q) + (multi ? ' <small class="pg">(διάλεξε όσα ισχύουν)</small>' : "") + '</div><div class="sl-opts" role="group">' +
      options(it, e).map(function (o) { return '<button type="button" class="sl-opt" data-o="' + esc(o) + '" aria-pressed="' + (multi ? (v || []).indexOf(o) >= 0 : v === o) + '">' + esc(o) + "</button>"; }).join("") +
      '</div><div class="sl-why" hidden></div></li>';
  }
  // επιλογή απάντησης μέσα σε λίστα ερωτήσεων· επιστρέφει true αν ήταν κλικ σε επιλογή
  function pickOpt(ev, items, sel) {
    var b = ev.target.closest("[data-o]"); if (!b) return false;
    var li = b.closest("li"), i = +li.dataset.i, o = b.dataset.o;
    if (Array.isArray(items[i].a)) { var s = sel[i] = (sel[i] || []).slice(), k = s.indexOf(o); if (k < 0) s.push(o); else s.splice(k, 1); }
    else sel[i] = o;
    li.querySelectorAll("[data-o]").forEach(function (x) { x.setAttribute("aria-pressed", Array.isArray(sel[i]) ? sel[i].indexOf(x.dataset.o) >= 0 : x === b); });
    li.classList.remove("ok", "bad"); li.querySelector(".sl-why").hidden = true;
    return true;
  }
  QZ.itemHTML = itemHTML; QZ.pickOpt = pickOpt;
  V.quiz = function (box, e, ctx) {
    var w = ctx.work(), sel = w.sel || [], u;
    u = shell(box, e, (e.g ? fig(e.g) : "") + (e.code ? '<pre class="code">' + esc(e.code) + "</pre>" : "") + '<ol class="sl-quiz">' + e.items.map(function (it, i) { return itemHTML(it, i, e, sel[i]); }).join("") + "</ol>", {
      check: function () {
        var right = 0, empty = 0, n = e.items.length;
        e.items.forEach(function (it, i) {
          var li = u.$('li[data-i="' + i + '"]'), ok = isRight(it, sel[i]), g = given(sel[i]), y = li.querySelector(".sl-why");
          if (ok) right++; if (!g) empty++;
          li.classList.toggle("ok", ok); li.classList.toggle("bad", g && !ok);
          y.hidden = !ok; y.textContent = "✓ " + it.why;
        });
        if (right === n) { u.say([["good big", "🎉 Σωστό! " + n + " στις " + n + "."]]); ctx.solved(); return; }
        u.fail([["bad", "Σωστές " + right + " από " + n + "."], ["tip", empty ? "Χωρίς απάντηση: " + empty + "." : "Άλλαξε όσες έχουν κόκκινο περίγραμμα."]]);
      },
      reveal: function () {
        e.items.forEach(function (it, i) {
          var y = u.$('li[data-i="' + i + '"] .sl-why'); y.hidden = false;
          y.textContent = "Σωστό: " + [].concat(it.a).join(" · ") + ". " + it.why;
        });
      },
      reset: function () { ctx.work({}); V.quiz(box, e, ctx); }
    });
    u.card.addEventListener("click", function (ev) { if (pickOpt(ev, e.items, sel)) ctx.work({ sel: sel }); });
  };

  /* ---------- βρες τα λάθη ---------- */
  V.spot = function (box, e, ctx) {
    var w = ctx.work(), found = w.f || [], miss = w.m || [], needM = (e.missing || []).filter(function (x) { return x.bad; }).length, total = e.bad.length + needM, u;
    function bad(id) { return found.some(function (i) { return e.bad[i].ids.indexOf(id) >= 0; }); }
    function count() { return found.length + miss.filter(function (i) { return e.missing[i].bad; }).length; }
    function paint() {
      u.$(".pick").innerHTML = G.draw(e.g, { tab: true, cls: function (id) { return bad(id) ? "bad" : ""; } });
      u.$(".cnt").textContent = count() + " από " + total + " λάθη";
      u.$(".found").innerHTML = found.map(function (i) { return "<li><b>✗</b> " + esc(e.bad[i].why) + "</li>"; }).join("") +
        miss.map(function (i) { var m = e.missing[i]; return "<li><b>" + (m.bad ? "✗ Λείπει: " : "Δεν λείπει: ") + esc(m.t) + ".</b> " + esc(m.why) + "</li>"; }).join("");
      u.card.querySelectorAll("[data-m]").forEach(function (b) { b.setAttribute("aria-pressed", miss.indexOf(+b.dataset.m) >= 0); });
    }
    function after(msg) {
      ctx.work({ f: found, m: miss }); paint();
      if (count() === total) {
        u.say([["good big", "🎉 Τα βρήκες όλα!"]]);
        if (e.fixed && !u.$(".fixed")) u.$(".found").insertAdjacentHTML("afterend", '<div class="fixed"><div class="sl-lbl">Το σωστό διάγραμμα</div>' + fig(e.fixed) + "</div>");
        ctx.solved();
      } else u.say([msg]);
    }
    function hit(id) {
      var i = e.bad.findIndex(function (b) { return b.ids.indexOf(id) >= 0; });
      if (i >= 0) { if (found.indexOf(i) < 0) { found.push(i); after(["good", "✓ Λάθος εντοπίστηκε."]); } return; }
      u.say([["bad", "Αυτό δεν είναι λάθος. " + ((e.ok && e.ok[id]) || "")]]);
      var el = u.$('.pick [data-id="' + id + '"]'); if (el) { el.classList.remove("shakeit"); void el.getBoundingClientRect(); el.classList.add("shakeit"); }
    }
    u = shell(box, e, (e.before ? '<div class="sl-lbl">Δεδομένο διάγραμμα</div>' + fig(e.before, { max: 460 }) + '<div class="sl-lbl">Διάγραμμα για έλεγχο</div>' : "") +
      '<div class="gwrap pick"></div>' + (e.missing ? '<div class="sl-lbl">Λείπει κάτι;</div><div class="bank">' + e.missing.map(function (m, i) { return '<button type="button" class="chip" data-m="' + i + '">' + esc(m.t) + "</button>"; }).join("") + "</div>" : "") +
      '<div><span class="pill warn cnt"></span></div><ul class="found"></ul>', {
      revealNow: true, revealText: "👀 Δείξε ένα λάθος",
      reveal: function () {
        var i = e.bad.findIndex(function (b, k) { return found.indexOf(k) < 0; });
        if (i >= 0) { found.push(i); after(["tip", "Σημειώθηκε ένα λάθος με κόκκινο."]); }
        else if (e.missing && count() < total) { miss.push(e.missing.findIndex(function (m, k) { return m.bad && miss.indexOf(k) < 0; })); after(["tip", "Κάτι έλειπε."]); }
      },
      reset: function () { ctx.work({}); V.spot(box, e, ctx); }
    });
    var pk = u.$(".pick");
    pk.addEventListener("click", function (ev) { var g = ev.target.closest("[data-id]"); if (g) hit(g.dataset.id); });
    pk.addEventListener("keydown", function (ev) { var g = ev.target.closest("[data-id]"); if (g && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); hit(g.dataset.id); } });
    u.card.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-m]"); if (!b) return; var i = +b.dataset.m;
      if (miss.indexOf(i) < 0) { miss.push(i); after(e.missing[i].bad ? ["good", "✓ Αυτό έλειπε."] : ["bad", "Αυτό δεν λείπει."]); }
    });
    paint(); if (count() === total) after();
  };

  /* ---------- βάλε σε σειρά ---------- */
  V.order = function (box, e, ctx) {
    var all = e.lines.map(function (l) { return { r: l[0], i: l[1], t: l[2] }; }).concat((e.extra || []).map(function (t) { return { r: 0, i: 1, t: t }; }));
    if (!e.code) all.forEach(function (x) { x.i = 0; });
    var bank = mix(all.map(function (x, k) { return k; }), e.id), w = ctx.work(), put = w.p || [], u;
    function paint(mark) {
      u.$(".bank").innerHTML = bank.filter(function (k) { return put.indexOf(k) < 0; }).map(function (k) { return '<button type="button" class="chip" data-k="' + k + '">' + esc(all[k].t) + "</button>"; }).join("");
      u.$(".placed").innerHTML = put.map(function (k, i) { return '<li class="' + (mark ? mark[i] : "") + '"><button type="button" data-out="' + i + '" title="Πάτα για να το βγάλεις" style="padding-left:' + (10 + all[k].i * 24) + 'px">' + (e.code ? "" : (i + 1) + ". ") + esc(all[k].t) + "</button></li>"; }).join("");
    }
    var tr = e.tree ? G.ddp(DG.m6, e.tree) : null;
    u = shell(box, e, (tr ? fig(G.tree(tr.root, tr.mods)) : "") + '<div class="sl-lbl">Διαθέσιμα</div><div class="bank' + (e.code ? " mono-b" : "") + '"></div><div class="sl-lbl">Η σειρά σου <small>πάτα μια γραμμή για να τη βγάλεις</small></div><ol class="placed' + (e.code ? " mono-b" : "") + '"></ol>', {
      check: function () {
        // σωστό πρόθεμα: κάθε γραμμή να ανήκει στη μικρότερη τάξη που δεν έχει ακόμα συμπληρωθεί
        var need = e.lines.map(function (l) { return l[0]; }), wrong = -1, mark = put.map(function (k, i) {
          var m = Math.min.apply(null, need), ok = wrong < 0 && all[k].r === m;
          if (ok) need.splice(need.indexOf(m), 1); else if (wrong < 0) wrong = i;
          return wrong < 0 ? "ok" : i === wrong ? "bad" : "";
        });
        paint(mark);
        if (wrong < 0 && !need.length) { u.say([["good big", "🎉 Σωστή σειρά!"]]); ctx.solved(); }
        else if (wrong < 0) u.fail([["tip", put.length ? "Μέχρι εδώ σωστά. Λείπουν ακόμα " + need.length + " γραμμές." : "Πάτα τις γραμμές για να ξεκινήσεις."]]);
        else u.fail([["bad", "Η γραμμή " + (wrong + 1) + " δεν πάει εδώ" + (all[put[wrong]].r ? "." : ": είναι παγίδα.")]]);
      },
      reveal: function () { put = e.lines.map(function (l, i) { return i; }); ctx.work({ p: put }); paint(); u.say([["tip", "Αυτή είναι μια σωστή σειρά. Μελέτησέ την, μετά πάτα «Από την αρχή» και δοκίμασε χωρίς βοήθεια."]]); },
      reset: function () { ctx.work({}); V.order(box, e, ctx); }
    });
    u.card.addEventListener("click", function (ev) {
      var a = ev.target.closest("[data-k]"), b = ev.target.closest("[data-out]");
      if (a) put.push(+a.dataset.k); else if (b) put.splice(+b.dataset.out, 1); else return;
      ctx.work({ p: put }); paint(); u.say([]);
    });
    paint();
  };

  /* ---------- συμπλήρωσε ---------- */
  V.fill = function (box, e, ctx) {
    var w = ctx.work(), v = w.v || [], u;
    var html = esc(e.text).replace(/\[\[(\d+)\]\]/g, function (_, i) {
      return '<select data-g="' + i + '" aria-label="Κενό ' + (+i + 1) + '"><option value="">…</option>' + mix(e.gaps[i], e.id + i).map(function (o) { return "<option" + (v[i] === o ? " selected" : "") + ">" + esc(o) + "</option>"; }).join("") + "</select>";
    });
    u = shell(box, e, '<pre class="code fill">' + html + "</pre>", {
      check: function () {
        var ok = 0;
        u.card.querySelectorAll("[data-g]").forEach(function (s) { var r = s.value === e.gaps[s.dataset.g][0]; if (r) ok++; s.classList.toggle("ok", r); s.classList.toggle("bad", !r); });
        if (ok === e.gaps.length) { u.say([["good big", "🎉 Όλα σωστά!"]]); ctx.solved(); } else u.fail([["bad", "Σωστά " + ok + " από " + e.gaps.length + " κενά."]]);
      },
      reveal: function () { u.say([["tip", "Σωστά, με τη σειρά: " + e.gaps.map(function (g, i) { return (i + 1) + ") " + g[0]; }).join("   ")]]); },
      reset: function () { ctx.work({}); V.fill(box, e, ctx); }
    });
    u.card.addEventListener("change", function (ev) { var s = ev.target.closest("[data-g]"); if (s) { v[+s.dataset.g] = s.value; s.className = ""; ctx.work({ v: v }); } });
  };

  /* ---------- προσομοίωση ΔΜΚ ---------- */
  V.sim = function (box, e, ctx) {
    var w = ctx.work(), done = w.d || [], cur, path, log, u, evs = [];
    e.g.e.forEach(function (x) { if (evs.indexOf(x.t) < 0) evs.push(x.t); });
    function name(id) { var n = G.byId(e.g, id); return n.k === "start" ? "●" : n.k === "end" ? "◉ τέλος" : n.t; }
    function start() { cur = e.g.n.filter(function (n) { return n.k === "start"; })[0].id; path = [cur]; log = ["●"]; }
    function paint() {
      u.$(".gwrap").innerHTML = G.draw(e.g, { cls: function (id) { return id === cur ? "now" : ""; } });
      u.$(".simlog").textContent = log.join("  ");
      u.$(".mlist").innerHTML = e.missions.map(function (m, i) { return '<li class="' + (done[i] ? "ok" : "") + '">' + (done[i] ? "✅ " : "🎯 ") + esc(m.t) + "<small>" + esc(m.hint) + "</small></li>"; }).join("");
    }
    e.hint = "";
    u = shell(box, e, '<ul class="mlist"></ul><div class="gwrap"></div><div class="sl-lbl">Προκάλεσε ένα γεγονός</div><div class="bank">' + evs.map(function (t) { return '<button type="button" class="chip" data-ev="' + esc(t) + '">⚡ ' + esc(t) + "</button>"; }).join("") + '</div><div class="simlog"></div>', {
      reset: function () { start(); paint(); u.say([]); }
    });
    u.card.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-ev]"); if (!b) return;
      if (G.byId(e.g, cur).k === "end") { u.say([["tip", "Η διαδικασία τελείωσε. Πάτα «Από την αρχή» για νέα διαδρομή."]]); return; }
      var t = e.g.e.filter(function (x) { return x.a === cur && x.t === b.dataset.ev; })[0];
      if (!t) { u.say([["bad", "Από την κατάσταση «" + name(cur) + "» το γεγονός «" + b.dataset.ev + "» δεν προκαλεί μετάβαση."]]); return; }
      cur = t.b; path.push(cur); log.push("→ " + name(cur));
      var won = false, s = "|" + path.join("|") + "|";
      e.missions.forEach(function (m, i) { if (!done[i] && s.indexOf("|" + m.path.join("|") + "|") >= 0) { done[i] = 1; won = true; } });
      ctx.work({ d: done }); paint();
      if (e.missions.every(function (m, i) { return done[i]; })) { u.say([["good big", "🎉 Ολοκλήρωσες όλες τις διαδρομές!"]]); ctx.solved(); }
      else u.say([won ? ["good", "✅ Διαδρομή ολοκληρώθηκε! Πάτα «Από την αρχή» για την επόμενη."] : ["tip", "Νέα κατάσταση: " + name(cur)]]);
    });
    start(); paint();
  };

  /* ---------- εργαστήριο ΔΔΠ ---------- */
  V.ddp = function (box, e, ctx) {
    var w = ctx.work(), S = w.S || [], M = w.M || [], u, tgt = G.ddp(e.g, e.target, e.center);
    var ORD = { Get: 0, Cal: 1, Exe: 2, Put: 3 };
    function info(t) {   // τα δεδομένα στα βελάκια βγαίνουν από το ΔΡΔ, όποια μονάδα κι αν διαλέξεις
      var hit = tgt.mods.filter(function (m) { return m.t === t; })[0]; if (hit) return hit;
      var n = t.replace(/^(Get|Put|Calc|Exec)/, "");
      if (/^Get/.test(t)) return { t: t, up: n }; if (/^Put/.test(t)) return { t: t, dn: n };
      var id = n; function fl(k) { return e.g.e.filter(function (x) { return x[k] === id; }).map(function (x) { return x.t; }).join(","); }
      return { t: t, dn: fl("b"), up: fl("a") };
    }
    function paint() {
      u.$(".pick").innerHTML = G.draw(e.g, { tab: true, cls: function (id) { return S.indexOf(id) >= 0 ? "cen" : ""; } });
      var root = "ExecM" + (S.length ? S.map(function (x) { return x.replace("M", ""); }).sort().join("_") : ";");
      var mods = M.slice().sort(function (a, b) { return ORD[a.slice(0, 3)] - ORD[b.slice(0, 3)] || (a < b ? -1 : 1); }).map(info);
      u.$(".tree").innerHTML = G.draw(G.tree(root, mods));
      u.card.querySelectorAll("[data-c]").forEach(function (b) { b.setAttribute("aria-pressed", M.indexOf(b.dataset.c) >= 0); });
    }
    u = shell(box, e, '<div class="sl-lbl">1 · Πάτα τον κεντρικό μετασχηματισμό στο ΔΡΔ</div><div class="gwrap pick"></div><div class="sl-lbl">2 · Διάλεξε τις μονάδες του ΔΔΠ</div><div class="bank mono-b">' +
      e.chips.map(function (c) { return '<button type="button" class="chip" data-c="' + c + '" aria-pressed="false">' + c + "</button>"; }).join("") + '</div><div class="sl-lbl">Το ΔΔΠ σου</div><div class="gwrap tree"></div>', {
      check: function () {
        var sOk = S.length === e.target.length && e.target.every(function (x) { return S.indexOf(x) >= 0; });
        if (!sOk) { u.fail([["bad", "Ο κεντρικός μετασχηματισμός δεν είναι αυτός που ζητά η άσκηση."]]); return; }
        var need = tgt.mods.map(function (m) { return m.t; }), out = [];
        M.forEach(function (t) {
          if (need.indexOf(t) >= 0) return;
          var d = t.replace(/^(Get|Put|Calc|Exec)/, ""), f = e.g.e.filter(function (x) { return x.t === d; })[0];
          if (/^(Get|Put)/.test(t) && f && S.indexOf(f.a) >= 0 && S.indexOf(f.b) >= 0) out.push(["bad", t + ": το " + d + " κινείται μέσα στον κεντρικό μετασχηματισμό, άρα δεν χρειάζεται."]);
          else if (/^(Get|Put)/.test(t) && f && S.indexOf(f.a) < 0 && S.indexOf(f.b) < 0) out.push(["bad", t + ": το " + d + " δεν ακουμπά καθόλου τον κεντρικό μετασχηματισμό."]);
          else if (/^Get/.test(t)) out.push(["bad", t + ": το " + d + " βγαίνει από το κέντρο, δεν μπαίνει."]);
          else if (/^Put/.test(t)) out.push(["bad", e.center ? t + ": σε κέντρο δοσοληψιών το " + d + " πάει στη μονάδα ελέγχου της περίπτωσης." : t + ": το " + d + " μπαίνει στο κέντρο, δεν βγαίνει."]);
          else out.push(["bad", t + ": ο " + d + " δεν ανήκει στον κεντρικό μετασχηματισμό."]);
        });
        var miss = need.filter(function (t) { return M.indexOf(t) < 0; }).length;
        if (miss) out.push(["tip", miss === 1 ? "Λείπει ακόμα 1 μονάδα." : "Λείπουν ακόμα " + miss + " μονάδες."]);
        if (out.length) { u.fail(out); return; }
        u.say([["good big", "🎉 Σωστό ΔΔΠ!"]].concat(e.after ? [["", e.after]] : [])); ctx.solved();
      },
      reveal: function () { u.say([["tip", "Κέντρο: " + e.target.join(", ") + ". Μονάδες: " + tgt.mods.map(function (m) { return m.t; }).join(", ") + "."]]); },
      reset: function () { ctx.work({}); V.ddp(box, e, ctx); }
    });
    function tog(a, x) { var i = a.indexOf(x); if (i < 0) a.push(x); else a.splice(i, 1); ctx.work({ S: S, M: M }); paint(); u.say([]); }
    function node(ev) { var g = ev.target.closest(".gn.k-proc"); if (g) { var id = g.dataset.id; tog(S, id); var z = u.$('.pick [data-id="' + id + '"]'); if (z && ev.type === "keydown") z.focus(); } }
    u.$(".pick").addEventListener("click", node);
    u.$(".pick").addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); node(ev); } });
    u.card.addEventListener("click", function (ev) { var c = ev.target.closest("[data-c]"); if (c) tog(M, c.dataset.c); });
    paint();
  };

  /* ---------- σχεδιαστής διαγραμμάτων ---------- */
  var KINDS = { dfd: ["ext", "proc", "store"], std: ["start", "state", "end"], "class": ["cls"] };
  var KT = { ext: "▭ Εξωτερική οντότητα", proc: "◯ Μετασχηματισμός", store: "═ Αποθήκη", state: "▢ Κατάσταση", start: "● Αρχή", end: "◉ Τέλος", cls: "▤ Κλάση" };
  var REL = { inherit: "Κληρονομικότητα (παιδί → γονέας)", agg: "Συναρμογή (όλο → μέρος)", assoc: "Συσχέτιση" };
  // e.free = ελεύθερη σχεδίαση: ονόματα με πληκτρολόγιο, έλεγχος κανόνων ΔΡΔ
  V.build = function (box, e, ctx) {
    var W = 800, H = e.mode === "std" ? 430 : 400, w = ctx.work(), sel = null, link = null, drag = null, u, cv;
    var g = w.g || (e.start ? { n: JSON.parse(JSON.stringify(e.start.n)), e: JSON.parse(JSON.stringify(e.start.e)) } : { n: [], e: [] });
    if (e.start) H = Math.max(H, e.start.h);
    g.w = W; g.h = H;
    var seq = g.n.concat(g.e).reduce(function (m, x) { var k = /^z(\d+)$/.exec(x.id); return k ? Math.max(m, +k[1]) : m; }, 0), marks = [];
    function save() { ctx.work({ g: { n: g.n, e: g.e } }); }
    function edge(id) { return g.e.filter(function (x) { return x.id === id; })[0]; }
    function nm(n) { return n.k === "start" ? "●" : n.k === "end" ? "◉" : n.t || "χωρίς όνομα"; }
    function draw() {
      cv.innerHTML = G.draw(g, { tab: true, max: 9999, cls: function (id) { return (id === sel ? "sel " : "") + (marks.indexOf(id) >= 0 ? "bad" : ""); },
        extra: g.n.length ? "" : '<text x="' + W / 2 + '" y="' + H / 2 + '" text-anchor="middle" style="font-size:17px;fill:var(--muted)">Πρόσθεσε ένα σύμβολο από πάνω για να ξεκινήσεις</text>' });
      cv.classList.toggle("linking", !!link);
    }
    function opts(list, v, none) { return '<option value="">' + none + "</option>" + list.map(function (o) { return "<option" + (o === v ? " selected" : "") + ">" + esc(o) + "</option>"; }).join(""); }
    function insp() {
      var b = u.$(".insp"), n = sel && G.byId(g, sel), x = sel && edge(sel);
      if (link) { b.innerHTML = "➜ Πάτα το σύμβολο όπου καταλήγει η σύνδεση από «" + esc(nm(G.byId(g, link))) + '». <button type="button" class="btn sm" data-e="cancel">Άκυρο</button>'; return; }
      if (n) b.innerHTML = (n.k === "start" || n.k === "end" ? "<span>" + KT[n.k] + "</span>" : '<label>Όνομα ' + (e.free ? '<input data-f="t" value="' + esc(n.t) + '" placeholder="γράψε όνομα">' : '<select data-f="t">' + opts(e.names, n.t, "διάλεξε…") + "</select>") + "</label>") +
        (n.k === "end" ? "" : '<button type="button" class="btn sm go" data-e="link">➜ Σύνδεσε</button>') + '<button type="button" class="btn sm" data-e="del">🗑 Σβήσε</button>';
      else if (x) b.innerHTML = "<span>" + esc(nm(G.byId(g, x.a))) + " → " + esc(nm(G.byId(g, x.b))) + "</span>" +
        (e.mode === "class" ? '<label>Σχέση <select data-f="s">' + Object.keys(REL).map(function (k) { return '<option value="' + k + '"' + (x.s === k ? " selected" : "") + ">" + REL[k] + "</option>"; }).join("") + "</select></label>" : "") +
        (x.s === "inherit" ? "" : "<label>" + (e.mode === "dfd" ? "Δεδομένο " : e.mode === "std" ? "Γεγονός " : "Όνομα ") + (e.free ? '<input data-f="t" value="' + esc(x.t) + '">' : '<select data-f="t">' + opts(e.labels, x.t, e.mode === "class" ? "(κανένα)" : "διάλεξε…") + "</select>") + "</label>") +
        (e.mode === "class" && x.s !== "inherit" ? '<label>Πλήθος στο ' + esc(nm(G.byId(g, x.a))) + ' <select data-f="ma">' + opts(MUL, x.ma, "–") + '</select></label><label>στο ' + esc(nm(G.byId(g, x.b))) + ' <select data-f="mb">' + opts(MUL, x.mb, "–") + "</select></label>" : "") +
        '<button type="button" class="btn sm" data-e="flip">⇄ Αντιστροφή</button><button type="button" class="btn sm" data-e="del">🗑 Σβήσε</button>';
      else b.innerHTML = g.n.length ? "<span>Πάτα ένα σύμβολο ή ένα βέλος για να το αλλάξεις. Σύρε για να το μετακινήσεις.</span>" : "<span>Κάθε σύμβολο που προσθέτεις παίρνει όνομα εδώ.</span>";
    }
    var MUL = ["1", "3", "4", "*", "0..1", "1..*"];
    function all() { draw(); insp(); }
    function change() { marks = []; save(); all(); u.say([]); }
    function add(k) {
      var i = g.n.length, id = "z" + (++seq), x = 110 + (i % 4) * 190, y = 60 + (Math.floor(i / 4) % 4) * 100;
      while (g.n.some(function (n) { return Math.abs(n.x - x) < 60 && Math.abs(n.y - y) < 50; })) { x += 40; y += 34; if (x > W - 80) x = 90; if (y > H - 40) y = 50; if (++i > 60) break; }
      g.n.push({ id: id, k: k, t: "", x: x, y: y }); sel = id; link = null; change();
    }
    function tap(id) {
      if (link) {
        var a = G.byId(g, link), b = G.byId(g, id);
        if (!b) return;
        if (a === b && e.mode !== "std" || b.k === "start") { u.say([["bad", b.k === "start" ? "Καμία μετάβαση δεν καταλήγει στην αρχή." : "Διάλεξε διαφορετικό σύμβολο."]]); return; }
        var x = { id: "z" + (++seq), a: link, b: id, t: "" }; if (e.mode === "class") x.s = "assoc";
        g.e.push(x); link = null; sel = x.id; change(); return;
      }
      sel = id; all();
    }
    function verdict() {
      if (e.free) {
        var r = G.lintDFD(g), er = r.filter(function (x) { return x.lv === "err"; });
        marks = [].concat.apply([], er.map(function (x) { return x.ids; })); sel = null; all();
        if (!g.n.length) { u.say([["tip", "Σχεδίασε πρώτα κάτι."]]); return; }
        u.say((er.length ? [["bad big", er.length + (er.length === 1 ? " λάθος σύνταξης" : " λάθη σύνταξης")]] : [["good big", "✓ Συντακτικά σωστό ΔΡΔ"]]).concat(er.map(function (x) { return ["bad", "✗ " + x.s]; }), r.filter(function (x) { return x.lv === "warn"; }).map(function (x) { return ["tip", "⚠ " + x.s]; })));
        return;
      }
      if (e.mode === "dfd") {
        var l = G.lintDFD(g).filter(function (x) { return x.lv === "err"; });
        if (l.length && g.n.length) { marks = [].concat.apply([], l.map(function (x) { return x.ids; })); sel = null; all(); u.fail([["bad big", "Παραβιάζονται κανόνες του ΔΡΔ"]].concat(l.slice(0, 4).map(function (x) { return ["bad", "✗ " + x.s]; }))); return; }
      }
      var c = G.compare(g, e.sol, e.mode); marks = c.bad; sel = null; all();
      if (c.ok) { u.say([["good big", "🎉 Σωστό διάγραμμα!"]]); ctx.solved(); }
      else u.fail(c.msgs.slice(0, 5).map(function (m) { return ["bad", "✗ " + m]; }));
    }
    u = shell(box, e, '<div class="edbar">' + KINDS[e.mode].map(function (k) { return '<button type="button" class="btn sm" data-add="' + k + '">' + KT[k] + "</button>"; }).join("") + '</div><div class="insp"></div><div class="edcv edit"></div><div class="solbox"></div>', {
      check: verdict,
      reveal: e.free ? null : function () { u.$(".solbox").innerHTML = '<div class="sl-lbl">Ενδεικτική λύση</div>' + fig(e.sol); },
      reset: function () { if (g.n.length && !confirm("Να σβηστεί το διάγραμμά σου;")) return; ctx.work({}); V.build(box, e, ctx); }
    });
    cv = u.$(".edcv");
    u.card.addEventListener("click", function (ev) {
      var a = ev.target.closest("[data-add]"), x = ev.target.closest("[data-e]");
      if (a) { add(a.dataset.add); return; }
      if (!x) return;
      var k = x.dataset.e;
      if (k === "link") { link = sel; all(); }
      else if (k === "cancel") { link = null; all(); }
      else if (k === "flip") { var q = edge(sel), t = q.a, m = q.ma; q.a = q.b; q.b = t; q.ma = q.mb; q.mb = m; change(); }
      else if (k === "del") { g.e = g.e.filter(function (y) { return y.id !== sel && y.a !== sel && y.b !== sel; }); g.n = g.n.filter(function (y) { return y.id !== sel; }); sel = null; change(); }
    });
    u.card.addEventListener("input", function (ev) {
      var f = ev.target.closest("[data-f]"); if (!f || !sel) return;
      var o = G.byId(g, sel) || edge(sel); o[f.dataset.f] = f.value; marks = [];
      if (f.dataset.f === "s" && f.value === "inherit") { o.t = ""; delete o.ma; delete o.mb; }
      if (o.k === "cls") { o.w = Math.max(140, (o.t || "").length * 7.6 + 20); o.x = Math.min(W - o.w / 2 - 4, Math.max(o.w / 2 + 4, o.x)); }
      if (o.k === "state") o.w = (o.t || "").length > 18 ? 156 : 132;
      save(); draw(); if (f.dataset.f === "s") insp(); u.say([]);
    });
    function pt(ev) { var r = cv.firstChild.getBoundingClientRect(); return [(ev.clientX - r.left) * W / r.width, (ev.clientY - r.top) * H / r.height]; }
    cv.addEventListener("pointerdown", function (ev) {
      var t = ev.target.closest("[data-id]");
      if (!t) { if (sel || link) { sel = link = null; all(); } return; }
      var id = t.dataset.id, n = G.byId(g, id);
      if (link || !n) { ev.preventDefault(); tap(id); return; }
      ev.preventDefault();
      var p = pt(ev); drag = { n: n, dx: n.x - p[0], dy: n.y - p[1], moved: false };
      sel = id; all();
      try { cv.setPointerCapture(ev.pointerId); } catch (_) { }
    });
    cv.addEventListener("pointermove", function (ev) {
      if (!drag) return;
      var p = pt(ev), s = G.size(drag.n);
      drag.n.x = Math.round(Math.min(W - s[0] / 2 - 4, Math.max(s[0] / 2 + 4, p[0] + drag.dx)));
      drag.n.y = Math.round(Math.min(H - s[1] / 2 - 4, Math.max(s[1] / 2 + 4, p[1] + drag.dy)));
      drag.moved = true; draw();
    });
    function drop() { if (drag && drag.moved) save(); drag = null; }
    cv.addEventListener("pointerup", drop); cv.addEventListener("pointercancel", drop);
    cv.addEventListener("keydown", function (ev) {
      var t = ev.target.closest("[data-id]"); if (!t) return;
      var id = t.dataset.id, n = G.byId(g, id), d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[ev.key];
      if (ev.key === "Enter" || ev.key === " ") tap(id);
      else if (n && d) { n.x += d[0]; n.y += d[1]; save(); draw(); }
      else return;
      ev.preventDefault(); var z = cv.querySelector('[data-id="' + id + '"]'); if (z) z.focus();
    });
    all();
  };
})();
