"""Render ảnh xem trước chiếc nồi (phiên 2): 2 góc đặc + 2 góc X-ray.

Chạy:  .venv-blender/bin/python noicom/preview_cooker.py [thư_mục_ra]
"""
import pathlib
import sys
import time

import bpy
from mathutils import Vector

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from cooker import build_cooker, set_state  # noqa: E402

OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("-") else ".")
OUT.mkdir(parents=True, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
P = build_cooker((0, 0, 0))

# mặt kệ gỗ tạm + ánh sáng chiều ấm (bếp thật làm ở phiên 3)
bpy.ops.mesh.primitive_plane_add(size=3)
floor = bpy.context.object
fm = bpy.data.materials.new("go_tam"); fm.use_nodes = True
fm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.32, 0.2, 0.11, 1)
fm.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.6
floor.data.materials.append(fm)
world = bpy.data.worlds.new("w"); sc.world = world; world.use_nodes = True
bg = world.node_tree.nodes["Background"]


def light(kind, loc, energy, color, size=0.5):
    bpy.ops.object.light_add(type=kind, location=loc)
    L = bpy.context.object
    L.data.energy = energy; L.data.color = color
    if kind == "AREA":
        L.data.size = size
    L.rotation_euler = (Vector((0, 0, 0.12)) - L.location).to_track_quat("-Z", "Y").to_euler()
    return L


key = light("AREA", (-0.6, -0.5, 0.8), 60, (1.0, 0.82, 0.6), 0.6)
fill = light("AREA", (0.7, -0.6, 0.4), 15, (0.7, 0.8, 1.0), 0.8)
rimL = light("AREA", (0.1, 0.7, 0.6), 30, (1.0, 0.9, 0.8), 0.5)

cam_data = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cam_data)
sc.collection.objects.link(cam); sc.camera = cam
r = sc.render
r.engine = "CYCLES"; sc.cycles.samples = 48; sc.cycles.use_denoising = True
r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, 50
sc.view_settings.view_transform = "AgX"
cam_data.sensor_fit = "VERTICAL"

shots = [
    ("1_dac_34", (0.42, -0.62, 0.42), (0, 0, 0.12), 45, dict(xray=0), (0.06, 0.05, 0.045)),
    ("2_mat_dieu_khien", (0.12, -0.5, 0.12), (0, -0.15, 0.075), 60, dict(xray=0), (0.06, 0.05, 0.045)),
    ("3_xray_lop1", (0.4, -0.58, 0.3), (0, 0, 0.1), 45,
     dict(xray=1, focus=("plate", "element"), glow={"plate": 2, "element": 5}), (0.01, 0.012, 0.018)),
    ("4_xray_lop2_matcat", (0.5, -0.2, 0.16), (0, -0.04, 0.06), 45,
     dict(xray=2, cut=True, focus=("magnet", "copper", "spring", "lever"), glow={"magnet": 3, "lever": 1.5}), (0.01, 0.012, 0.018)),
]
for name, loc, tgt, lens, state, bgc in shots:
    set_state(P, **state)
    bg.inputs[0].default_value = (*bgc, 1)
    cam.location = loc
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    cam_data.lens = lens
    r.filepath = str(OUT / f"cooker_{name}.png")
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"{name}: {time.time() - t:.1f}s")
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "cooker_preview.blend"))
