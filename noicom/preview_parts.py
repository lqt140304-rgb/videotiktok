"""Render 6 ảnh kiểm tra chi tiết linh kiện bên trong nồi + ghép sheet.

Chạy:  .venv-blender/bin/python noicom/preview_parts.py [thư_mục_ra] [tên_shot ...]
Cycles 50%, 32 mẫu, khử nhiễu, transparent_max_bounces=64.
"""
import pathlib
import sys
import time

import bpy
from mathutils import Vector

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from cooker import build_cooker, set_state  # noqa: E402

args = [a for a in sys.argv[sys.argv.index("--") + 1:]] if "--" in sys.argv else sys.argv[1:]
OUT = pathlib.Path(args[0] if args else ".")
ONLY = set(args[1:])
OUT.mkdir(parents=True, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
P = build_cooker((0, 0, 0))

bpy.ops.mesh.primitive_plane_add(size=3)
floor = bpy.context.object
fm = bpy.data.materials.new("go_tam"); fm.use_nodes = True
fm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.32, 0.2, 0.11, 1)
fm.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.6
floor.data.materials.append(fm)
world = bpy.data.worlds.new("w"); sc.world = world; world.use_nodes = True
bg = world.node_tree.nodes["Background"]


def light(kind, loc, energy, color, size=0.5, aim=(0, 0, 0.12)):
    bpy.ops.object.light_add(type=kind, location=loc)
    L = bpy.context.object
    L.data.energy = energy; L.data.color = color
    if kind == "AREA":
        L.data.size = size
    L.rotation_euler = (Vector(aim) - L.location).to_track_quat("-Z", "Y").to_euler()
    return L


key = light("AREA", (-0.6, -0.5, 0.8), 60, (1.0, 0.82, 0.6), 0.6)
fill = light("AREA", (0.7, -0.6, 0.4), 15, (0.7, 0.8, 1.0), 0.8)
rimL = light("AREA", (0.1, 0.7, 0.6), 30, (1.0, 0.9, 0.8), 0.5)
BASE_E = {L: L.data.energy for L in (key, fill, rimL)}
under = light("AREA", (0.0, -0.4, -0.35), 12, (1.0, 0.95, 0.9), 0.6, aim=(0, 0, 0.03))
under.hide_render = True
close = light("AREA", (-0.1, -0.35, 0.3), 5, (1.0, 0.95, 0.9), 0.3, aim=(0, 0, 0.04))
close.hide_render = True

side = light('AREA', (0.55, -0.1, 0.35), 25, (1.0, 0.95, 0.9), 0.5, aim=(0, 0, 0.06))
side.hide_render = True
cam_data = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cam_data)
sc.collection.objects.link(cam); sc.camera = cam
r = sc.render
r.engine = "CYCLES"; sc.cycles.samples = 32; sc.cycles.use_denoising = True
sc.cycles.transparent_max_bounces = 64
sc.cycles.max_bounces = 8
r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, 50
import os
if os.environ.get("QUICK"):  # xem nhanh khi chỉnh: 30%, 10 mẫu, ít bounce
    r.resolution_percentage = 30; sc.cycles.samples = 10; sc.cycles.transparent_max_bounces = 24
sc.view_settings.view_transform = "AgX"
cam_data.sensor_fit = "VERTICAL"
cam_data.clip_start = 0.005; cam_data.clip_end = 20

DARK = (0.01, 0.012, 0.018)
SOLID = (0.06, 0.05, 0.045)
# (tên, vị trí máy, mục tiêu, tiêu cự, state, nền, ẩn sàn, đèn gần)
shots = [
    ("a_dac_34", (0.42, -0.62, 0.42), (0, 0, 0.12), 45, dict(xray=0), SOLID, False, False, 1.0),
    ("b_xray_tong", (0.50, -0.55, 0.20), (0, 0, 0.10), 45, dict(xray=1), DARK, True, False, 0.5),
    ("c_mam_nhiet_duoi", (0.15, -0.38, -0.14), (0.0, -0.03, 0.033), 40,
     dict(xray=2, focus=("plate", "element", "wire_r", "wire_k"), glow={"plate": 0.8, "element": 3}), DARK, True, True, 0.5),
    ("d_cam_bien", (0.3, -0.12, 0.075), (0, 0, 0.030), 50,
     dict(xray=2, cut=True, focus=("magnet", "copper", "spring"), glow={"magnet": 2}), DARK, True, True, 0.5),
    ("e_can_gat_cong_tac", (-0.20, -0.21, 0.085), (0.01, -0.11, 0.05), 50,
     dict(xray=2, focus=("lever", "slider", "copper")), DARK, True, True, 0.5),
    ("f_luong_kim", (0.13, -0.12, 0.085), (0.085, 0.045, 0.02), 45,
     dict(xray=2, focus=("bimetal",), glow={"bimetal": 0.8}), DARK, True, True, 0.5),
]
if os.environ.get("DBG"):  # chế độ gỡ lỗi: DBG='{"loc":[..],"tgt":[..],"lens":50,"state":{...}}'
    import json
    d = json.loads(os.environ["DBG"])
    st = d.get("state", {}); st["focus"] = tuple(st["focus"]) if st.get("focus") else None
    shots = [("z_dbg", tuple(d["loc"]), tuple(d["tgt"]), d.get("lens", 50), st, DARK, True, True, 0.5)]
if os.environ.get('PCT'):
    r.resolution_percentage = int(os.environ['PCT'])
files = []
for name, loc, tgt, lens, state, bgc, hide_floor, near, lk in shots:
    files.append(OUT / f"parts_{name}.png")
    if ONLY and name[0] not in ONLY and not os.environ.get("DBG"):
        continue
    set_state(P, **state)
    if os.environ.get('BEND'):
        P['bimetal'].modifiers['uon'].angle = __import__('math').radians(float(os.environ['BEND']))
    if os.environ.get('NOBOOL'):
        for o_ in bpy.data.objects:
            for m_ in list(o_.modifiers):
                if m_.type == 'BOOLEAN':
                    o_.modifiers.remove(m_)
    if os.environ.get('ONLYVIS'):
        for o_ in bpy.data.objects:
            if o_.type in ('MESH', 'CURVE', 'FONT') and o_.name not in os.environ['ONLYVIS'].split(','):
                o_.hide_render = True
    for nm in (os.environ.get('HIDE') or '').split(','):
        if nm and nm in bpy.data.objects:
            bpy.data.objects[nm].hide_render = True
    bg.inputs[0].default_value = (*bgc, 1)
    floor.hide_render = hide_floor
    under.hide_render = not (hide_floor and name[0] == 'c')
    for L, e in BASE_E.items():
        L.data.energy = e * lk
    close.hide_render = not near
    side.hide_render = not state.get('cut') or bool(os.environ.get('NOSIDE'))
    cam.location = loc
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    cam_data.lens = lens
    r.filepath = str(files[-1])
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"{name}: {time.time() - t:.1f}s", flush=True)

try:
    from PIL import Image
    ims = [Image.open(f) for f in files if f.exists()]
    w, h = ims[0].size
    sheet = Image.new("RGB", (w * 3, h * 2))
    for i, im in enumerate(ims):
        sheet.paste(im, ((i % 3) * w, (i // 3) * h))
    sheet.save(OUT / "sheet.png")
    print("sheet", sheet.size)
except Exception as e:  # noqa: BLE001
    print("sheet lỗi:", e)
