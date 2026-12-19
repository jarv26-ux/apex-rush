"""Genera la moto deportiva tipo "ninja" (carenado, cúpula, basculante, escape y piloto).

Uso:
    blender -b --python tools/blender/generar_moto.py -- [--preview]

Convención Blender: +Y es el morro, +Z arriba, +X derecha. Las ruedas NO se exportan:
el juego las crea en Babylon para poder inclinarlas y hacerlas girar.
"""

import math
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector  # noqa: E402

from lib_modelos import (  # noqa: E402
    caja,
    capsula,
    cilindro,
    esfera,
    exportar,
    limpiar,
    loft,
    material,
    materiales_auto,
    objeto,
    preparar_render,
    render_preview,
    suavizar,
    toro,
)
from lib_calcos import (  # noqa: E402
    calco_capo,
    calco_lateral,
    calco_techo,
    fusionar_calcos,
)

# Medidas de la parte ciclo (metros, origen en el suelo).
RUEDA_DEL = (0.0, 0.80, 0.34, 0.16)   # x, y, radio, ancho
RUEDA_TRAS = (0.0, -0.72, 0.35, 0.22)


# --------------------------------------------------------------------------- #
# Utilidades de modelado
# --------------------------------------------------------------------------- #

def super_elipse(w, zc, hh, e=0.72, n=18):
    """Sección transversal suave tipo superelipse (caja redondeada orgánica)."""
    puntos = []
    for k in range(n):
        a = 2 * math.pi * k / n
        c, s = math.cos(a), math.sin(a)
        x = w * math.copysign(abs(c) ** e, c)
        z = zc + hh * math.copysign(abs(s) ** e, s)
        puntos.append((x, z))
    return puntos


def loft_estaciones(nombre, estaciones, mats, fn_material=None, cerrar=True):
    """Loft a partir de estaciones (y, w, zc, hh, e) con superelipses."""
    secciones = []
    for y, w, zc, hh, e in estaciones:
        secciones.append([(x, y, z) for x, z in super_elipse(w, zc, hh, e)])
    return loft(nombre, secciones, mats, fn_material=fn_material, cerrar=cerrar)


def superficie(nombre, filas, mat):
    """Superficie abierta a partir de filas de puntos (cúpula, visores)."""
    columnas = len(filas[0])
    verts = [p for fila in filas for p in fila]
    caras = []
    for i in range(len(filas) - 1):
        for j in range(columnas - 1):
            a = i * columnas + j
            caras.append((a, a + 1, a + columnas + 1, a + columnas))
    obj = objeto(nombre, verts, caras, [mat])
    suavizar(obj, 60)
    return obj


def banda_arco(nombre, centro_yz, r_int, r_ext, ancho, a0, a1, pasos, mat):
    """Banda curva (guardabarros) siguiendo un arco en el plano YZ."""
    cy, cz = centro_yz
    secciones = []
    h = ancho * 0.5
    for i in range(pasos):
        a = a0 + (a1 - a0) * i / (pasos - 1)
        ca, sa = math.cos(a), math.sin(a)
        seccion = []
        for x, r in ((-h, r_int), (-h, r_ext), (h, r_ext), (h, r_int)):
            seccion.append((x, cy + r * ca, cz + r * sa))
        secciones.append(seccion)
    obj = loft(nombre, secciones, [mat], cerrar=True)
    suavizar(obj, 35)
    return obj


def barra(nombre, p1, p2, ancho, alto, mat, bisel=0.015):
    """Caja alargada orientada entre dos puntos (vigas, basculante, manetas)."""
    a, b = Vector(p1), Vector(p2)
    d = b - a
    centro = (a + b) * 0.5
    rot = d.to_track_quat("Y", "Z").to_euler()
    return caja(nombre, (ancho, d.length, alto), (centro.x, centro.y, centro.z), mat,
                rot=(rot.x, rot.y, rot.z), bisel=bisel)


def tubo(nombre, puntos, radio, mat):
    """Cadena de cápsulas entre puntos (latiguillos, colectores, chasis)."""
    piezas = []
    for i in range(len(puntos) - 1):
        piezas.append(capsula(f"{nombre}{i}", puntos[i], puntos[i + 1], radio, mat))
    return piezas


def suavizar_todo(angulo=40):
    for obj in list(bpy_objects()):
        suavizar(obj, angulo)


def bpy_objects():
    import bpy
    return [o for o in bpy.context.scene.objects if o.type == "MESH"]


# --------------------------------------------------------------------------- #
# Piezas de la moto
# --------------------------------------------------------------------------- #

def construir_carenado(mats):
    # Carenado lateral y cárter (cuerpo principal).
    estaciones = [
        (-0.34, 0.095, 0.50, 0.105, 0.80),
        (-0.26, 0.190, 0.46, 0.200, 0.72),
        (-0.10, 0.285, 0.45, 0.270, 0.68),
        (0.08, 0.315, 0.46, 0.285, 0.66),
        (0.26, 0.310, 0.48, 0.285, 0.68),
        (0.42, 0.270, 0.52, 0.260, 0.72),
        (0.52, 0.190, 0.60, 0.190, 0.80),
    ]
    loft_estaciones("Carenado", estaciones, [mats["carroceria"]])

    # Morro afilado tipo cuña por delante de la horquilla.
    morro = [
        (0.44, 0.145, 0.80, 0.075, 0.85),
        (0.56, 0.235, 0.815, 0.105, 0.80),
        (0.70, 0.275, 0.795, 0.130, 0.74),
        (0.84, 0.240, 0.770, 0.128, 0.74),
        (0.96, 0.170, 0.760, 0.100, 0.80),
        (1.05, 0.085, 0.760, 0.056, 0.88),
        (1.09, 0.030, 0.765, 0.024, 0.95),
    ]
    loft_estaciones("MorroCarenado", morro, [mats["carroceria"]], cerrar=True)

    # Quilla inferior en negro (rompe el bloque verde del carenado).
    quilla = [
        (-0.34, 0.130, 0.36, 0.070, 0.82),
        (-0.20, 0.250, 0.335, 0.105, 0.74),
        (0.00, 0.300, 0.325, 0.115, 0.70),
        (0.18, 0.295, 0.325, 0.115, 0.70),
        (0.34, 0.215, 0.345, 0.085, 0.78),
    ]
    loft_estaciones("Quilla", quilla, [mats["secundario"]])

    # Branquias laterales oscuras (salen del carenado, no son textura).
    for lado in (-1, 1):
        for k, y in enumerate((0.02, -0.08, -0.18)):
            caja("Branquia", (0.018, 0.075, 0.16),
                 (lado * 0.298, y, 0.44 + k * 0.005), mats["negro"],
                 rot=(0, lado * 0.10, lado * 0.16), bisel=0.006)
        # Winglets dobles tipo MotoGP junto al morro.
        for k in range(2):
            caja("Winglet", (0.16, 0.17, 0.024),
                 (lado * (0.30 + k * 0.012), 0.66, 0.72 - k * 0.065),
                 mats["secundario"], rot=(0.10, lado * 0.22, lado * 0.10), bisel=0.008)
        caja("AletaWinglet", (0.022, 0.15, 0.13),
             (lado * 0.385, 0.65, 0.68), mats["secundario"],
             rot=(0, lado * 0.22, lado * 0.10), bisel=0.007)
        # Toma de aire del morro.
        caja("TomaAire", (0.035, 0.045, 0.075), (lado * 0.095, 1.045, 0.775),
             mats["negro"], rot=(-0.10, 0, lado * 0.25), bisel=0.012)

    # Faros LED gemelos integrados en la punta del morro.
    for lado in (-1, 1):
        caja("Faro", (0.115, 0.032, 0.028), (lado * 0.085, 1.035, 0.800),
             mats["faro"], rot=(-0.08, 0, lado * 0.24), bisel=0.009)
        caja("FaroPosicion", (0.045, 0.028, 0.02), (lado * 0.165, 0.985, 0.765),
             mats["faro"], rot=(-0.22, 0, lado * 0.46), bisel=0.006)

    # Cúpula: superficie curva inclinada hacia atrás, bien visible sobre el morro.
    filas = []
    for y, w, zb, corona in (
        (0.97, 0.110, 0.855, 0.030),
        (0.88, 0.185, 0.895, 0.045),
        (0.77, 0.240, 0.965, 0.055),
        (0.65, 0.255, 1.055, 0.055),
        (0.53, 0.230, 1.140, 0.040),
    ):
        fila = []
        for k in range(9):
            u = k / 8.0
            x = -w + 2 * w * u
            fila.append((x, y, zb + corona * (1.0 - (2 * u - 1) ** 2)))
        filas.append(fila)
    superficie("Cupula", filas, mats["cristal"])
    caja("PanelInstrumentos", (0.20, 0.09, 0.07), (0, 0.60, 1.005), mats["negro"],
         rot=(-0.45, 0, 0), bisel=0.02)
    caja("PantallaInstrumentos", (0.15, 0.016, 0.05), (0, 0.655, 1.02), mats["cristal"],
         rot=(-0.45, 0, 0), bisel=0.006)
    return {"carenado": estaciones, "morro": morro}


def construir_deposito_y_cola(mats):
    deposito = [
        (0.52, 0.075, 0.80, 0.040, 0.80),
        (0.42, 0.165, 0.835, 0.085, 0.72),
        (0.28, 0.210, 0.865, 0.110, 0.68),
        (0.12, 0.220, 0.885, 0.118, 0.66),
        (-0.04, 0.200, 0.880, 0.108, 0.66),
        (-0.16, 0.160, 0.850, 0.080, 0.72),
        (-0.24, 0.105, 0.825, 0.045, 0.80),
    ]
    loft_estaciones("Deposito", deposito, [mats["carroceria"]])
    caja("TapaDeposito", (0.14, 0.14, 0.02), (0, 0.16, 1.00), mats["metal"],
         rot=(0.10, 0, 0), bisel=0.008)

    cola = [
        (-0.20, 0.155, 0.825, 0.050, 0.78),
        (-0.30, 0.175, 0.835, 0.060, 0.70),
        (-0.44, 0.165, 0.855, 0.060, 0.68),
        (-0.60, 0.150, 0.895, 0.068, 0.68),
        (-0.78, 0.120, 0.945, 0.074, 0.70),
        (-0.94, 0.082, 0.985, 0.070, 0.76),
        (-1.04, 0.036, 1.005, 0.042, 0.86),
        (-1.07, 0.014, 1.010, 0.018, 0.95),
    ]
    loft_estaciones("Cola", cola, [mats["carroceria"]])
    # Asiento de cuero negro y colín acolchado.
    caja("Asiento", (0.24, 0.42, 0.045), (0, -0.36, 0.905), mats["negro"],
         rot=(0.06, 0, 0), bisel=0.02)
    caja("AsientoTras", (0.20, 0.28, 0.045), (0, -0.63, 0.975), mats["negro"],
         rot=(0.20, 0, 0), bisel=0.02)
    # Piloto trasero LED y aletas de cola.
    caja("Piloto", (0.095, 0.035, 0.030), (0, -1.075, 1.01), mats["piloto"], bisel=0.01)
    for lado in (-1, 1):
        caja("AletaCola", (0.016, 0.24, 0.075), (lado * 0.098, -0.93, 0.985),
             mats["secundario"], rot=(0.16, 0, lado * 0.10), bisel=0.008)
        caja("RegletaCola", (0.03, 0.06, 0.05), (lado * 0.115, -0.61, 0.885),
             mats["negro"], rot=(0.15, 0, lado * 0.25), bisel=0.006)
    # Guardabarros trasero corto (abraza solo la parte superior de la rueda).
    banda_arco("GuardabarrosTras", (-0.72, 0.35), 0.372, 0.398, 0.155,
               math.radians(128), math.radians(172), 8, mats["secundario"])
    # Portamatrícula / luz de matrícula compacto bajo la cola.
    caja("SoporteMatricula", (0.13, 0.20, 0.025), (0, -1.01, 0.86), mats["negro"],
         rot=(-0.55, 0, 0), bisel=0.006)
    return {"deposito": deposito, "cola": cola}


def construir_parte_ciclo(mats):
    # Motor y cárter visibles entre carenado y basculante.
    loft_estaciones("Motor", [
        (-0.36, 0.11, 0.38, 0.11, 0.75),
        (-0.12, 0.16, 0.38, 0.14, 0.7),
        (0.16, 0.17, 0.42, 0.15, 0.68),
        (0.38, 0.13, 0.48, 0.11, 0.75),
    ], [mats["metal"]])
    caja("Carter", (0.24, 0.52, 0.20), (0, -0.04, 0.30), mats["secundario"], bisel=0.04)

    # Horquilla invertida: tubos dorados y botellas inferiores.
    for lado in (-1, 1):
        x = lado * 0.115
        tubo("BotellaHorquilla", [(x, 0.80, 0.35), (x, 0.72, 0.62)], 0.030, mats["secundario"])
        tubo("BarraHorquilla", [(x, 0.72, 0.61), (x, 0.585, 0.995)], 0.023, mats["oro"])
        capsula("TijaInferior", (-0.15, 0.705, 0.64), (0.15, 0.705, 0.64), 0.022, mats["metal"])
        capsula("TijaSuperior", (-0.15, 0.585, 0.985), (0.15, 0.585, 0.985), 0.022, mats["metal"])
        # Manillar clip-on, puño y maneta.
        p0 = (lado * 0.155, 0.575, 0.975)
        p1 = (lado * 0.325, 0.49, 0.955)
        capsula("ClipOn", p0, p1, 0.015, mats["metal"])
        capsula("Puño", (lado * 0.255, 0.515, 0.963), p1, 0.023, mats["negro"])
        capsula("Maneta", (lado * 0.265, 0.56, 0.955), (lado * 0.36, 0.52, 0.95), 0.007, mats["metal"])
        # Contrapeso.
        esfera("Contrapeso", 0.022, (lado * 0.335, 0.487, 0.955), mats["metal"], seg=16, anillos=8)

        # Discos de freno delanteros y pinzas.
        toro("DiscoDel", 0.135, 0.020, (lado * 0.082, 0.80, 0.34), mats["metal"],
             rot=(0, math.pi / 2, 0), seg=32, seg_menor=8)
        caja("PinzaDel", (0.05, 0.10, 0.055), (lado * 0.075, 0.695, 0.40), mats["oro"],
             rot=(0.35, 0, 0), bisel=0.012)

        # Basculante de doble viga y estriberas.
        barra("Basculante", (lado * 0.155, -0.20, 0.42), (lado * 0.145, -0.72, 0.35),
              0.055, 0.085, mats["secundario"], bisel=0.018)
        caja("RefuerzoBasculante", (0.022, 0.30, 0.035), (lado * 0.165, -0.44, 0.44),
             mats["metal"], rot=(0.08, 0, 0), bisel=0.006)
        capsula("EjeTrasero", (-0.20, -0.72, 0.35), (0.20, -0.72, 0.35), 0.014, mats["metal"])
        # Estribera y soporte.
        caja("SoporteEstribera", (0.02, 0.07, 0.16), (lado * 0.205, -0.30, 0.38),
             mats["metal"], rot=(0.25, 0, 0), bisel=0.006)
        capsula("Estribera", (lado * 0.20, -0.31, 0.365), (lado * 0.285, -0.31, 0.365),
                0.014, mats["negro"])
        # Reposapiés del piloto (muescas metálicas).
        for k in range(3):
            caja("MuescaEstribera", (0.05, 0.012, 0.012),
                 (lado * 0.255, -0.345 + k * 0.03, 0.368), mats["metal"], bisel=0.003)

    # Amortiguador trasero con muelle dorado.
    capsula("Amortiguador", (0, -0.29, 0.46), (0, -0.40, 0.78), 0.028, mats["secundario"])
    for k in range(7):
        u = (k + 0.5) / 7.0
        y = -0.29 - 0.11 * u
        z = 0.46 + 0.32 * u
        toro("Muelle", 0.040, 0.011, (0, y, z), mats["oro"], rot=(0.33, 0, 0), seg=20, seg_menor=6)

    # Guardabarros delantero.
    banda_arco("GuardabarrosDel", (0.80, 0.34), 0.365, 0.395, 0.20,
               math.radians(8), math.radians(142), 12, mats["carroceria"])
    for lado in (-1, 1):
        caja("SoporteGuardabarros", (0.018, 0.10, 0.035),
             (lado * 0.10, 0.74, 0.66), mats["negro"], rot=(0.35, 0, 0), bisel=0.006)

    # Cadena y corona (lado izquierdo).
    toro("Corona", 0.115, 0.016, (-0.125, -0.72, 0.35), mats["metal"],
         rot=(0, math.pi / 2, 0), seg=32, seg_menor=6)
    capsula("EjeCorona", (-0.155, -0.72, 0.35), (-0.09, -0.72, 0.35), 0.022, mats["negro"])
    caja("Piñon", (0.03, 0.09, 0.09), (-0.145, -0.20, 0.43), mats["metal"], bisel=0.012)
    barra("CadenaSup", (-0.135, -0.20, 0.475), (-0.13, -0.72, 0.462), 0.018, 0.022,
          mats["metal"], bisel=0.004)
    barra("CadenaInf", (-0.135, -0.20, 0.385), (-0.13, -0.72, 0.238), 0.018, 0.022,
          mats["metal"], bisel=0.004)
    caja("Cubrecadena", (0.022, 0.46, 0.055), (-0.15, -0.46, 0.455), mats["negro"],
         rot=(0.02, 0, 0), bisel=0.01)

    # Escape: colector que baja por el motor y salida lateral derecha elevada.
    puntos = [(0.10, 0.28, 0.30), (0.17, 0.05, 0.24), (0.20, -0.25, 0.26), (0.235, -0.52, 0.36)]
    tubo("Colector", puntos, 0.034, mats["metal"])
    # Silenciador (cilindro inclinado) y boca de titanio.
    p_a, p_b = (0.235, -0.54, 0.40), (0.265, -0.88, 0.55)
    capsula("Silenciador", p_a, p_b, 0.068, mats["metal"])
    capsula("BandaSilenciador", (0.242, -0.63, 0.435), (0.248, -0.70, 0.462), 0.076, mats["secundario"])
    caja("ProtectorEscape", (0.02, 0.22, 0.055), (0.305, -0.70, 0.47), mats["secundario"],
         rot=(0.40, 0, -0.08), bisel=0.012)
    d = (Vector(p_b) - Vector(p_a)).normalized()
    boca = Vector(p_b) + d * 0.045
    capsula("BocaEscape", (boca.x - d.x * 0.05, boca.y - d.y * 0.05, boca.z - d.z * 0.05),
            boca, 0.062, mats["negro"])


def construir_piloto(mats):
    """Piloto en posición de ataque: torso sobre el depósito, codos dentro, rodillas fuera."""
    cuero = mats["secundario"]
    equipo = mats["carroceria"]

    # Torso inclinado (caderas en el asiento, hombros sobre el depósito).
    torso = [
        (-0.50, 0.150, 0.955, 0.075, 0.75),
        (-0.40, 0.172, 0.990, 0.105, 0.70),
        (-0.28, 0.185, 1.045, 0.120, 0.68),
        (-0.14, 0.195, 1.110, 0.125, 0.66),
        (0.00, 0.200, 1.185, 0.120, 0.68),
        (0.10, 0.175, 1.240, 0.095, 0.75),
        (0.17, 0.095, 1.270, 0.060, 0.85),
    ]
    loft_estaciones("PilotoTorso", torso, [cuero])
    # Joroba aerodinámica de la espalda y franja del equipo.
    caja("JorobaPiloto", (0.20, 0.32, 0.10), (0, -0.43, 1.075), equipo,
         rot=(-0.42, 0, 0), bisel=0.045)
    loft_estaciones("FranjaPecho", [
        (-0.02, 0.120, 1.300, 0.018, 0.7),
        (0.06, 0.100, 1.322, 0.015, 0.7),
        (0.12, 0.065, 1.320, 0.012, 0.8),
    ], [equipo])

    for lado in (-1, 1):
        hombro = (lado * 0.195, 0.03, 1.215)
        codo = (lado * 0.275, 0.22, 1.085)
        muneca = (lado * 0.285, 0.475, 0.975)
        capsula("BrazoSup", hombro, codo, 0.058, cuero)
        capsula("Antebrazo", codo, muneca, 0.050, cuero)
        esfera("CodoProteccion", 0.062, codo, equipo, seg=20, anillos=12)
        esfera("Guante", 0.050, (lado * 0.292, 0.505, 0.965), mats["negro"], seg=20, anillos=12)
        # Hombrera del equipo.
        esfera("Hombrera", 0.075, (lado * 0.20, 0.02, 1.225), equipo,
               escala=(0.9, 1.1, 0.8), seg=20, anillos=12)

        # Pierna: cadera -> rodilla abierta -> bota en la estribera.
        cadera = (lado * 0.13, -0.42, 0.915)
        rodilla = (lado * 0.25, -0.12, 0.755)
        pie = (lado * 0.27, -0.31, 0.455)
        capsula("Muslo", cadera, rodilla, 0.080, cuero)
        capsula("Espinilla", rodilla, pie, 0.060, cuero)
        esfera("RodillaDeslizante", 0.060, (lado * 0.292, -0.095, 0.735), mats["negro"],
               escala=(0.75, 1.0, 1.0), seg=20, anillos=12)
        caja("Bota", (0.115, 0.26, 0.095), (lado * 0.272, -0.335, 0.445), mats["negro"],
             rot=(0.10, 0, lado * 0.06), bisel=0.028)
        caja("FijacionBota", (0.035, 0.055, 0.10), (lado * 0.325, -0.36, 0.44),
             mats["metal"], bisel=0.01)

    # Cuello, casco integral, visor oscuro, mentonera y alerón trasero.
    capsula("Cuello", (0, 0.13, 1.27), (0, 0.21, 1.335), 0.072, mats["negro"])
    esfera("Casco", 0.148, (0, 0.275, 1.385), equipo, escala=(0.94, 1.10, 1.00), seg=28, anillos=16)
    # Visor curvo envolvente.
    filas = []
    for y, z, w in ((0.395, 1.405, 0.080), (0.405, 1.385, 0.115), (0.385, 1.355, 0.100)):
        fila = []
        for k in range(7):
            u = -1 + 2 * k / 6
            fila.append((u * w, y - abs(u) * 0.05, z + 0.012 * (1 - u * u)))
        filas.append(fila)
    superficie("Visor", filas, mats["cristal"])
    caja("Mentonera", (0.20, 0.13, 0.085), (0, 0.36, 1.315), equipo,
         rot=(0.28, 0, 0), bisel=0.032)
    caja("AleroCasco", (0.10, 0.13, 0.028), (0, 0.175, 1.50), mats["secundario"],
         rot=(-0.18, 0, 0), bisel=0.01)
    caja("EntradaCasco", (0.07, 0.03, 0.022), (0, 0.39, 1.45), mats["negro"],
         rot=(-0.25, 0, 0), bisel=0.008)


def construir_moto():
    limpiar()
    mats = materiales_auto((0.10, 0.45, 0.16))  # verde ninja por defecto; el juego lo repinta
    cuerpos = {}
    cuerpos.update(construir_carenado(mats))
    cuerpos.update(construir_deposito_y_cola(mats))
    construir_parte_ciclo(mats)
    construir_piloto(mats)
    # Fusionar detalles por material para reducir draw calls (se conservan las piezas
    # grandes con su propio nombre para no perder el suavizado por objeto).
    from lib_modelos import unir
    grupos = {}
    sueltos = {"Carenado", "MorroCarenado", "Quilla", "Cupula", "Deposito", "Cola",
               "PilotoTorso", "Casco", "Visor", "GuardabarrosDel", "GuardabarrosTras",
               "FranjaPecho"}
    for obj in list(bpy_objects()):
        if obj.name in sueltos:
            continue
        mat = obj.data.materials[0] if obj.data.materials else None
        clave = mat.name if mat else "sin"
        grupos.setdefault(clave, []).append(obj)
    for clave, objetos in grupos.items():
        if len(objetos) > 1:
            unir(objetos, "Detalle_" + clave)
        elif objetos:
            objetos[0].name = "Detalle_" + clave
    suavizar_todo(40)

    # Librea MotoGP: número en los costados del carenado, banda de patrocinador en la
    # quilla, sello en el depósito y placa trasera en el colín.
    piezas_calco = []
    for lado in (-1, 1):
        suf = "D" if lado > 0 else "I"
        piezas_calco.append(calco_lateral(
            "calcoNum" + suf, cuerpos["carenado"], mats, "num", lado,
            0.46, 0.10, 0.42, 0.62, cols=12, rows=8))
        piezas_calco.append(calco_lateral(
            "calcoLat1" + suf, cuerpos["carenado"], mats, "lat1", lado,
            0.40, -0.10, 0.33, 0.42, cols=12, rows=3))
        piezas_calco.append(calco_lateral(
            "calcoTras" + suf, cuerpos["cola"], mats, "tras", lado,
            -0.56, -0.73, 0.83, 0.95, cols=8, rows=6))
    piezas_calco.append(calco_capo(
        "calcoCapo", cuerpos["deposito"], mats, "capo", 0.40, 0.24, -0.12, 0.12, cols=8, rows=6))
    fusionar_calcos(piezas_calco)


def ruedas_preview(mats):
    """Ruedas de maqueta para la captura (no se exportan al GLB)."""
    for x, y, r, ancho in (RUEDA_DEL, RUEDA_TRAS):
        cilindro("NeumaticoPreview", r, ancho, (x, y, r), mats["goma"],
                 rot=(0, math.pi / 2, 0), verts=48)
        cilindro("RinPreview", r * 0.66, ancho + 0.01, (x, y, r), mats["negro"],
                 rot=(0, math.pi / 2, 0), verts=36)
        for lado in (-1, 1):
            toro("AroPreview", r * 0.66, 0.016, (x + lado * (ancho * 0.5 + 0.004), y, r),
                 mats["metal"], rot=(0, math.pi / 2, 0), seg=36, seg_menor=8)
        cilindro("BujePreview", r * 0.18, ancho + 0.02, (x, y, r), mats["metal"],
                 rot=(0, math.pi / 2, 0), verts=24)


def main():
    import bpy
    argumentos = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    con_preview = "--preview" in argumentos
    construir_moto()
    ruta = exportar("motogp")
    if con_preview:
        mats = materiales_auto((0.10, 0.45, 0.16))
        ruedas_preview(mats)
        camara = preparar_render()
        objetivo = (0, 0, 0.78)
        distancia = 5.4
        render_preview("motogp", camara=camara, objetivo=objetivo, distancia=distancia)
        render_preview("motogp", camara=camara, objetivo=objetivo, distancia=distancia,
                       vista="trasera", sufijo="_tras")
    print(f"[modelos] Moto lista: {ruta}")


if __name__ == "__main__":
    main()
