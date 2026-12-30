# Εργαλεία για τις διαφάνειες της ΠΛΗ11, στη μορφή των μαθημάτων Python (LAMPROPOULOS). Όλες οι διαστάσεις σε pt, διαφάνεια 960×540.
# Τα διαγράμματα έρχονται από το js του σάιτ και γίνονται κανονικά σχήματα του PowerPoint.
import copy, json, os, re, subprocess, unicodedata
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
INK, TEXT, MUTED, RULE, PAPER = "171B26", "4A5265", "6F778C", "D3D9E4", "FBFCFE"
BLUE, BLUE_BG, GOLD, GOLD_BG = "2F4BD8", "E4E8FB", "9A6B0C", "F6EDD6"
NODE, YELLOW, RED = "8FB0FF", "FFD23F", "D92D20"
TOTAL = 10                                  # όσες στηρίζονται στις διαφάνειες του ΕΑΠ. Οι 11–17 βγήκαν μόνο από παλιά θέματα
TEACHER = "Λαμπρόπουλος Χρήστος"            # γράφεται κάτω δεξιά· βάλε "" για να φύγει
SANS, MONO = "Segoe UI", "Consolas"
L, R, TOP, FOOT = 45, 905, 113, 477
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
    for part in re.sub(r"_\{(.*?)\}", r"\1", t.replace("**", "").replace("__", "")).split("\n"):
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
    """**έντονα**, _{δείκτης} και __υπογραμμισμένο__"""
    for i, part in enumerate(t.split("**")):
        for q in re.split(r"(_\{.*?\}|__.*?__)", part):
            if not q: continue
            sub, und = q.startswith("_{"), q.startswith("__")
            run(p, q[2:-1] if sub else q[2:-2] if und else q, size, INK if i % 2 else color, bold or bool(i % 2))
            if sub: p.runs[-1]._r.get_or_add_rPr().set("baseline", "-25000")
            if und: p.runs[-1].font.underline = True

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
def caps(t): return "".join(c for c in unicodedata.normalize("NFD", t.upper()) if unicodedata.category(c) != "Mn" or c == "\u0308")
def spaced(sh, v):
    for p in sh.text_frame.paragraphs:
        for r in p.runs: r._r.get_or_add_rPr().set("spc", str(v))
    return sh
def label(s, x, y, w, t, color=BLUE, size=10): return spaced(box(s, x, y, w, 14, caps(t), size, color, True, font=MONO, mid=True), 100)
def th(t, w, size): return nlines(t, w, size) * size * 1.36
KW = (r"(Procedure|End_Procedure|Local Var|Call|Case|End_Case|IN/OUT|\bIN\b|\bof\b|\b(?:cobegin|coend|begin|end|var|while|SELECT|DISTINCT|FROM|WHERE|GROUP BY|HAVING|ORDER BY|AND|OR|NOT|AS|IS|NULL|ALL|JOIN|ON|"
      r"EXCEPT|UNION|INTERSECT|COUNT|SUM|AVG|MAX|MIN|CREATE|TABLE|VIEW|DELETE|INSERT INTO|VALUES|UPDATE|SET|PRIMARY KEY|FOREIGN KEY|REFERENCES|INTEGER|CHAR)\b)")

# Τα κομμάτια μιας διαφάνειας. Το καθένα: ύψος για δεδομένο πλάτος + σχεδίαση.
class Card:
    def __init__(self, title, body, tone="blue"): self.t, self.b, self.bg = title, body, BLUE_BG if tone == "blue" else GOLD_BG
    def h(self, w): return 42 + th(self.b, w - 28, 14) + 12
    def draw(self, s, x, y, w, h):
        rect(s, x, y, w, h, self.bg, None, MSO_SHAPE.ROUNDED_RECTANGLE, rad=min(.05, 5 / h))
        box(s, x + 14, y + 10, w - 28, 24, self.t, 16, INK, True); box(s, x + 14, y + 40, w - 28, h - 48, self.b, 14, TEXT)
class Prompt:
    def __init__(self, t, tag="ΕΚΦΩΝΗΣΗ"): self.t, self.tag = t, tag
    def h(self, w): return 28 + th(self.t, w - 28, 15) + 10
    def draw(self, s, x, y, w, h):
        rect(s, x, y, w, h, BLUE_BG); rect(s, x, y, 3.5, h, BLUE); label(s, x + 14, y + 9, w - 28, self.tag); box(s, x + 14, y + 27, w - 28, h - 34, self.t, 15, INK)
class Label:
    def __init__(self, t, gold=False): self.t, self.c = t, GOLD if gold else BLUE
    def h(self, w): return 12
    def draw(self, s, x, y, w, h): label(s, x, y, w, self.t, self.c)
class Text:
    def __init__(self, t, size=15): self.t, self.z = t, size
    def h(self, w): return th(self.t, w, self.z)
    def draw(self, s, x, y, w, h): box(s, x, y, w, h, self.t, self.z, INK)
class Dia:
    """διάγραμμα του σάιτ σε πλαίσιο"""
    def __init__(self, name, height, alt="", gold=False, kmax=1.35): self.n, self.H, self.a, self.g, self.k = name, height, alt, gold, kmax
    def h(self, w): return self.H
    def draw(self, s, x, y, w, h):
        rect(s, x, y, w, h, "FFFFFF", RULE, lw=.75); rect(s, x, y, 3, h, GOLD if self.g else BLUE); diagram(s, self.n, x + 14, y + 8, w - 24, h - 16, self.k, self.a)
class Code:
    def __init__(self, src, gold=False, size=13): self.l, self.g, self.z = src.strip("\n").split("\n"), gold, size
    def h(self, w): return len(self.l) * self.z * 1.3 + 20
    def draw(self, s, x, y, w, h):
        if max(width(q, self.z, mono=True) for q in self.l) > w - 22: ERR.append(f"φαρδύς κώδικας {self.l[0]}")
        rect(s, x, y, w, h, PAPER, RULE, lw=.75); rect(s, x, y, 3, h, GOLD if self.g else BLUE)
        tf = box(s, x + 14, y + 10, w - 20, h - 18).text_frame; tf.word_wrap = False
        for i, q in enumerate(self.l):
            p = tf.paragraphs[0] if i == 0 else tf.add_paragraph(); p.line_spacing = Pt(self.z * 1.3); body, sep, com = q.partition("#")
            for j, part in enumerate(re.split(KW, body)):
                if part: run(p, part, self.z, BLUE if j % 2 else INK, False, MONO)
            if sep: run(p, sep + com, self.z, MUTED, False, MONO)
class Table:
    def __init__(self, rows, colw, mono=(), rh=27): self.r, self.c, self.m, self.rh = rows, colw, mono, rh
    def h(self, w): return self.rh * len(self.r)
    def draw(self, s, x, y, w, h):
        u = w / sum(self.c); t = s.shapes.add_table(len(self.r), len(self.c), Pt(x), Pt(y), Pt(w), Pt(h)).table
        pr = t._tbl.tblPr; pr.set("bandRow", "0"); pr.find(qn("a:tableStyleId")).text = "{2D5ABB26-0587-4C30-8999-92F81FD0307C}"
        for j, cw in enumerate(self.c): t.columns[j].width = Pt(cw * u)
        for i, r in enumerate(self.r):
            t.rows[i].height = Pt(self.rh)
            for j, v in enumerate(r):
                c = t.cell(i, j); c.vertical_anchor = MSO_ANCHOR.MIDDLE; c.margin_top = c.margin_bottom = Pt(1); c.margin_left = c.margin_right = Pt(6); p = c.text_frame.paragraphs[0]
                if i == 0: run(p, caps(v), 10, MUTED, True, MONO)
                elif j in self.m: run(p, v, 13, INK, False, MONO)
                else: rich(p, v, 14, INK)
                if nlines(v, self.c[j] * u - 13, 14 if i else 10) > 1: ERR.append(f"δίπλωσε κελί «{v}»")
                c._tc.get_or_add_tcPr().insert(0, parse_xml(f'<a:lnB xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" w="9525"><a:solidFill><a:srgbClr val="{RULE}"/></a:solidFill></a:lnB>'))
class Rows:
    """αριθμημένες γραμμές με κουτάκι: [(ετικέτα, κείμενο)]"""
    def __init__(self, items, bw=34, size=16, step=31): self.i, self.bw, self.z, self.st = items, bw, size, step
    def hs(self, w): return [self.st + (nlines(t, w - self.bw - 14, self.z) - 1) * self.z * 1.36 for _, t in self.i]
    def h(self, w): return sum(self.hs(w))
    def draw(self, s, x, y, w, h):
        for (a, t), k in zip(self.i, self.hs(w)):
            rect(s, x, y + 2, self.bw, 20, PAPER, RULE, lw=.75); box(s, x, y + 2, self.bw, 20, a, 11, BLUE, align=PP_ALIGN.CENTER, mid=True, font=MONO)
            box(s, x + self.bw + 12, y, w - self.bw - 12, k, t, self.z, INK); y += k

class Alg:
    """εκφράσεις σχεσιακής άλγεβρας, με δείκτες _{...}"""
    def __init__(self, lines, gold=False, size=17): self.l, self.g, self.z = lines.split("\n"), gold, size
    def h(self, w): return len(self.l) * self.z * 1.55 + 20
    def draw(self, s, x, y, w, h):
        for q in self.l:
            if nlines(q, w - 28, self.z) > 1: ERR.append(f"φαρδιά έκφραση {q}")
        rect(s, x, y, w, h, PAPER, RULE, lw=.75); rect(s, x, y, 3, h, GOLD if self.g else BLUE)
        for i, q in enumerate(self.l): box(s, x + 16, y + 10 + i * self.z * 1.55, w - 24, self.z * 1.5, q, self.z, INK, mid=True)
class Net:
    """Διάγραμμα από κόμβους και γραμμές, σε συντεταγμένες vw×vh.
    n: {όνομα: (είδος, x, y[, πλάτος, ύψος[, κείμενο]])}  είδος: ent, weak, rel, idr (προσδιορίζουσα), att, key, pkey (διακρίνουσα), mul, isa, c (κύκλος), st (κατάσταση)
    e: [(από, προς[, ετικέτα[, σημαίες]])]  σημαίες: "=" ολική συμμετοχή, ">" βέλος, "~" ετικέτα από την κάτω/δεξιά πλευρά"""
    S = dict(ent=(120, 40), weak=(120, 40), rel=(130, 58), idr=(130, 58), att=(96, 32), key=(96, 32), pkey=(96, 32), mul=(100, 36), isa=(64, 44), c=(44, 44), st=(120, 44))
    def __init__(self, height, vw, vh, n, e, alt="", gold=False, kmax=1.25): self.H, self.vw, self.vh, self.n, self.e, self.a, self.g, self.k = height, vw, vh, n, e, alt, gold, kmax
    def h(self, w): return self.H
    def draw(self, s, x, y, w, h):
        rect(s, x, y, w, h, "FFFFFF", RULE, lw=.75); rect(s, x, y, 3, h, GOLD if self.g else BLUE)
        k = min((w - 20) / self.vw, (h - 14) / self.vh, self.k); ox, oy = x + 3 + (w - self.vw * k) / 2, y + (h - self.vh * k) / 2
        if 13 * k < 9.5: ERR.append(f"μικρά γράμματα στο «{self.a}» {13 * k:.1f}")
        g0 = s.shapes.add_group_shape(); g0.name = "Διάγραμμα"; g0._element.nvGrpSpPr.cNvPr.set("descr", self.a or "Διάγραμμα")
        class T: shapes = g0.shapes
        G = {}
        for nm, v in self.n.items():
            d = self.S[v[0]]; bw, bh = (v[3], v[4]) if len(v) > 4 else (v[3] if len(v) > 3 else d[0], d[1]); G[nm] = (v[0], v[1], v[2], bw, bh, v[5] if len(v) > 5 else nm)
        def edge(a, tx, ty):
            kd, cx, cy, bw, bh, _ = G[a]; dx, dy = tx - cx, ty - cy; rx, ry = bw / 2, bh / 2
            if kd in ("rel", "idr"): q = 1 / (abs(dx) / rx + abs(dy) / ry)
            elif kd in ("att", "key", "pkey", "mul", "c"): q = 1 / ((dx / rx) ** 2 + (dy / ry) ** 2) ** .5
            else: q = min(rx / abs(dx) if dx else 9e9, ry / abs(dy) if dy else 9e9)
            return cx + dx * q, cy + dy * q
        labels = []
        for e in self.e:
            a, b, t, fl = (list(e) + ["", ""])[:4]; A, B = G[a], G[b]; c = 0
            if "(" in fl: c = float(re.search(r"\((-?\d+)\)", fl)[1])       # παράλληλη μετατόπιση όταν υπάρχουν δύο γραμμές
            L = ((B[1] - A[1]) ** 2 + (B[2] - A[2]) ** 2) ** .5; nx, ny = -(B[2] - A[2]) / L, (B[1] - A[1]) / L
            p, q = edge(a, B[1] + nx * c, B[2] + ny * c), edge(b, A[1] + nx * c, A[2] + ny * c)
            for o in ((-2.2, 2.2) if "=" in fl else (0,)):
                cn = T.shapes.add_connector(1, Pt(ox + (p[0] + nx * o) * k), Pt(oy + (p[1] + ny * o) * k), Pt(ox + (q[0] + nx * o) * k), Pt(oy + (q[1] + ny * o) * k))
                cn.line.color.rgb = rgb(INK); cn.line.width = Pt(1.25); st = cn._element.find(qn("p:style")); cn._element.remove(st)
                if ">" in fl: cn.line._get_or_add_ln().append(parse_xml('<a:tailEnd xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" type="triangle" w="med" len="med"/>'))
            if t:
                sd = 1 if "~" in fl else -1; vx, vy = (nx, ny) if ny * sd > 0 or (abs(ny) < .01 and nx * sd > 0) else (-nx, -ny)
                tw = width(t, 13, True); off = 11 + abs(vx) * tw / 2
                labels.append(((p[0] + q[0]) / 2 + vx * off, (p[1] + q[1]) / 2 + vy * off, t))
        for nm, (kd, cx, cy, bw, bh, tx) in G.items():
            O, D, RC = MSO_SHAPE.OVAL, MSO_SHAPE.DIAMOND, MSO_SHAPE.RECTANGLE
            shp = {"ent": RC, "weak": RC, "rel": D, "idr": D, "isa": MSO_SHAPE.ISOSCELES_TRIANGLE, "st": MSO_SHAPE.ROUNDED_RECTANGLE}.get(kd, O)
            fill = {"ent": NODE, "weak": NODE, "rel": "FFE8A3", "idr": "FFE8A3", "isa": "FFE8A3", "c": NODE, "st": "E3EBFF"}.get(kd, "FFFFFF")
            put = lambda m, f: rect(T, ox + (cx - bw / 2 + m) * k, oy + (cy - bh / 2 + m * (bh / bw if shp == D else 1)) * k, (bw - 2 * m) * k, (bh - 2 * m * (bh / bw if shp == D else 1)) * k, f, INK, shp, 1.25)
            put(0, fill)
            if kd in ("weak", "mul"): put(3.5, fill)
            if kd == "idr": put(9, fill)
            size = round(13 * k * 2) / 2; lines = tx.split("\n")
            if max(width(q, 13, kd in ("ent", "weak", "rel", "idr")) for q in lines) > bw - (2 if kd not in ("rel", "idr") else 18): ERR.append(f"στενός κόμβος «{tx}» στο «{self.a}»")
            b = box(T, ox + (cx - bw / 2) * k, oy + (cy - bh / 2 + (9 if kd == "isa" else 0)) * k, bw * k, (bh - (9 if kd == "isa" else 0)) * k, tx, size, INK, kd in ("ent", "weak", "rel", "idr", "c"), PP_ALIGN.CENTER, True, False)
            if kd in ("key", "pkey"):
                for pp in b.text_frame.paragraphs:
                    for r in pp.runs: r._r.get_or_add_rPr().set("u", "sng" if kd == "key" else "dash")
        for lx, ly, t in labels:
            size = round(13 * k * 2) / 2; tw = width(t, size, True) + 4; box(T, ox + lx * k - tw / 2, oy + ly * k - size * .7, tw, size * 1.4, t, size, GOLD, True, PP_ALIGN.CENTER, True, False)
class Gantt:
    """segs: [(όνομα, από, ως)]"""
    COL = {"Α": NODE, "Β": YELLOW, "Γ": "9BE3C4", "Δ": "FFB8D0", "Ε": "D9C8FF", "Χ": "FFD5D2"}
    def __init__(self, segs, bar=30, gold=False): self.s, self.b, self.g = segs, bar, gold
    def h(self, w): return self.b + 36
    def draw(self, s, x, y, w, h):
        rect(s, x, y, w, h, "FFFFFF", RULE, lw=.75); rect(s, x, y, 3, h, GOLD if self.g else BLUE)
        T0, T1 = self.s[0][1], self.s[-1][2]; u = (w - 44) / (T1 - T0); X = lambda t: x + 24 + (t - T0) * u
        for n, a, b in self.s:
            rect(s, X(a), y + 9, (b - a) * u, self.b, self.COL.get(n, "FFFFFF"), INK, lw=1); box(s, X(a), y + 9, (b - a) * u, self.b, n, 14, INK, True, PP_ALIGN.CENTER, True, False)
        for t in sorted({q for _, a, b in self.s for q in (a, b)}): box(s, X(t) - 14, y + 11 + self.b, 28, 16, str(t), 11, TEXT, align=PP_ALIGN.CENTER, font=MONO, mid=True)
class Bits:
    """μια διεύθυνση κομμένη σε πεδία: [(τίτλος, bits, από κάτω, χρυσό;)]"""
    def __init__(self, f, w=None): self.f, self.w = f, w
    def h(self, w): return 74
    def draw(self, s, x, y, w, h):
        n = sum(len(f[1]) + 3 for f in self.f); u = min(w / n, 22)
        for t, b, d, g in self.f:
            q = (len(b) + 3) * u; label(s, x, y, q, t, GOLD if g else BLUE)
            rect(s, x, y + 17, q - 4, 32, GOLD_BG if g else BLUE_BG, None); box(s, x, y + 17, q - 4, 32, b, 16, INK, True, PP_ALIGN.CENTER, True, False, MONO)
            if width(b, 16, mono=True) > q - 6: ERR.append(f"στενά bits {b}")
            box(s, x, y + 53, q - 4, 18, d, 13, TEXT, align=PP_ALIGN.CENTER, mid=True, wrap=False); x += q

ERR = []     # προβλήματα χώρου· τυπώνονται όλα στο τέλος

class Deck:
    def __init__(self, num, slug, title, sub, src, ex, big=44, tag=None, meta=None, area="Τεχν. Λογισμικού", hw=None, base="Βασισμένο στις διαφάνειες των ΟΣΣ του ΕΑΠ"):
        self.info, self.hw, self.base = meta, hw, base
        self.num, self.slug, self.title, self.src, self.ex = num, slug, title, src, ex
        self.p = p = Presentation(); p.slide_width, p.slide_height = Pt(960), Pt(540)
        c = p.core_properties; c.title = f"ΠΛΗ11 · {num}. {title}" if num else f"ΠΛΗ11 · {title}"; c.author = TEACHER or "ΠΛΗ11"; c.language = "el-GR"
        first, self.lay = p.slide_layouts[0], p.slide_layouts[5]
        for lay in (first, self.lay):
            for ph in list(lay.placeholders):
                if ph.placeholder_format.idx in (10, 11, 12): ph._element.getparent().remove(ph._element)
            lay.background.fill.solid(); lay.background.fill.fore_color.rgb = rgb(PAPER)
        def put(ph, *g): ph.left, ph.top, ph.width, ph.height = map(Pt, g)
        put(first.placeholders[0], L - 3, 184, 864, 79); put(first.placeholders[1], L, 272, 860, 32); put(self.lay.placeholders[0], L - 3, 50, 763, 46)
        s = p.slides.add_slide(first); n0 = len(s.shapes)
        # σταθερό πλαίσιο: μπάρα, σήμα, όνομα → μπαίνουν στις διατάξεις
        rect(s, 0, 0, 9, 540, BLUE); rect(s, 780, 21, 26, 26, BLUE, None, MSO_SHAPE.ROUNDED_RECTANGLE, rad=.15); box(s, 780, 21, 26, 26, "11", 13, "FFFFFF", True, PP_ALIGN.CENTER, True)
        box(s, 812, 19, 130, 30, "ΠΛΗ11\n" + area, 10, INK, True, mid=True)
        if TEACHER: box(s, 657, 505, 248, 18, TEACHER, 10, MUTED, align=PP_ALIGN.RIGHT, font=MONO)
        for sh in list(s.shapes)[n0:]:
            for lay in (first, self.lay): lay.shapes._spTree.append(copy.deepcopy(sh._element))
            sh._element.getparent().remove(sh._element)
        while nlines(title, 860, big, True) > 1: big -= 1
        self._ph(s.shapes.title, title, big, INK, MSO_ANCHOR.MIDDLE, True); self._ph(s.placeholders[1], sub, 18, TEXT, MSO_ANCHOR.MIDDLE, False)
        label(s, L, 162, 700, tag or f"Ενότητα {num} από {TOTAL} · {src.split(' ·')[0]}", BLUE, 12).text_frame.paragraphs[0].runs[0].font.bold = False
        self.meta = s; self.n = 1; s.notes_slide.notes_text_frame.text = "Πηγή: " + src
    def _ph(self, ph, t, size, color, anchor, bold):
        tf = ph.text_frame; tf.word_wrap = True; tf.vertical_anchor = anchor; tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        p = tf.paragraphs[0]; p.alignment = PP_ALIGN.LEFT; run(p, t, size, color, bold)
    def page(self, kicker, title, rows, foot=None, src=None, note="", gap=13):
        """rows: κάθε γραμμή = λίστα από στήλες, κάθε στήλη = λίστα από κομμάτια. Πρώτο στοιχείο tuple = αναλογία πλατών."""
        s = self.p.slides.add_slide(self.lay); self.n += 1
        if width(title, 30, True) > 720: ERR.append(f"μακρύς τίτλος {self.num}.{self.n}")
        self._ph(s.shapes.title, title, 30, INK, MSO_ANCHOR.MIDDLE, True)
        k = spaced(box(s, L, 30, 690, 16, f"{self.n:02d}  ", 10, BLUE, font=MONO, mid=True), 140); run(k.text_frame.paragraphs[0], caps(kicker), 10, MUTED, False, MONO); spaced(k, 140)
        y = TOP
        for row in rows:
            ratio = row[0] if isinstance(row[0], tuple) else (1,) * len(row); cols = [c for c in row if not isinstance(c, tuple)]; cols = [c if isinstance(c, list) else [c] for c in cols]
            u = (W - 21 * (len(cols) - 1)) / sum(ratio); ws = [r * u for r in ratio]
            tall = [sum(b.h(w) for b in c) + gap * (len(c) - 1) for c, w in zip(cols, ws)]; H = max(tall); x = L
            for c, w, t in zip(cols, ws, tall):
                yy = y
                for i, b in enumerate(c):
                    h = b.h(w)
                    if i == len(c) - 1 and isinstance(b, (Card, Code)) and len(cols) > 1 and H - t < 60: h += H - t       # ίσιο κάτω μέρος
                    b.draw(s, x, yy, w, h); yy += h + gap
                x += w + 21
            y += H + gap
        y -= gap
        if y > FOOT - 4: ERR.append(f"ξεχειλίζει {self.num}.{self.n} «{title}» {y:.0f} (όριο {FOOT - 4})")
        if foot:
            from pptx.enum.dml import MSO_LINE
            ln = s.shapes.add_connector(1, Pt(L), Pt(FOOT), Pt(921), Pt(FOOT)); ln.line.color.rgb = rgb(RULE); ln.line.width = Pt(.75); ln.line.dash_style = MSO_LINE.DASH; st = ln._element.find(qn("p:style")); ln._element.remove(st)
            f = spaced(box(s, L, 481, W, 22, caps(foot[0]) + "   ", 10, GOLD, True, mid=True, font=MONO), 100); rich(f.text_frame.paragraphs[0], foot[1], 12.5, MUTED)
            if width(foot[0], 10, mono=True) * 1.2 + width(foot[1].replace("**", ""), 12.5) > 820: ERR.append(f"μακρύ υποσέλιδο {self.num}.{self.n}")
        s.notes_slide.notes_text_frame.text = (note + "\n\n" if note else "") + "Πηγή: " + (src or self.src)
        return s
    def goals(self, items, card, foot):
        self.page("Στόχοι", "Τι θα ξέρεις στο τέλος", [[Rows([(str(i + 1), t) for i, t in enumerate(items)])], [Card(*card)]], foot)
    before_recap = {}       # {ενότητα: συνάρτηση(deck)}· το γεμίζει το exam_pages.py
    def recap(self, cards, text, nxt):
        if self.num in self.before_recap: self.before_recap[self.num](self)
        self.page("Σύνοψη", "Τι κρατάμε", [[Card(*c) for c in cards], [Text(text, 17)], [Card(*nxt)]], ("Για το σπίτι", self.hw or f"Οι **{self.ex} ασκήσεις** της ενότητας {self.num} στο Εργαστήριο του σάιτ. Ελέγχονται αμέσως."), gap=24)
    def save(self):
        box(self.meta, L, 328, 830, 20, f"{self.info or f'Θεωρία + {self.ex} ασκήσεις στο σάιτ'}          {self.n} διαφάνειες", 13, TEXT)
        box(self.meta, L, 356, 830, 20, "Αρχές Τεχνολογίας Λογισμικού · " + self.base, 13, MUTED)
        f = os.path.join(OUT, f"plh11-{self.num:02d}-{self.slug}.pptx"); self.p.save(f); print("OK", os.path.basename(f), self.n, "διαφάνειες")
