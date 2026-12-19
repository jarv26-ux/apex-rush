"""Calcomanías conformes a la carrocería con UV dentro de un atlas común de 1024x1024.

Convención de coordenadas de arte por celda: `s` crece de izquierda a derecha tal
como se ve la calcomanía desde fuera y `t` crece de arriba abajo. El UV que se
guarda en Blender es `(u, 1 - v)` porque el exportador glTF invierte V: así el UV
final del GLB coincide con los píxeles del lienzo (`src/graphics/AtlasLibrea.ts`).

Las celdas deben permanecer sincronizadas con `CELDAS_LIBREA` en TypeScript.
"""

import math

import bpy
from mathutils import Vector

from lib_modelos import material

ATLAS = 1024.0
# (x0, y0, x1, y1) en píxeles del lienzo, origen arriba-izquierda.
CELDAS = {
    "num": (0, 0, 512, 360),
    "num2": (512, 0, 1024, 360),
    "lat1": (0, 360, 512, 552),
    "lat2": (512, 360, 1024, 552),
    "capo": (0, 568, 512, 760),
    "tras": (512, 568, 1024, 760),
    "extra": (0, 768, 1024, 1024),
}


def material_calco():
    """Material de las calcomanías; el juego lo sustituye por el atlas por instancia."""
    return material("Calco", (0.92, 0.94, 0.97), 0.0, 0.55)


def uv_blender(celda, s, t):
    """UV de Blender para el punto (s, t) de la celda; el GLB quedará en píxeles del lienzo."""
    x0, y0, x1, y1 = CELDAS[celda]
    s = max(0.0, min(1.0, s))
    t = max(0.0, min(1.0, t))
    ug = (x0 + s * (x1 - x0)) / ATLAS
    vg = (y0 + t * (y1 - y0)) / ATLAS
    return (ug, 1.0 - vg)


def _hint(hint, p):
    if callable(hint):
        return Vector(hint(p)).normalized()
    return Vector(hint).normalized()


def _normal_en(fn, a, b, hint_p, e=1e-3):
    """Normal exterior aproximada de la superficie paramétrica fn(a, b) en (a, b)."""
    a0, a1 = max(0.0, a - e), min(1.0, a + e)
    b0, b1 = max(0.0, b - e), min(1.0, b + e)
    da = Vector(fn(a1, b)) - Vector(fn(a0, b))
    db = Vector(fn(a, b1)) - Vector(fn(a, b0))
    n = da.cross(db)
    if n.length < 1e-9:
        n = Vector(hint_p)
    n.normalize()
    if n.dot(_hint(hint_p, fn(a, b))) < 0:
        n = -n
    return n


def superficie_calco(nombre, fn, cols, rows, celda, mat, hint, st=None, offset=0.009):
    """Malla que sigue la superficie `fn(a, b)` con UV de una celda del atlas.

    - `fn(a, b)` devuelve el punto base de la carrocería para a, b en [0, 1].
    - `st(a, b)` devuelve (s, t) dentro de la celda; por defecto (a, b).
    - `hint` es el vector exterior aproximado (tupla o función del punto).
    - `offset` separa la calcomanía de la carrocería a lo largo de la normal.
    """
    if st is None:
        def st(a, b):
            return (a, b)

    # 1) Puntos base y normales exteriores (diferencias finitas sobre la rejilla).
    base = []
    for i in range(cols):
        a = i / (cols - 1)
        for j in range(rows):
            b = j / (rows - 1)
            base.append(Vector(fn(a, b)))
    normales = []
    for i in range(cols):
        a = i / (cols - 1)
        for j in range(rows):
            b = j / (rows - 1)
            normales.append(_normal_en(fn, a, b, hint))

    verts = [tuple(base[i * rows + j] + normales[i * rows + j] * offset)
             for i in range(cols) for j in range(rows)]
    uvs = []
    for i in range(cols):
        a = i / (cols - 1)
        for j in range(rows):
            b = j / (rows - 1)
            s, t = st(a, b)
            uvs.append(uv_blender(celda, s, t))

    # 2) Sentido de las caras: normal geométrica (Ta x Tb) hacia el exterior.
    def v(i, j):
        return i * rows + j

    p00, p10, p01 = base[v(0, 0)], base[v(1, 0)], base[v(0, 1)]
    normal_geo = (p10 - p00).cross(p01 - p00)
    ccw = normal_geo.dot(_hint(hint, fn(0.5, 0.5))) >= 0
    caras = []
    for i in range(cols - 1):
        for j in range(rows - 1):
            a, b, c, d = v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)
            caras.append((a, b, c, d) if ccw else (a, d, c, b))

    # 3) Malla con UV por bucle, sin recalcular normales (superficie abierta).
    malla = bpy.data.meshes.new(nombre)
    malla.from_pydata(verts, [], caras)
    malla.update()
    capa = malla.uv_layers.new(name="UVMap")
    for poli in malla.polygons:
        poli.use_smooth = True
        for li in poli.loop_indices:
            capa.data[li].uv = uvs[malla.loops[li].vertex_index]
    malla.materials.append(mat)
    obj = bpy.data.objects.new(nombre, malla)
    bpy.context.collection.objects.link(obj)
    return obj


def fusionar_calcos(objetos, nombre="Calcos"):
    """Une todas las calcomanías en una sola malla (un draw call por vehículo)."""
    from lib_modelos import unir
    objetos = [o for o in objetos if o is not None]
    if not objetos:
        return None
    fusion = unir(objetos, nombre)
    return fusion


# --------------------------------------------------------------------------- #
# Calcos sobre lofts de superelipses (F1, NASCAR, MotoGP)
# --------------------------------------------------------------------------- #

def _estacion_auto(estaciones, y):
    """Interpola (xc, w, zc, hh, e) de estaciones de 5 o 6 campos."""
    est = sorted(estaciones, key=lambda s: -s[0])
    fila = interp_tramos(est, y)
    if len(fila) == 5:
        _, w, zc, hh, e = fila
        return 0.0, w, zc, hh, e
    _, xc, w, zc, hh, e = fila
    return xc, w, zc, hh, e


def _punto_lateral(estaciones, lado, y, z):
    xc, w, zc, hh, e = _estacion_auto(estaciones, y)
    ang = angulo_lateral(w, zc, hh, e, z, lado)
    x = xc + w * math.copysign(abs(math.cos(ang)) ** e, math.cos(ang))
    return (x, y, z)


def _punto_superior(estaciones, x, y):
    xc, w, zc, hh, e = _estacion_auto(estaciones, y)
    ang = angulo_superior(w, zc, hh, e, abs(x - xc))
    z = zc + hh * math.sin(ang) ** e
    return (x, y, z)


def calco_lateral(nombre, estaciones, mats, celda, lado, y_del, y_tras,
                  z_bajo, z_alto, cols=14, rows=8, offset=0.01):
    """Calco en la pared lateral; el arte se lee de izquierda a derecha desde fuera."""
    def fn(a, b):
        y = (y_tras + a * (y_del - y_tras)) if lado > 0 else (y_del - a * (y_del - y_tras))
        z = z_alto - b * (z_alto - z_bajo)
        return _punto_lateral(estaciones, lado, y, z)
    return superficie_calco(nombre, fn, cols, rows, celda, mats["calco"],
                            hint=(lado, 0.0, 0.0), offset=offset)


def calco_techo(nombre, estaciones, mats, celda, y_del, y_tras, x_izq, x_der,
                cols=10, rows=7, offset=0.01):
    """Calco superior que se lee desde atrás (número de techo o cubierta)."""
    def fn(a, b):
        x = x_izq + a * (x_der - x_izq)
        y = y_del - b * (y_del - y_tras)
        return _punto_superior(estaciones, x, y)
    return superficie_calco(nombre, fn, cols, rows, celda, mats["calco"],
                            hint=(0.0, 0.0, 1.0), offset=offset)


def calco_capo(nombre, estaciones, mats, celda, y_del, y_tras, x_izq, x_der,
               cols=10, rows=7, offset=0.01):
    """Calco superior que se lee de frente; la parte alta del arte va al parabrisas."""
    def fn(a, b):
        x = x_der - a * (x_der - x_izq)
        y = y_tras + b * (y_del - y_tras)
        return _punto_superior(estaciones, x, y)
    return superficie_calco(nombre, fn, cols, rows, celda, mats["calco"],
                            hint=(0.0, 0.0, 1.0), offset=offset)


def calco_plano_lateral(nombre, mats, celda, lado, y_del, y_tras, z_bajo, z_alto,
                        x, cols=10, rows=4, offset=0.0):
    """Calco plano sobre una pared lateral de caja (faldón, endplate...)."""
    def fn(a, b):
        y = (y_tras + a * (y_del - y_tras)) if lado > 0 else (y_del - a * (y_del - y_tras))
        z = z_alto - b * (z_alto - z_bajo)
        return (lado * x, y, z)
    return superficie_calco(nombre, fn, cols, rows, celda, mats["calco"],
                            hint=(lado, 0.0, 0.0), offset=offset)


# --------------------------------------------------------------------------- #
# Ayudas geométricas compartidas por los generadores
# --------------------------------------------------------------------------- #

def interp_tramos(tramos, y):
    """Interpola linealmente una estación (y, ...) entre las dos más cercanas."""
    if y >= tramos[0][0]:
        return tramos[0]
    for i in range(len(tramos) - 1):
        a, b = tramos[i], tramos[i + 1]
        if a[0] >= y >= b[0]:
            u = (a[0] - y) / (a[0] - b[0])
            return tuple(a[k] + (b[k] - a[k]) * u for k in range(len(a)))
    return tramos[-1]


def superelipse_x(w, e, a):
    return w * math.copysign(abs(math.cos(a)) ** e, math.cos(a))


def superelipse_z(zc, hh, e, a):
    return zc + hh * math.copysign(abs(math.sin(a)) ** e, math.sin(a))


def angulo_lateral(w, zc, hh, e, z, lado=1):
    """Ángulo de superelipse en la pared lateral (lado 1 = +X, -1 = -X) para una z."""
    r = max(-0.999, min(0.999, (z - zc) / hh))
    a = math.asin(math.copysign(abs(r) ** (1.0 / e), r))
    return a if lado > 0 else math.pi - a


def angulo_superior(w, zc, hh, e, x):
    """Ángulo de superelipse en la zona superior para una x dada (|x| <= w)."""
    r = max(-0.999, min(0.999, x / w))
    c = math.copysign(abs(r) ** (1.0 / e), r)
    c = max(-1.0, min(1.0, c))
    s = math.sqrt(max(0.0, 1.0 - c * c))
    return math.atan2(s, c)
