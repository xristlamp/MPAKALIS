/* Πλοήγηση, πρόοδος (XP), θεωρία, κάρτες, τεστ. Πρόοδος στο localStorage με πρόθεμα "plh11:". */
(function () {
  "use strict";
  var XP_T = 10, XP_E = 20, XP_LEVEL = 100, AV = ["🙂", "😎", "🤓", "🧠", "🦊", "🚀", "🦉", "🐉", "🏅", "👑"], P = "plh11:";
  var esc = G.esc, reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(id) { return document.getElementById(id); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(P + k)); localStorage.setItem(P + k, JSON.stringify(v)); } catch (x) { } return null; }
  var done = store("done") || {}, panel = $("panel");
  function exs(u) { return LAB.filter(function (e) { return e.u === u; }); }
  function nDone(l) { return l.filter(function (e) { return done[e.id]; }).length; }
  function unit(n) { return UNITS.filter(function (u) { return u.num === n; })[0]; }
  function refHTML(r) {
    var d = DECKS[r[0]];
    return "📖 " + esc(d[0]) + " · " + (r[1].length > 1 ? "διαφάνειες " : "διαφάνεια ") + r[1].map(function (n) { return '<a href="' + d[1] + "#page=" + n + '" target="_blank" rel="noopener">' + n + "</a>"; }).join(", ");
  }

  // οι δικές μας διαφάνειες της ενότητας (tools/make_slides.py)
  var DV = 6;   // αύξησέ το όταν αλλάζουν οι διαφάνειες
  function deckPath(u) { return "files/slides/plh11-" + (u.num < 10 ? "0" : "") + u.num + "-" + u.slides; }   // num 0 = η συνολική εικόνα (tools/make_intro.py)
  function deckBtns(u) {
    var f = deckPath(u);
    return '<a class="btn" href="' + f + '.pdf?v=' + DV + '" target="_blank" rel="noopener">🖥️ Διαφάνειες</a><a class="btn check" href="' + f + '.pptx?v=' + DV + '" download>PowerPoint ↓</a>';
  }

  /* ---------- XP ---------- */
  function total() { return Object.keys(done).reduce(function (s, k) { return s + (done[k] || 0); }, 0); }
  function level() { return Math.floor(total() / XP_LEVEL) + 1; }
  function award(k, xp, msg) {
    if (done[k]) return;
    var b = level(); done[k] = xp; store("done", done); header();
    if (level() > b) { toast("🎉 Level " + level() + "!"); confetti(140); } else { toast(msg + " · +" + xp + " XP"); confetti(50); }
  }
  function nextUp() {
    for (var i = 0; i < UNITS.length; i++) {
      var u = UNITS[i]; if (!done["t" + u.num]) return ["Διάβασε: " + u.title, "Ενότητα " + u.num, "#theoria/" + u.num];
      var e = exs(u.num).filter(function (x) { return !done[x.id]; })[0]; if (e) return [e.title, "Εργαστήριο " + u.num, "#lab/" + u.num + "/" + e.id];
    }
    return ["Κάνε ένα τεστ", "Τα τελείωσες όλα 🏆", "#test"];
  }
  function header() {
    var x = total(), l = level(), t = UNITS.filter(function (u) { return done["t" + u.num]; }).length, e = nDone(LAB), k = store("known") || {}, n = nextUp();
    $("xp").textContent = x; $("lvl").textContent = "Lv " + l; $("avatar").firstChild.nodeValue = AV[Math.min(l - 1, AV.length - 1)];
    $("xpbar").style.width = x % XP_LEVEL + "%";
    $("xpsub").textContent = t + "/" + UNITS.length + " ενότητες · " + e + "/" + LAB.length + " ασκήσεις";
    $("n-t").textContent = t + "/" + UNITS.length; $("n-l").textContent = e + "/" + LAB.length;
    $("n-k").textContent = CARDS.filter(function (c) { return k[c[1]]; }).length + "/" + CARDS.length;
    $("next").href = n[2]; $("next").innerHTML = '<div class="k">▶ Συνέχισε από εδώ</div><div class="v md">' + esc(n[0]) + '</div><div class="sub">' + esc(n[1]) + "</div>";
  }

  /* ---------- θεωρία ---------- */
  function theoryList() {
    panel.innerHTML = '<div class="path"><article class="quest sticker"><div class="node">★</div><div class="top"><span class="pill">🗺️ Πρώτο μάθημα</span></div><h3>Όλη η ΠΛΗ11 με μια ματιά</h3><p>Η συνολική εικόνα: ένα παράδειγμα που περνάει από όλα τα στάδια του μαθήματος.</p><div class="actions">' + deckBtns({ num: 0, slides: "synoliki-eikona" }) + '</div></article>' + UNITS.map(function (u, i) {
      var l = exs(u.num), d = nDone(l), rd = done["t" + u.num], full = rd && d === l.length;
      return '<article class="quest sticker' + (full ? " done" : "") + '" style="--i:' + i + '"><div class="node">' + (full ? "✓" : u.num) + '</div><div class="top"><span class="pill">' + u.emoji + " Ενότητα " + u.num + "</span>" + (rd ? '<span class="pill ok">✓ Διαβάστηκε</span>' : "") +
        '<span class="pill">🧪 ' + d + "/" + l.length + "</span></div><h3>" + esc(u.title) + "</h3><p>" + esc(u.desc) + '</p><div class="actions"><a class="btn go" href="#theoria/' + u.num + '">Διάβασε →</a><a class="btn" href="#lab/' + u.num + '">🧪 Ασκήσεις</a>' + deckBtns(u) + '<a class="btn check" href="' + DECKS[u.ref[0]][1] + "#page=" + u.ref[1] + '" target="_blank" rel="noopener">Διαφάνειες ΕΑΠ ' + u.ref[1] + "–" + u.ref[2] + "</a></div></article>";
    }).join("") + pastWindow() + oldWindow() + "</div>";
  }
  // Κουτί: παλιά θέματα που είναι στις διαφάνειες του ΕΑΠ (PAST στο content.js)
  function pastWindow() {
    var area = "";
    return '<details class="quest sticker old" open><summary><span class="node">🎯</span><span class="top"><span class="pill ok">Στις διαφάνειες ΕΑΠ</span></span><b>Παλιά θέματα: τι έπεφτε και είναι στη θεωρία</b><small>Από 8 γραπτά του 2005–2015. Από εδώ ξεκίνα.</small></summary>' + PAST.map(function (x) {
      var h = x.area !== area ? "<h4>" + esc(x.area) + "</h4>" : ""; area = x.area;
      return h + '<div class="old-row"><div><b>' + esc(x.title) + "</b><span>Ενότητα " + x.u + ". " + esc(x.desc) + '</span></div><span class="pill">' + esc(x.n) + '</span><div class="actions"><a class="btn" href="' + deckPath(unit(x.u)) + ".pdf?v=" + DV + "#page=" + x.p + '" target="_blank" rel="noopener">🎯 Θέμα</a><a class="btn check" href="#lab/' + x.u + '">🧪 Ασκήσεις</a></div></div>';
    }).join("") + "</details>";
  }
  // Παράθυρο: παλιά θέματα που δεν είναι στις διαφάνειες του ΕΑΠ (EXTRA στο content.js)
  function oldWindow() {
    var area = "";
    return '<details class="quest sticker old"><summary><span class="node">🗝️</span><span class="top"><span class="pill warn">Εκτός διαφανειών ΕΑΠ</span></span><b>Παλιά θέματα: τι έπεφτε, αλλά δεν είναι στη θεωρία</b><small>Από 8 γραπτά του 2005–2015. Πάτα για να ανοίξει.</small></summary>' +
      "<p>Δεν ξέρουμε αν είναι στη φετινή ύλη. Έλεγξε πρώτα το «Ύλη Εξετάσεων» στο study.eap.gr.</p>" + EXTRA.map(function (u) {
        var h = u.area !== area ? "<h4>" + esc(u.area) + "</h4>" : ""; area = u.area;
        return h + '<div class="old-row"><div><b>' + (u.num ? u.num + ". " : "") + esc(u.title) + "</b><span>" + esc(u.desc) + '</span></div><span class="pill">' + esc(u.n) + '</span><div class="actions">' + deckBtns(u.deck || u) + "</div></div>";
      }).join("") + '<h4>Όλη η εικόνα των παλιών γραπτών</h4><div class="old-row"><div><b>Χάρτης της εξέτασης</b><span>Μονάδες, χρόνος, συχνές παγίδες, και τι από αυτά έχει η θεωρία.</span></div><div class="actions">' + deckBtns({ num: 18, slides: "xartis-exetasis" }) + "</div></div></details>";
  }
  function theoryUnit(u) {
    var k = "t" + u.num, i = UNITS.indexOf(u), nx = UNITS[i + 1];
    panel.innerHTML = '<div class="reader"><nav class="toc sticker" aria-label="Περιεχόμενα ενότητας"><a href="#theoria">← Όλες οι ενότητες</a>' + u.s.map(function (s, j) { return '<a href="#" data-go="s' + j + '">' + esc(s.h) + "</a>"; }).join("") + "</nav>" +
      '<article class="art sticker"><span class="pill">' + u.emoji + " Ενότητα " + u.num + "</span><h2>" + esc(u.title) + '</h2><div class="actions" style="margin-top:12px">' + deckBtns(u) + "</div>" + u.s.map(function (s, j) {
        var g = s.g, t = s.tree; if (t) { var r = G.ddp(DG[t[0]], t[1], t[2]); g = G.tree(r.root, r.mods); }
        return '<section id="s' + j + '"><h3>' + esc(s.h) + "</h3>" + s.b + (g ? '<figure><div class="gwrap">' + G.draw(g, { label: s.cap }) + "</div><figcaption>" + esc(s.cap) + "</figcaption></figure>" : "") + '<div class="pg">' + refHTML([u.ref[0], s.p]) + "</div></section>";
      }).join("") + '<div class="keep"><b>📌 Κράτα αυτά</b><ul>' + u.keep.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ul></div><div class="actions"><button type="button" class="btn go" id="readbtn"></button><a class="btn" href="#lab/' + u.num + '">🧪 Πάμε στις ασκήσεις</a>' + (nx ? '<a class="btn check" href="#theoria/' + nx.num + '">Επόμενη ενότητα →</a>' : "") + "</div></article></div>";
    function btn() { $("readbtn").textContent = done[k] ? "✓ Το διάβασα" : "Το διάβασα · +" + XP_T + " XP"; $("readbtn").disabled = !!done[k]; }
    btn(); $("readbtn").onclick = function () { award(k, XP_T, "📚 " + u.title); btn(); };
    panel.querySelector(".toc").onclick = function (ev) { var a = ev.target.closest("[data-go]"); if (a) { ev.preventDefault(); $(a.dataset.go).scrollIntoView({ behavior: reduced ? "auto" : "smooth" }); } };
  }

  /* ---------- εργαστήριο ---------- */
  var TL = { quiz: "❓ ερωτήσεις", spot: "🔍 βρες τα λάθη", build: "✏️ σχεδίαση", ddp: "🌳 παραγωγή ΔΔΠ", order: "🔢 σειρά", fill: "🧩 συμπλήρωση", sim: "🚦 προσομοίωση" };
  var FREE = { id: "free", type: "build", mode: "dfd", free: true, title: "Ελεύθερο ΔΡΔ", names: [], labels: [], hint: "Ξεκίνα με το επίπεδο 0: ένας κύκλος, οι εξωτερικές οντότητες και οι ροές τους." };
  function ctxOf(e, after) {
    return { work: function (v) { if (v !== undefined) store("w:" + e.id, v); return store("w:" + e.id) || {}; }, solved: function () { if (e.free || done[e.id]) return; award(e.id, XP_E, "🎯 " + e.title); after(); } };
  }
  function lab(un, exId) {
    var free = un === "free", num = free ? 0 : +un || +store("lab") || 1, list = exs(num), e = free ? FREE : list.filter(function (x) { return x.id === exId; })[0] || list.filter(function (x) { return !done[x.id]; })[0] || list[0];
    if (!e) { location.hash = "#lab/1"; return; }
    if (!free) store("lab", num);
    panel.innerHTML = '<div class="py-lessons">' + UNITS.map(function (u) {
      var l = exs(u.num); return '<button type="button" data-u="' + u.num + '" aria-selected="' + (u.num === num) + '"><b>' + u.emoji + " " + u.num + "</b><span>" + esc(SHORT[u.num]) + "</span><i>" + nDone(l) + "/" + l.length + "</i></button>";
    }).join("") + '<button type="button" data-u="free" aria-selected="' + free + '"><b>🧪 Ελεύθερο</b><span>σχεδίασε ό,τι θες</span></button></div>' +
      '<div class="py-grid' + (/build|spot|ddp|sim/.test(e.type) ? " wide" : "") + '"><div class="py-main"><div class="py-task sticker"></div><div class="sl-work"></div></div>' + (free ? "" : '<aside class="missions sticker"></aside>') + "</div>";
    function side() {
      var t = panel.querySelector(".py-task"), m = panel.querySelector(".missions"); if (!t) return;
      if (free) { t.innerHTML = "<h3>🧪 Ελεύθερο ΔΡΔ</h3><p>Σχεδίασε το ΔΡΔ της εργασίας σου και έλεγξε αν τηρεί τους κανόνες: ονόματα, επιτρεπτές συνδέσεις, αρίθμηση, αποθήκες. Ελέγχεται η σύνταξη, όχι αν ταιριάζει με την προδιαγραφή σου.</p>"; return; }
      var i = list.indexOf(e), nx = list[i + 1];
      t.innerHTML = '<div class="top" style="display:flex;gap:8px;flex-wrap:wrap"><span class="pill">Ενότητα ' + num + '</span><span class="pill new">' + esc(e.tag) + '</span><span class="pill">+' + XP_E + " XP</span>" + (done[e.id] ? '<span class="pill ok">✓ Λύθηκε</span>' : "") + "</div><h3>" + esc(e.title) + "</h3><p>" + esc(e.desc) + '</p><div class="sl-ref">' + refHTML(e.ref) + "</div>" +
        (done[e.id] ? '<div class="actions" style="margin-top:12px"><a class="btn go" href="#lab/' + (nx ? num + "/" + nx.id : num < UNITS.length ? num + 1 : "free") + '">' + (nx ? "Επόμενη άσκηση →" : num < UNITS.length ? "Επόμενη ενότητα →" : "Ελεύθερη σχεδίαση →") + "</a></div>" : "");
      var d = nDone(list);
      m.innerHTML = '<div class="ms-head"><b>🎯 Ασκήσεις</b><span class="pill">' + d + "/" + list.length + '</span></div><div class="py-ltitle">' + esc(unit(num).title) + '</div><div class="xpbar"><i style="width:' + d / list.length * 100 + '%"></i></div><ol class="ms-list">' + list.map(function (x, j) {
        return '<li class="ms' + (done[x.id] ? " done" : "") + (x === e ? " open" : "") + '"><button type="button" class="ms-row" data-x="' + x.id + '"><span class="ms-ico">' + (done[x.id] ? "✓" : j + 1) + '</span><span class="ms-t">' + esc(x.title) + '<small class="py-tag">' + TL[x.type] + "</small></span></button></li>";
      }).join("") + "</ol>";
      var tab = panel.querySelector('[data-u="' + num + '"] i'); if (tab) tab.textContent = d + "/" + list.length;
    }
    side();
    VIEWS[e.type](panel.querySelector(".sl-work"), e, ctxOf(e, side));
  }
  var SHORT = { 1: "Λογισμικό", 2: "Κύκλος ζωής", 3: "Απαιτήσεις", 4: "ΔΡΔ", 5: "Έλεγχος ΔΡΔ", 6: "ΔΜΚ", 7: "Λεξικό", 8: "ΔΔΠ", 9: "Ψευδοκώδικας", 10: "Κλάσεις" };

  /* ---------- κάρτες ---------- */
  function cards() {
    var u = +(store("cardU") || 0), known = store("known") || {}, back = false, q, cur;
    function deal() { q = CARDS.filter(function (c) { return (!u || c[0] === u) && !known[c[1]]; }); for (var i = q.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = q[i]; q[i] = q[j]; q[j] = t; } back = false; }
    function paint() {
      cur = q[0]; var all = CARDS.filter(function (c) { return !u || c[0] === u; });
      panel.innerHTML = '<div class="fcs"><select class="sel-u" aria-label="Ενότητα"><option value="0">Όλες οι ενότητες</option>' + UNITS.map(function (x) { return '<option value="' + x.num + '"' + (x.num === u ? " selected" : "") + ">" + x.num + ". " + esc(x.title) + "</option>"; }).join("") + '</select><div class="pg">Ξέρεις ' + all.filter(function (c) { return known[c[1]]; }).length + " από " + all.length + " όρους</div>" +
        (cur ? '<button type="button" class="fc sticker' + (back ? " back" : "") + '">' + (back ? '<span class="d">' + esc(cur[2]) + "</span><small>" + esc(cur[1]) + "</small>" : '<span class="t">' + esc(cur[1]) + "</span><small>πες τον ορισμό, μετά πάτα για έλεγχο</small>") + "</button>" +
          '<div class="actions"' + (back ? "" : ' style="visibility:hidden"') + '><button type="button" class="btn" data-k="0">🔁 Όχι ακόμα</button><button type="button" class="btn go" data-k="1">✓ Το ξέρω</button></div>'
          : '<div class="fc sticker" style="cursor:default"><span class="t">🏆 Τους ξέρεις όλους!</span><button type="button" class="btn" data-again>↺ Ξεκίνα ξανά</button></div>') + "</div>";
    }
    deal(); paint();
    panel.onclick = function (ev) {
      if (ev.target.closest(".fc.sticker") && cur && !ev.target.closest("[data-again]")) { back = !back; paint(); panel.querySelector(".fc").focus(); return; }
      var k = ev.target.closest("[data-k]");
      if (k) { q.shift(); if (k.dataset.k === "1") { known[cur[1]] = 1; store("known", known); header(); } else q.splice(Math.min(3, q.length), 0, cur); back = false; paint(); return; }
      if (ev.target.closest("[data-again]")) { CARDS.forEach(function (c) { if (!u || c[0] === u) delete known[c[1]]; }); store("known", known); header(); deal(); paint(); }
    };
    panel.onchange = function (ev) { if (ev.target.matches(".sel-u")) { u = +ev.target.value; store("cardU", u); deal(); paint(); } };
  }

  /* ---------- τεστ ---------- */
  function test() {
    var best = store("best"), N = 15;
    panel.innerHTML = '<div class="grade sticker" style="margin-top:0"><h3>📝 Τεστ ' + N + " ερωτήσεων</h3><p>Τυχαίες ερωτήσεις από όλες τις ενότητες, κάθε φορά άλλες. Τα αποτελέσματα εμφανίζονται στο τέλος, με εξηγήσεις." + (best != null ? " Καλύτερος βαθμός σου: <b>" + String(best).replace(".", ",") + '/10</b>.' : "") + '</p><div class="actions"><button type="button" class="btn go" id="go">Ξεκίνα →</button></div></div>' +
      '<div class="grade sticker"><h3>🎓 Τι βαθμό θέλω στις εξετάσεις;</h3><p>Τελικός = 30% μέσος όρος εργασιών + 70% εξέταση. Για συμμετοχή στην εξέταση, το άθροισμα των τεσσάρων εργασιών πρέπει να είναι τουλάχιστον 20, και στην εξέταση χρειάζεσαι τουλάχιστον 5. (Κανόνες από τις διαφάνειες του 2024: επιβεβαίωσέ τους στον φετινό Οδηγό Σπουδών.)</p><div class="row">' +
      [1, 2, 3, 4].map(function (i) { return "<label>Εργασία " + i + '<input class="sl-in" data-ge inputmode="decimal" placeholder="0-10"></label>'; }).join("") + '<label>Στόχος<input class="sl-in" id="goal" inputmode="decimal" value="5"></label></div><div class="sl-out" id="gout"></div></div>';
    $("go").onclick = run;
    var ge = store("ge") || [], inp = panel.querySelectorAll("[data-ge]");
    function calc() {
      var bad = false, v = [].map.call(inp, function (x) { var s = x.value.trim().replace(",", "."); if (!s) return null; var n = +s; if (!(n >= 0 && n <= 10)) bad = true; return n; }), out = $("gout"), goal = +$("goal").value.replace(",", ".");
      store("ge", [].map.call(inp, function (x) { return x.value; }));
      if (v.some(function (x) { return x === null; })) { out.textContent = "Συμπλήρωσε και τις τέσσερις εργασίες."; return; }
      if (bad || !(goal >= 0 && goal <= 10)) { out.textContent = "Οι βαθμοί είναι από 0 έως 10."; return; }
      var s = v[0] + v[1] + v[2] + v[3], f = function (x) { return x.toFixed(1).replace(".", ","); };
      if (s < 20) { out.textContent = "Άθροισμα εργασιών " + f(s) + ": λείπουν " + f(20 - s) + " για να έχεις δικαίωμα εξέτασης."; return; }
      var need = Math.max(5, Math.ceil((goal - .3 * s / 4) / .7 * 10 - 1e-9) / 10);
      out.textContent = need > 10 ? "Με μέσο όρο εργασιών " + f(s / 4) + " ο στόχος δεν βγαίνει. Με 10 στην εξέταση φτάνεις στο " + f(.3 * s / 4 + 7) + "." : "Μέσος όρος εργασιών " + f(s / 4) + ". Χρειάζεσαι τουλάχιστον " + f(need) + " στην εξέταση, για τελικό " + f(.3 * s / 4 + .7 * need) + ".";
    }
    inp.forEach(function (x, i) { x.value = ge[i] || ""; }); panel.oninput = calc; calc();

    function run() {
      panel.oninput = null;
      var pool = []; LAB.forEach(function (e) { if (e.type === "quiz") e.items.forEach(function (it) { pool.push({ e: e, it: it }); }); });
      var per = {}, pick = [], byU = {};
      pool.sort(function () { return Math.random() - .5; });
      pool.forEach(function (p) { if (pick.length < N && (byU[p.e.u] || 0) < 2 && !per[p.e.id]) { per[p.e.id] = 1; byU[p.e.u] = (byU[p.e.u] || 0) + 1; pick.push(p); } });
      pick.sort(function (a, b) { return a.e.u - b.e.u; });
      var items = pick.map(function (p) { return p.it; }), sel = [], over = false;
      panel.innerHTML = '<div class="sticker sl-card"><div class="res"></div><ol class="sl-quiz">' + pick.map(function (p, i) {
        return QZ.itemHTML(p.it, i, p.e, null).replace('<div class="sl-q"><b>' + "αβγδεζηθικλμν"[i % 13] + ".</b>", '<div class="pg">' + (i + 1) + " · " + esc(p.e.title) + "</div>" + (p.e.g ? '<div class="gwrap">' + G.draw(p.e.g) + "</div>" : "") + (p.e.code ? '<pre class="code">' + esc(p.e.code) + "</pre>" : "") + '<div class="sl-q">');
      }).join("") + '</ol><div class="actions"><button type="button" class="btn go" id="fin">Τέλος, δες βαθμό</button></div></div>';
      panel.querySelector(".sl-quiz").onclick = function (ev) { if (!over) QZ.pickOpt(ev, items, sel); };
      $("fin").onclick = function () {
        if (over) { test(); return; }
        var empty = items.filter(function (_, i) { return !QZ.given(sel[i]); }).length;
        if (empty && !confirm("Έχεις " + empty + " αναπάντητες. Να τελειώσει το τεστ;")) return;
        over = true; var r = 0;
        items.forEach(function (it, i) {
          var ok = QZ.isRight(it, sel[i]), li = panel.querySelector('li[data-i="' + i + '"]'), y = li.querySelector(".sl-why"); if (ok) r++;
          li.classList.add(ok ? "ok" : "bad"); y.hidden = false;
          y.innerHTML = (ok ? "" : "<b>Σωστό: " + esc([].concat(it.a).join(" · ")) + ".</b> ") + esc(it.why) + ' <a href="#lab/' + pick[i].e.u + "/" + pick[i].e.id + '">Δες την άσκηση</a>';
        });
        var g = Math.round(r / items.length * 100) / 10; if (best == null || g > best) store("best", g);
        panel.querySelector(".res").innerHTML = '<div class="score">' + String(g).replace(".", ",") + '<small style="font-size:20px">/10</small></div><p>' + r + " σωστές από " + items.length + ".</p>";
        $("fin").textContent = "Νέο τεστ"; if (g >= 8) confetti(180);
        panel.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
      };
    }
  }

  /* ---------- κεντρική πλοήγηση ---------- */
  var first = true;
  function route() {
    var p = location.hash.replace(/^#/, "").split("/"), t = ["theoria", "lab", "kartes", "test"].indexOf(p[0]) >= 0 ? p[0] : "theoria", u = unit(+p[1]);
    panel.onclick = panel.onchange = panel.oninput = null;
    document.querySelectorAll(".tabbtn").forEach(function (b) { var on = b.dataset.tab === t; b.setAttribute("aria-selected", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    if (t === "theoria") u ? theoryUnit(u) : theoryList();
    else if (t === "lab") { lab(p[1], p[2]); panel.onclick = function (ev) { var a = ev.target.closest(".py-lessons [data-u]"), x = ev.target.closest("[data-x]"); if (a) location.hash = "#lab/" + a.dataset.u; else if (x) location.hash = "#lab/" + (p[1] || store("lab") || 1) + "/" + x.dataset.x; }; }
    else if (t === "kartes") cards(); else test();
    if (!first || p[1]) { var y = $("tabbar").getBoundingClientRect().top + scrollY - 12; if (scrollY > y || p[1]) scrollTo(0, y); }
    first = false; header();
  }

  /* ---------- hero: το ΔΡΔ του (Α+Β)² ζωντανό ---------- */
  (function () {
    var g = { w: 560, h: 190, n: [{ id: "a", k: "pt", x: 14, y: 60 }, { id: "p", k: "proc", t: "Πρόσθεση", x: 170, y: 60, w: 116, h: 66 }, { id: "q", k: "proc", t: "Τετράγωνο", x: 380, y: 60, w: 122, h: 66 }, { id: "z", k: "pt", x: 546, y: 60 }, { id: "f", k: "store", t: "Αρχείο", x: 170, y: 165, w: 110, h: 34 }] };
    function draw() {
      var a = +$("ha").value || 0, b = +$("hb").value || 0, c = a + b;
      g.e = [{ id: "1", a: "a", b: "p", t: "Α=" + a }, { id: "2", a: "f", b: "p", t: "Β=" + b }, { id: "3", a: "p", b: "q", t: "Γ=" + c }, { id: "4", a: "q", b: "z", t: "Δ=" + c * c }];
      $("hg").innerHTML = G.draw(g, { max: 600, label: "ΔΡΔ για το (Α+Β) στο τετράγωνο", extra: reduced ? "" : '<circle class="packet" r="6"><animateMotion dur="5s" repeatCount="indefinite" path="M14 60H546"/></circle><circle class="packet" r="6"><animateMotion dur="5s" repeatCount="indefinite" path="M170 148V94" keyPoints="0;1;1" keyTimes="0;0.28;1" calcMode="linear"/><animate attributeName="opacity" dur="5s" repeatCount="indefinite" values="1;1;0;0" keyTimes="0;0.27;0.29;1"/></circle>' });
    }
    $("hero").innerHTML = '<div id="hg"></div><div class="cap"><label>Α <input id="ha" type="number" value="3"></label><label>Β <input id="hb" type="number" value="2"></label><span>ΔΡΔ της πράξης (Α+Β)²: άλλαξε τιμές</span></div>';
    $("hero").addEventListener("input", draw); draw();
  })();

  /* ---------- tip, θέμα, μηδενισμός, μήνυμα, κομφετί ---------- */
  var ti = Math.floor(Date.now() / 864e5) % TIPS.length;
  $("tip").onclick = function () { ti = (ti + 1) % TIPS.length; $("tip-text").textContent = TIPS[ti]; }; $("tip-text").textContent = TIPS[ti];
  function theme(t) { document.documentElement.dataset.theme = t; store("theme", t); var d = t === "dark"; $("theme").innerHTML = '<span class="ic">' + (d ? "☀️" : "🌙") + '</span><span class="tx">' + (d ? "Φωτεινό" : "Σκοτεινό") + "</span>"; $("theme").setAttribute("aria-label", d ? "Αλλαγή σε φωτεινό θέμα" : "Αλλαγή σε σκοτεινό θέμα"); }
  theme(store("theme") || "light"); $("theme").onclick = function () { theme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"); };
  $("wipe").onclick = function () { if (!confirm("Να σβηστεί όλη η πρόοδος και οι απαντήσεις σου;")) return; Object.keys(localStorage).forEach(function (k) { if (k.indexOf(P) === 0) localStorage.removeItem(k); }); location.reload(); };
  var tt; function toast(m) { var el = $("toast"); el.textContent = m; el.classList.add("show"); clearTimeout(tt); tt = setTimeout(function () { el.classList.remove("show"); }, 2400); }
  var cv = $("confetti"), cx = cv.getContext("2d"), parts = [], on = false;
  function confetti(n) {
    if (reduced) return; cv.width = innerWidth; cv.height = innerHeight;
    var cols = ["#ffd23f", "#ff6b9d", "#4d7cfe", "#10b981", "#8fb0ff"];
    for (var i = 0; i < n; i++) parts.push({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, s: 6 + Math.random() * 6, r: Math.random() * 6, c: cols[i % cols.length], l: 0 });
    if (!on) { on = true; requestAnimationFrame(frame); }
  }
  function frame() {
    cx.clearRect(0, 0, cv.width, cv.height); parts = parts.filter(function (p) { return p.y < cv.height + 20 && p.l < 240; });
    parts.forEach(function (p) { p.vy += .35; p.x += p.vx; p.y += p.vy; p.r += .1; p.l++; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); cx.restore(); });
    if (parts.length) requestAnimationFrame(frame); else on = false;
  }
  addEventListener("hashchange", route); route();
})();
