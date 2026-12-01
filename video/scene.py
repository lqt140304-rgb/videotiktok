"""Bước 2: dựng cảnh 3D trong Blender (5.x) từ timeline.

Chạy (máy bạn):
    blender -b -P video/scene.py
    blender -b video/build/fan.blend -a          # render ra video/build/frames/
Chạy thử nhanh (độ phân giải thấp, Cycles 8 mẫu):
    blender -b -P video/scene.py -- --preview

Không cần add-on: bánh răng, trục vít, cơ cấu 4 khâu đều dựng bằng code.
"""
import json
import math
import pathlib
import sys

import bpy  # noqa: I001  (bpy phải import trước bmesh)
import bmesh
from mathutils import Vector

ROOT = pathlib.Path(__file__).resolve().parent
BUILD = ROOT / "build"
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PREVIEW = "--preview" in ARGS

TL = json.load(open(BUILD / "timeline.json", encoding="utf-8"))
FPS = TL["fps"]
N_FRAMES = int(TL["duration"] * FPS)
OSC_PERIOD = 6.0  # giây cho một chu kỳ lắc

# ---------------------------------------------------------------- tiện ích
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name, color, rough=0.4, metal=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if alpha < 1:
        p.inputs["Alpha"].default_value = alpha
    return m


def assign(obj, m):
    obj.data.materials.clear()
    obj.data.materials.append(m)
    return obj


def smooth(obj):
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def cyl(r, depth, loc, rot=(0, 0, 0), m=None, verts=48, name=None):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, rotation=rot, vertices=verts)
    o = bpy.context.object
    if name:
        o.name = name
    if m:
        assign(o, m)
    return o


def empty(name, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, None)
    o.location = loc
    bpy.context.collection.objects.link(o)
    return o


def parent(child, par):
    bpy.context.view_layer.update()
    mw = child.matrix_world.copy()
    child.parent = par
    child.matrix_parent_inverse = par.matrix_world.inverted()
    child.matrix_world = mw


def keys(obj, path, index, values, start=1):
    """Ghi nhanh một keyframe mỗi khung hình."""
    ad = obj.animation_data or obj.animation_data_create()
    if ad.action is None:
        ad.action = bpy.data.actions.new(obj.name + "Action")
    try:
        fc = ad.action.fcurves.new(path, index=index)
    except Exception:  # Blender 5: action có layer/slot
        fc = ad.action.fcurve_ensure_for_datablock(obj, path, index=index)
    fc.keyframe_points.add(len(values))
    co = []
    for i, v in enumerate(values):
        co += [start + i, v]
    fc.keyframe_points.foreach_set("co", co)
    for kp in fc.keyframe_points:
        kp.interpolation = "LINEAR"
    fc.update()


def look_at(cam, target):
    d = Vector(target) - cam.location
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


# ---------------------------------------------------------------- hình học
def gear_mesh(name, n_teeth, r_root, r_tip, thick, m):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    p = 2 * math.pi / n_teeth
    pts = []
    for i in range(n_teeth):
        a = i * p
        for f, r in ((0.0, r_root), (0.18, r_tip), (0.47, r_tip), (0.65, r_root)):
            pts.append((r * math.cos(a + f * p), r * math.sin(a + f * p)))
    vs = [bm.verts.new((x, y, -thick / 2)) for x, y in pts]
    face = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    for v in ext["geom"]:
        if isinstance(v, bmesh.types.BMVert):
            v.co.z += thick
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    bev = o.modifiers.new("bevel", "BEVEL")
    bev.width, bev.segments = 0.01, 2
    return assign(o, m)


def helix(name, radius, length, pitch, wire, m):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth, cu.bevel_resolution = wire, 4
    sp = cu.splines.new("POLY")
    turns = length / pitch
    n = int(turns * 48)
    sp.points.add(n - 1)
    for i in range(n):
        t = i / (n - 1)
        a = t * turns * 2 * math.pi
        sp.points[i].co = (-length / 2 + t * length, radius * math.cos(a), radius * math.sin(a), 1)
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(m)
    return o


def bar(name, length, width, m, z):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object
    o.name = name
    for v in o.data.vertices:
        v.co.x = (v.co.x + 0.5) * length
        v.co.y *= width
        v.co.z *= 0.06
    o.location.z = z
    bev = o.modifiers.new("bevel", "BEVEL")
    bev.width, bev.segments = 0.025, 3
    return assign(o, m)


# ---------------------------------------------------------------- cơ cấu 4 khâu
A_LEN, B_LEN, C_LEN, D_LEN = 0.4, 1.4, 0.9, 1.5  # tay quay, thanh truyền, thanh lắc, khâu cố định


def linkage(theta):
    """Trả về P (đầu tay quay), Q (đầu thanh lắc), góc thanh lắc."""
    P = Vector((A_LEN * math.cos(theta), A_LEN * math.sin(theta), 0))
    B = Vector((D_LEN, 0, 0))
    d = (B - P).length
    a = (B_LEN ** 2 - C_LEN ** 2 + d ** 2) / (2 * d)
    h = math.sqrt(max(B_LEN ** 2 - a ** 2, 0))
    mid = P + (B - P) * (a / d)
    perp = Vector((-(B - P).y, (B - P).x, 0)) / d
    Q = mid + perp * h
    return P, Q, math.atan2(Q.y - B.y, Q.x - B.x)


def build():
    reset()
    sc = bpy.context.scene
    sc.render.fps = FPS
    sc.frame_start, sc.frame_end = 1, N_FRAMES

    # ---- vật liệu
    white = mat("trang", (0.92, 0.92, 0.9), 0.35)
    grey = mat("xam", (0.55, 0.56, 0.58), 0.3, 0.6)
    dark = mat("toi", (0.12, 0.12, 0.13), 0.5)
    blade_m = mat("canh", (0.85, 0.88, 0.92), 0.2, alpha=0.85)
    floor_m = mat("san", (0.62, 0.63, 0.65), 0.8)
    cyan = mat("cyan", (0.1, 0.75, 0.85), 0.25)
    purple = mat("tim", (0.62, 0.25, 0.8), 0.35)
    yellow = mat("vang", (1.0, 0.72, 0.1), 0.35)
    red = mat("do", (0.9, 0.15, 0.15), 0.35)
    green = mat("xanhla", (0.15, 0.75, 0.2), 0.35)
    blue = mat("xanhduong", (0.1, 0.2, 0.9), 0.35)

    # ---- môi trường
    world = bpy.data.worlds.new("world")
    sc.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.35, 0.36, 0.38, 1)
    bpy.ops.mesh.primitive_plane_add(size=80, location=(10, 0, 0))
    assign(bpy.context.object, floor_m)
    for loc, energy, size in (((-3, -4, 6), 1500, 5), ((6, -3, 4), 600, 4), ((22, -2, 6), 1200, 5), ((12, 3, 6), 800, 5)):
        bpy.ops.object.light_add(type="AREA", location=loc)
        L = bpy.context.object
        L.data.energy, L.data.size = energy * 0.35, size
        look_at(L, (loc[0] * 0.3 + (10 if loc[0] > 5 else 0) * 0.7, 0, 0.8))

    t_frames = [i / FPS for i in range(N_FRAMES)]
    thetas = [2 * math.pi * t / OSC_PERIOD for t in t_frames]
    links = [linkage(th) for th in thetas]
    psis = [l[2] for l in links]
    pmin, pmax = min(psis), max(psis)
    swing = [((p - pmin) / (pmax - pmin) * 2 - 1) for p in psis]  # -1..1

    # ================================================= 1. QUẠT (gốc toạ độ)
    cyl(0.36, 0.06, (0, 0, 0.03), m=white, name="de")
    smooth(cyl(0.035, 0.85, (0, 0, 0.48), m=white, name="than"))
    yaw = empty("dau_quat_xoay", (0, 0, 0.95))
    head = [smooth(cyl(0.12, 0.24, (0, 0.08, 1.0), (math.pi / 2, 0, 0), white, name="dong_co")),
            smooth(cyl(0.035, 0.05, (0, 0.06, 1.14), m=dark, name="nut_bam")),
            smooth(cyl(0.05, 0.1, (0, 0.0, 0.97), m=white, name="co"))]
    # lồng quạt
    for y, r in ((-0.2, 0.33), (-0.06, 0.31)):
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.007, location=(0, y, 1.0), rotation=(math.pi / 2, 0, 0))
        head.append(assign(bpy.context.object, grey))
    for k in range(28):
        a = k * 2 * math.pi / 28
        o = cyl(0.003, 0.33, (0.165 * math.cos(a), -0.2, 1.0 + 0.165 * math.sin(a)), m=grey, verts=6)
        o.rotation_euler = (0, math.pi / 2 - a, 0)
        head.append(o)
    hub = smooth(cyl(0.06, 0.05, (0, -0.15, 1.0), (math.pi / 2, 0, 0), white, name="chup"))
    spin = empty("canh_quay", (0, -0.13, 1.0))
    for k in range(3):
        a = k * 2 * math.pi / 3
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0.17 * math.cos(a), -0.13, 1.0 + 0.17 * math.sin(a)))
        b = smooth(assign(bpy.context.object, blade_m))
        b.scale = (0.14, 0.012, 0.08)
        b.rotation_euler = (0, -a, 0)
        b.rotation_euler.rotate_axis("X", 0.35)
        parent(b, spin)
    parent(hub, spin)
    head.append(spin)
    for o in head:
        parent(o, yaw)
    keys(yaw, "rotation_euler", 2, [math.radians(40) * s for s in swing])
    keys(spin, "rotation_euler", 1, [i * 2 * math.pi * 4.3 / FPS for i in range(N_FRAMES)])

    # ================================================= 2. TRỤC VÍT + BÁNH RĂNG (x=10)
    MX, MZ = 10.0, 1.4
    N_T, R_G = 30, 1.0
    worm_r, pitch = 0.22, 2 * math.pi * R_G / N_T
    worm = empty("truc_vit", (MX, 0, MZ))
    for o in (smooth(cyl(0.16, 1.6, (MX, 0, MZ), (0, math.pi / 2, 0), cyan, name="loi_vit")),
              helix("ren", worm_r - 0.02, 1.5, pitch, 0.05, cyan),
              smooth(cyl(0.05, 1.6, (MX - 1.5, 0, MZ), (0, math.pi / 2, 0), grey, name="truc"))):
        if o.type == "CURVE":
            o.location = (MX, 0, MZ)
        parent(o, worm)
    motor = smooth(cyl(0.45, 1.0, (MX - 2.6, 0, MZ), (0, math.pi / 2, 0), dark, name="vo_dong_co"))
    for k in range(12):  # rãnh tản nhiệt
        a = k * math.pi / 6
        o = cyl(0.03, 1.02, (MX - 2.6, 0.45 * math.cos(a), MZ + 0.45 * math.sin(a)), (0, math.pi / 2, 0), grey, verts=8)
    gear = gear_mesh("banh_rang", N_T, R_G - 0.08, R_G + 0.08, 0.28, purple)
    gear.location = (MX, R_G + worm_r + 0.02, MZ)
    smooth(cyl(0.22, 0.4, gear.location, m=yellow, name="mayo"))
    keys(worm, "rotation_euler", 0, [i * 2 * math.pi * 1.2 / FPS for i in range(N_FRAMES)])
    keys(gear, "rotation_euler", 2, [-i * 2 * math.pi * 1.2 / FPS / N_T for i in range(N_FRAMES)])

    # ================================================= 3. CƠ CẤU 4 KHÂU (x=20)
    LX, LZ = 20.0, 0.05
    base = Vector((LX, 0, 0))
    ground = bar("khau_co_dinh", D_LEN, 0.14, blue, LZ)
    ground.location.x, ground.location.y = LX, 0
    crank = bar("tay_quay", A_LEN, 0.16, red, LZ + 0.21)
    coupler = bar("thanh_truyen", B_LEN, 0.14, yellow, LZ + 0.14)
    rocker = bar("thanh_lac", C_LEN, 0.14, green, LZ + 0.07)
    pins = [cyl(0.06, 0.3, (0, 0, LZ + 0.1), m=white, verts=24, name=f"chot{i}") for i in range(4)]
    pins[0].location.xy = base.xy
    pins[1].location.xy = (LX + D_LEN, 0)

    def bar_frames(o, starts, ends):
        keys(o, "location", 0, [s.x for s in starts])
        keys(o, "location", 1, [s.y for s in starts])
        keys(o, "rotation_euler", 2, [math.atan2((e - s).y, (e - s).x) for s, e in zip(starts, ends)])

    P = [base + l[0] for l in links]
    Q = [base + l[1] for l in links]
    Bp = [base + Vector((D_LEN, 0, 0))] * N_FRAMES
    bar_frames(crank, [base] * N_FRAMES, P)
    bar_frames(coupler, P, Q)
    bar_frames(rocker, Bp, Q)
    for pin, pts in ((pins[2], P), (pins[3], Q)):
        keys(pin, "location", 0, [p.x for p in pts])
        keys(pin, "location", 1, [p.y for p in pts])

    # ================================================= MÁY QUAY theo timeline
    shots = {
        "fan_hero": ((-1.5, -2.7, 1.35), (0, 0, 0.78), 40),
        "fan_side": ((2.7, -0.9, 1.25), (0, 0, 0.85), 40),
        "worm": ((MX + 0.6, -1.9, MZ + 0.6), (MX - 0.2, 0, MZ), 45),
        "gear": ((MX + 0.4, -2.2, MZ + 3.2), (MX, 0.7, MZ), 40),
        "linkage": ((LX + 0.75, -1.6, 4.6), (LX + 0.75, 0.35, 0), 35),
        "linkage_close": ((LX + 1.9, -1.4, 2.0), (LX + 1.4, 0.4, 0), 40),
    }
    cams = {}
    for name, (loc, tgt, lens) in shots.items():
        cd = bpy.data.cameras.new(name)
        cd.lens = lens
        cd.sensor_fit = "VERTICAL"
        c = bpy.data.objects.new("cam_" + name, cd)
        sc.collection.objects.link(c)
        c.location = loc
        look_at(c, tgt)
        cams[name] = (c, Vector(loc), Vector(tgt))
    for seg in TL["segments"]:
        f0 = max(1, int(seg["start"] * FPS) if seg is not TL["segments"][0] else 1)
        f1 = int(seg["end"] * FPS)
        c, loc, tgt = cams[seg["shot"]]
        m = sc.timeline_markers.new(seg["shot"], frame=f0)
        m.camera = c
        # đẩy máy chậm vào 10% trong mỗi đoạn
        for f, k in ((f0, 0.0), (f1, 0.1)):
            c.location = loc.lerp(tgt, k)
            c.keyframe_insert("location", frame=f)
    sc.camera = cams[TL["segments"][0]["shot"]][0]

    # ================================================= RENDER
    r = sc.render
    r.resolution_x, r.resolution_y = 1080, 1920
    r.use_motion_blur = True
    r.use_overwrite = False  # render tiếp được nếu bị ngắt
    r.filepath = "//frames/f_"  # tương đối với fan.blend, chạy được trên mọi máy
    r.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = "Standard"
    if PREVIEW:
        r.engine = "CYCLES"
        sc.cycles.samples = 8
        sc.cycles.use_denoising = False
        r.resolution_percentage = 25
    else:
        for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
            try:
                r.engine = eng
                break
            except TypeError:
                pass
        if hasattr(sc, "eevee"):
            sc.eevee.taa_render_samples = 32
        r.resolution_percentage = 100
    bpy.ops.wm.save_as_mainfile(filepath=str(BUILD / "fan.blend"))
    print(f"Đã lưu {BUILD / 'fan.blend'} — {N_FRAMES} khung hình")


build()
