"""Utilidades compartidas para modelar vehículos suaves en Blender y exportarlos a GLB.

Convención de Blender: +X derecha, +Y hacia delante (morro), +Z arriba, origen en el suelo.
El exportador glTF convierte a Y-arriba; el juego gira el nodo raíz para que +Z sea el morro.

Los modelos se construyen con lofts densos (secciones transversales suavizadas), no con
cajas: así las carrocerías tienen curvas reales y se ven limpias en primer plano.
"""

import math
import os

import bmesh
import bpy
from mathutils import Vector

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SALIDA = os.path.join(RAIZ, "public", "assets", "modelos")
CAPTURAS = os.path.join(RAIZ, "capturas", "modelos")


# --------------------------------------------------------------------------- #
# Escena y materiales
# --------------------------------------------------------------------------- #

def limpiar():
    """Deja una escena vacía y fija unidades métricas."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"


def material(nombre, color, metallic=0.0, roughness=0.5, emision=None, fuerza=0.0,
             alfa=1.0, clearcoat=0.0, clearcoat_rough=0.08):
    """Crea un Principled BSDF compatible con la exportación glTF."""
    mat = bpy.data.materials.new(nombre)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = clearcoat
        bsdf.inputs["Coat Roughness"].default_value = clearcoat_rough
    if emision is not None:
        bsdf.inputs["Emission Color"].default_value = (*emision, 1.0)
        bsdf.inputs["Emission Strength"].default_value = fuerza
    if alfa < 1.0:
        bsdf.inputs["Alpha"].default_value = alfa
        # Blender 4/5 y glTF: el material debe declararse translúcido y a doble cara.
        try:
            mat.blend_method = "BLEND"
            mat.surface_render_method = "BLENDED"
        except (AttributeError, TypeError):
            pass
        mat.use_backface_culling = False
    return mat


def materiales_auto(color):
    """Juego de materiales compartido por todos los autos."""
    return {
        "carroceria": material("Carroceria", color, 0.35, 0.28, clearcoat=1.0, clearcoat_rough=0.04),
        "secundario": material("Secundario", (0.035, 0.04, 0.05), 0.55, 0.3, clearcoat=0.6),
        "cristal": material("Cristal", (0.012, 0.03, 0.055), 0.1, 0.06, alfa=0.55),
        "negro": material("Negro", (0.012, 0.014, 0.018), 0.1, 0.72),
        "metal": material("Metal", (0.62, 0.65, 0.7), 1.0, 0.22),
        "oro": material("Oro", (0.85, 0.62, 0.24), 1.0, 0.28),
        "goma": material("Goma", (0.02, 0.022, 0.025), 0.0, 0.88),
        "faro": material("Faro", (0.9, 0.95, 1.0), 0.0, 0.2, emision=(1.0, 0.96, 0.88), fuerza=1.7),
        "piloto": material("Piloto", (0.40, 0.005, 0.004), 0.0, 0.25, emision=(1.0, 0.012, 0.006), fuerza=1.5),
        "calco": material("Calco", (0.92, 0.94, 0.97), 0.0, 0.55),
    }


# --------------------------------------------------------------------------- #
# Mallas
# --------------------------------------------------------------------------- #

def objeto(nombre, verts, caras, mats, indices=None):
    """Crea un objeto desde vértices y caras, recalcula normales y suaviza."""
    malla = bpy.data.meshes.new(nombre)
    malla.from_pydata(verts, [], caras)
    malla.validate(verbose=False)
    obj = bpy.data.objects.new(nombre, malla)
    bpy.context.collection.objects.link(obj)
    for mat in mats:
        malla.materials.append(mat)
    if indices is not None:
        for poli, indice in zip(malla.polygons, indices):
            poli.material_index = indice
    bm = bmesh.new()
    bm.from_mesh(malla)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(malla)
    bm.free()
    malla.update()
    return obj


def loft(nombre, secciones, mats, fn_material=None, cerrar=True):
    """Une secciones transversales (listas de puntos) con caras cuadriláteras.

    `fn_material(i, j)` devuelve el índice de material de la cara entre las secciones
    i/i+1 y los puntos j/j+1. Sin función, todo usa el primer material.
    """
    if not secciones:
        raise ValueError("loft sin secciones")
    n = len(secciones[0])
    for sec in secciones:
        if len(sec) != n:
            raise ValueError("todas las secciones deben tener el mismo número de puntos")
    verts = [p for sec in secciones for p in sec]
    caras = []
    indices = []
    for i in range(len(secciones) - 1):
        for j in range(n):
            a = i * n + j
            b = i * n + (j + 1) % n
            c = (i + 1) * n + (j + 1) % n
            d = (i + 1) * n + j
            caras.append((a, b, c, d))
            indices.append(fn_material(i, j) if fn_material else 0)
    if cerrar:
        caras.append(tuple(range(n - 1, -1, -1)))
        indices.append(0)
        base = (len(secciones) - 1) * n
        caras.append(tuple(range(base, base + n)))
        indices.append(0)
    return objeto(nombre, verts, caras, mats, indices)


def suavizar(obj, angulo=35.0):
    """Suaviza caras y marca aristas vivas por ángulo (normales correctas en glTF)."""
    for poli in obj.data.polygons:
        poli.use_smooth = True
    # Evita acumular modificadores "Smooth by Angle" al re-suavizar tras unir.
    for mod in list(obj.modifiers):
        if mod.type == "NODES" and mod.name.startswith("Smooth by Angle"):
            obj.modifiers.remove(mod)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    try:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angulo))
    except Exception:
        bpy.ops.object.shade_smooth()


def unir(objetos, nombre):
    """Une varios objetos en uno (mismo material o multmaterial)."""
    objetos = [o for o in objetos if o is not None]
    if not objetos:
        return None
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objetos:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objetos[0]
    bpy.ops.object.join()
    fusion = bpy.context.object
    fusion.name = nombre
    suavizar(fusion, 40)
    return fusion


def caja(nombre, tam, pos, mat, rot=(0, 0, 0), bisel=0.015, segmentos=3):
    """Caja redondeada: la base de todos los detalles (alerones, faldones, espejos)."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos, rotation=rot)
    obj = bpy.context.object
    obj.name = nombre
    obj.scale = (tam[0], tam[1], tam[2])
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bisel > 0:
        mod = obj.modifiers.new("Bisel", "BEVEL")
        mod.width = bisel
        mod.segments = segmentos
        mod.limit_method = "ANGLE"
        mod.angle_limit = math.radians(30)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(mat)
    suavizar(obj, 30)
    return obj


def cilindro(nombre, radio, alto, pos, mat, rot=(0, 0, 0), verts=32):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=verts, radius=radio, depth=alto, location=pos, rotation=rot,
        end_fill_type="NGON",
    )
    obj = bpy.context.object
    obj.name = nombre
    obj.data.materials.append(mat)
    suavizar(obj, 40)
    return obj


def esfera(nombre, radio, pos, mat, escala=(1, 1, 1), seg=32, anillos=16):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=seg, ring_count=anillos, radius=radio, location=pos,
    )
    obj = bpy.context.object
    obj.name = nombre
    obj.scale = escala
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    suavizar(obj, 60)
    return obj


def toro(nombre, radio_mayor, radio_menor, pos, mat, rot=(0, 0, 0), seg=32, seg_menor=12):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=radio_mayor, minor_radius=radio_menor,
        major_segments=seg, minor_segments=seg_menor,
        location=pos, rotation=rot,
    )
    obj = bpy.context.object
    obj.name = nombre
    obj.data.materials.append(mat)
    suavizar(obj, 60)
    return obj


def capsula(nombre, p1, p2, radio, mat, escala=(1.0, 1.0)):
    """Cápsula entre dos puntos: cilindro con extremos esféricos (brazos, piernas, tubos)."""
    a = Vector(p1)
    b = Vector(p2)
    direccion = b - a
    largo = direccion.length
    if largo < 0.001:
        return esfera(nombre, radio, p1, mat, escala=(escala[0], escala[1], 1))
    medio = (a + b) * 0.5
    rot = direccion.to_track_quat("Z", "Y").to_euler()
    cuerpo = cilindro(nombre + "Cuerpo", radio, largo, medio, mat, rot=rot, verts=20)
    cuerpo.scale = (escala[0], escala[1], 1)
    bpy.context.view_layer.objects.active = cuerpo
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    tapa_a = esfera(nombre + "A", radio, a, mat, escala=(escala[0], escala[1], 1), seg=20, anillos=12)
    tapa_b = esfera(nombre + "B", radio, b, mat, escala=(escala[0], escala[1], 1), seg=20, anillos=12)
    return unir([cuerpo, tapa_a, tapa_b], nombre)


def boolean_diferencia(obj, cortador):
    """Resta el cortador (por ejemplo, el hueco de la rueda) y elimina el cortador."""
    mod = obj.modifiers.new("Hueco", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.solver = "EXACT"
    mod.object = cortador
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cortador, do_unlink=True)


def aplicar_modificadores(obj):
    bpy.context.view_layer.objects.active = obj
    for mod in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)


# --------------------------------------------------------------------------- #
# Exportación y previsualización
# --------------------------------------------------------------------------- #

def exportar(nombre):
    """Exporta todos los objetos de la escena a public/assets/modelos/<nombre>.glb."""
    os.makedirs(SALIDA, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            obj.select_set(True)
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
        export_animations=False,
        export_texcoords=True,
        export_tangents=False,
    )
    print(f"[modelos] Exportado {ruta}")
    return ruta


def preparar_render():
    """Estudio sencillo para revisar los modelos antes de integrarlos."""
    os.makedirs(CAPTURAS, exist_ok=True)
    escena = bpy.context.scene
    escena.render.engine = "BLENDER_EEVEE"
    escena.render.resolution_x = 960
    escena.render.resolution_y = 640
    escena.render.resolution_percentage = 100
    escena.render.image_settings.file_format = "PNG"
    escena.render.film_transparent = False
    escena.world = bpy.data.worlds.new("Estudio")
    escena.world.use_nodes = True
    fondo = escena.world.node_tree.nodes["Background"]
    fondo.inputs[0].default_value = (0.11, 0.13, 0.18, 1)
    fondo.inputs[1].default_value = 0.85

    # Suelo neutro con algo de reflejo.
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -0.005))
    suelo = bpy.context.object
    suelo.name = "SueloPreview"
    mat_suelo = material("SueloPreview", (0.075, 0.08, 0.09), 0.0, 0.32)
    suelo.data.materials.append(mat_suelo)

    # Tres luces de estudio.
    def area(nombre, pos, energia, tam, color):
        datos = bpy.data.lights.new(nombre, "AREA")
        datos.energy = energia
        datos.shape = "DISK"
        datos.size = tam
        datos.color = color
        obj = bpy.data.objects.new(nombre, datos)
        bpy.context.collection.objects.link(obj)
        obj.location = pos
        direccion = Vector((0, 0, 0.7)) - obj.location
        obj.rotation_euler = direccion.to_track_quat("-Z", "Y").to_euler()
        return obj

    area("LuzClave", (5.0, 5.5, 6.0), 1400, 4.0, (1.0, 0.93, 0.82))
    area("LuzRelleno", (-5.5, 2.0, 3.5), 800, 5.0, (0.62, 0.76, 1.0))
    area("LuzRim", (0.0, -6.5, 4.5), 1100, 3.5, (0.8, 0.9, 1.0))

    cam_datos = bpy.data.cameras.new("CamaraPreview")
    cam_datos.lens = 68
    camara = bpy.data.objects.new("CamaraPreview", cam_datos)
    bpy.context.collection.objects.link(camara)
    camara.location = (4.6, 5.8, 2.5)
    objetivo = Vector((0, 0, 0.55))
    camara.rotation_euler = (objetivo - camara.location).to_track_quat("-Z", "Y").to_euler()
    escena.camera = camara
    return camara


def render_preview(nombre, camara=None, objetivo=(0, 0, 0.55), distancia=7.0,
                   vista="delantera", sufijo=""):
    """Renderiza una vista 3/4 del modelo para revisión visual (delantera o trasera)."""
    if camara is None:
        camara = preparar_render()
    if isinstance(objetivo, (tuple, list)):
        objetivo = Vector(objetivo)
    signo = 1.0 if vista == "delantera" else -1.0
    # Cámara baja, como en el juego, para juzgar proporciones reales.
    camara.location = (signo * distancia * 0.55, signo * distancia * 0.78, 1.25)
    camara.rotation_euler = (objetivo - camara.location).to_track_quat("-Z", "Y").to_euler()
    ruta = os.path.join(CAPTURAS, nombre + sufijo + ".png")
    bpy.context.scene.render.filepath = ruta
    bpy.ops.render.render(write_still=True)
    print(f"[modelos] Captura {ruta}")
    return ruta
