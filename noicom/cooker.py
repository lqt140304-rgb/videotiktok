"""Dựng nồi cơm điện (nồi cơ, thân trắng hoa văn sen) với đầy đủ bộ phận bên trong.

Dùng:  from cooker import build_cooker
       parts = build_cooker(location=(0, 0.2, 0.75))
Mọi object nằm trong collection "Cooker", gốc toạ độ = tâm đáy nồi.
Kích thước, màu và vị trí theo noicom/DESIGN.md mục A.

Điều khiển X-ray qua vật liệu (giá trị keyframe được):
  set_val(mat, "xray", 0..1)  vỏ/lòng nồi: 0 = đặc, 1 = kính X-ray viền sáng
  set_val(mat, "glow", 0..N)  bộ phận: độ phát sáng màu riêng
"""
import math
import pathlib

import bpy  # noqa: I001  (bpy phải import trước bmesh)
import bmesh
from mathutils import Vector

ASSETS = pathlib.Path(__file__).resolve().parent / "assets"
XRAY_EDGE = (0.45, 0.85, 1.0)  # viền kính X-ray xanh nhạt


# ------------------------------------------------------------------ tiện ích
def _link(o, coll):
    for c in o.users_collection:
        c.objects.unlink(o)
    coll.objects.link(o)
    return o


def set_val(mat, name, v):
    mat.node_tree.nodes[name].outputs[0].default_value = v


def val_socket(mat, name):
    """Socket để keyframe: mat.node_tree.nodes[name].outputs[0]."""
    return mat.node_tree.nodes[name].outputs[0]


def xr_mat(name, color, rough=0.4, metal=0.0, image=None, glow=None, edge=XRAY_EDGE,
           transmission=0.0, ior=1.45, coat=0.0, code=None, edge_k=0.8):
    """Vật liệu có 2 trạng thái: thật (Principled) <-> X-ray (kính trong viền sáng).

    Node "xray" (Value) trộn giữa hai trạng thái. Node "glow" (Value) điều khiển phát sáng.
    """
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    N.clear()
    out = N.new("ShaderNodeOutputMaterial")
    pr = N.new("ShaderNodeBsdfPrincipled")
    pr.inputs["Base Color"].default_value = (*color, 1)
    pr.inputs["Roughness"].default_value = rough
    pr.inputs["Metallic"].default_value = metal
    pr.inputs["Transmission Weight"].default_value = transmission
    pr.inputs["IOR"].default_value = ior
    pr.inputs["Coat Weight"].default_value = coat
    if image:
        tex = N.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(str(image), check_existing=True)
        L.new(tex.outputs["Color"], pr.inputs["Base Color"])
    g = N.new("ShaderNodeValue"); g.name = g.label = "glow"; g.outputs[0].default_value = 0.0
    if glow:
        pr.inputs["Emission Color"].default_value = (*glow, 1)
        L.new(g.outputs[0], pr.inputs["Emission Strength"])
    # nhánh "màu mã": khi vào X-ray, bộ phận bên trong đổi sang MỘT màu đặc riêng, dễ phân biệt
    real = pr
    if code:
        cp = N.new("ShaderNodeBsdfPrincipled")
        cp.inputs["Base Color"].default_value = (*code, 1)
        cp.inputs["Roughness"].default_value = 0.35
        cp.inputs["Coat Weight"].default_value = 0.3
        cp.inputs["Emission Color"].default_value = (*code, 1)
        ga = N.new("ShaderNodeMath"); ga.operation = "ADD"; ga.inputs[1].default_value = 0.35
        L.new(g.outputs[0], ga.inputs[0]); L.new(ga.outputs[0], cp.inputs["Emission Strength"])
        xc = N.new("ShaderNodeValue"); xc.name = xc.label = "xcode"; xc.outputs[0].default_value = 0.0
        mc = N.new("ShaderNodeMixShader")
        L.new(xc.outputs[0], mc.inputs["Fac"]); L.new(pr.outputs[0], mc.inputs[1]); L.new(cp.outputs[0], mc.inputs[2])
        real = mc
    # nhánh X-ray: trong suốt + viền phát sáng theo góc nhìn (fresnel)
    lw = N.new("ShaderNodeLayerWeight"); lw.inputs["Blend"].default_value = 0.22
    pw = N.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 3.0
    L.new(lw.outputs["Facing"], pw.inputs[0])
    edge_col = code or edge
    em = N.new("ShaderNodeEmission"); em.inputs["Color"].default_value = (*edge_col, 1)
    # bộ phận đang sáng thì X-ray vẫn rực; ngược lại chỉ thấy viền mờ
    mul = N.new("ShaderNodeMath"); mul.operation = "MULTIPLY_ADD"
    L.new(pw.outputs[0], mul.inputs[0]); mul.inputs[1].default_value = edge_k
    L.new(g.outputs[0], mul.inputs[2])
    L.new(mul.outputs[0], em.inputs["Strength"])
    tr = N.new("ShaderNodeBsdfTransparent")
    add = N.new("ShaderNodeAddShader")
    L.new(tr.outputs[0], add.inputs[0]); L.new(em.outputs[0], add.inputs[1])
    x = N.new("ShaderNodeValue"); x.name = x.label = "xray"; x.outputs[0].default_value = 0.0
    mix = N.new("ShaderNodeMixShader")
    L.new(x.outputs[0], mix.inputs["Fac"])
    L.new(real.outputs[0], mix.inputs[1]); L.new(add.outputs[0], mix.inputs[2])
    L.new(mix.outputs[0], out.inputs["Surface"])
    if hasattr(m, "surface_render_method"):
        m.surface_render_method = "DITHERED"
    m.use_backface_culling = False
    return m


def assign(o, m):
    o.data.materials.clear()
    o.data.materials.append(m)
    return o


def smooth(o, subsurf=0, solidify=0.0, bevel=0.0):
    if o.type == "MESH":
        for p in o.data.polygons:
            p.use_smooth = True
    if solidify:
        s = o.modifiers.new("solid", "SOLIDIFY"); s.thickness = solidify; s.offset = -1
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL"); b.width = bevel; b.segments = 3
    if subsurf:
        s = o.modifiers.new("subsurf", "SUBSURF"); s.levels = s.render_levels = subsurf
    return o


def lathe(name, prof, mat, coll, steps=96, uv=False):
    """Xoay biên dạng [(r, z), ...] quanh trục Z."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0, z)) for r, z in prof]
    for a, b in zip(vs, vs[1:]):
        bm.edges.new((a, b))
    bmesh.ops.spin(bm, geom=bm.verts[:] + bm.edges[:], axis=(0, 0, 1), cent=(0, 0, 0),
                   steps=steps, angle=2 * math.pi, use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if uv:  # u = góc quanh trục, v = chiều cao (để quấn hoa văn)
        lay = bm.loops.layers.uv.new("UVMap")
        zs = [z for _, z in prof]
        z0, z1 = min(zs), max(zs)
        for f in bm.faces:
            us = [(math.atan2(l.vert.co.y, l.vert.co.x) / (2 * math.pi)) % 1.0 for l in f.loops]
            if max(us) - min(us) > 0.5:
                us = [u + 1 if u < 0.5 else u for u in us]
            for l, u in zip(f.loops, us):
                l[lay].uv = (u, (l.vert.co.z - z0) / (z1 - z0))
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me)
    coll.objects.link(o)
    return assign(o, mat)


def prim(kind, coll, mat, name, **kw):
    getattr(bpy.ops.mesh, f"primitive_{kind}_add")(**kw)
    o = bpy.context.object
    o.name = name
    _link(o, coll)
    return assign(o, mat)


def tube(name, pts, radius, mat, coll, kind="POLY", res=6):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"; cu.bevel_depth = radius; cu.bevel_resolution = res
    sp = cu.splines.new(kind)
    if kind == "BEZIER":
        sp.bezier_points.add(len(pts) - 1)
        for bp, p in zip(sp.bezier_points, pts):
            bp.co = p; bp.handle_left_type = bp.handle_right_type = "AUTO"
    else:
        sp.points.add(len(pts) - 1)
        for sp_pt, p in zip(sp.points, pts):
            sp_pt.co = (*p, 1)
    o = bpy.data.objects.new(name, cu)
    coll.objects.link(o)
    cu.materials.append(mat)
    return o


def text(name, body, size, loc, rot, mat, coll, font=None):
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = body; cu.size = size; cu.align_x = "CENTER"; cu.align_y = "CENTER"
    cu.extrude = 0.0004
    if font:
        cu.font = font
    o = bpy.data.objects.new(name, cu)
    o.location = loc; o.rotation_euler = rot
    coll.objects.link(o)
    cu.materials.append(mat)
    return o


# ------------------------------------------------------------------ dựng nồi
def build_cooker(location=(0, 0, 0)):
    coll = bpy.data.collections.new("Cooker")
    bpy.context.scene.collection.children.link(coll)
    font = bpy.data.fonts.load(str(ASSETS / "DejaVuSans-Bold.ttf"), check_existing=True)

    # ---- vật liệu (màu X-ray theo bảng A4)
    M = {
        "body": xr_mat("than_nhua_sen", (0.93, 0.91, 0.85), 0.28, image=ASSETS / "lotus_band.png", coat=0.4, edge_k=0.5),
        "lid": xr_mat("nap_trang", (0.93, 0.91, 0.85), 0.25, coat=0.5, edge_k=0.5),
        "dark": xr_mat("nhua_xam_than", (0.07, 0.07, 0.075), 0.55),
        "steel": xr_mat("inox", (0.8, 0.8, 0.82), 0.18, metal=1.0),
        "housing": xr_mat("ton_ma_kem", (0.55, 0.56, 0.58), 0.45, metal=0.8),
        "pot": xr_mat("long_noi_nhom", (0.78, 0.79, 0.8), 0.3, metal=1.0, edge=(0.8, 0.85, 0.9), code=(0.55, 0.6, 0.68), edge_k=0.4),
        "rice": xr_mat("gao", (0.95, 0.94, 0.9), 0.6, edge=(0.95, 0.95, 0.9), code=(0.92, 0.9, 0.82), edge_k=0.4),
        "water": xr_mat("nuoc", (0.75, 0.9, 1.0), 0.02, transmission=1.0, ior=1.33, glow=(0.2, 0.55, 1.0), code=(0.1, 0.4, 0.95), edge_k=0.4),
        "plate": xr_mat("mam_nhiet", (0.62, 0.62, 0.62), 0.5, metal=0.9, glow=(1.0, 0.42, 0.08), code=(0.95, 0.42, 0.1), edge_k=0.4),
        "element": xr_mat("soi_dot", (0.35, 0.2, 0.15), 0.4, metal=0.6, glow=(1.0, 0.25, 0.05), code=(1.0, 0.15, 0.05), edge_k=0.4),
        "magnet": xr_mat("nam_cham", (0.2, 0.22, 0.25), 0.5, glow=(0.0, 0.85, 1.0), code=(0.0, 0.8, 0.95), edge_k=0.4),
        "copper": xr_mat("dong", (0.85, 0.5, 0.3), 0.3, metal=1.0, glow=(1.0, 0.75, 0.3), code=(0.85, 0.5, 0.25), edge_k=0.4),
        "spring": xr_mat("lo_xo", (0.75, 0.75, 0.78), 0.25, metal=1.0, glow=(0.6, 0.9, 1.0), code=(0.85, 0.9, 0.95), edge_k=0.4),
        "lever": xr_mat("can_gat", (0.75, 0.7, 0.5), 0.35, metal=0.9, glow=(1.0, 0.85, 0.05), code=(1.0, 0.8, 0.05), edge_k=0.4),
        "bimetal": xr_mat("luong_kim", (0.7, 0.5, 0.75), 0.3, metal=0.9, glow=(0.75, 0.3, 1.0), code=(0.65, 0.25, 0.95), edge_k=0.4),
        "fuse": xr_mat("cau_chi", (0.9, 0.9, 0.88), 0.4, glow=(1, 1, 1), code=(0.95, 0.95, 0.95), edge_k=0.4),
        "wire_r": xr_mat("day_do", (0.6, 0.05, 0.04), 0.5, glow=(1.0, 0.2, 0.1), code=(0.85, 0.1, 0.08), edge_k=0.4),
        "wire_k": xr_mat("day_den", (0.03, 0.03, 0.03), 0.5, glow=(0.9, 0.9, 0.9), code=(0.15, 0.15, 0.17), edge_k=0.4),
        "rubber": xr_mat("cao_su", (0.03, 0.03, 0.03), 0.8),
        "led_r": xr_mat("den_do", (0.25, 0.02, 0.02), 0.2, glow=(1.0, 0.05, 0.02)),
        "led_y": xr_mat("den_vang", (0.25, 0.17, 0.02), 0.2, glow=(1.0, 0.6, 0.05)),
        "badge": xr_mat("huy_hieu_xam", (0.62, 0.63, 0.65), 0.2, metal=0.3, coat=0.6),
        "label_r": xr_mat("chu_do", (0.7, 0.04, 0.04), 0.4),
        "label_g": xr_mat("chu_xam", (0.22, 0.22, 0.23), 0.4),
        "slot": xr_mat("khe_xam", (0.25, 0.25, 0.26), 0.5),
        "key": xr_mat("phim_xam_nhat", (0.78, 0.78, 0.76), 0.3, coat=0.3),
    }
    P = {}  # các object quan trọng để animate

    # ---- VỎ NGOÀI (biên dạng (bán kính, độ cao))
    body_prof = [(0.118, 0.197), (0.128, 0.2), (0.138, 0.199), (0.144, 0.193), (0.148, 0.18),
                 (0.152, 0.14), (0.153, 0.10), (0.151, 0.06), (0.146, 0.035), (0.138, 0.02), (0.13, 0.015)]
    P["body"] = smooth(lathe("than_noi", body_prof[::-1], M["body"], coll, uv=True), solidify=0.003)
    P["base"] = smooth(lathe("de_noi", [(0.0, 0.0), (0.12, 0.0), (0.128, 0.004), (0.131, 0.016), (0.125, 0.02)],
                             M["dark"], coll), bevel=0.002)
    for k in range(4):  # chân cao su
        a = math.pi / 4 + k * math.pi / 2
        smooth(prim("cylinder", coll, M["rubber"], f"chan_{k}", radius=0.012, depth=0.006, vertices=24,
                    location=(0.1 * math.cos(a), 0.1 * math.sin(a), -0.002)), bevel=0.002)

    # ---- NẮP (bản lề phía sau, +Y)
    hinge = bpy.data.objects.new("ban_le_nap", None)
    hinge.location = (0, 0.14, 0.203)
    coll.objects.link(hinge)
    lid_prof = [(0.0, 0.262), (0.05, 0.259), (0.09, 0.25), (0.118, 0.236), (0.135, 0.22),
                (0.143, 0.209), (0.146, 0.203)]
    lid = smooth(lathe("nap_noi", lid_prof, M["lid"], coll), solidify=0.003, subsurf=1)
    rim = prim("torus", coll, M["steel"], "vien_nap", major_radius=0.1455, minor_radius=0.0025,
               location=(0, 0, 0.204), major_segments=96, minor_segments=10)
    inner_lid = smooth(lathe("nap_trong", [(0.0, 0.212), (0.11, 0.208), (0.118, 0.203)], M["steel"], coll),
                       solidify=0.0015)
    gasket = prim("torus", coll, M["rubber"], "gioang", major_radius=0.116, minor_radius=0.004,
                  location=(0, 0, 0.2), major_segments=96, minor_segments=8)
    vent = smooth(prim("cylinder", coll, M["dark"], "van_xa_hoi", radius=0.016, depth=0.012, vertices=32,
                       location=(0, -0.075, 0.256)), bevel=0.003)
    vent.rotation_euler = (math.radians(-17), 0, 0)
    vent_hole = prim("cylinder", coll, M["rubber"], "lo_van", radius=0.006, depth=0.004, vertices=16,
                     location=(0, -0.0765, 0.2615))
    vent_hole.rotation_euler = vent.rotation_euler
    P["vent_tip"] = Vector((0, -0.077, 0.266))
    # quai xách: cung nằm gập trên nắp, trục ở hai bên hông thân
    handle = tube("quai_xach", [(-0.156, 0.0, 0.15), (-0.14, 0.06, 0.225), (0, 0.11, 0.262),
                                (0.14, 0.06, 0.225), (0.156, 0.0, 0.15)], 0.006, M["dark"], coll, "BEZIER")
    for sx in (-1, 1):
        smooth(prim("cylinder", coll, M["dark"], f"truc_quai_{sx}", radius=0.012, depth=0.012, vertices=24,
                    location=(sx * 0.155, 0, 0.15), rotation=(0, math.pi / 2, 0)), bevel=0.002)
    for o in (lid, rim, inner_lid, vent, vent_hole):
        bpy.context.view_layer.update()
        mw = o.matrix_world.copy(); o.parent = hinge; o.matrix_world = mw
    P["lid_hinge"] = hinge

    # ---- MẶT ĐIỀU KHIỂN phía trước (-Y): gờ nhựa trắng đỉnh vòm, huy hiệu tròn NẤU/Ủ, khe + phím gạt
    w, z0, z1, depth = 0.037, 0.026, 0.118, 0.022
    me = bpy.data.meshes.new("go_dieu_khien")
    bm = bmesh.new()
    outline = [(-w, z0), (w, z0)] + [(w * math.cos(t), z1 - w + w * math.sin(t))
                                     for t in [math.pi * i / 24 for i in range(25)]]
    vs = [bm.verts.new((x, -0.138, z)) for x, z in outline]
    face = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    for v in ext["geom"]:
        if isinstance(v, bmesh.types.BMVert):
            v.co.y -= depth
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    panel = bpy.data.objects.new("go_dieu_khien", me); coll.objects.link(panel)
    assign(panel, M["lid"])
    bv = panel.modifiers.new("bevel", "BEVEL"); bv.width = 0.006; bv.segments = 6; bv.limit_method = "ANGLE"
    bv.harden_normals = True
    smooth(panel)
    FY = -0.160  # mặt trước của gờ
    # huy hiệu tròn xám bạc
    badge = smooth(prim("cylinder", coll, M["badge"], "huy_hieu", radius=0.021, depth=0.003, vertices=64,
                        location=(0, FY - 0.0006, 0.090), rotation=(math.pi / 2, 0, 0)), bevel=0.0012)
    text("chu_nau", "NẤU", 0.0085, (0, FY - 0.0023, 0.0915), (math.pi / 2, 0, 0), M["label_r"], coll, font)
    text("chu_u", "Ủ", 0.0085, (0, FY - 0.0023, 0.0815), (math.pi / 2, 0, 0), M["label_g"], coll, font)
    for name, z, m in (("den_nau", 0.0985, M["led_r"]), ("den_u", 0.0745, M["led_y"])):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, FY - 0.0022, z))
        o = bpy.context.object; o.name = name; _link(o, coll); assign(o, m)
        o.scale = (0.012, 0.001, 0.0018)
        smooth(o, bevel=0.0006)
        P[name] = o
    # khe chữ nhật (lõm, xám đậm) + phím gạt trượt dọc trong khe
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, FY + 0.0012, 0.051))
    slot = bpy.context.object; slot.name = "khe_gat"; _link(slot, coll); assign(slot, M["slot"])
    slot.scale = (0.03, 0.006, 0.034)
    smooth(slot, bevel=0.002)
    sw_pivot = bpy.data.objects.new("phim_gat_goc", None)
    sw_pivot.location = (0, 0, 0)
    coll.objects.link(sw_pivot)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, FY - 0.004, 0.051))
    key = bpy.context.object; key.name = "phim_gat"; _link(key, coll); assign(key, M["key"])
    key.scale = (0.024, 0.014, 0.011)
    smooth(key, bevel=0.003, subsurf=1)
    for k in range(3):  # rãnh chống trượt
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, FY - 0.011, 0.0475 + k * 0.0035))
        g = bpy.context.object; g.name = f"ranh_{k}"; _link(g, coll); assign(g, M["slot"])
        g.scale = (0.018, 0.0012, 0.0011)
        bpy.context.view_layer.update()
        mw = g.matrix_world.copy(); g.parent = key; g.matrix_world = mw
    bpy.context.view_layer.update()
    mw = key.matrix_world.copy(); key.parent = sw_pivot; key.matrix_world = mw
    P["switch"] = sw_pivot
    P["switch_cook_z"], P["switch_warm_z"] = -0.008, 0.009  # NẤU: phím ở dưới khe; Ủ: bật lên
    sw_pivot.location.z = P["switch_cook_z"]
    # dây nguồn phía sau
    tube("day_nguon", [(0, 0.15, 0.03), (0, 0.24, 0.02), (0.05, 0.32, 0.004), (0.2, 0.36, 0.004)],
         0.0035, M["rubber"], coll, "BEZIER")

    # ---- BÊN TRONG
    P["housing"] = smooth(lathe("vo_trong", [(0.0, 0.03), (0.124, 0.03), (0.126, 0.04), (0.126, 0.196)],
                                M["housing"], coll), solidify=0.0015)
    pot_prof = [(0.0, 0.045), (0.098, 0.045), (0.108, 0.048), (0.112, 0.058), (0.112, 0.178),
                (0.116, 0.183), (0.121, 0.184)]
    P["pot"] = smooth(lathe("long_noi", pot_prof, M["pot"], coll), solidify=0.002, subsurf=1)
    # vạch nước khắc bên trong
    P["rice"] = smooth(prim("cylinder", coll, M["rice"], "gao", radius=0.109, depth=0.05, vertices=64,
                            location=(0, 0, 0.073)), bevel=0.004)
    P["water"] = prim("cylinder", coll, M["water"], "nuoc", radius=0.109, depth=0.066, vertices=64,
                      location=(0, 0, 0.08))
    P["water_top"] = 0.113  # mặt nước (z) khi đầy
    # mâm nhiệt: đĩa đúc có lỗ giữa cho nam châm
    P["plate"] = smooth(lathe("mam_nhiet", [(0.022, 0.044), (0.095, 0.044), (0.1, 0.04), (0.1, 0.026),
                                           (0.022, 0.026), (0.022, 0.044)], M["plate"], coll), bevel=0.0015)
    P["element"] = prim("torus", coll, M["element"], "soi_dot", major_radius=0.065, minor_radius=0.0055,
                        location=(0, 0, 0.033), major_segments=96, minor_segments=12)
    for sx in (-1, 1):  # hai đầu cực sợi đốt chui xuống
        tube(f"cuc_soi_dot_{sx}", [(sx * 0.012, -0.063, 0.033), (sx * 0.012, -0.075, 0.02), (sx * 0.012, -0.085, 0.012)],
             0.003, M["element"], coll)
    # cảm biến nam châm ở tâm (trên: nam châm nhiệt + cốc đồng chạm đáy nồi)
    sensor = bpy.data.objects.new("cam_bien", None)
    sensor.location = (0, 0, 0)
    coll.objects.link(sensor)
    cup = smooth(prim("cylinder", coll, M["copper"], "coc_dong", radius=0.018, depth=0.006, vertices=48,
                      location=(0, 0, 0.042)), bevel=0.001)
    mag = smooth(prim("cylinder", coll, M["magnet"], "nam_cham_nhiet", radius=0.015, depth=0.014, vertices=48,
                      location=(0, 0, 0.032)), bevel=0.0015)
    bpy.context.view_layer.update()
    for o in (cup, mag):
        mw = o.matrix_world.copy(); o.parent = sensor; o.matrix_world = mw
    P["sensor"] = sensor
    P["magnet_mat"] = M["magnet"]
    # lò xo (đẩy nam châm lên) và nam châm cố định + thanh đẩy bên dưới
    turns, z0, z1, r = 6, 0.008, 0.025, 0.011
    pts = [(r * math.cos(2 * math.pi * turns * t), r * math.sin(2 * math.pi * turns * t), z0 + (z1 - z0) * t)
           for t in [i / 240 for i in range(241)]]
    P["spring"] = tube("lo_xo", pts, 0.0012, M["spring"], coll)
    P["fixed_mag"] = smooth(prim("cylinder", coll, M["magnet"], "nam_cham_co_dinh", radius=0.009, depth=0.006,
                                 vertices=32, location=(0, 0, 0.022)), bevel=0.001)
    smooth(prim("cylinder", coll, M["steel"], "thanh_day", radius=0.003, depth=0.02, vertices=12,
                location=(0, 0, 0.012)))
    # cần gạt chữ L: từ dưới tâm chạy ra phía trước tới công tắc; trục xoay ở giữa
    lever_pivot = bpy.data.objects.new("truc_can_gat", None)
    lever_pivot.location = (0, -0.07, 0.006)
    coll.objects.link(lever_pivot)
    lever = tube("can_gat_L", [(0, 0.01, 0.006), (0, -0.108, 0.006), (0, -0.122, 0.02), (0, -0.128, 0.05)],
                 0.0028, M["lever"], coll)
    smooth(prim("cylinder", coll, M["steel"], "chot_can_gat", radius=0.004, depth=0.02, vertices=16,
                location=(0, -0.07, 0.006), rotation=(0, math.pi / 2, 0)))
    bpy.context.view_layer.update()
    mw = lever.matrix_world.copy(); lever.parent = lever_pivot; lever.matrix_world = mw
    P["lever"] = lever_pivot
    # tiếp điểm công tắc (2 lá đồng)
    P["contacts"] = []
    for k, x in enumerate((0.022, 0.032)):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -0.13, 0.05))
        c = bpy.context.object; c.name = f"tiep_diem_{k}"; _link(c, coll); assign(c, M["copper"])
        c.scale = (0.003, 0.012, 0.02)
        P["contacts"].append(c)
    # thanh lưỡng kim giữ ấm, gắn hông mâm nhiệt (uốn được bằng modifier Simple Deform)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0.085, 0.045, 0.018))
    bim = bpy.context.object; bim.name = "thanh_luong_kim"; _link(bim, coll); assign(bim, M["bimetal"])
    bim.scale = (0.045, 0.008, 0.0025)
    bpy.ops.object.transform_apply(scale=True)
    sub = bim.modifiers.new("chia", "SUBSURF"); sub.levels = sub.render_levels = 3; sub.subdivision_type = "SIMPLE"
    bend = bim.modifiers.new("uon", "SIMPLE_DEFORM"); bend.deform_method = "BEND"; bend.deform_axis = "Y"
    bend.angle = math.radians(5)
    pivot = bpy.data.objects.new("tam_uon_luong_kim", None)  # uốn quanh tâm thanh, không quanh gốc nồi
    pivot.location = (0.085, 0.045, 0.018); coll.objects.link(pivot)
    bend.origin = pivot
    P["bimetal"] = bim
    P["fuse"] = smooth(prim("cylinder", coll, M["fuse"], "cau_chi_nhiet", radius=0.004, depth=0.022, vertices=16,
                            location=(0.03, 0.12, 0.014), rotation=(0, math.pi / 2, 0)))
    # dây điện bên trong: ổ cắm -> cầu chì -> công tắc -> sợi đốt
    P["wires"] = [
        tube("day_trong_do", [(0.0, 0.15, 0.03), (0.02, 0.12, 0.014), (0.05, 0.05, 0.01), (0.04, -0.06, 0.012),
                              (0.03, -0.12, 0.04)], 0.0016, M["wire_r"], coll, "BEZIER"),
        tube("day_trong_den", [(0.0, 0.15, 0.025), (-0.03, 0.1, 0.012), (-0.05, 0.0, 0.01), (-0.03, -0.07, 0.012),
                               (-0.012, -0.085, 0.012)], 0.0016, M["wire_k"], coll, "BEZIER"),
        tube("day_cong_tac", [(0.027, -0.13, 0.03), (0.02, -0.1, 0.012), (0.012, -0.085, 0.012)],
             0.0016, M["wire_r"], coll, "BEZIER"),
    ]

    # ---- mặt cắt: hộp cắt nửa X>0 (đặt xa = tắt; trượt xuống = cắt dần từ trên)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0.2, 0, 1.5))
    cutter = bpy.context.object; cutter.name = "hop_cat"; _link(cutter, coll)
    cutter.scale = (0.4, 0.5, 0.4)
    cutter.hide_render = True; cutter.display_type = "WIRE"
    for o in (P["body"], lid, inner_lid, P["housing"], P["pot"], P["plate"], P["rice"], P["water"], panel, P["base"]):
        b = o.modifiers.new("mat_cat", "BOOLEAN"); b.object = cutter; b.operation = "DIFFERENCE"
        b.solver = "EXACT"
    P["cutter"] = cutter
    P["cut_off_z"], P["cut_on_z"] = 1.5, 0.15  # z của hộp cắt khi tắt / khi cắt hết

    # ---- gốc nồi
    root = bpy.data.objects.new("NoiCom", None)
    coll.objects.link(root)
    bpy.context.view_layer.update()
    for o in list(coll.objects):
        if o is not root and o.parent is None:
            mw = o.matrix_world.copy(); o.parent = root; o.matrix_world = mw
    root.location = location
    P["root"] = root
    P["mats"] = M
    # nhóm vật liệu theo lớp X-ray (DESIGN C1)
    P["layer1"] = [M[k] for k in ("body", "lid", "dark", "steel", "housing", "rubber", "badge", "label_r", "label_g", "slot", "key")]
    P["layer2"] = [M[k] for k in ("pot", "rice")]
    return P


# ------------------------------------------------------------------ trạng thái nhanh (cho preview)
INTERNAL = ("pot", "rice", "water", "plate", "element", "magnet", "copper", "spring", "lever",
            "bimetal", "fuse", "wire_r", "wire_k")


def set_state(P, xray=0, glow=None, focus=None, cut=False, popped=False):
    """xray: 0 đặc, 1 = vỏ trong suốt, 2 = cả lòng nồi trong suốt.

    Khi X-ray: bộ phận bên trong đổi sang màu mã riêng. Bộ phận KHÔNG nằm trong `focus`
    bị làm mờ (ghost 88%) để mắt chỉ dồn vào 1-2 bộ phận đang được nói tới.
    """
    M = P["mats"]
    for m in P["layer1"]:
        set_val(m, "xray", 1.0 if xray >= 1 else 0.0)
    for k in INTERNAL:
        m = M[k]
        if "xcode" in m.node_tree.nodes:
            set_val(m, "xcode", 1.0 if xray >= 1 else 0.0)
        dim = xray >= 1 and focus is not None and k not in focus
        layer2 = k in ("pot", "rice")
        v = 1.0 if (layer2 and xray >= 2) else (0.88 if dim else 0.0)
        set_val(m, "xray", v)
        set_val(m, "glow", 0.0)
    for k, v in (glow or {}).items():
        set_val(M[k], "glow", v)
    P["cutter"].location.z = P["cut_on_z"] if cut else P["cut_off_z"]
    P["switch"].location.z = P["switch_warm_z"] if popped else P["switch_cook_z"]
    P["lever"].rotation_euler.x = math.radians(-6 if popped else 0)
    P["sensor"].location.z = -0.005 if popped else 0.0
    set_val(M["led_r"], "glow", 0 if popped else 25)
    set_val(M["led_y"], "glow", 25 if popped else 0)
