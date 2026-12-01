"""Xuất toạ độ màn hình (pixel 1080x1920) của các bộ phận theo từng khung -> build/anchors.json.

Chạy:  .venv-blender/bin/python noicom/export_anchors.py
PHẢI chạy lại mỗi khi scene.py đổi máy quay / chuyển động (finish.py dùng file này để vẽ mũi tên).
"""
import json
import pathlib

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

ROOT = pathlib.Path(__file__).resolve().parent
BUILD = ROOT / "build"
W, H = 1080, 1920

# tên anchor -> (tên object, offset cục bộ)
ANCHORS = {
    "plate": ("mam_nhiet", (0.07, -0.05, 0.035)),
    "element": ("soi_dot", (0, 0, 0)),
    "water": ("nuoc", (0, 0, 0.033)),
    "magnet": ("nam_cham_nhiet", (0, 0, 0)),
    "lever": ("can_gat_L", (0, -0.06, 0.006)),
    "switch": ("phim_gat", (0, 0, 0)),
    "bimetal": ("thanh_luong_kim", (0, 0, 0)),
}

bpy.ops.wm.open_mainfile(filepath=str(BUILD / "noicom.blend"))
sc = bpy.context.scene
objs = {}
for k, (name, off) in ANCHORS.items():
    o = bpy.data.objects.get(name)
    if o is None:
        print("THIẾU object:", name, "| có:", [x.name for x in bpy.data.objects if k[:3] in x.name])
        continue
    objs[k] = (o, Vector(off))

f0, f1 = sc.frame_start, sc.frame_end
out = {k: [] for k in objs}
for f in range(f0, f1 + 1):
    sc.frame_set(f)
    for k, (o, off) in objs.items():
        base = o.matrix_world @ off
        if k in ("bimetal", "switch"):  # gốc object nằm ở tâm nồi; dùng tâm hộp bao
            base = sum((o.matrix_world @ Vector(c) for c in o.bound_box), Vector()) / 8
        p = world_to_camera_view(sc, sc.camera, base)
        vis = 0 <= p.x <= 1 and 0 <= p.y <= 1 and p.z > 0
        out[k].append([round(p.x * W, 1), round((1 - p.y) * H, 1), int(vis)])
(BUILD / "anchors.json").write_text(
    json.dumps({"fps": sc.render.fps, "frame_start": f0, "frames": f1 - f0 + 1, "anchors": out}), encoding="utf-8")
print("OK", f0, f1, {k: v[len(v) // 2] for k, v in out.items()})
