"""Prueba mínima: crea un cubo con bisel y lo exporta a GLB.
Sirve para verificar que Blender headless y el exportador glTF funcionan en este equipo.
"""
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cube_add(size=1)
obj = bpy.context.active_object
obj.name = "prueba"
mod = obj.modifiers.new("Bisel", "BEVEL")
mod.width = 0.08
mod.segments = 3
bpy.ops.object.shade_smooth()
bpy.ops.export_scene.gltf(
    filepath=r"C:\Users\ACER\game-studio\public\assets\modelos\prueba.glb",
    export_format="GLB",
    use_selection=True,
    export_apply=True,
)
print("EXPORTADO")
