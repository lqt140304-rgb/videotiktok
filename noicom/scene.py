"""Phiên 4: ghép nồi + bếp, X-ray, chuyển động bộ phận, MỘT cú máy liền mạch.

Chạy:
    .venv-blender/bin/python noicom/scene.py                 # lưu noicom/build/noicom.blend (EEVEE, 1080x1920)
    .venv-blender/bin/python noicom/scene.py -- --preview    # Cycles thấp để xem nhanh
Render (máy có GPU):
    blender -b noicom/build/noicom.blend -o "//frames/f_" -a
Thời điểm lấy từ noicom/build/timeline.json; kịch bản hình theo noicom/STORYBOARD.md + DESIGN.md.
"""
import json
import math
import pathlib
import sys

import bpy
from mathutils import Vector

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from cooker import INTERNAL, build_cooker  # noqa: E402
from kitchen import build_kitchen  # noqa: E402

BUILD = HERE / "build"
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PREVIEW = "--preview" in ARGS

TL = json.load(open(BUILD / "timeline.json", encoding="utf-8"))
FPS = TL["fps"]
SEG = {s["beat"]: s for s in TL["segments"]}
C = Vector((0, 0.2, 0.75))  # tâm đáy nồi trên kệ
STOVE = Vector((-1.4, 0.9, 0.35))


def F(t):
    return 1 + round(t * FPS)


def T(beat, frac=0.0):
    s = SEG[beat]
    return s["start"] + (s["end"] - s["start"]) * frac


def key(owner, path, frame, value, index=-1, interp=None):
    if index >= 0:
        getattr(owner, path)[index] = value
    else:
        setattr(owner, path, value)
    owner.keyframe_insert(path, index=index, frame=frame)
    if interp:
        ad = owner.id_data.animation_data if hasattr(owner, "id_data") else owner.animation_data
        for fc in _fcurves(ad):
            for kp in fc.keyframe_points:
                if int(kp.co[0]) == frame:
                    kp.interpolation = interp


def _fcurves(ad):
    if ad is None or ad.action is None:
        return []
    act = ad.action
    if hasattr(act, "fcurves") and len(getattr(act, "fcurves", [])):
        return act.fcurves
    out = []  # Blender 5: action có layer / strip / channelbag
    for layer in getattr(act, "layers", []):
        for strip in layer.strips:
            for cb in strip.channelbags:
                out.extend(cb.fcurves)
    return out


def nval(mat, name, frame, v):
    sock = mat.node_tree.nodes[name].outputs[0]
    sock.default_value = v
    sock.keyframe_insert("default_value", frame=frame)


# ============================================================ dựng
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS
END_T = TL["duration"]
sc.frame_start, sc.frame_end = 1, F(END_T)

K = build_kitchen()
P = build_cooker(tuple(C))
M = P["mats"]
base_energy = {L.name: L.data.energy for L in K["lights"]}

# ============================================================ TRẠNG THÁI X-RAY theo đoạn
# shell: vỏ trong suốt | pot: lòng nồi + gạo trong suốt | code: bộ phận đổi màu mã
# focus: bộ phận được nhấn mạnh (còn lại mờ 88%) | glow: phát sáng | bg: hệ số sáng nền bếp
S_OFF = dict(shell=0, pot=0, code=0, focus=None, glow={}, bg=1.0)
STATES = [
    (0.0, dict(shell=1, pot=1, code=1, focus=("magnet", "copper", "spring", "lever"),
               glow={"magnet": 4, "lever": 1}, bg=0.3)),
    (T("hook2", 0.0), dict(S_OFF)),
    (T("xray", 0.05), dict(shell=1, pot=0, code=1, focus=None, glow={}, bg=0.35)),
    (T("plate", 0.0), dict(shell=1, pot=0, code=1, focus=("plate", "element", "wire_r", "wire_k"),
                           glow={"plate": 1.5, "element": 5, "wire_r": 1}, bg=0.3)),
    (T("water", 0.0), dict(shell=1, pot=0, code=1, focus=("water", "plate", "element"),
                           glow={"water": 0.8, "plate": 1.5, "element": 4}, bg=0.3)),
    (T("magnet", 0.0), dict(shell=1, pot=1, code=1, focus=("magnet", "copper", "spring"),
                            glow={"magnet": 4, "copper": 1, "element": 3}, bg=0.25)),
    (T("curie", 0.0), dict(shell=1, pot=1, code=1, focus=("magnet", "copper", "spring", "lever", "water"),
                           glow={"magnet": 4, "lever": 1.5, "element": 3, "water": 0.8}, bg=0.25)),
    (T("keepwarm", 0.0), dict(shell=1, pot=1, code=1, focus=("bimetal", "element", "plate"),
                              glow={"bimetal": 0.8, "element": 1, "plate": 0.3}, bg=0.3)),
    (T("outro", 0.1), dict(S_OFF)),
]
RAMP = 0.7  # giây chuyển trạng thái


def apply_state(frame, st):
    for m in P["layer1"]:
        nval(m, "xray", frame, float(st["shell"]))
    for k in INTERNAL:
        m = M[k]
        if "xcode" in m.node_tree.nodes:
            nval(m, "xcode", frame, float(st["code"]))
        foc = st["focus"]
        dim = st["shell"] and foc is not None and k not in foc
        if k in ("pot", "rice"):
            if st["shell"] and foc is None:
                v = 0.7
            elif dim or st["pot"]:
                v = 1.0
            else:
                v = 0.0
        elif k == "water":
            v = 0.9 if (st["shell"] and (foc is None or k not in foc)) else 0.0
        else:
            v = 0.88 if dim else 0.0
        nval(m, "xray", frame, v)
        nval(m, "glow", frame, float(st["glow"].get(k, 0.0)))
    for L in K["lights"]:
        L.data.energy = base_energy[L.name] * st["bg"]
        L.data.keyframe_insert("energy", frame=frame)


for i, (t, st) in enumerate(STATES):
    if i > 0:  # giữ trạng thái cũ tới lúc bắt đầu chuyển
        apply_state(F(t), STATES[i - 1][1])
    apply_state(F(t + (RAMP if i > 0 else 0)), st)
apply_state(F(END_T), STATES[-1][1])

# ============================================================ SỰ KIỆN BỘ PHẬN
sw, sensor, lever = P["switch"], P["magnet_asm"], P["lever"]  # sensor = cụm nam châm vĩnh cửu + thanh đẩy (tụt khi bật)
cook_z, warm_z = P["switch_cook_z"], P["switch_warm_z"]


def pop(t):
    """Nam châm tắt sáng -> rơi -> cần gạt xoay -> phím bật lên, đèn đổi."""
    f0, f1, f2 = F(t - 0.35), F(t), F(t + 0.12)
    nval(M["magnet"], "glow", f0, 4); nval(M["magnet"], "glow", f1, 0)
    key(sensor, "location", f1 - 2, 0.0, 2); key(sensor, "location", f1 + 2, -P["pop_drop"], 2)
    key(lever, "rotation_euler", f1, 0.0, 0); key(lever, "rotation_euler", f2, math.radians(-6), 0)
    key(sw, "location", f1, cook_z, 2); key(sw, "location", f2, warm_z, 2)
    nval(M["led_r"], "glow", f1, 25); nval(M["led_r"], "glow", f2, 0)
    nval(M["led_y"], "glow", f1, 0); nval(M["led_y"], "glow", f2, 25)


def reset_cook(t):
    f = F(t)
    key(sensor, "location", f, 0.0, 2); key(lever, "rotation_euler", f, 0.0, 0)
    key(sw, "location", f, cook_z, 2)
    nval(M["led_r"], "glow", f, 25); nval(M["led_y"], "glow", f, 0)


# hook: chiếu trước kết quả (đúng chuỗi sẽ giải thích ở đoạn "curie")
key(sw, "location", 1, cook_z, 2); key(sensor, "location", 1, 0.0, 2); key(lever, "rotation_euler", 1, 0.0, 0)
nval(M["led_r"], "glow", 1, 25); nval(M["led_y"], "glow", 1, 0)
pop(1.6)
reset_cook(T("hook2", 0.6))  # lúc máy đã lùi xa: nồi về trạng thái đang nấu cho phần giải thích
pop(T("curie", 0.65))

# nước cạn dần trong đoạn "curie" (thu chiều cao khối nước về sát mặt gạo)
water = P["water"]
for f, sz in ((1, 1.0), (F(T("curie", 0.05)), 1.0), (F(T("curie", 0.45)), 0.05), (F(END_T), 0.05)):
    key(water, "scale", f, sz, 2)
water.location.z  # khối nước neo theo tâm: dời xuống khi co lại
z_full = water.location.z
for f, sz in ((F(T("curie", 0.05)), 1.0), (F(T("curie", 0.45)), 0.05)):
    key(water, "location", f, z_full - (1 - sz) * 0.033, 2)

# mặt cắt trượt từ trên xuống ở đoạn "curie", rút ra ở "keepwarm"
cut = P["cutter"]
off_z, on_z = P["cut_off_z"], P["cut_on_z"]
for t, z in ((0, off_z), (T("curie", 0.0), off_z + 0.0), (T("curie", 0.0) + 0.01, 0.55),
             (T("curie", 0.2), on_z), (T("keepwarm", 0.75), on_z), (T("keepwarm", 0.95), 0.55),
             (T("keepwarm", 0.96), off_z)):
    key(cut, "location", F(t), z, 2)

# thanh lưỡng kim cong/duỗi 2 nhịp, sợi đốt chớp theo
bend = P["bimetal"].modifiers["uon"]
t0, t1 = T("keepwarm", 0.05), T("keepwarm", 0.95)
for i in range(5):
    t = t0 + (t1 - t0) * i / 4
    bend.angle = math.radians(28 if i % 2 else 5)
    P["bimetal"].keyframe_insert('modifiers["uon"].angle', frame=F(t))
    nval(M["element"], "glow", F(t), 0.3 if i % 2 else 3)

# lửa bếp củi nhấp nháy (noise trên năng lượng)
fire = K.get("fire_light")
if fire:
    fire.data.keyframe_insert("energy", frame=1)
    for fc in _fcurves(fire.data.animation_data):
        if fc.data_path == "energy":
            n = fc.modifiers.new("NOISE"); n.scale = 4; n.strength = fire.data.energy * 0.5

# ============================================================ HƠI NƯỚC từ van (volume + noise trôi lên)
bpy.ops.mesh.primitive_cylinder_add(radius=0.05, depth=0.32, location=(C.x, C.y - 0.077, C.z + 0.42))
steam = bpy.context.object; steam.name = "hoi_nuoc"
sm = bpy.data.materials.new("hoi_nuoc"); sm.use_nodes = True
N, L = sm.node_tree.nodes, sm.node_tree.links
N.remove(N["Principled BSDF"])
vol = N.new("ShaderNodeVolumePrincipled"); vol.inputs["Color"].default_value = (0.95, 0.95, 0.95, 1)
tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping")
nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 9; nz.inputs["Detail"].default_value = 4
gr = N.new("ShaderNodeSeparateXYZ")
L.new(tc.outputs["Object"], mp.inputs["Vector"]); L.new(mp.outputs[0], nz.inputs["Vector"])
L.new(tc.outputs["Object"], gr.inputs[0])
# mật độ = noise^3 * (thu hẹp theo bán kính) * (mờ dần lên cao)
cub = N.new("ShaderNodeMath"); cub.operation = "POWER"; cub.inputs[1].default_value = 3
L.new(nz.outputs["Fac"], cub.inputs[0])
up = N.new("ShaderNodeMapRange"); up.inputs["From Min"].default_value = -1; up.inputs["From Max"].default_value = 1
up.inputs["To Min"].default_value = 1; up.inputs["To Max"].default_value = 0
L.new(gr.outputs["Z"], up.inputs["Value"])
d1 = N.new("ShaderNodeMath"); d1.operation = "MULTIPLY"
L.new(cub.outputs[0], d1.inputs[0]); L.new(up.outputs[0], d1.inputs[1])
amt = N.new("ShaderNodeValue"); amt.name = "steam"
d2 = N.new("ShaderNodeMath"); d2.operation = "MULTIPLY"
L.new(d1.outputs[0], d2.inputs[0]); L.new(amt.outputs[0], d2.inputs[1])
L.new(d2.outputs[0], vol.inputs["Density"])
L.new(vol.outputs[0], N["Material Output"].inputs["Volume"])
steam.data.materials.append(sm)
# hơi trôi lên: dời mapping theo thời gian; phụt mạnh lúc nút bật
mp.inputs["Location"].default_value[2] = 0
mp.inputs["Location"].keyframe_insert("default_value", index=2, frame=1)
mp.inputs["Location"].default_value[2] = -END_T * 0.6
mp.inputs["Location"].keyframe_insert("default_value", index=2, frame=F(END_T))
for t, v in ((0, 8), (1.55, 8), (1.75, 40), (2.6, 10), (T("curie", 0.6), 10), (T("curie", 0.7), 30),
             (T("keepwarm", 0.1), 6), (END_T, 6)):
    nval(sm, "steam", F(t), v)

# ============================================================ MÁY QUAY: một cú liền mạch
cam_d = bpy.data.cameras.new("may_quay"); cam_d.sensor_fit = "VERTICAL"
cam = bpy.data.objects.new("may_quay", cam_d); sc.collection.objects.link(cam); sc.camera = cam
tgt = bpy.data.objects.new("diem_nhin", None); sc.collection.objects.link(tgt)
tr = cam.constraints.new("TRACK_TO"); tr.target = tgt; tr.track_axis = "TRACK_NEGATIVE_Z"; tr.up_axis = "UP_Y"
cam_d.dof.use_dof = True; cam_d.dof.focus_object = tgt; cam_d.dof.aperture_fstop = 11.0


def rel(x, y, z):
    return C + Vector((x, y, z))


# (thời điểm, vị trí máy, điểm nhìn, tiêu cự mm) — theo bảng DESIGN.md D1
CAM = [
    (0.0, rel(0.42, -0.62, 0.14), rel(-0.03, -0.02, 0.05), 38),
    (1.8, rel(0.40, -0.64, 0.16), rel(-0.03, -0.04, 0.05), 38),
    (T("hook2", 0.95), rel(0.5, -1.1, 0.55), rel(0, 0, 0.12), 30),
    (T("history", 0.45), Vector((-0.5, -1.1, 1.7)), STOVE, 30),
    (T("history", 1.0), rel(0.35, -0.6, 0.3), rel(0, 0, 0.1), 38),
    (T("xray", 0.95), rel(0.35, -0.6, 0.3), rel(0, 0, 0.1), 38),
    (T("plate", 0.9), rel(0.45, -0.5, 0.18), rel(0, 0, 0.05), 38),
    (T("water", 0.9), rel(0.3, -0.6, 0.3), rel(0, 0, 0.1), 38),
    (T("magnet", 0.9), rel(0.45, -0.5, 0.14), rel(0, 0, 0.05), 38),
    (T("curie", 0.55), rel(0.28, -0.6, 0.16), rel(0, -0.08, 0.055), 38),
    (T("curie", 1.0), rel(0.2, -0.5, 0.14), rel(0, -0.1, 0.05), 38),
    (T("keepwarm", 0.2), rel(0.3, 0.0, 0.14), rel(0.07, 0.045, 0.015), 38),  # tới góc nhìn thanh lưỡng kim trong ~0.8s đầu beat
    (T("keepwarm", 0.9), rel(0.27, -0.03, 0.15), rel(0.07, 0.045, 0.015), 38),
    (END_T, rel(0.9, -1.7, 0.78), rel(-0.25, 0.25, 0.0), 26),
]
for t, loc, look, lens in CAM:
    f = F(t)
    cam.location = loc; cam.keyframe_insert("location", frame=f)
    tgt.location = look; tgt.keyframe_insert("location", frame=f)
    cam_d.lens = lens; cam_d.keyframe_insert("lens", frame=f)
# rung tay rất nhẹ
for obj in (tgt,):
    for fc in _fcurves(obj.animation_data):
        n = fc.modifiers.new("NOISE"); n.scale = 40; n.strength = 0.004
# giật nhẹ đúng lúc nút bật ở hook
for f, dz in ((F(1.6), 0.0), (F(1.66), 0.006), (F(1.8), 0.0)):
    pass  # (đã có trong noise; giữ chỗ nếu muốn nhấn mạnh hơn)

# ============================================================ RENDER
r = sc.render
r.resolution_x, r.resolution_y = 1080, 1920
r.filepath = "//frames/f_"
r.use_overwrite = False
r.image_settings.file_format = "PNG"
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast" if PREVIEW is False else "AgX - Medium High Contrast"
if PREVIEW:
    r.engine = "CYCLES"; sc.cycles.samples = 24; sc.cycles.use_denoising = True
    sc.cycles.transparent_max_bounces = 64; sc.cycles.max_bounces = 16
    r.resolution_percentage = 50
else:
    r.engine = "BLENDER_EEVEE"
    sc.eevee.taa_render_samples = 48
    for _a, _v in (("use_transparent_shadows", True), ("ray_tracing_max_bounces", 16), ("transparent_max_bounces", 64)):
        if hasattr(sc.eevee, _a):
            try: setattr(sc.eevee, _a, _v)
            except Exception: pass
    if hasattr(sc.eevee, "use_raytracing"):
        sc.eevee.use_raytracing = True
    if hasattr(sc.eevee, "volumetric_tile_size"):
        sc.eevee.volumetric_tile_size = "4"
    r.resolution_percentage = 100
bpy.ops.wm.save_as_mainfile(filepath=str(BUILD / "noicom.blend"))
print(f"Đã lưu {BUILD / 'noicom.blend'} — {sc.frame_end} khung hình")
