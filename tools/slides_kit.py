# Εργαλεία για τις διαφάνειες της ΠΛΗ11. Όλες οι διαστάσεις σε pt, διαφάνεια 960×540.
# Τα διαγράμματα έρχονται από το js του σάιτ και γίνονται κανονικά σχήματα του PowerPoint.
import json, os, re, subprocess
import xml.etree.ElementTree as ET
from PIL import ImageFont
from pptx import Presentation
from pptx.util import Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml import parse_xml
from pptx.oxml.ns import qn

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
OUT = os.path.join(SITE, "files", "slides")
INK, TEXT, MUTED, RULE, SOFT = "171B26", "3E4658", "6B7387", "D3D9E4", "EEF2FF"
BLUE, NODE, YELLOW, GREEN, GREEN_BG, RED = "2F4BD8", "8FB0FF", "FFD23F", "0B7A4B", "DDF5E9", "D92D20"
SANS, MONO = "Segoe UI", "Consolas"
L, R, TOP, BOTTOM = 56, 904, 128, 486
W = R - L
SVG = json.loads(subprocess.run(["node", os.path.join(HERE, "diagrams_svg.js")], capture_output=True, check=True).stdout.decode("utf8"))
_f = {}
NOFILL = ' fill="none"'

def width(t, size, bold=False, mono=False):
    k = (size, bold, mono)
    if k not in _f:
        _f[k] = ImageFont.truetype("C:/Windows/Fonts/" + ("consola.ttf" if mono else "segoeuib.ttf" if bold else "segoeui.ttf"), int(size * 10))
    return _f[k].getlength(t) / 10

def nlines(t, w, size, bold=False):
    n = 0
    for part in t.replace("**", "").split("\n"):
        cur = ""; n += 1
        for word in part.split(" "):
            if cur and width(cur + " " + word, size, bold) > w * .97: n += 1; cur = word
            else: cur = (cur + " " + word).strip()
    return n

def rgb(c): return RGBColor.from_string(c)

def run(p, t, size, color=INK, bold=False, font=SANS):
    r = p.add_run(); r.text = t
    r.font.size, r.font.bold, r.font.name, r.font.color.rgb = Pt(size), bold, font, rgb(color)

def rich(p, t, size, color=INK, bold=False):
    for i, part in enumerate(t.split("**")):
        if part: run(p, part, size, INK if i % 2 else color, bold or bool(i % 2))

def box(s, x, y, w, h, t="", size=20, color=INK, bold=False, align=None, mid=False, wrap=True, font=None):
    sh = s.shapes.add_textbox(Pt(x), Pt(y), Pt(w), Pt(h)); tf = sh.text_frame
    tf.word_wrap = wrap
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE if mid else MSO_ANCHOR.TOP
    for i, line in enumerate(t.split("\n")):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        if align: p.alignment = align
        if font: run(p, line, size, color, bold, font)
        elif line: rich(p, line, size, color, bold)
    return sh

def rect(s, x, y, w, h, fill=None, line=None, kind=MSO_SHAPE.RECTANGLE, lw=1.5, rad=None):
    sh = s.shapes.add_shape(kind, Pt(x), Pt(y), Pt(w), Pt(h))
    if fill: sh.fill.solid(); sh.fill.fore_color.rgb = rgb(fill)
    else: sh.fill.background()
    if line: sh.line.color.rgb = rgb(line); sh.line.width = Pt(lw)
    else: sh.line.fill.background()
    if rad is not None: sh.adjustments[0] = rad
    st = sh._element.find(qn("p:style"))
    if st is not None: sh._element.remove(st)
    return sh

# ---------- SVG του σάιτ → σχήματα ----------
def _path(s, d, ox, oy, k, fill, line, lw, dash):
    tok = re.findall(r"[MLQChZ]|-?[\d.]+(?:e-?\d+)?", d); i = 0; seg = []; cur = (0, 0); c = None
    def pt():
        nonlocal i; v = (float(tok[i]), float(tok[i + 1])); i += 2; return v
    while i < len(tok):
        if tok[i].isalpha(): c = tok[i]; i += 1
        if c == "M": cur = pt(); seg.append(("moveTo", [cur])); c = "L"
        elif c == "L": cur = pt(); seg.append(("lnTo", [cur]))
        elif c == "h": cur = (cur[0] + float(tok[i]), cur[1]); i += 1; seg.append(("lnTo", [cur]))
        elif c == "Q": a = pt(); cur = pt(); seg.append(("quadBezTo", [a, cur]))
        elif c == "C": a = pt(); b = pt(); cur = pt(); seg.append(("cubicBezTo", [a, b, cur]))
        elif c == "Z": seg.append(("close", []))
    P = [p for _, ps in seg for p in ps]
    x0, x1, y0, y1 = min(p[0] for p in P), max(p[0] for p in P), min(p[1] for p in P), max(p[1] for p in P)
    E = lambda v: int(round(v * k * 12700))
    sh = rect(s, ox + x0 * k, oy + y0 * k, (x1 - x0) * k, (y1 - y0) * k, fill, line, lw=lw)
    body = "".join(f"<a:{n}>" + "".join(f'<a:pt x="{E(p[0] - x0)}" y="{E(p[1] - y0)}"/>' for p in ps) + f"</a:{n}>" for n, ps in seg)
    geo = parse_xml('<a:custGeom xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="r" b="b"/>'
                    f'<a:pathLst><a:path w="{max(1, E(x1 - x0))}" h="{max(1, E(y1 - y0))}"{NOFILL if not fill else ""}>{body}</a:path></a:pathLst></a:custGeom>')
    pg = sh._element.spPr.find(qn("a:prstGeom")); pg.addprevious(geo); sh._element.spPr.remove(pg)
    if dash:
        from pptx.enum.dml import MSO_LINE
        sh.line.dash_style = MSO_LINE.DASH

def diagram(s, name, x, y, w, h, kmax=1.7, alt=""):
    """Κεντράρει το διάγραμμα στο πλαίσιο. Επιστρέφει το κάτω όριο του σχεδίου."""
    root = ET.fromstring(SVG[name]); _, _, vw, vh = map(float, root.get("viewBox").split())
    k = min(w / vw, h / vh, kmax); ox, oy = x + (w - vw * k) / 2, y + (h - vh * k) / 2
    g0 = s.shapes.add_group_shape()
    class T: shapes = g0.shapes
    for g in root:
        cl = g.get("class").split(); kind = next(c[2:] for c in cl if c.startswith("k-")); bad, cen = "bad" in cl, "cen" in cl
        ln = RED if bad else INK
        base = {"proc": NODE, "state": "E3EBFF", "cls": "E3EBFF", "mod": "FFE8A3", "end": "FFFFFF"}.get(kind, "FFFFFF")
        fill = "FFD5D2" if bad else YELLOW if cen else base
        texts = []
        for el in g:
            c = (el.get("class") or "").split(); f = lambda a: float(el.get(a)); t = el.tag
            if "hit" in c: continue
            if t == "text":
                sp = list(el) or [el]; ys = [float(q.get("y")) for q in sp]; lines = [q.text or "" for q in sp]
                texts.append((float(sp[0].get("x")), sum(ys) / len(ys), lines, c, el.get("text-anchor") == "middle", (ys[1] - ys[0]) if len(ys) > 1 else 14))
            elif t == "ellipse": rect(T, ox + (f("cx") - f("rx")) * k, oy + (f("cy") - f("ry")) * k, 2 * f("rx") * k, 2 * f("ry") * k, fill, ln, MSO_SHAPE.OVAL)
            elif t == "circle": rect(T, ox + (f("cx") - f("r")) * k, oy + (f("cy") - f("r")) * k, 2 * f("r") * k, 2 * f("r") * k, ln if "ink" in c else fill, ln, MSO_SHAPE.OVAL)
            elif t == "rect":
                rd = float(el.get("rx") or 0)
                rect(T, ox + f("x") * k, oy + f("y") * k, f("width") * k, f("height") * k, fill, None if "bgfill" in c else ln, MSO_SHAPE.ROUNDED_RECTANGLE if rd else MSO_SHAPE.RECTANGLE, rad=rd / f("height") if rd else None)
            elif t == "path":
                solid = "ah" in c or "cph" in c; pink = "cp" in c or "cph" in c; col = "D6336C" if pink else ln
                _path(T, el.get("d"), ox, oy, k, col if solid else "FFFFFF" if "tri" in c else None, None if solid else col, 2.25 if bad else 1 if "thin" in c else 1.5, "dash" in c)
        for tx, ty, lines, c, mid, lh in texts:
            size = round((12 if "sm" in c else 12.5 if "lb" in c else 13) * k * 2) / 2; bold = "nm" in c or "mu" in c or "cpt" in c
            tw = max(width(q, size, True) for q in lines) + 6; th = len(lines) * size * 1.33
            b = box(T, ox + tx * k - (tw / 2 if mid else 0), oy + ty * k - th / 2, tw, th, "\n".join(lines), size, "B4245A" if "cpt" in c else INK, bold, PP_ALIGN.CENTER if mid else None, True, False)
            if "lb" in c and "cpt" not in c and "mu" not in c: b.fill.solid(); b.fill.fore_color.rgb = rgb("FFFFFF")
    g0.name = "Διάγραμμα"; g0._element.nvGrpSpPr.cNvPr.set("descr", alt or "Διάγραμμα")
    return oy + vh * k

# ---------- παρουσίαση ----------
class Deck:
    def __init__(self, num, slug, title, sub, src):
        self.num, self.slug, self.title, self.src = num, slug, title, src
        self.p = p = Presentation(); p.slide_width, p.slide_height = Pt(960), Pt(540)
        p.core_properties.title = f"ΠΛΗ11 · {num}. {title}"; p.core_properties.author = "ΠΛΗ11 · βοήθημα μελέτης"; p.core_properties.language = "el-GR"
        for i in (0, 5):                                          # διατάξεις «Τίτλος» και «Μόνο τίτλος»
            lay = p.slide_layouts[i]
            for ph in list(lay.placeholders):
                if ph.placeholder_format.type is not None and ph.placeholder_format.idx in (10, 11, 12): ph._element.getparent().remove(ph._element)
        self.lay = p.slide_layouts[5]; h = self.lay.placeholders[0]
        h.left, h.top, h.width, h.height = Pt(L), Pt(52), Pt(W), Pt(52)
        c = p.slide_layouts[0]; a, b = c.placeholders[0], c.placeholders[1]
        a.left, a.top, a.width, a.height = Pt(L), Pt(170), Pt(W), Pt(130); b.left, b.top, b.width, b.height = Pt(L), Pt(312), Pt(W), Pt(80)
        s = p.slides.add_slide(c)
        s.background.fill.solid(); s.background.fill.fore_color.rgb = rgb(NODE)
        self._ph(s.shapes.title, title, 44, INK, MSO_ANCHOR.BOTTOM); self._ph(s.placeholders[1], sub, 22, INK, MSO_ANCHOR.TOP, False)
        box(s, L, 56, W, 26, f"ΠΛΗ11 · Ενότητα {num} από 10", 18, INK, True)
        self.n = 1
        s.notes_slide.notes_text_frame.text = "Πηγή: " + src
    def _ph(self, ph, t, size, color, anchor, bold=True):
        tf = ph.text_frame; tf.word_wrap = True; tf.vertical_anchor = anchor
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        p = tf.paragraphs[0]; p.alignment = PP_ALIGN.LEFT; run(p, t, size, color, bold)
    def slide(self, title, note="", src=None):
        s = self.p.slides.add_slide(self.lay); self.n += 1
        assert nlines(title, W, 32, True) == 1, title
        self._ph(s.shapes.title, title, 32, INK, MSO_ANCHOR.MIDDLE)
        box(s, L, 506, 700, 18, f"ΠΛΗ11 · {self.num}. {self.title}", 12, MUTED); box(s, R - 60, 506, 60, 18, str(self.n), 12, MUTED, align=PP_ALIGN.RIGHT)
        s.notes_slide.notes_text_frame.text = (note + "\n\n" if note else "") + "Πηγή: " + (src or self.src)
        return s
    def fit(self, y, t):
        assert y <= BOTTOM + 8, f"ξεχειλίζει ({self.num}.{self.n} {t}): {y:.0f}"
    def lead(self, s, t, y=TOP, size=22):
        h = nlines(t, W, size) * size * 1.36; box(s, L, y, W, h, t, size, TEXT); return y + h
    def points(self, title, items, lead=None, note="", src=None, headw=None, nums=False, size=None):
        """items: "κείμενο" ή ("όρος", "εξήγηση"). Γραμμές με λεπτή διαχωριστική."""
        if size is None:                                           # όσο πιο μεγάλα γράμματα χωράνε
            for size in (26, 24, 22):
                pr = isinstance(items[0], tuple); hh = max(width(i[0], size, True) for i in items) + 34 if pr else 44 if nums else 0
                n = [nlines(i[1] if pr else i, W - hh, size) for i in items]
                if max(n) == 1 and len(items) * (size * 1.36 + 22) + (60 if lead else 0) <= BOTTOM - TOP: break
        s = self.slide(title, note, src); y = TOP
        if lead: y = self.lead(s, lead) + 16
        pair = isinstance(items[0], tuple); hw = headw or (max(width(i[0], size, True) for i in items) + 34 if pair else 0)
        if nums: hw = 44
        rows = [(i if pair else (str(k + 1), i) if nums else ("", i)) for k, i in enumerate(items)]
        hs = [nlines(b, W - hw, size) * size * 1.36 for _, b in rows]
        pad = min(20, max(7, (BOTTOM - y - sum(hs)) / len(rows) / 2))
        for k, ((a, b), h) in enumerate(zip(rows, hs)):
            if k: rect(s, L, y, W, .75, RULE)
            if a: box(s, L, y + pad, hw - 10, h, a, size, BLUE, True)
            box(s, L + hw, y + pad, W - hw, h, b, size, INK if not pair else TEXT); y += h + 2 * pad
        self.fit(y, title); return s
    def fig(self, title, name, cap, note="", src=None, kmax=1.7):
        s = self.slide(title, note, src); y = self.lead(s, cap)
        diagram(s, name, L, y + 14, W, BOTTOM - y - 14, kmax, cap.replace("**", "")); return s
    def two(self, title, a, b, note="", src=None, foot=None):
        """Δύο στήλες για σύγκριση: (τίτλος, διάγραμμα ή None, κείμενο)"""
        s = self.slide(title, note, src); cw = (W - 32) / 2; H = 300 if foot else 340; fs = 20 if a[1] else 24
        if not a[1]: H = max(nlines(q[2], cw - 44, fs) for q in (a, b)) * fs * 1.36 + 92
        for i, (h, d, t) in enumerate((a, b)):
            x = L + i * (cw + 32); rect(s, x, TOP, cw, H, SOFT, None, MSO_SHAPE.ROUNDED_RECTANGLE, rad=.04) if not d else rect(s, x, TOP, cw, H, "FFFFFF", RULE, MSO_SHAPE.ROUNDED_RECTANGLE, 1, .04)
            box(s, x + 22, TOP + 18, cw - 44, 36, h, 26, BLUE if not d else INK, True); th = nlines(t, cw - 44, fs) * fs * 1.36
            if d: diagram(s, d, x + 18, TOP + 58, cw - 36, H - 58 - th - 26, 1.5, h); box(s, x + 22, TOP + H - th - 16, cw - 44, th, t, 20, TEXT)
            else: assert H < 350, title; box(s, x + 22, TOP + 66, cw - 44, th, t, fs, TEXT)
        if foot: box(s, L, TOP + H + 16, W, 56, foot, 20, INK)
        return s
    def stack(self, title, rows, foot, note="", src=None):
        """Διαγράμματα το ένα κάτω από το άλλο: (ετικέτα, χρώμα, διάγραμμα)"""
        s = self.slide(title, note, src); h = (BOTTOM - 56 - TOP) / len(rows)
        for i, (t, c, d) in enumerate(rows):
            if i: rect(s, L, TOP + i * h, W, .75, RULE)
            box(s, L, TOP + i * h, 120, h, t, 26, c, True, mid=True); diagram(s, d, L + 130, TOP + i * h + 10, W - 130, h - 20, 1.15, t)
        box(s, L, BOTTOM - 42, W, 36, foot, 24, INK); return s
    def table(self, title, rows, colw, note="", src=None, size=18, lead=None, foot=None):
        s = self.slide(title, note, src); y = TOP
        if lead: y = self.lead(s, lead) + 12
        end = BOTTOM - (40 if foot else 0); rh = min(46, (end - y) / len(rows)); u = W / sum(colw)
        assert rh >= size * 1.36 + 4, (title, rh)
        t = s.shapes.add_table(len(rows), len(colw), Pt(L), Pt(y), Pt(W), Pt(rh * len(rows))).table
        pr = t._tbl.tblPr; pr.set("bandRow", "0"); sid = pr.find(qn("a:tableStyleId")); sid.text = "{2D5ABB26-0587-4C30-8999-92F81FD0307C}"
        for j, cw in enumerate(colw): t.columns[j].width = Pt(cw * u)
        for i, r in enumerate(rows):
            t.rows[i].height = Pt(rh)
            for j, v in enumerate(r):
                c = t.cell(i, j); c.vertical_anchor = MSO_ANCHOR.MIDDLE; c.margin_top = c.margin_bottom = Pt(1); c.margin_left = Pt(10); c.margin_right = Pt(6)
                assert nlines(v, colw[j] * u - 17, size, i == 0 or j == 0) == 1, (title, v)
                if i == 0: c.fill.solid(); c.fill.fore_color.rgb = rgb(INK)
                else: c.fill.background()
                rich(c.text_frame.paragraphs[0], v, size, "FFFFFF" if i == 0 else INK if j == 0 else TEXT, i == 0 or j == 0)
                if i:
                    tc = c._tc.get_or_add_tcPr(); tc.insert(0, parse_xml(f'<a:lnB xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" w="9525"><a:solidFill><a:srgbClr val="{RULE}"/></a:solidFill></a:lnB>'))
        if foot: box(s, L, y + rh * len(rows) + 14, W, 28, foot, 20, INK)
        return s
    def code(self, title, src_code, side, note="", src=None, hl=(), size=18):
        s = self.slide(title, note, src); lines = src_code.strip("\n").split("\n"); cw = max(width(q, size, mono=True) for q in lines) + 48
        cw = max(cw, 440); lh = size * 1.32; h = len(lines) * lh + 32
        rect(s, L, TOP, cw, h, "16142B", None, MSO_SHAPE.ROUNDED_RECTANGLE, rad=.03)
        b = box(s, L + 22, TOP + 16, cw - 40, h - 32, "", size); tf = b.text_frame; tf.word_wrap = False
        for i, q in enumerate(lines):
            p = tf.paragraphs[0] if i == 0 else tf.add_paragraph(); p.line_spacing = Pt(lh)
            run(p, q, size, YELLOW if i in hl else "E8E6FF", i in hl, MONO)
        self.fit(TOP + h, title); x = L + cw + 32; y = TOP + 4
        for t in side:
            th = nlines(t, R - x, 20) * 27.5; box(s, x, y, R - x, th, t, 20, TEXT); y += th + 18
        self.fit(y - 18, title); return s
    def quiz(self, q, opts, a, why, fig=None, src=None):
        """Δύο διαφάνειες: η ερώτηση και μετά η ίδια με την απάντηση."""
        for ans in (False, True):
            s = self.slide("Δοκίμασε" if not ans else "Απάντηση", "Άφησε λίγο χρόνο πριν δείξεις την επόμενη διαφάνεια." if not ans else why, src)
            y = self.lead(s, "**" + q + "**", size=24) + 14
            if fig: diagram(s, fig, L, y, W, 150, 1.4, q); y += 162
            oh = min(50, (BOTTOM - 62 - y) / len(opts) - 8)
            for i, o in enumerate(opts):
                ok = ans and i == a
                rect(s, L, y, W, oh, GREEN_BG if ok else "FFFFFF", GREEN if ok else RULE, MSO_SHAPE.ROUNDED_RECTANGLE, 2 if ok else 1, .18)
                box(s, L + 18, y, W - 36, oh, ("✓  " if ok else "") + o, 20, INK if ok or not ans else MUTED, ok, mid=True); y += oh + 8
            if ans: box(s, L, y + 8, W, 56, why, 20, TEXT); self.fit(y + 8 + nlines(why, W, 20) * 27, q)
    def keep(self, items):
        s = self.slide("Κράτα αυτά", f"Συνέχεια στο σάιτ: Εργαστήριο, ενότητα {self.num}."); s.background.fill.solid(); s.background.fill.fore_color.rgb = rgb(YELLOW)
        y = TOP + 6
        for i, t in enumerate(items):
            h = nlines(t, W - 50, 26) * 35; box(s, L, y, 40, h, str(i + 1), 26, INK, True); box(s, L + 50, y, W - 50, h, t, 26, INK); y += h + 22
        self.fit(y, "keep"); box(s, L, 462, W, 26, f"Τώρα εξάσκηση: στο σάιτ, Εργαστήριο, ενότητα {self.num}.", 18, INK)
    def save(self):
        f = os.path.join(OUT, f"plh11-{self.num:02d}-{self.slug}.pptx"); self.p.save(f); print("OK", os.path.basename(f), self.n, "διαφάνειες"); return self.n
