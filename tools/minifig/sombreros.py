"""Sombreros de Don ALVur por escenario: aplana piezas de LDraw.org (CC BY 4.0) a tools/minifig/sombreros.js.
Uso: py -3 tools/minifig/sombreros.py <carpeta LDraw>
Int16 = LDU x 64 y normales Int8 (suaves hasta 40 grados), ya sin índice; `g`: [inicio, cuántos, color LDraw]. Color 16: el que ponga la escena."""
import base64, json, math, sys
from array import array
from pathlib import Path

LD = Path(sys.argv[1])
PIEZAS = {"pirata": "2528p30", "paja": "30167", "explorador": "30172", "referi": "86035", "gorro": "41334", "espacio": "3842a", "capucha": "30381", "fedora": "61506"}
cache = {}

def leer(n):
    n = n.replace("\\", "/").lower()
    if n not in cache:
        for d in ("parts", "p", "UnOfficial/parts", "UnOfficial/p"):
            f = LD / d / n
            if f.exists(): cache[n] = f.read_text("latin1").splitlines(); break
        else: raise SystemExit(f"falta {n}")
    return cache[n]

def por(m, p): return tuple(m[i * 4] * p[0] + m[i * 4 + 1] * p[1] + m[i * 4 + 2] * p[2] + m[i * 4 + 3] for i in range(3))
def mult(a, b): return tuple(sum(a[i * 4 + k] * b[k * 4 + j] for k in range(3)) + (a[i * 4 + 3] if j == 3 else 0) for i in range(3) for j in range(4))
def det(m): return m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8])

def aplanar(n, m, color, voltea, caras):
    ccw, sig = True, False
    for l in leer(n):
        t = l.split()
        if not t: continue
        if t[0] == "0":
            if "BFC" in t:
                if "CW" in t: ccw = False
                if "CCW" in t: ccw = True
                if "INVERTNEXT" in t: sig = True
            continue
        if t[0] == "1":
            v = [float(x) for x in t[2:14]]; h = (v[3], v[4], v[5], v[0], v[6], v[7], v[8], v[1], v[9], v[10], v[11], v[2])
            aplanar(" ".join(t[14:]), mult(m, h), color if t[1] == "16" else t[1], voltea ^ sig ^ (det(h) < 0), caras); sig = False
        elif t[0] in "34":
            k = int(t[0]); v = [float(x) for x in t[2:2 + k * 3]]; P = [por(m, v[i * 3:i * 3 + 3]) for i in range(k)]
            if ccw == voltea: P.reverse()
            for a, b, c in ((0, 1, 2), (0, 2, 3))[:k - 2]: caras.append((color if t[1] == "16" else t[1], P[a], P[b], P[c]))

def normal(a, b, c):
    u, v = [b[i] - a[i] for i in range(3)], [c[i] - a[i] for i in range(3)]
    return (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])

sal = {}
for id_, pieza in PIEZAS.items():
    caras = []; aplanar(pieza + ".dat", (1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0), "16", False, caras)
    caras.sort(key=lambda c: c[0]); en = {}; N = []
    for i, (_, *P) in enumerate(caras):
        n = normal(*P); l = math.sqrt(sum(x * x for x in n)); N.append((n, [x / l for x in n] if l else [0, 0, 0]))
        for p in P: en.setdefault(tuple(round(x * 20) for x in p), []).append(i)
    pos, nor, g = array("h"), array("b"), []
    for i, (color, *P) in enumerate(caras):
        if not any(N[i][1]): continue
        if not g or g[-1][2] != color: g.append([len(pos) // 3, 0, color])
        g[-1][1] += 3
        for p in P:
            s = [0, 0, 0]
            for j in en[tuple(round(x * 20) for x in p)]:
                if sum(a * b for a, b in zip(N[i][1], N[j][1])) > 0.766: s = [a + b for a, b in zip(s, N[j][0])]
            l = math.sqrt(sum(x * x for x in s)) or 1
            pos.extend(round(x * 64) for x in p); nor.extend(round(x / l * 127) for x in s)
    xs = [pos[k::3] for k in range(3)]
    print(id_, pieza, len(pos) // 9, "triángulos", [(min(a) / 64, max(a) / 64) for a in xs], g)
    b = lambda a: base64.b64encode(a.tobytes()).decode()
    sal[id_] = {"p": b(pos), "n": b(nor), "g": g}
txt = "// Sombreros de Don ALVur según el lugar. Piezas de LDraw.org (CC BY 4.0, https://www.ldraw.org/legal-info).\n// Generado por tools/minifig/sombreros.py; no editar a mano.\nwindow.SOMBREROS_ALV=" + json.dumps(sal, separators=(",", ":")) + ";\n"
(Path(__file__).parent / "sombreros.js").write_text(txt, "utf8", newline="\n"); print(len(txt) // 1024, "KB")
