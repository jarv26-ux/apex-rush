"""Genera las carrocerías de los autos del juego en Blender y las exporta a GLB.

Uso:
    blender -b --python tools/blender/generar_vehiculos.py

Convención de Blender: +X derecha, +Y hacia delante, +Z arriba, origen en el suelo.
El exportador glTF convierte a Y-arriba; el juego gira el nodo raíz para que +Z sea
el morro (ver src/graphics/ModelosGLB.ts).

Las ruedas NO se exportan: se crean en Babylon para poder animarlas (giro y dirección).
"""

import math
import os

import bpy

SALIDA = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "public",
    "assets",
    "modelos",
)


# --------------------------------------------------------------------------- #
# Utilidades
# --------------------------------------------------------------------------- #

def limpiar():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(nombre, color, metallic=0.0, roughness=0.5, emision=None, alfa=1.0):
    """Crea un Principled BSDF compatible con la exportación glTF."""
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nodos = m.node_tree.nodes
    bsdf = nodos.get("Principled BSDF")
    if bsdf is None:
        bsdf = nodos.new("ShaderNodeBsdfPrincipled")
        salida = nodos.get("Material Output")
        m.node_tree.links.new(bsdf.outputs["BSDF"], salida.inputs["Surface"])
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.7
        bsdf.inputs["Coat Roughness"].default_value = 0.08
    if emision is not None:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emision, 1.0)
            bsdf.inputs["Emission Strength"].default_value = 3.0
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emision, 1.0)
    if alfa < 1.0:
        bsdf.inputs["Alpha"].default_value = alfa
        m.blend_method = "BLEND"
        m.show_transparent_back = False
    return m


def aplicar_bisel(obj, ancho=0.02, segmentos=2):
    mod = obj.modifiers.new("Bisel", "BEVEL")
    mod.width = ancho
    mod.segments = segmentos
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(35)
    try:
        mod.harden_normals = True
    except AttributeError:
        pass
    normal = obj.modifiers.new("Normales", "WEIGHTED_NORMAL")
    normal.keep_sharp = True
    return obj


def suavizar(obj):
    for poligono in obj.data.polygons:
        poligono.use_smooth = True


def registrar(obj, root):
    obj.parent = root
    return obj


def caja(nombre, tam, pos, mat, root, rot=(0, 0, 0), bisel=0.015):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos, rotation=rot)
    obj = bpy.context.active_object
    obj.name = nombre
    obj.scale = tam
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    aplicar_bisel(obj, bisel, 2)
    suavizar(obj)
    return registrar(obj, root)


def cilindro(nombre, radio, profundidad, pos, mat, root, eje="X", vertices=28):
    rot = (0, math.pi / 2, 0) if eje == "X" else (0, 0, 0)
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radio, depth=profundidad, location=pos, rotation=rot
    )
    obj = bpy.context.active_object
    obj.name = nombre
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    obj.data.materials.append(mat)
    aplicar_bisel(obj, 0.008, 1)
    suavizar(obj)
    return registrar(obj, root)


def loft(nombre, secciones, mat, root, bisel=0.02):
    """Carrocería a partir de secciones transversales de 8 puntos.

    Cada sección es (y, medio_ancho, z_fondo, z_arriba).
    """
    vertices = []
    for (y, w, zb, zt) in secciones:
        alto = max(0.001, zt - zb)
        pts = [
            (-w * 0.82, zb),
            (-w, zb + alto * 0.18),
            (-w * 0.94, zt - alto * 0.18),
            (-w * 0.58, zt),
            (w * 0.58, zt),
            (w * 0.94, zt - alto * 0.18),
            (w, zb + alto * 0.18),
            (w * 0.82, zb),
        ]
        for (x, z) in pts:
            vertices.append((x, y, z))
    caras = []
    n = len(secciones)
    for i in range(n - 1):
        base = i * 8
        siguiente = (i + 1) * 8
        for j in range(8):
            k = (j + 1) % 8
            caras.append((base + j, base + k, siguiente + k, siguiente + j))
    # Tapas delantera y trasera.
    caras.append(tuple(range(7, -1, -1)))
    ultimo = (n - 1) * 8
    caras.append(tuple(ultimo + j for j in range(8)))

    malla = bpy.data.meshes.new(nombre)
    malla.from_pydata(vertices, [], caras)
    malla.update()
    obj = bpy.data.objects.new(nombre, malla)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    aplicar_bisel(obj, bisel, 2)
    suavizar(obj)
    return registrar(obj, root)


def faro(nombre, tam, pos, mat, root, rot=(0, 0, 0)):
    return caja(nombre, tam, pos, mat, root, rot, 0.008)


# --------------------------------------------------------------------------- #
# Autos
# --------------------------------------------------------------------------- #

def construir_lamborghini(root, mats):
    """Wedge bajo y ancho, inspirado en un Huracán STO."""
    loft(
        "carroceria",
        [
            (-2.30, 0.86, 0.38, 0.92),
            (-2.05, 0.98, 0.30, 1.00),
            (-1.55, 1.02, 0.24, 1.02),
            (-0.70, 1.00, 0.22, 0.98),
            (0.20, 0.98, 0.22, 0.92),
            (1.05, 0.96, 0.22, 0.82),
            (1.80, 0.90, 0.24, 0.68),
            (2.20, 0.78, 0.30, 0.54),
            (2.32, 0.66, 0.36, 0.46),
        ],
        mats["carroceria"],
        root,
    )
    # Cabina de cristal con techo pintado.
    loft(
        "cabina",
        [
            (-1.35, 0.62, 0.94, 1.02),
            (-0.95, 0.70, 0.96, 1.20),
            (-0.10, 0.72, 0.96, 1.26),
            (0.55, 0.68, 0.94, 1.18),
            (0.95, 0.58, 0.92, 1.00),
        ],
        mats["cristal"],
        root,
        bisel=0.012,
    )
    loft(
        "techo",
        [
            (-1.20, 0.52, 1.16, 1.20),
            (-0.20, 0.58, 1.22, 1.27),
            (0.45, 0.50, 1.15, 1.19),
        ],
        mats["carroceria"],
        root,
        bisel=0.01,
    )
    # Splitter, faldones y difusor.
    caja("splitter", (2.02, 0.30, 0.06), (0, 2.22, 0.28), mats["secundario"], root)
    caja("difusor", (1.86, 0.30, 0.16), (0, -2.28, 0.34), mats["secundario"], root)
    caja("faldonIzq", (0.08, 2.55, 0.14), (-1.00, 0.05, 0.28), mats["secundario"], root)
    caja("faldonDer", (0.08, 2.55, 0.14), (1.00, 0.05, 0.28), mats["secundario"], root)
    # Alerón trasero.
    caja("aleron", (1.92, 0.38, 0.05), (0, -2.12, 1.12), mats["secundario"], root)
    caja("soporteIzq", (0.06, 0.16, 0.24), (-0.62, -2.10, 0.98), mats["negro"], root)
    caja("soporteDer", (0.06, 0.16, 0.24), (0.62, -2.10, 0.98), mats["negro"], root)
    # Tomas de aire laterales.
    caja("tomaIzq", (0.10, 0.46, 0.26), (-0.98, -0.55, 0.66), mats["negro"], root, (0, 0, 0.10))
    caja("tomaDer", (0.10, 0.46, 0.26), (0.98, -0.55, 0.66), mats["negro"], root, (0, 0, -0.10))
    # Faros en Y y pilotos.
    faro("faroIzq", (0.44, 0.06, 0.07), (-0.52, 2.30, 0.52), mats["luzBlanca"], root)
    faro("faroDer", (0.44, 0.06, 0.07), (0.52, 2.30, 0.52), mats["luzBlanca"], root)
    faro("pilotoIzq", (0.46, 0.05, 0.08), (-0.52, -2.31, 0.78), mats["luzRoja"], root)
    faro("pilotoDer", (0.46, 0.05, 0.08), (0.52, -2.31, 0.78), mats["luzRoja"], root)
    # Espejos.
    caja("espejoIzq", (0.16, 0.10, 0.08), (-0.86, 0.62, 0.98), mats["secundario"], root)
    caja("espejoDer", (0.16, 0.10, 0.08), (0.86, 0.62, 0.98), mats["secundario"], root)
    # Huecos de rueda oscuros (las ruedas reales las pone Babylon).
    for lado in (-1, 1):
        for y in (1.42, -1.42):
            cilindro("hueco", 0.44, 0.30, (lado * 0.92, y, 0.38), mats["negro"], root, "X", 24)


def construir_mustang(root, mats):
    """Muscle car con capó largo y fastback."""
    loft(
        "carroceria",
        [
            (-2.42, 0.92, 0.34, 0.94),
            (-2.15, 1.00, 0.28, 1.00),
            (-1.55, 1.02, 0.24, 1.02),
            (-0.60, 1.00, 0.24, 1.00),
            (0.35, 0.99, 0.24, 0.98),
            (1.20, 0.98, 0.24, 0.94),
            (1.95, 0.94, 0.26, 0.84),
            (2.38, 0.84, 0.32, 0.70),
            (2.48, 0.74, 0.36, 0.62),
        ],
        mats["carroceria"],
        root,
    )
    loft(
        "cabina",
        [
            (-1.55, 0.62, 0.96, 1.06),
            (-1.10, 0.74, 0.98, 1.34),
            (-0.15, 0.76, 0.98, 1.40),
            (0.55, 0.70, 0.98, 1.30),
            (0.95, 0.58, 0.96, 1.06),
        ],
        mats["cristal"],
        root,
        bisel=0.012,
    )
    loft(
        "techo",
        [
            (-1.15, 0.56, 1.30, 1.36),
            (-0.15, 0.60, 1.36, 1.42),
            (0.45, 0.50, 1.27, 1.32),
        ],
        mats["carroceria"],
        root,
        bisel=0.01,
    )
    # Capó abultado y toma de aire.
    caja("capo", (1.56, 1.10, 0.07), (0, 1.55, 0.94), mats["carroceria"], root, (0.02, 0, 0))
    caja("tomaCapo", (0.52, 0.42, 0.05), (0, 1.55, 0.99), mats["negro"], root)
    # Parrilla y parachoques.
    caja("parrilla", (1.30, 0.06, 0.24), (0, 2.50, 0.62), mats["negro"], root)
    caja("parachoquesDel", (1.90, 0.20, 0.20), (0, 2.44, 0.42), mats["secundario"], root)
    caja("parachoquesTras", (1.92, 0.20, 0.20), (0, -2.44, 0.44), mats["secundario"], root)
    caja("difusor", (1.70, 0.24, 0.12), (0, -2.42, 0.32), mats["negro"], root)
    # Alerón discreto.
    caja("aleron", (1.80, 0.28, 0.05), (0, -2.28, 1.00), mats["secundario"], root)
    caja("soporteIzq", (0.05, 0.12, 0.12), (-0.60, -2.26, 0.94), mats["negro"], root)
    caja("soporteDer", (0.05, 0.12, 0.12), (0.60, -2.26, 0.94), mats["negro"], root)
    # Franjas deportivas.
    caja("franjaIzq", (0.16, 3.90, 0.012), (-0.22, 0.10, 1.035), mats["secundario"], root)
    caja("franjaDer", (0.16, 3.90, 0.012), (0.22, 0.10, 1.035), mats["secundario"], root)
    # Faros y pilotos.
    faro("faroIzq", (0.42, 0.06, 0.10), (-0.58, 2.50, 0.76), mats["luzBlanca"], root)
    faro("faroDer", (0.42, 0.06, 0.10), (0.58, 2.50, 0.76), mats["luzBlanca"], root)
    faro("pilotoIzq", (0.38, 0.05, 0.14), (-0.62, -2.50, 0.82), mats["luzRoja"], root)
    faro("pilotoDer", (0.38, 0.05, 0.14), (0.62, -2.50, 0.82), mats["luzRoja"], root)
    # Espejos.
    caja("espejoIzq", (0.16, 0.10, 0.08), (-0.90, 0.72, 1.02), mats["secundario"], root)
    caja("espejoDer", (0.16, 0.10, 0.08), (0.90, 0.72, 1.02), mats["secundario"], root)
    for lado in (-1, 1):
        for y in (1.52, -1.50):
            cilindro("hueco", 0.46, 0.32, (lado * 0.92, y, 0.40), mats["negro"], root, "X", 24)


def construir_mercedes(root, mats):
    """GT de capó largo, techo redondeado y trasera ancha."""
    loft(
        "carroceria",
        [
            (-2.30, 0.92, 0.32, 0.98),
            (-2.05, 1.00, 0.26, 1.04),
            (-1.45, 1.01, 0.24, 1.04),
            (-0.50, 0.99, 0.24, 1.00),
            (0.40, 0.97, 0.24, 0.96),
            (1.20, 0.95, 0.24, 0.90),
            (1.90, 0.90, 0.26, 0.78),
            (2.30, 0.80, 0.30, 0.62),
            (2.40, 0.70, 0.34, 0.54),
        ],
        mats["carroceria"],
        root,
    )
    loft(
        "cabina",
        [
            (-1.40, 0.60, 0.96, 1.04),
            (-1.00, 0.70, 0.98, 1.28),
            (-0.10, 0.72, 0.98, 1.36),
            (0.60, 0.66, 0.96, 1.24),
            (0.95, 0.54, 0.94, 1.02),
        ],
        mats["cristal"],
        root,
        bisel=0.014,
    )
    loft(
        "techo",
        [
            (-1.05, 0.54, 1.24, 1.30),
            (-0.10, 0.58, 1.32, 1.38),
            (0.50, 0.48, 1.20, 1.26),
        ],
        mats["carroceria"],
        root,
        bisel=0.01,
    )
    # Parrilla Panamericana con lamas verticales.
    caja("parrilla", (1.34, 0.07, 0.34), (0, 2.42, 0.58), mats["negro"], root)
    for i in range(-5, 6):
        caja(
            "lama",
            (0.035, 0.05, 0.28),
            (i * 0.11, 2.46, 0.58),
            mats["cromo"],
            root,
            bisel=0.004,
        )
    caja("splitter", (1.94, 0.26, 0.06), (0, 2.36, 0.28), mats["secundario"], root)
    caja("difusor", (1.80, 0.26, 0.14), (0, -2.32, 0.32), mats["negro"], root)
    caja("faldonIzq", (0.08, 2.45, 0.12), (-1.00, 0.00, 0.28), mats["secundario"], root)
    caja("faldonDer", (0.08, 2.45, 0.12), (1.00, 0.00, 0.28), mats["secundario"], root)
    # Alerón activo y escapes.
    caja("aleron", (1.80, 0.30, 0.05), (0, -2.20, 1.08), mats["secundario"], root)
    caja("soporteIzq", (0.05, 0.12, 0.16), (-0.58, -2.18, 0.98), mats["negro"], root)
    caja("soporteDer", (0.05, 0.12, 0.16), (0.58, -2.18, 0.98), mats["negro"], root)
    for x in (-0.45, -0.30, 0.30, 0.45):
        cilindro("escape", 0.055, 0.16, (x, -2.42, 0.40), mats["cromo"], root, "Y", 16)
    # Faros y pilotos.
    faro("faroIzq", (0.48, 0.06, 0.09), (-0.55, 2.42, 0.74), mats["luzBlanca"], root)
    faro("faroDer", (0.48, 0.06, 0.09), (0.55, 2.42, 0.74), mats["luzBlanca"], root)
    faro("pilotoIzq", (0.42, 0.05, 0.10), (-0.58, -2.34, 0.84), mats["luzRoja"], root)
    faro("pilotoDer", (0.42, 0.05, 0.10), (0.58, -2.34, 0.84), mats["luzRoja"], root)
    caja("espejoIzq", (0.16, 0.10, 0.08), (-0.88, 0.70, 1.00), mats["secundario"], root)
    caja("espejoDer", (0.16, 0.10, 0.08), (0.88, 0.70, 1.00), mats["secundario"], root)
    for lado in (-1, 1):
        for y in (1.45, -1.45):
            cilindro("hueco", 0.45, 0.30, (lado * 0.92, y, 0.40), mats["negro"], root, "X", 24)


# --------------------------------------------------------------------------- #
# Exportación
# --------------------------------------------------------------------------- #

def crear_materiales():
    return {
        "carroceria": material("Carroceria", (0.85, 0.86, 0.9), 0.9, 0.22),
        "secundario": material("Secundario", (0.06, 0.07, 0.09), 0.75, 0.28),
        "cristal": material("Cristal", (0.015, 0.025, 0.05), 0.2, 0.06, alfa=0.82),
        "negro": material("Negro", (0.015, 0.016, 0.02), 0.1, 0.72),
        "cromo": material("Cromo", (0.8, 0.82, 0.86), 1.0, 0.12),
        "luzBlanca": material("LuzBlanca", (1, 0.96, 0.86), 0.0, 0.2, emision=(1, 0.95, 0.82)),
        "luzRoja": material("LuzRoja", (0.8, 0.02, 0.02), 0.0, 0.2, emision=(1, 0.03, 0.02)),
    }


def exportar(nombre, constructor):
    limpiar()
    root = bpy.data.objects.new("vehiculo", None)
    bpy.context.collection.objects.link(root)
    mats = crear_materiales()
    constructor(root, mats)
    # Seleccionar la raíz y todos sus hijos.
    bpy.ops.object.select_all(action="DESELECT")
    root.select_set(True)
    for obj in root.children_recursive:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = root
    ruta = os.path.join(SALIDA, nombre + ".glb")
    bpy.ops.export_scene.gltf(
        filepath=ruta,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
    )
    print("EXPORTADO", ruta)


def main():
    os.makedirs(SALIDA, exist_ok=True)
    exportar("lamborghini", construir_lamborghini)
    exportar("mustang", construir_mustang)
    exportar("mercedes", construir_mercedes)


if __name__ == "__main__":
    main()
