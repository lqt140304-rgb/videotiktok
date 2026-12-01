"""Xem trước căn bếp: 3 góc máy, Cycles CPU 540x960.

Chạy:  .venv-blender/bin/python noicom/preview_kitchen.py [thư_mục_ra]
"""
import math
import pathlib
import sys
import time

import bpy
from mathutils import Vector

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from kitchen import build_kitchen  # noqa: E402

OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/claude-0/-home-user-videotiktok/b3df0dfd-f20c-591e-b9b5-21fe8fa8f2b3/scratchpad")
OUT.mkdir(parents=True, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
world = bpy.data.worlds.new("world")
sc.world = world
try:
    world.use_nodes = True
except Exception:
    pass
world.node_tree.nodes["Background"].inputs[0].default_value = (0.9, 0.75, 0.55, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.15

info = build_kitchen()

# nồi giả
bpy.ops.mesh.primitive_cylinder_add(radius=0.15, depth=0.26, location=(0, 0.2, 0.75 + 0.13), vertices=64)
dummy = bpy.context.object
m = bpy.data.materials.new("noi_gia")
m.diffuse_color = (0.92, 0.9, 0.85, 1)
try:
    m.use_nodes = True
except Exception:
    pass
m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.92, 0.9, 0.85, 1)
m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.3
dummy.data.materials.append(m)

r = sc.render
r.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = 32
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 6
r.resolution_x, r.resolution_y = 540, 960
r.resolution_percentage = 100
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"


def shot(name, loc, target, lens):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cam = bpy.data.objects.new(name, cd)
    sc.collection.objects.link(cam)
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    sc.camera = cam
    r.filepath = str(OUT / f"kitchen_{name}.png")
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"{name}: {time.time() - t:.1f}s")


shots = {
    "a_toan_canh": ((0.6, -1.5, 1.4), (0.0, 0.2, 0.85), 24),
    "b_bep_cui": ((-0.3, -0.9, 1.2), (-1.45, 0.9, 0.3), 28),
    "c_can_ke": ((0.45, -0.75, 1.1), (0.05, 0.25, 0.85), 50),
}
only = sys.argv[2:] if len(sys.argv) > 2 else list(shots)
for k in only:
    shot(k, *shots[k])
