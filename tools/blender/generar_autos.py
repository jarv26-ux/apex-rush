"""Genera carrocerías suaves para los 9 autos del catálogo y las exporta a GLB.

Uso:
    blender -b --python tools/blender/generar_autos.py -- [modelo]

Sin argumentos genera todos. Cada auto se construye con un loft de secciones
transversales (curvas reales), huecos de rueda booleanos, cabina de cristal con
pilares pintados y detalles fusionados por material.
"""

import math
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from lib_modelos import (  # noqa: E402
    SALIDA,
    boolean_diferencia,
    caja,
    cilindro,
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
from lib_calcos import fusionar_calcos, superficie_calco  # noqa: E402


# --------------------------------------------------------------------------- #
# Perfiles y configuración
# --------------------------------------------------------------------------- #

PERFIL_ANCHO = [
    (0.00, 0.91), (0.03, 0.98), (0.10, 1.00), (0.24, 0.99),
    (0.40, 0.94), (0.54, 0.93), (0.68, 0.97), (0.78, 1.00),
    (0.90, 0.95), (0.97, 0.86), (1.00, 0.72),
]
PERFIL_FONDO = [
    (0.00, 0.22), (0.04, 0.16), (0.12, 0.13), (0.30, 0.12),
    (0.70, 0.12), (0.90, 0.16), (1.00, 0.20),
]
PERFIL_CINTURA = [
    (0.00, 0.70), (0.04, 0.75), (0.12, 0.78), (0.30, 0.79),
    (0.70, 0.78), (0.82, 0.76), (0.92, 0.70), (1.00, 0.52),
]


def catmull(keys, t):
    """Interpolación Catmull-Rom 1D para que el perfil no tenga esquinas."""
    t = max(keys[0][0], min(keys[-1][0], t))
    for i in range(len(keys) - 1):
        t0, v0 = keys[i]
        t1, v1 = keys[i + 1]
        if t <= t1 or i == len(keys) - 2:
            if t1 - t0 < 1e-6:
                return v1
            u = (t - t0) / (t1 - t0)
            p0 = keys[max(i - 1, 0)][1]
            p3 = keys[min(i + 2, len(keys) - 1)][1]
            return 0.5 * (
                2 * v0 + (-p0 + v1) * u
                + (2 * p0 - 5 * v0 + 4 * v1 - p3) * u * u
                + (-p0 + 3 * v0 - 3 * v1 + p3) * u * u * u
            )
    return keys[-1][1]


def smoothstep(a, b, x):
    if b <= a:
        return 1.0 if x >= b else 0.0
    u = max(0.0, min(1.0, (x - a) / (b - a)))
    return u * u * (3 - 2 * u)


def config(**kw):
    base = dict(
        largo=4.6, ancho=1.95, alto=1.3, batalla=2.8,
        rueda_del=0.39, rueda_tras=0.40, ancho_rueda_del=0.34, ancho_rueda_tras=0.36,
        cabina_del=0.62, cabina_tras=0.28, techo=1.30,
        cintura_factor=0.72, tumblehome=0.64,
        perfil_ancho=PERFIL_ANCHO, perfil_fondo=PERFIL_FONDO, perfil_cintura=PERFIL_CINTURA,
        aleron="bajo", capo=False, branquias=False,
        faro="angular", piloto="barra", parrilla="deportiva",
        color=(0.55, 0.58, 0.62), escape="doble",
    )
    base.update(kw)
    return base


AUTOS = {
    "lamborghini": config(
        largo=4.6, ancho=2.02, alto=1.16, batalla=2.84,
        rueda_del=0.38, rueda_tras=0.40, techo=1.16, cintura_factor=0.78,
        cabina_del=0.63, cabina_tras=0.32, tumblehome=0.70,
        aleron="alto", branquias=True, faro="angular", piloto="barra",
        perfil_ancho=[(0, 0.93), (0.04, 1.0), (0.14, 1.0), (0.26, 0.97),
                      (0.40, 0.87), (0.55, 0.86), (0.67, 0.94), (0.77, 1.0),
                      (0.87, 0.99), (0.95, 0.88), (1, 0.70)],
        perfil_cintura=[(0, 0.70), (0.04, 0.76), (0.12, 0.80), (0.30, 0.80),
                        (0.70, 0.79), (0.82, 0.76), (0.92, 0.68), (1, 0.47)],
        perfil_fondo=[(0.00, 0.22), (0.04, 0.16), (0.12, 0.13), (0.30, 0.12),
                      (0.70, 0.12), (0.90, 0.15), (1.00, 0.18)],
        color=(0.85, 0.12, 0.07),
    ),
    "mustang": config(
        largo=4.82, ancho=1.96, alto=1.34, batalla=2.90,
        rueda_del=0.40, rueda_tras=0.40, techo=1.34, cintura_factor=0.69,
        cabina_del=0.64, cabina_tras=0.27, tumblehome=0.68,
        aleron="bajo", capo=True, faro="angular", piloto="triple", parrilla="muscle",
        perfil_ancho=[(0, 0.92), (0.03, 0.99), (0.10, 1.0), (0.24, 0.99),
                      (0.38, 0.95), (0.55, 0.94), (0.68, 0.97), (0.80, 1.0),
                      (0.91, 0.96), (0.98, 0.88), (1, 0.74)],
        color=(0.10, 0.32, 0.95),
    ),
    "mercedes": config(
        largo=4.72, ancho=1.94, alto=1.30, batalla=2.90,
        rueda_del=0.39, rueda_tras=0.40, techo=1.30, cintura_factor=0.72,
        cabina_del=0.63, cabina_tras=0.27, tumblehome=0.63,
        aleron="bajo", faro="angular", piloto="barra", parrilla="laminas",
        color=(0.72, 0.75, 0.80),
    ),
    "skyline": config(
        largo=4.60, ancho=1.86, alto=1.36, batalla=2.70,
        rueda_del=0.39, rueda_tras=0.39, techo=1.36, cintura_factor=0.68,
        cabina_del=0.64, cabina_tras=0.27, tumblehome=0.70,
        aleron="alto", branquias=True, faro="angular", piloto="redondo", parrilla="laminas",
        perfil_ancho=[(0, 0.92), (0.03, 0.99), (0.10, 1.0), (0.28, 0.99),
                      (0.44, 0.95), (0.58, 0.95), (0.70, 0.99), (0.82, 1.0),
                      (0.92, 0.96), (0.99, 0.90), (1, 0.78)],
        color=(0.12, 0.34, 0.82),
    ),
    "supra": config(
        largo=4.52, ancho=1.88, alto=1.28, batalla=2.55,
        rueda_del=0.39, rueda_tras=0.39, techo=1.28, cintura_factor=0.71,
        cabina_del=0.64, cabina_tras=0.27, tumblehome=0.65,
        aleron="alto", capo=True, faro="angular", piloto="redondo", parrilla="deportiva",
        color=(0.98, 0.42, 0.02),
    ),
    "porsche": config(
        largo=4.54, ancho=1.90, alto=1.30, batalla=2.45,
        rueda_del=0.38, rueda_tras=0.41, techo=1.30, cintura_factor=0.70,
        cabina_del=0.60, cabina_tras=0.24, tumblehome=0.62,
        aleron="bajo", branquias=True, faro="redondo", piloto="barra", parrilla="deportiva",
        perfil_ancho=[(0, 0.88), (0.03, 0.97), (0.12, 1.0), (0.28, 1.0),
                      (0.45, 0.94), (0.58, 0.94), (0.72, 1.0), (0.84, 0.99),
                      (0.93, 0.92), (1, 0.68)],
        color=(0.90, 0.92, 0.95),
    ),
    "bmw": config(
        largo=4.62, ancho=1.84, alto=1.38, batalla=2.73,
        rueda_del=0.39, rueda_tras=0.39, techo=1.38, cintura_factor=0.67,
        cabina_del=0.64, cabina_tras=0.27, tumblehome=0.70,
        aleron="bajo", faro="angular", piloto="barra", parrilla="doble",
        color=(0.70, 0.73, 0.78),
    ),
    "rx7": config(
        largo=4.42, ancho=1.86, alto=1.23, batalla=2.43,
        rueda_del=0.38, rueda_tras=0.39, techo=1.23, cintura_factor=0.73,
        cabina_del=0.62, cabina_tras=0.26, tumblehome=0.61,
        aleron="bajo", faro="redondo", piloto="redondo", parrilla="deportiva",
        perfil_ancho=[(0, 0.86), (0.03, 0.96), (0.10, 1.0), (0.26, 1.0),
                      (0.42, 0.93), (0.56, 0.93), (0.70, 1.0), (0.84, 0.97),
                      (0.94, 0.86), (1, 0.64)],
        color=(0.98, 0.82, 0.06),
    ),
    "viper": config(
        largo=4.62, ancho=1.94, alto=1.25, batalla=2.45,
        rueda_del=0.39, rueda_tras=0.41, techo=1.25, cintura_factor=0.70,
        cabina_del=0.60, cabina_tras=0.30, tumblehome=0.64,
        aleron="bajo", capo=True, faro="redondo", piloto="redondo", parrilla="deportiva",
        color=(0.10, 0.24, 0.85),
    ),
}


# --------------------------------------------------------------------------- #
# Carrocería
# --------------------------------------------------------------------------- #

def cintura(cfg, t):
    return catmull(cfg["perfil_cintura"], t) * cfg["alto"] * (cfg["cintura_factor"] / 0.78)


def seccion(cfg, t):
    """Sección transversal del cuerpo inferior (14 puntos, de abajo-centro a izquierda).

    Incluye un hombro casi vertical y un estante que marca la línea de cintura; el capó
    queda en valle respecto a las aletas para que la silueta no sea un blob.
    """
    w = cfg["ancho"] * 0.5 * max(0.18, min(1.04, catmull(cfg["perfil_ancho"], t)))
    zb = catmull(cfg["perfil_fondo"], t)
    zt = cintura(cfg, t)
    z_low = zb + 0.12
    z_shoulder = zb + (zt - zb) * 0.52
    x_belt = w * 0.94
    z_hombro = max(z_shoulder + 0.05, zt - 0.085)
    # Capó en valle: las aletas quedan más altas que el centro (aspecto de auto real).
    valle = 0.045 + 0.010 * (1.0 - t)
    return [
        (0.0, zb),
        (w * 0.80, zb),
        (w * 0.985, z_low),
        (w, z_shoulder),
        (w * 0.995, z_hombro),
        (x_belt, zt),
        (x_belt * 0.62, zt - valle * 0.35),
        (0.0, zt - valle),
        (-x_belt * 0.62, zt - valle * 0.35),
        (-x_belt, zt),
        (-w * 0.995, z_hombro),
        (-w, z_shoulder),
        (-w * 0.985, z_low),
        (-w * 0.80, zb),
    ]


def construir_cuerpo(cfg, mats):
    pasos = 72
    secciones = []
    for i in range(pasos):
        t = i / (pasos - 1)
        y = -cfg["largo"] * 0.5 + t * cfg["largo"]
        secciones.append([(x, y, z) for x, z in seccion(cfg, t)])
    def indice_cuerpo(i, j):
        # Franja central (capó, cubierta trasera) en el segundo color del equipo.
        return 1 if j in (6, 7) else 0

    cuerpo = loft(
        "Carroceria", secciones, [mats["carroceria"], mats["secundario"]],
        fn_material=indice_cuerpo, cerrar=True,
    )

    # Huecos de rueda: cilindro transversal restado en cada eje.
    for y, radio in ((cfg["batalla"] * 0.5, cfg["rueda_del"]),
                     (-cfg["batalla"] * 0.5, cfg["rueda_tras"])):
        cortador = cilindro(
            "CorteRueda", radio + 0.025, cfg["ancho"] + 0.5,
            (0, y, radio), mats["negro"], rot=(0, math.pi / 2, 0), verts=56,
        )
        boolean_diferencia(cuerpo, cortador)

    # Pasadizo interior oscuro para que no se vea el otro lado por el hueco.
    for y, radio in ((cfg["batalla"] * 0.5, cfg["rueda_del"]),
                     (-cfg["batalla"] * 0.5, cfg["rueda_tras"])):
        pasadizo = cilindro(
            "Pasadizo", radio + 0.012, cfg["ancho"] - 0.10,
            (0, y, radio), mats["negro"], rot=(0, math.pi / 2, 0), verts=44,
        )
        suavizar(pasadizo, 40)

    suavizar(cuerpo, 42)
    return cuerpo


def construir_cabina(cfg, mats):
    """Cúpula de cristal con techo pintado y pilares A/C del color de la carrocería."""
    pasos = 48
    y_del = -cfg["largo"] * 0.5 + cfg["cabina_del"] * cfg["largo"]
    y_tras = -cfg["largo"] * 0.5 + cfg["cabina_tras"] * cfg["largo"]
    secciones = []
    for i in range(pasos):
        u = i / (pasos - 1)
        y = y_del + (y_tras - y_del) * u
        t = (y + cfg["largo"] * 0.5) / cfg["largo"]
        # La base de la cabina baja al valle del capó para no quedar flotando.
        zb = cintura(cfg, t) - 0.048
        alto_cabina = max(0.012, cfg["techo"] - zb)
        perfil = smoothstep(0.0, 0.34, u) * smoothstep(0.0, 0.30, 1.0 - u)
        h = max(0.012, alto_cabina * perfil)
        ancho_cuerpo = cfg["ancho"] * 0.5 * max(0.18, min(1.04, catmull(cfg["perfil_ancho"], t)))
        wb = ancho_cuerpo * 0.905 * (0.97 - 0.05 * abs(2 * u - 1))
        wr = wb * cfg["tumblehome"]
        secciones.append([
            (-wb, y, zb),
            (-wb * 0.995, y, zb + h * 0.26),
            (-wr, y, zb + h * 0.84),
            (-wr * 0.52, y, zb + h * 0.985),
            (0.0, y, zb + h),
            (wr * 0.52, y, zb + h * 0.985),
            (wr, y, zb + h * 0.84),
            (wb * 0.995, y, zb + h * 0.26),
            (wb, y, zb),
        ])

    def indice_material(i, j):
        u = (i + 0.5) / (pasos - 1)
        # Parabrisas, luna trasera y laterales; techo y pilares pintados.
        if u < 0.30 or u > 0.80:
            return 1
        if 0.30 <= u < 0.35 or 0.75 < u <= 0.80:
            return 0
        if j in (0, 1, 6, 7):
            return 1
        # Techo (incluidos hombros del techo) en el segundo color del equipo.
        if j in (2, 3, 4, 5):
            return 2
        return 0

    cabina = loft(
        "Cabina", secciones, [mats["carroceria"], mats["cristal"], mats["secundario"]],
        fn_material=indice_material, cerrar=False,
    )
    suavizar(cabina, 50)
    return cabina


# --------------------------------------------------------------------------- #
# Detalles
# --------------------------------------------------------------------------- #

def faros(cfg, mats, piezas):
    y = cfg["largo"] * 0.5 - 0.24
    z = cintura(cfg, 0.94) - 0.10
    x = cfg["ancho"] * 0.30
    if cfg["faro"] == "redondo":
        for lado in (-1, 1):
            piezas.append(cilindro("Faro", 0.105, 0.10, (lado * x, y, z), mats["faro"],
                                   rot=(math.pi / 2, 0, 0), verts=28))
            piezas.append(toro("AroFaro", 0.125, 0.018, (lado * x, y + 0.01, z), mats["metal"],
                               rot=(math.pi / 2, 0, 0), seg=28, seg_menor=8))
    elif cfg["faro"] == "barra":
        piezas.append(caja("Faro", (cfg["ancho"] * 0.72, 0.05, 0.055), (0, y, z), mats["faro"], bisel=0.01))
    else:
        for lado in (-1, 1):
            piezas.append(caja("Faro", (0.44, 0.07, 0.055), (lado * x, y, z), mats["faro"],
                               rot=(0, 0, lado * 0.22), bisel=0.014))
            piezas.append(caja("MarcoFaro", (0.56, 0.06, 0.16), (lado * x, y - 0.035, z - 0.005),
                               mats["negro"], rot=(0, 0, lado * 0.22), bisel=0.012))
            piezas.append(caja("LuzDiurna", (0.07, 0.06, 0.155), (lado * (x + 0.25), y + 0.045, z - 0.02),
                               mats["faro"], rot=(0.38, 0, lado * 0.22), bisel=0.01))


def pilotos(cfg, mats, piezas):
    # Por detrás del plano de la cola: si no, la carrocería los tapa.
    y = -cfg["largo"] * 0.5 - 0.035
    z = cintura(cfg, 0.06) - 0.08
    if cfg["piloto"] == "redondo":
        for lado in (-1, 1):
            piezas.append(cilindro("Piloto", 0.105, 0.06, (lado * cfg["ancho"] * 0.30, y, z),
                                   mats["piloto"], rot=(math.pi / 2, 0, 0), verts=24))
    elif cfg["piloto"] == "triple":
        for lado in (-1, 1):
            for k in (-1, 0, 1):
                piezas.append(caja("Piloto", (0.085, 0.05, 0.22),
                                   (lado * (cfg["ancho"] * 0.30 + k * 0.105), y, z),
                                   mats["piloto"], bisel=0.008))
    else:
        piezas.append(caja("Piloto", (cfg["ancho"] * 0.78, 0.05, 0.07), (0, y, z),
                           mats["piloto"], bisel=0.012))


def parrilla(cfg, mats, piezas):
    y = cfg["largo"] * 0.5 - 0.005
    z = cintura(cfg, 0.99) * 0.52
    if cfg["parrilla"] == "doble":
        for lado in (-1, 1):
            piezas.append(caja("Parrilla", (0.30, 0.07, 0.24), (lado * 0.20, y, z),
                               mats["negro"], bisel=0.025))
    elif cfg["parrilla"] == "muscle":
        ancho = cfg["ancho"] * 0.58
        piezas.append(caja("Parrilla", (ancho, 0.07, 0.20), (0, y, z + 0.03), mats["negro"], bisel=0.02))
        piezas.append(caja("BarraParrilla", (ancho * 0.96, 0.03, 0.045), (0, y + 0.02, z + 0.03),
                           mats["metal"], bisel=0.005))
        for lado in (-1, 1):
            piezas.append(cilindro("Antiniebla", 0.065, 0.05,
                                   (lado * ancho * 0.34, y + 0.015, z + 0.03),
                                   mats["faro"], rot=(math.pi / 2, 0, 0), verts=20))
            piezas.append(caja("TomaInferior", (cfg["ancho"] * 0.18, 0.06, 0.11),
                               (lado * cfg["ancho"] * 0.33, y - 0.005, z - 0.07),
                               mats["negro"], bisel=0.02))
    else:
        ancho = cfg["ancho"] * (0.32 if cfg["parrilla"] == "deportiva" else 0.46)
        piezas.append(caja("Parrilla", (ancho, 0.07, 0.19), (0, y, z), mats["negro"], bisel=0.02))
        if cfg["parrilla"] == "laminas":
            for k in range(-3, 4):
                piezas.append(caja("Lama", (0.028, 0.04, 0.20), (k * ancho / 7.5, y + 0.01, z),
                                   mats["metal"], bisel=0.006))
        elif cfg["parrilla"] == "deportiva":
            for lado in (-1, 1):
                piezas.append(caja("TomaDelantera", (cfg["ancho"] * 0.265, 0.09, 0.23),
                                   (lado * cfg["ancho"] * 0.335, y - 0.012, z + 0.025),
                                   mats["negro"], rot=(-0.12, 0, lado * 0.10), bisel=0.016))
                piezas.append(caja("SeparadorToma", (0.03, 0.05, 0.22),
                                   (lado * cfg["ancho"] * 0.335, y + 0.028, z + 0.025),
                                   mats["carroceria"], rot=(-0.12, 0, lado * 0.10), bisel=0.008))
            piezas.append(caja("BarraParrilla", (ancho * 0.96, 0.03, 0.035), (0, y + 0.02, z),
                               mats["metal"], bisel=0.005))
        else:
            piezas.append(caja("BarraParrilla", (ancho * 0.96, 0.03, 0.035), (0, y + 0.02, z),
                               mats["metal"], bisel=0.005))


def aleron_airfoil(nombre, ancho, cuerda, pos, mat, angulo=0.10):
    """Alerón con perfil alar real (extruido a lo ancho), no una tabla plana."""
    perfil = [
        (0.00, 0.000), (0.04, 0.022), (0.14, 0.040), (0.32, 0.048),
        (0.55, 0.040), (0.78, 0.024), (0.96, 0.008), (1.00, 0.000),
        (0.85, -0.006), (0.60, -0.014), (0.32, -0.020), (0.12, -0.018), (0.03, -0.010),
    ]
    ca, sa = math.cos(angulo), math.sin(angulo)
    x0, y0, z0 = pos
    secciones = []
    for x in (x0 - ancho * 0.5, x0 + ancho * 0.5):
        secciones.append([
            (x, y0 - u * cuerda * ca - v * sa, z0 + u * cuerda * sa + v * ca)
            for u, v in perfil
        ])
    obj = loft(nombre, secciones, [mat], cerrar=True)
    suavizar(obj, 50)
    return obj


def agregar_detalles(cfg, mats):
    piezas = []
    y_frente = cfg["largo"] * 0.5
    y_atras = -cfg["largo"] * 0.5
    ancho = cfg["ancho"]

    faros(cfg, mats, piezas)
    pilotos(cfg, mats, piezas)
    parrilla(cfg, mats, piezas)

    # Splitter, faldones y difusor.
    piezas.append(caja("Splitter", (ancho * 0.94, 0.34, 0.055), (0, y_frente - 0.20, 0.155),
                       mats["secundario"], bisel=0.012))
    largo_faldon = cfg["batalla"] - 0.42
    for lado in (-1, 1):
        piezas.append(caja("Faldon", (0.10, largo_faldon, 0.13),
                           (lado * ancho * 0.43, 0, 0.19), mats["secundario"], bisel=0.025))
    piezas.append(caja("Difusor", (ancho * 0.86, 0.32, 0.15), (0, y_atras + 0.13, 0.19),
                       mats["secundario"], bisel=0.02))
    for k in (-2, -1, 0, 1, 2):
        piezas.append(caja("AletaDifusor", (0.035, 0.30, 0.13),
                           (k * ancho * 0.15, y_atras + 0.13, 0.18), mats["negro"], bisel=0.006))
    # Panel trasero oscuro entre pilotos y difusor (rompe la cara plana de la cola).
    piezas.append(caja("PanelTrasero", (ancho * 0.76, 0.05, 0.23), (0, y_atras - 0.018, 0.53),
                       mats["negro"], bisel=0.02))
    for k in (-2, -1, 0, 1, 2):
        piezas.append(caja("RejillaTrasera", (0.03, 0.03, 0.19),
                           (k * ancho * 0.12, y_atras - 0.045, 0.53), mats["metal"], bisel=0.005))

    # Alerón trasero.
    if cfg["aleron"] == "alto":
        z_aleron = cfg["alto"] * 0.95
        y_aleron = y_atras + 0.36
        piezas.append(aleron_airfoil("Aleron", ancho * 0.86, 0.36, (0, y_aleron, z_aleron),
                                     mats["secundario"], angulo=0.11))
        for lado in (-1, 1):
            piezas.append(caja("SoporteAleron", (0.045, 0.16, 0.30),
                               (lado * ancho * 0.30, y_aleron - 0.14, z_aleron - 0.17),
                               mats["negro"], rot=(0.11, 0, 0), bisel=0.008))
            piezas.append(caja("AletaAleron", (0.032, 0.36, 0.14),
                               (lado * ancho * 0.43, y_aleron - 0.15, z_aleron + 0.035),
                               mats["secundario"], rot=(0.11, 0, 0), bisel=0.01))
    elif cfg["aleron"] == "bajo":
        y_aleron = y_atras + 0.14
        piezas.append(aleron_airfoil("Aleron", ancho * 0.84, 0.20, (0, y_aleron, cfg["alto"] * 0.80),
                                     mats["secundario"], angulo=0.14))

    # Espejos laterales (junto al pilar A, no flotando fuera de la carrocería).
    y_espejo = -cfg["largo"] * 0.5 + cfg["cabina_del"] * cfg["largo"] + 0.06
    t_espejo = (y_espejo + cfg["largo"] * 0.5) / cfg["largo"]
    w_espejo = ancho * 0.5 * catmull(cfg["perfil_ancho"], t_espejo)
    z_espejo = cintura(cfg, t_espejo) + 0.09
    for lado in (-1, 1):
        piezas.append(caja("Espejo", (0.115, 0.17, 0.07),
                           (lado * (w_espejo + 0.055), y_espejo, z_espejo),
                           mats["carroceria"], rot=(0, lado * 0.12, 0), bisel=0.025))
        piezas.append(caja("CristalEspejo", (0.012, 0.13, 0.05),
                           (lado * (w_espejo + 0.005), y_espejo - 0.005, z_espejo),
                           mats["cristal"], rot=(0, lado * 0.12, 0), bisel=0.005))
        piezas.append(caja("PieEspejo", (0.09, 0.03, 0.03),
                           (lado * (w_espejo + 0.015), y_espejo, z_espejo - 0.025),
                           mats["negro"], bisel=0.006))

    # Tomas de aire del capó y branquias laterales.
    if cfg["capo"]:
        z_capo = cintura(cfg, 0.72) + 0.02
        piezas.append(caja("TomaCapo", (0.52, 0.62, 0.075), (0, cfg["largo"] * 0.19, z_capo),
                           mats["secundario"], bisel=0.035))
        piezas.append(caja("BocaToma", (0.38, 0.08, 0.035), (0, cfg["largo"] * 0.19 + 0.30, z_capo),
                           mats["negro"], bisel=0.01))
    if cfg["branquias"]:
        y_vent = -0.42
        t_vent = (y_vent + cfg["largo"] * 0.5) / cfg["largo"]
        w_vent = ancho * 0.5 * catmull(cfg["perfil_ancho"], t_vent)
        z_vent = cintura(cfg, t_vent) * 0.74
        for lado in (-1, 1):
            piezas.append(caja("Branquia", (0.035, 0.56, 0.16),
                               (lado * (w_vent - 0.006), y_vent, z_vent),
                               mats["negro"], rot=(0.10, 0, 0), bisel=0.012))
            piezas.append(caja("LabioBranquia", (0.04, 0.62, 0.032),
                               (lado * (w_vent + 0.004), y_vent, z_vent + 0.10),
                               mats["carroceria"], rot=(0.10, 0, 0), bisel=0.01))
            piezas.append(caja("CostillaBranquia", (0.038, 0.54, 0.022),
                               (lado * (w_vent + 0.001), y_vent, z_vent),
                               mats["carroceria"], rot=(0.10, 0, 0), bisel=0.006))

    # Escapes.
    if cfg["escape"] == "central":
        posiciones = [0.0]
    elif cfg["escape"] == "cuadruple":
        posiciones = [-0.55, -0.30, 0.30, 0.55]
    else:
        posiciones = [-0.34, 0.34]
    for x in posiciones:
        piezas.append(cilindro("Escape", 0.06, 0.17, (x, y_atras - 0.03, 0.36), mats["metal"],
                               rot=(math.pi / 2, 0, 0), verts=22))
        piezas.append(cilindro("BocaEscape", 0.044, 0.03, (x, y_atras - 0.11, 0.36), mats["negro"],
                               rot=(math.pi / 2, 0, 0), verts=18))

    # Fusionar por material para reducir draw calls.
    grupos = {}
    for obj in piezas:
        if obj is None:
            continue
        mat = obj.data.materials[0] if obj.data.materials else None
        clave = mat.name if mat else "sin"
        grupos.setdefault(clave, []).append(obj)
    for clave, objetos in grupos.items():
        unir(objetos, "Detalle_" + clave)


# --------------------------------------------------------------------------- #
# Calcomanías conformes (atlas de librea)
# --------------------------------------------------------------------------- #

def _x_lateral(cfg, y, z):
    """Coordenada |x| de la pared lateral de la carrocería a la altura z."""
    t = max(0.0, min(1.0, (y + cfg["largo"] * 0.5) / cfg["largo"]))
    pts = seccion(cfg, t)
    tramos = sorted((pts[k][1], abs(pts[k][0])) for k in (2, 3, 4, 5))
    if z <= tramos[0][0]:
        return tramos[0][1]
    for (z0, x0), (z1, x1) in zip(tramos, tramos[1:]):
        if z0 <= z <= z1:
            return x0 + (x1 - x0) * ((z - z0) / (z1 - z0))
    return tramos[-1][1]


def _z_superior(cfg, y, x):
    """Altura de la superficie superior (capó/cubierta) en (y, x)."""
    t = max(0.0, min(1.0, (y + cfg["largo"] * 0.5) / cfg["largo"]))
    pts = seccion(cfg, t)
    x6, z6 = pts[6]
    z7 = pts[7][1]
    ax = abs(x)
    if ax >= x6:
        return z6
    return z7 + (z6 - z7) * (ax / x6)


def _perfil_techo(cfg, y):
    """Base, altura y semiancho del techo de la cabina en la coordenada y."""
    y_atras = -cfg["largo"] * 0.5
    y_del = y_atras + cfg["cabina_del"] * cfg["largo"]
    y_tras = y_atras + cfg["cabina_tras"] * cfg["largo"]
    u = max(0.0, min(1.0, (y_del - y) / (y_del - y_tras)))
    t = (y + cfg["largo"] * 0.5) / cfg["largo"]
    zb = cintura(cfg, t) - 0.048
    alto_cabina = max(0.012, cfg["techo"] - zb)
    perfil = smoothstep(0.0, 0.34, u) * smoothstep(0.0, 0.30, 1.0 - u)
    h = max(0.012, alto_cabina * perfil)
    w = cfg["ancho"] * 0.5 * max(0.18, min(1.04, catmull(cfg["perfil_ancho"], t)))
    wb = w * 0.905 * (0.97 - 0.05 * abs(2 * u - 1))
    return zb, h, wb * cfg["tumblehome"]


def _z_techo(cfg, y, x):
    """Altura de la chapa del techo en (y, x) (misma cúpula que construir_cabina)."""
    zb, h, wr = _perfil_techo(cfg, y)
    ax = abs(x)
    if ax <= wr * 0.52:
        return zb + h * (1.0 - 0.015 * (ax / max(1e-6, wr * 0.52)))
    if ax <= wr:
        u = (ax - wr * 0.52) / max(1e-6, wr * 0.48)
        return zb + h * (0.985 - 0.145 * u)
    return zb + h * 0.84


def _calco_lateral(cfg, mats, nombre, celda, lado, y_centro, z_centro, ancho, alto):
    """Panel en la pared lateral; el arte se lee de izquierda a derecha desde fuera."""
    y_tras, y_del = y_centro - ancho * 0.5, y_centro + ancho * 0.5
    z_top, z_bot = z_centro + alto * 0.5, z_centro - alto * 0.5

    def punto(a, b):
        y = y_tras + a * ancho if lado > 0 else y_del - a * ancho
        z = z_top - b * alto
        return (lado * _x_lateral(cfg, y, z), y, z)

    return superficie_calco(nombre, punto, 14, 8, celda, mats["calco"],
                            hint=(lado, 0.0, 0.0), offset=0.008)


def _calco_capo(cfg, mats, y_centro, ancho, largo):
    """Badge del capó: se lee de pie frente al vehículo (arriba hacia el parabrisas)."""
    x_der, y_tras = ancho * 0.5, y_centro - largo * 0.5

    def punto(a, b):
        x = x_der - a * ancho
        y = y_tras + b * largo
        return (x, y, _z_superior(cfg, y, x))

    return superficie_calco("calcoCapo", punto, 10, 7, "capo", mats["calco"],
                            hint=(0.0, 0.0, 1.0), offset=0.008)


def _calco_tras(cfg, mats, y_centro, ancho, largo):
    """Badge de la cubierta trasera: se lee desde atrás/jaula de cámara."""
    x_izq, y_del = -ancho * 0.5, y_centro + largo * 0.5

    def punto(a, b):
        x = x_izq + a * ancho
        y = y_del - b * largo
        return (x, y, _z_superior(cfg, y, x))

    return superficie_calco("calcoTras", punto, 10, 7, "tras", mats["calco"],
                            hint=(0.0, 0.0, 1.0), offset=0.008)


def _calco_techo(cfg, mats, y_centro, ancho, largo):
    """Número de techo: se lee desde la cámara persecutoria (arriba hacia el morro)."""
    x_izq, y_del = -ancho * 0.5, y_centro + largo * 0.5

    def punto(a, b):
        x = x_izq + a * ancho
        y = y_del - b * largo
        return (x, y, _z_techo(cfg, y, x))

    return superficie_calco("calcoTecho", punto, 10, 7, "num2", mats["calco"],
                            hint=(0.0, 0.0, 1.0), offset=0.008)


def construir_calcos(cfg, mats):
    """Añade la librea conforme al auto: número en puertas y techo, patrocinadores y badges."""
    piezas = []
    largo = cfg["largo"]
    y_atras = -largo * 0.5
    y_del_cab = y_atras + cfg["cabina_del"] * largo
    y_tras_cab = y_atras + cfg["cabina_tras"] * largo

    # Zona de puerta libre de pasos de rueda (a la altura del centro de rueda).
    lo = -cfg["batalla"] * 0.5 + cfg["rueda_tras"] + 0.06
    hi = cfg["batalla"] * 0.5 - cfg["rueda_del"] - 0.06
    # Número de puertas y patrocinador inferior, delante de las branquias.
    ancho_num, alto_num = 0.526, 0.37
    y_num, z_num = 0.21, 0.66
    ancho_lat1, alto_lat1 = 0.52, 0.195
    z_lat1 = z_num - alto_num * 0.5 - 0.012 - alto_lat1 * 0.5
    # Patrocinador trasero, entre el número y el paso de rueda trasero.
    ancho_lat2, alto_lat2 = 0.52, 0.195
    y_lat2 = (lo + 0.03 - 0.09) * 0.5
    z_lat2 = 0.425
    for lado in (-1, 1):
        sufijo = "D" if lado > 0 else "I"
        piezas.append(_calco_lateral(cfg, mats, "calcoNum" + sufijo, "num", lado,
                                     y_num, z_num, ancho_num, alto_num))
        piezas.append(_calco_lateral(cfg, mats, "calcoLat1" + sufijo, "lat1", lado,
                                     y_num, z_lat1, ancho_lat1, alto_lat1))
        piezas.append(_calco_lateral(cfg, mats, "calcoLat2" + sufijo, "lat2", lado,
                                     y_lat2, z_lat2, ancho_lat2, alto_lat2))

    # Número de techo (estilo NASCAR/F1), legible desde la cámara persecutoria.
    y_techo = y_del_cab + 0.54 * (y_tras_cab - y_del_cab)
    piezas.append(_calco_techo(cfg, mats, y_techo, 0.46, 0.3235))

    # Badge del capó (delante de la toma de aire si el modelo la lleva).
    if cfg["capo"]:
        y_capo = max(y_del_cab + 0.55, largo * 0.19 + 0.31 + 0.22)
    else:
        y_capo = y_del_cab + 0.55
    piezas.append(_calco_capo(cfg, mats, y_capo, 0.66, 0.66 * 192.0 / 512.0))

    # Badge de la cubierta trasera (delante del alerón y detrás de la luneta).
    if cfg["aleron"] == "alto":
        y_lim_tras = y_atras + 0.36 + 0.05
    else:
        y_lim_tras = y_atras + 0.14 + 0.05
    y_lim_del = y_tras_cab - 0.07
    y_tras_badge = (y_lim_tras + y_lim_del) * 0.5
    piezas.append(_calco_tras(cfg, mats, y_tras_badge, 0.66, 0.66 * 192.0 / 512.0))
    return fusionar_calcos(piezas)


def ruedas_preview(cfg, mats, x=0.90):
    """Ruedas de maqueta solo para la captura de revisión (no se exportan al GLB)."""
    for y, r, w in ((cfg["batalla"] * 0.5, cfg["rueda_del"], cfg["ancho_rueda_del"]),
                    (-cfg["batalla"] * 0.5, cfg["rueda_tras"], cfg["ancho_rueda_tras"])):
        for lado in (-1, 1):
            cx = lado * x
            cilindro("NeumaticoPreview", r, w, (cx, y, r), mats["goma"],
                     rot=(0, math.pi / 2, 0), verts=48)
            cilindro("RinPreview", r * 0.64, w + 0.012, (cx, y, r), mats["negro"],
                     rot=(0, math.pi / 2, 0), verts=36)
            cara = cx + lado * (w * 0.5 + 0.010)
            for k in range(10):
                a = k * math.pi / 5
                caja("RayoPreview", (0.022, r * 0.60, 0.058),
                     (cara, y + math.cos(a) * r * 0.30, r + math.sin(a) * r * 0.30),
                     mats["metal"], rot=(a, 0, 0), bisel=0.008)
            cilindro("BujePreview", r * 0.17, w + 0.03, (cx, y, r), mats["metal"],
                     rot=(0, math.pi / 2, 0), verts=28)
            toro("AroPreview", r * 0.64, 0.018, (cx + lado * w * 0.5, y, r), mats["metal"],
                 rot=(0, math.pi / 2, 0), seg=36, seg_menor=8)


def generar_auto(nombre, cfg, con_preview=False):
    limpiar()
    mats = materiales_auto(cfg["color"])
    construir_cuerpo(cfg, mats)
    construir_cabina(cfg, mats)
    agregar_detalles(cfg, mats)
    construir_calcos(cfg, mats)
    ruta = exportar(nombre)
    if con_preview:
        ruedas_preview(cfg, mats)
        camara = preparar_render()
        objetivo = (0, 0, cfg["alto"] * 0.42)
        distancia = cfg["largo"] * 2.2
        render_preview(nombre, camara=camara, objetivo=objetivo, distancia=distancia)
        render_preview(nombre, camara=camara, objetivo=objetivo, distancia=distancia,
                       vista="trasera", sufijo="_tras")
    return ruta


def main():
    argumentos = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    con_preview = "--preview" in argumentos
    argumentos = [a for a in argumentos if not a.startswith("--")]
    nombres = argumentos or list(AUTOS.keys())
    for nombre in nombres:
        if nombre not in AUTOS:
            print(f"[autos] Modelo desconocido: {nombre}")
            continue
        generar_auto(nombre, AUTOS[nombre], con_preview=con_preview)


if __name__ == "__main__":
    main()
