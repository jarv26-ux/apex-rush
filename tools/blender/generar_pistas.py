"""Genera los GLB de Fórmula 1 y NASCAR con carrocerías suaves (loft de secciones).

Uso:
    blender -b --python tools/blender/generar_pistas.py -- [f1|nascar] [--preview]

Convención Blender: +Y es el morro, +Z arriba, +X derecha. Las ruedas NO se exportan:
el juego las crea en Babylon con la misma especificación de ejes que estos modelos.
"""

import math
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector  # noqa: E402

from generar_autos import aleron_airfoil  # noqa: E402
from lib_calcos import (  # noqa: E402
    calco_capo,
    calco_lateral,
    calco_plano_lateral,
    calco_techo,
    fusionar_calcos,
)
from lib_modelos import (  # noqa: E402
    boolean_diferencia,
    caja,
    capsula,
    cilindro,
    esfera,
    exportar,
    limpiar,
    loft,
    materiales_auto,
    preparar_render,
    render_preview,
    suavizar,
    toro,
    unir,
)


# --------------------------------------------------------------------------- #
# Utilidades
# --------------------------------------------------------------------------- #

def super_elipse(w, zc, hh, e=0.7, n=16):
    puntos = []
    for k in range(n):
        a = 2 * math.pi * k / n
        c, s = math.cos(a), math.sin(a)
        puntos.append((
            w * math.copysign(abs(c) ** e, c),
            zc + hh * math.copysign(abs(s) ** e, s),
        ))
    return puntos


def loft_estaciones(nombre, estaciones, mats, fn_material=None, n=16, cerrar=True):
    """Estaciones: (y, xc, w, zc, hh, e) → loft de superelipses suavizadas."""
    secciones = []
    for y, xc, w, zc, hh, e in estaciones:
        secciones.append([(xc + x, y, z) for x, z in super_elipse(w, zc, hh, e, n)])
    obj = loft(nombre, secciones, mats, fn_material=fn_material, cerrar=cerrar)
    return obj


def barra(nombre, p1, p2, ancho, alto, mat, bisel=0.012):
    a, b = Vector(p1), Vector(p2)
    d = b - a
    centro = (a + b) * 0.5
    rot = d.to_track_quat("Y", "Z").to_euler()
    return caja(nombre, (ancho, d.length, alto), (centro.x, centro.y, centro.z), mat,
                rot=(rot.x, rot.y, rot.z), bisel=bisel)


def fusionar(grupos, sueltos):
    """Fusiona piezas pequeñas por material; conserva los cuerpos principales."""
    import bpy
    for obj in list(bpy.context.scene.objects):
        if obj.type != "MESH" or obj.name in sueltos:
            continue
        mat = obj.data.materials[0] if obj.data.materials else None
        clave = mat.name if mat else "sin"
        grupos.setdefault(clave, []).append(obj)
    for clave, objetos in grupos.items():
        if len(objetos) > 1:
            unir(objetos, "Detalle_" + clave)
        elif objetos:
            objetos[0].name = "Detalle_" + clave


def ruedas_preview(puestos, mats):
    """Ruedas de maqueta para la captura (se añaden después de exportar)."""
    for x, y, r, ancho in puestos:
        for lado in (-1, 1):
            cx = lado * x
            cilindro("NeumaticoPreview", r, ancho, (cx, y, r), mats["goma"],
                     rot=(0, math.pi / 2, 0), verts=48)
            cilindro("RinPreview", r * 0.62, ancho + 0.012, (cx, y, r), mats["negro"],
                     rot=(0, math.pi / 2, 0), verts=36)
            toro("AroPreview", r * 0.62, 0.018, (cx + lado * (ancho * 0.5 + 0.004), y, r),
                 mats["metal"], rot=(0, math.pi / 2, 0), seg=36, seg_menor=8)
            cilindro("BujePreview", r * 0.2, ancho + 0.03, (cx, y, r), mats["metal"],
                     rot=(0, math.pi / 2, 0), verts=24)


def render_par(nombre, objetivo, distancia):
    camara = preparar_render()
    render_preview(nombre, camara=camara, objetivo=objetivo, distancia=distancia)
    render_preview(nombre, camara=camara, objetivo=objetivo, distancia=distancia,
                   vista="trasera", sufijo="_tras")


# --------------------------------------------------------------------------- #
# Fórmula 1
# --------------------------------------------------------------------------- #

F1_RUEDAS_PREVIEW = [
    (0.92, 1.58, 0.36, 0.34),
    (0.90, -1.50, 0.40, 0.44),
]


def construir_f1(mats):
    cuerpo = mats["carroceria"]
    oscuro = mats["secundario"]

    # Monocasco y morro (desde la punta hasta la base del cockpit).
    monocasco = [
        (2.62, 0, 0.055, 0.195, 0.035, 0.80),
        (2.45, 0, 0.085, 0.215, 0.050, 0.75),
        (2.15, 0, 0.130, 0.265, 0.075, 0.72),
        (1.80, 0, 0.175, 0.315, 0.095, 0.70),
        (1.40, 0, 0.235, 0.355, 0.120, 0.68),
        (0.98, 0, 0.300, 0.375, 0.150, 0.65),
        (0.60, 0, 0.340, 0.385, 0.170, 0.62),
        (0.30, 0, 0.355, 0.400, 0.180, 0.62),
    ]
    loft_estaciones("Monocasco", monocasco, [cuerpo])

    # Cubierta de motor y airbox (detrás del piloto, con aleta de tiburón).
    cubierta = [
        (0.42, 0, 0.195, 0.560, 0.095, 0.72),
        (0.16, 0, 0.215, 0.640, 0.120, 0.70),
        (-0.10, 0, 0.205, 0.635, 0.130, 0.70),
        (-0.42, 0, 0.175, 0.555, 0.125, 0.70),
        (-0.78, 0, 0.145, 0.455, 0.100, 0.72),
        (-1.12, 0, 0.105, 0.385, 0.070, 0.78),
        (-1.42, 0, 0.070, 0.345, 0.045, 0.82),
        (-1.60, 0, 0.045, 0.330, 0.030, 0.88),
    ]
    loft_estaciones("CubiertaMotor", cubierta, [cuerpo])
    # Boca del airbox y aleta dorsal.
    caja("BocaAirbox", (0.16, 0.06, 0.085), (0, 0.425, 0.665), mats["negro"],
         rot=(0.30, 0, 0), bisel=0.028)
    caja("AletaDorsal", (0.022, 0.95, 0.13), (0, -0.78, 0.565), cuerpo,
         rot=(0.06, 0, 0), bisel=0.008)
    caja("Tcam", (0.15, 0.17, 0.065), (0, -0.02, 0.785), mats["negro"], bisel=0.02)
    caja("SoporteTcam", (0.05, 0.10, 0.05), (0, -0.02, 0.755), cuerpo, bisel=0.012)
    esfera("CamaraTcam", 0.035, (0, 0.065, 0.79), mats["cristal"], seg=16, anillos=8)

    # Cockpit abierto, piloto y halo.
    caja("Cockpit", (0.42, 0.74, 0.06), (0, 0.40, 0.565), mats["negro"],
         rot=(0.03, 0, 0), bisel=0.025)
    esfera("CascoPiloto", 0.140, (0, 0.30, 0.670), cuerpo, escala=(0.95, 1.05, 1.0),
           seg=24, anillos=14)
    caja("VisorPiloto", (0.19, 0.06, 0.065), (0, 0.425, 0.690), mats["cristal"],
         rot=(0.10, 0, 0), bisel=0.02)
    halo = toro("Halo", 0.305, 0.030, (0, 0.32, 0.715), mats["negro"], seg=40, seg_menor=10)
    halo.scale = (1.0, 1.08, 1.0)
    capsula("PilarHalo", (0, 0.655, 0.705), (0, 0.78, 0.545), 0.036, mats["negro"])
    capsula("AnclajeHaloI", (-0.30, 0.20, 0.70), (-0.33, 0.16, 0.555), 0.03, mats["negro"])
    capsula("AnclajeHaloD", (0.30, 0.20, 0.70), (0.33, 0.16, 0.555), 0.03, mats["negro"])

    # Pontones laterales con entrada de radiador.
    pontones_lados = {}
    for lado in (-1, 1):
        pontones = [
            (0.66, lado * 0.435, 0.080, 0.360, 0.070, 0.82),
            (0.54, lado * 0.455, 0.170, 0.365, 0.105, 0.74),
            (0.34, lado * 0.520, 0.225, 0.360, 0.135, 0.68),
            (0.06, lado * 0.590, 0.250, 0.350, 0.155, 0.64),
            (-0.26, lado * 0.610, 0.235, 0.335, 0.145, 0.65),
            (-0.60, lado * 0.575, 0.185, 0.315, 0.112, 0.70),
            (-0.88, lado * 0.515, 0.115, 0.300, 0.068, 0.76),
            (-1.04, lado * 0.455, 0.055, 0.295, 0.032, 0.86),
        ]
        loft_estaciones("Ponton" + ("I" if lado < 0 else "D"), pontones, [cuerpo])
        pontones_lados[lado] = pontones
        caja("TomaRadiador", (0.17, 0.06, 0.13), (lado * 0.45, 0.655, 0.365),
             mats["negro"], rot=(-0.08, 0, lado * 0.12), bisel=0.03)
        caja("FranjaPonton", (0.07, 1.15, 0.02), (lado * 0.585, -0.20, 0.492),
             oscuro, rot=(0.015, 0, 0), bisel=0.008)
        # Retrovisores.
        capsula("TalloEspejo", (lado * 0.40, 0.52, 0.57), (lado * 0.515, 0.50, 0.64),
                0.014, mats["negro"])
        caja("Espejo", (0.11, 0.075, 0.055), (lado * 0.535, 0.50, 0.65), cuerpo,
             rot=(0, lado * 0.20, 0), bisel=0.022)

    # Suelo, bordes del piso y difusor.
    caja("Suelo", (1.62, 3.10, 0.035), (0, -0.42, 0.082), mats["negro"], bisel=0.012)
    for lado in (-1, 1):
        caja("BordeSuelo", (0.055, 2.25, 0.10), (lado * 0.805, -0.58, 0.125), oscuro,
             rot=(0, 0, lado * 0.16), bisel=0.012)
        caja("AletaPiso", (0.10, 0.30, 0.02), (lado * 0.86, 0.55, 0.11), oscuro,
             rot=(0.10, 0, lado * 0.20), bisel=0.008)
    caja("RampaDifusor", (1.18, 0.52, 0.035), (0, -1.80, 0.205), mats["negro"],
         rot=(0.32, 0, 0), bisel=0.01)
    for k in range(-3, 4):
        caja("AletaDifusor", (0.025, 0.46, 0.17), (k * 0.17, -1.87, 0.185), oscuro,
             rot=(0.32, 0, 0), bisel=0.006)

    # Alerón delantero de varias piezas con endplates.
    aleron_airfoil("PlanoDelantero", 1.98, 0.30, (0, 2.50, 0.085), oscuro, angulo=0.07)
    aleron_airfoil("FlapDelantero1", 1.86, 0.16, (0, 2.38, 0.150), cuerpo, angulo=0.24)
    aleron_airfoil("FlapDelantero2", 1.74, 0.12, (0, 2.30, 0.215), cuerpo, angulo=0.40)
    for lado in (-1, 1):
        caja("EndplateDelantero", (0.028, 0.46, 0.27), (lado * 0.988, 2.40, 0.165), cuerpo,
             rot=(0, 0, lado * 0.04), bisel=0.012)
        caja("Diveplane", (0.13, 0.20, 0.022), (lado * 1.01, 2.34, 0.255), cuerpo,
             rot=(0, lado * 0.15, lado * 0.10), bisel=0.008)
        caja("SoporteFlap", (0.022, 0.10, 0.22), (lado * 0.42, 2.44, 0.175), mats["negro"],
             rot=(0.20, 0, 0), bisel=0.006)

    # Alerón trasero: plano principal, flap DRS, endplates y soporte cuello de cisne.
    aleron_airfoil("PlanoTrasero", 1.02, 0.30, (0, -2.26, 0.790), cuerpo, angulo=0.13)
    aleron_airfoil("FlapDRS", 1.00, 0.18, (0, -2.40, 0.905), cuerpo, angulo=0.38)
    for lado in (-1, 1):
        caja("EndplateTrasero", (0.028, 0.52, 0.45), (lado * 0.528, -2.33, 0.840), cuerpo,
             rot=(0, 0, lado * 0.02), bisel=0.012)
        caja("SoporteEndplate", (0.03, 0.30, 0.30), (lado * 0.42, -2.28, 0.72), mats["negro"],
             rot=(-0.30, 0, 0), bisel=0.01)
    caja("SoporteDRS", (0.035, 0.20, 0.42), (0, -2.18, 0.685), mats["negro"],
         rot=(-0.32, 0, 0), bisel=0.012)
    caja("EstructuraTrasera", (0.16, 0.42, 0.10), (0, -1.78, 0.325), mats["negro"], bisel=0.03)
    capsula("Escape", (0, -1.52, 0.365), (0, -1.80, 0.375), 0.048, mats["metal"])
    capsula("BocaEscape", (0, -1.79, 0.375), (0, -1.84, 0.377), 0.040, mats["negro"])
    caja("PilotoLluvia", (0.075, 0.035, 0.075), (0, -1.995, 0.345), mats["piloto"], bisel=0.012)

    # Suspensiones, discos y pinzas (las ruedas las crea el juego).
    for lado in (-1, 1):
        # Delantera (centro de rueda en 0.92, 1.58, 0.36).
        capsula("BrazoSupDel", (lado * 0.20, 1.62, 0.485), (lado * 0.76, 1.58, 0.495),
                0.022, mats["negro"])
        capsula("BrazoInfDel", (lado * 0.18, 1.70, 0.235), (lado * 0.76, 1.58, 0.215),
                0.022, mats["negro"])
        capsula("TiranteDel", (lado * 0.18, 1.42, 0.44), (lado * 0.76, 1.58, 0.30),
                0.018, mats["negro"])
        toro("DiscoDel", 0.165, 0.022, (lado * 0.755, 1.58, 0.36), mats["negro"],
             rot=(0, math.pi / 2, 0), seg=32, seg_menor=8)
        caja("PinzaDel", (0.045, 0.09, 0.11), (lado * 0.75, 1.47, 0.39), mats["oro"],
             rot=(0.45, 0, 0), bisel=0.012)
        # Trasera (centro de rueda en 0.90, -1.50, 0.40).
        capsula("BrazoSupTras", (lado * 0.24, -1.34, 0.475), (lado * 0.70, -1.50, 0.525),
                0.024, mats["negro"])
        capsula("BrazoInfTras", (lado * 0.22, -1.30, 0.235), (lado * 0.70, -1.50, 0.235),
                0.024, mats["negro"])
        capsula("PalierTras", (lado * 0.22, -1.42, 0.38), (lado * 0.70, -1.50, 0.39),
                0.028, mats["metal"])
        toro("DiscoTras", 0.155, 0.022, (lado * 0.685, -1.50, 0.40), mats["negro"],
             rot=(0, math.pi / 2, 0), seg=32, seg_menor=8)
        caja("PinzaTras", (0.045, 0.085, 0.11), (lado * 0.685, -1.39, 0.33), mats["oro"],
             rot=(-0.40, 0, 0), bisel=0.012)

    fusionar({}, {"Monocasco", "CubiertaMotor", "PontonI", "PontonD", "Suelo",
                  "Halo", "CascoPiloto", "Cockpit", "RampaDifusor"})

    # Librea F1: números en pontones y endplates, patrocinador en la cubierta y sellos en el morro.
    piezas_calco = []
    for lado in (-1, 1):
        suf = "D" if lado > 0 else "I"
        piezas_calco.append(calco_lateral(
            "calcoNum" + suf, pontones_lados[lado], mats, "num", lado,
            0.18, -0.26, 0.22, 0.46, cols=12, rows=8))
        piezas_calco.append(calco_lateral(
            "calcoLat1" + suf, cubierta, mats, "lat1", lado,
            -0.30, -0.62, 0.46, 0.57, cols=10, rows=4))
        piezas_calco.append(calco_plano_lateral(
            "calcoNum2" + suf, mats, "num2", lado,
            -2.09, -2.57, 0.65, 0.99, 0.546, cols=10, rows=8))
    piezas_calco.append(calco_capo(
        "calcoCapo", monocasco, mats, "capo", 1.90, 1.74, -0.105, 0.105, cols=8, rows=6))
    piezas_calco.append(calco_capo(
        "calcoTras", monocasco, mats, "tras", 1.44, 1.30, -0.105, 0.105, cols=8, rows=6))
    fusionar_calcos(piezas_calco)


# --------------------------------------------------------------------------- #
# NASCAR
# --------------------------------------------------------------------------- #

NASCAR_RUEDAS_PREVIEW = [
    (0.88, 1.50, 0.42, 0.36),
    (0.88, -1.50, 0.42, 0.36),
]


def construir_nascar(mats):
    cuerpo = mats["carroceria"]
    oscuro = mats["secundario"]

    # Carrocería inferior (capó, laterales y maletero) en un solo loft suave.
    estaciones = [
        (2.44, 0, 0.520, 0.585, 0.130, 0.86),
        (2.36, 0, 0.760, 0.590, 0.200, 0.74),
        (2.16, 0, 0.900, 0.595, 0.280, 0.64),
        (1.82, 0, 0.955, 0.595, 0.325, 0.58),
        (1.45, 0, 0.975, 0.595, 0.335, 0.56),
        (1.00, 0, 0.980, 0.585, 0.320, 0.56),
        (0.40, 0, 0.980, 0.580, 0.315, 0.56),
        (-0.30, 0, 0.980, 0.585, 0.320, 0.56),
        (-1.00, 0, 0.980, 0.590, 0.325, 0.56),
        (-1.45, 0, 0.975, 0.595, 0.330, 0.57),
        (-1.85, 0, 0.955, 0.595, 0.315, 0.60),
        (-2.20, 0, 0.900, 0.595, 0.275, 0.66),
        (-2.38, 0, 0.780, 0.595, 0.210, 0.74),
        (-2.45, 0, 0.560, 0.590, 0.140, 0.86),
    ]
    cuerpo_obj = loft_estaciones("Carroceria", estaciones, [cuerpo], n=22)
    # Huecos de rueda con pasadizos oscuros (igual que los autos deportivos).
    for y in (1.50, -1.50):
        cortador = cilindro("CorteRueda", 0.455, 2.6, (0, y, 0.42), mats["negro"],
                            rot=(0, math.pi / 2, 0), verts=56)
        boolean_diferencia(cuerpo_obj, cortador)
        pasadizo = cilindro("Pasadizo", 0.448, 1.86, (0, y, 0.42), mats["negro"],
                            rot=(0, math.pi / 2, 0), verts=48)
        suavizar(pasadizo, 40)
    suavizar(cuerpo_obj, 40)

    # Cabina (greenhouse): parabrisas, techo pintado, laterales y luna trasera.
    cabina_est = [
        (0.86, 0, 0.700, 0.905, 0.050, 0.86),
        (0.62, 0, 0.760, 0.985, 0.105, 0.76),
        (0.26, 0, 0.800, 1.085, 0.150, 0.68),
        (-0.30, 0, 0.800, 1.100, 0.150, 0.66),
        (-0.74, 0, 0.780, 1.065, 0.130, 0.68),
        (-1.08, 0, 0.730, 0.990, 0.080, 0.76),
        (-1.34, 0, 0.670, 0.915, 0.045, 0.86),
    ]
    pasos = len(cabina_est)

    def mat_cabina(i, j):
        u = (i + 0.5) / (pasos - 1)
        # 18 puntos: j=0 derecha, j=9 izquierda (extremos en X).
        lateral = j in (0, 1, 2, 7, 8, 9, 10, 11, 15, 16, 17)
        if u < 0.30 or u > 0.70:
            return 1  # parabrisas y luna trasera de cristal
        if u < 0.36 or u > 0.64:
            return 0 if lateral else 1  # pilares A y C pintados
        return 1 if lateral and j in (0, 1, 2, 15, 16, 17) else 0

    cabina = loft_estaciones("Cabina", cabina_est, [cuerpo, mats["cristal"]],
                             fn_material=mat_cabina, n=18)
    suavizar(cabina, 44)

    piezas = []
    # Splitter, faldones y difusor.
    piezas.append(caja("Splitter", (1.98, 0.34, 0.045), (0, 2.40, 0.215), mats["negro"], bisel=0.014))
    piezas.append(caja("Faldon", (1.985, 2.05, 0.12), (0, 0.0, 0.29), oscuro, bisel=0.028))
    piezas.append(caja("Difusor", (1.55, 0.36, 0.10), (0, -2.34, 0.30), mats["negro"], bisel=0.02))
    for k in (-2, -1, 0, 1, 2):
        piezas.append(caja("AletaDifusor", (0.035, 0.34, 0.10), (k * 0.26, -2.36, 0.28),
                           mats["negro"], bisel=0.006))

    # Frontal: parrilla, faros decorativos y tomas de aire.
    piezas.append(caja("Parrilla", (0.86, 0.06, 0.17), (0, 2.49, 0.55), mats["negro"], bisel=0.03))
    for k in (-2, -1, 0, 1, 2):
        piezas.append(caja("BarraParrilla", (0.03, 0.04, 0.16), (k * 0.16, 2.515, 0.55),
                           mats["metal"], bisel=0.006))
    for lado in (-1, 1):
        piezas.append(caja("MarcoFaro", (0.40, 0.06, 0.125), (lado * 0.69, 2.43, 0.615),
                           mats["negro"], rot=(0.10, lado * 0.44, 0), bisel=0.028))
        piezas.append(caja("Faro", (0.31, 0.035, 0.075), (lado * 0.685, 2.458, 0.618),
                           mats["faro"], rot=(0.10, lado * 0.44, 0), bisel=0.02))
        piezas.append(caja("TomaFreno", (0.20, 0.05, 0.12), (lado * 0.72, 2.43, 0.42),
                           mats["negro"], rot=(0.0, lado * 0.35, 0), bisel=0.03))
        # Laterales: branquias y escapes laterales (lado derecho).
        piezas.append(caja("BranquiaLateral", (0.03, 0.42, 0.08), (lado * 0.988, -1.02, 0.66),
                           mats["negro"], rot=(0, 0, lado * 0.02), bisel=0.02))
    for y in (-0.52, -0.66):
        piezas.append(caja("TuboEscape", (0.11, 0.085, 0.085), (0.995, y, 0.33), mats["metal"], bisel=0.025))
        piezas.append(caja("BocaEscape", (0.025, 0.06, 0.06), (1.05, y, 0.33), mats["negro"], bisel=0.018))

    # Trasera: parachoques, pilotos y alerón trasero con soportes.
    piezas.append(caja("ParachoquesTras", (1.86, 0.11, 0.20), (0, -2.43, 0.44), mats["negro"], bisel=0.04))
    for lado in (-1, 1):
        piezas.append(caja("MarcoPiloto", (0.46, 0.05, 0.14), (lado * 0.62, -2.46, 0.66),
                           mats["negro"], rot=(-0.06, lado * -0.22, 0), bisel=0.025))
        piezas.append(caja("Piloto", (0.38, 0.035, 0.095), (lado * 0.615, -2.482, 0.662),
                           mats["piloto"], rot=(-0.06, lado * -0.22, 0), bisel=0.02))
        piezas.append(caja("SoporteAleron", (0.04, 0.16, 0.24), (lado * 0.56, -2.29, 0.99),
                           mats["negro"], rot=(-0.20, 0, 0), bisel=0.012))
        piezas.append(caja("AletaAleron", (0.03, 0.28, 0.33), (lado * 0.905, -2.35, 1.03), cuerpo,
                           rot=(-0.20, 0, 0), bisel=0.012))
    piezas.append(caja("Aleron", (1.82, 0.038, 0.32), (0, -2.34, 1.02), cuerpo,
                       rot=(-0.20, 0, 0), bisel=0.018))
    piezas.append(caja("Gurney", (1.80, 0.05, 0.024), (0, -2.385, 1.18), oscuro,
                       rot=(-0.20, 0, 0), bisel=0.01))

    # Capó: toma de aire y líneas de contraste; techo con refuerzos laterales.
    piezas.append(caja("TomaCapo", (0.62, 0.50, 0.05), (0, 1.56, 0.928), oscuro,
                       rot=(0.015, 0, 0), bisel=0.022))
    piezas.append(caja("BocaCapo", (0.50, 0.06, 0.035), (0, 1.325, 0.935), mats["negro"],
                       rot=(0.03, 0, 0), bisel=0.012))
    for lado in (-1, 1):
        piezas.append(caja("FranjaCapo", (0.07, 1.60, 0.016), (lado * 0.28, 1.52, 0.925), oscuro,
                           rot=(0.0, 0, 0), bisel=0.006))
        piezas.append(caja("RefuerzoTecho", (0.045, 1.28, 0.03), (lado * 0.74, -0.28, 1.095),
                           oscuro, rot=(0, lado * 0.24, 0), bisel=0.01))
        piezas.append(caja("Estribo", (0.06, 0.10, 0.07), (lado * 0.985, 0.42, 0.86), mats["negro"],
                           bisel=0.018))
        piezas.append(caja("ManijaPuerta", (0.025, 0.16, 0.035), (lado * 0.985, -0.05, 0.78),
                           mats["metal"], bisel=0.008))
        piezas.append(caja("Retrovisor", (0.12, 0.08, 0.065), (lado * 0.93, 0.56, 0.95), cuerpo,
                           rot=(0, lado * 0.2, 0), bisel=0.024))
        piezas.append(caja("CristalRetrovisor", (0.014, 0.06, 0.05), (lado * 0.885, 0.556, 0.95),
                           mats["cristal"], bisel=0.006))

    # Tapas de rueda / pasos oscuros y remates.
    fusionar({}, {"Carroceria", "Cabina"})

    # Librea NASCAR: número en puertas y techo, patrocinadores en faldón y cuarto trasero,
    # y sellos en capó y maletero (el número se lee desde ambos lados y desde atrás).
    piezas_calco = []
    for lado in (-1, 1):
        suf = "D" if lado > 0 else "I"
        piezas_calco.append(calco_lateral(
            "calcoNum" + suf, estaciones, mats, "num", lado,
            -0.22, -0.84, 0.44, 0.88, cols=14, rows=8))
        piezas_calco.append(calco_plano_lateral(
            "calcoExtra" + suf, mats, "extra", lado,
            0.92, -0.92, 0.245, 0.335, 0.997, cols=18, rows=3))
        piezas_calco.append(calco_lateral(
            "calcoLat2" + suf, estaciones, mats, "lat2", lado,
            -1.96, -2.28, 0.52, 0.64, cols=10, rows=4))
    piezas_calco.append(calco_techo(
        "calcoTecho", cabina_est, mats, "num2", 0.16, -0.28, -0.31, 0.31, cols=12, rows=8))
    piezas_calco.append(calco_capo(
        "calcoCapo", estaciones, mats, "capo", 2.20, 1.86, -0.24, 0.24, cols=10, rows=7))
    piezas_calco.append(calco_techo(
        "calcoTras", estaciones, mats, "tras", -1.46, -1.80, -0.24, 0.24, cols=10, rows=7))
    fusionar_calcos(piezas_calco)


# --------------------------------------------------------------------------- #
# Entrada
# --------------------------------------------------------------------------- #

GENERADORES = {
    "f1": (construir_f1, F1_RUEDAS_PREVIEW, (0, 0, 0.46), 11.5, (0.02, 0.38, 0.95)),
    "nascar": (construir_nascar, NASCAR_RUEDAS_PREVIEW, (0, 0, 0.62), 10.8, (0.90, 0.16, 0.10)),
}


def generar(nombre, con_preview=False):
    construir, ruedas, objetivo, distancia, color = GENERADORES[nombre]
    limpiar()
    mats = materiales_auto(color)
    construir(mats)
    ruta = exportar(nombre)
    if con_preview:
        ruedas_preview(ruedas, mats)
        render_par(nombre, objetivo, distancia)
    return ruta


def main():
    argumentos = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    con_preview = "--preview" in argumentos
    nombres = [a for a in argumentos if not a.startswith("--")] or list(GENERADORES.keys())
    for nombre in nombres:
        if nombre not in GENERADORES:
            print(f"[pistas] Modelo desconocido: {nombre}")
            continue
        generar(nombre, con_preview=con_preview)


if __name__ == "__main__":
    main()
