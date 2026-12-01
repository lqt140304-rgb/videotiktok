"""Căn bếp quê miền Bắc (khoảng 2005–2015) cho video nồi cơm điện.

Dùng:
    from kitchen import build_kitchen
    info = build_kitchen()   # {"lights": [...], "materials": [...], "fire_light": obj}

Toạ độ (mét): gốc = tâm sàn, X sang phải, Y vào sâu (tường sau Y=+1.6), Z lên.
Kệ gỗ: mặt trên z=0.75. Nồi cơm điện (đặt bởi module khác) tại (0, 0.2, 0.75), bán kính 0.16.
Mọi vật liệu đều procedural (node), không dùng ảnh.
Hàm KHÔNG reset scene, KHÔNG đặt camera/render.
"""
import math

import bpy  # noqa: I001  (bpy phải import trước bmesh)
import bmesh
from mathutils import Vector

ROOM_X, ROOM_Y, ROOM_H = 2.0, 1.6, 2.8  # nửa rộng, nửa sâu, chiều cao
WALL_T = 0.12
SHELF_TOP = 0.75
COOKER_POS = Vector((0.0, 0.2, SHELF_TOP))
STOVE_POS = Vector((-1.4, 0.9, 0.0))
WINDOW = dict(x0=-0.35, x1=0.75, z0=1.0, z1=1.85)  # ô cửa sổ trên tường sau

_MATS = []


# ============================================================ vật liệu
class _NT:
    """Tiện ích viết node gọn."""

    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        try:
            self.mat.use_nodes = True
        except Exception:
            pass
        self.nt = self.mat.node_tree
        self.bsdf = self.nt.nodes["Principled BSDF"]
        _MATS.append(self.mat)

    def n(self, kind, **props):
        node = self.nt.nodes.new(kind)
        for k, v in props.items():
            setattr(node, k, v)
        return node

    def link(self, a, b):
        self.nt.links.new(a, b)

    def set(self, key, value):
        self.bsdf.inputs[key].default_value = value

    def ramp(self, stops):
        r = self.n("ShaderNodeValToRGB")
        el = r.color_ramp.elements
        while len(el) < len(stops):
            el.new(0.5)
        for e, (pos, col) in zip(el, stops):
            e.position = pos
            e.color = (*col, 1) if len(col) == 3 else col
        return r

    def mix(self, fac, a, b):
        m = self.n("ShaderNodeMix", data_type="RGBA")
        self._in(m.inputs[0], fac)
        self._in(m.inputs[6], a)
        self._in(m.inputs[7], b)
        return m.outputs[2]

    def _in(self, sock, val):
        if isinstance(val, bpy.types.NodeSocket):
            self.link(val, sock)
        elif isinstance(val, (tuple, list)):
            sock.default_value = (*val, 1) if len(val) == 3 else val
        else:
            sock.default_value = val

    def noise(self, scale, detail=6.0, rough=0.6, vec=None):
        t = self.n("ShaderNodeTexNoise")
        t.inputs["Scale"].default_value = scale
        t.inputs["Detail"].default_value = detail
        t.inputs["Roughness"].default_value = rough
        if vec is not None:
            self.link(vec, t.inputs["Vector"])
        return t

    def bump(self, height, strength=0.2, dist=0.01):
        b = self.n("ShaderNodeBump")
        b.inputs["Strength"].default_value = strength
        b.inputs["Distance"].default_value = dist
        self.link(height, b.inputs["Height"])
        self.link(b.outputs["Normal"], self.bsdf.inputs["Normal"])
        return b

    def coord(self, kind="Object"):
        return self.n("ShaderNodeTexCoord").outputs[kind]

    def world_pos(self):
        return self.n("ShaderNodeNewGeometry").outputs["Position"]


def _mat_basic(name, color, rough=0.5, metal=0.0, spec=0.5):
    m = _NT(name)
    m.set("Base Color", (*color, 1))
    m.set("Roughness", rough)
    m.set("Metallic", metal)
    return m.mat


def _mat_wall():
    """Vôi vàng loang ố, chân tường ẩm, góc bếp củi ám khói."""
    m = _NT("tuong_voi")
    pos = m.world_pos()
    stain = m.noise(2.5, 10, 0.65, pos)
    stain_c = m.ramp([(0.3, (0.80, 0.62, 0.30)), (0.75, (0.66, 0.50, 0.24))])
    m.link(stain.outputs["Fac"], stain_c.inputs["Fac"])
    sep = m.n("ShaderNodeSeparateXYZ")
    m.link(pos, sep.inputs[0])
    # chân tường ẩm (dưới ~0.9 m), mép loang theo noise
    damp_n = m.noise(6, 4, 0.5, pos)
    damp_z = m.n("ShaderNodeMath", operation="ADD")
    m.link(sep.outputs["Z"], damp_z.inputs[0])
    m.link(damp_n.outputs["Fac"], damp_z.inputs[1])
    damp = m.n("ShaderNodeMapRange")
    damp.inputs["From Min"].default_value = 1.45
    damp.inputs["From Max"].default_value = 1.05
    m.link(damp_z.outputs[0], damp.inputs["Value"])
    c1 = m.mix(damp.outputs[0], stain_c.outputs["Color"], (0.50, 0.47, 0.36))
    # ám khói quanh góc bếp củi, đậm dần lên phía trên
    dist = m.n("ShaderNodeVectorMath", operation="DISTANCE")
    m.link(pos, dist.inputs[0])
    dist.inputs[1].default_value = (STOVE_POS.x - 0.4, STOVE_POS.y + 0.4, 1.9)
    soot_n = m.noise(1.6, 3, 0.45, pos)
    soot_sum = m.n("ShaderNodeMath", operation="MULTIPLY_ADD")
    m.link(soot_n.outputs["Fac"], soot_sum.inputs[0])
    soot_sum.inputs[1].default_value = 0.35
    m.link(dist.outputs["Value"], soot_sum.inputs[2])
    soot = m.n("ShaderNodeMapRange")
    soot.inputs["From Min"].default_value = 1.55
    soot.inputs["From Max"].default_value = 0.55
    m.link(soot_sum.outputs[0], soot.inputs["Value"])
    soot_f = m.n("ShaderNodeMath", operation="MULTIPLY")
    m.link(soot.outputs[0], soot_f.inputs[0])
    soot_f.inputs[1].default_value = 0.85
    c2 = m.mix(soot_f.outputs[0], c1, (0.07, 0.055, 0.045))
    m.link(c2, m.bsdf.inputs["Base Color"])
    m.set("Roughness", 0.95)
    m.bump(m.noise(40, 6, 0.7, pos).outputs["Fac"], 0.25, 0.004)
    return m.mat


def _mat_floor():
    """Gạch tàu đỏ 30x30, mạch vữa xám, viên đậm nhạt và mòn."""
    m = _NT("san_gach_do")
    pos = m.world_pos()
    b = m.n("ShaderNodeTexBrick", offset=0.0, squash=1.0)
    b.inputs["Scale"].default_value = 1.0
    b.inputs["Brick Width"].default_value = 0.3
    b.inputs["Row Height"].default_value = 0.3
    b.inputs["Mortar Size"].default_value = 0.008
    b.inputs["Mortar Smooth"].default_value = 0.3
    b.inputs["Bias"].default_value = 0.0
    b.inputs["Color1"].default_value = (0.36, 0.11, 0.055, 1)
    b.inputs["Color2"].default_value = (0.27, 0.08, 0.04, 1)
    b.inputs["Mortar"].default_value = (0.32, 0.30, 0.27, 1)
    m.link(pos, b.inputs["Vector"])
    wear = m.noise(8, 8, 0.6, pos)
    wear_c = m.ramp([(0.55, (0, 0, 0)), (0.85, (0.45, 0.45, 0.45))])
    m.link(wear.outputs["Fac"], wear_c.inputs["Fac"])
    col = m.mix(wear_c.outputs["Color"], b.outputs["Color"], (0.42, 0.24, 0.16))
    m.link(col, m.bsdf.inputs["Base Color"])
    rough = m.n("ShaderNodeMapRange")
    rough.inputs["To Min"].default_value = 0.55
    rough.inputs["To Max"].default_value = 0.9
    m.link(wear.outputs["Fac"], rough.inputs["Value"])
    m.link(rough.outputs[0], m.bsdf.inputs["Roughness"])
    m.bump(b.outputs["Fac"], 0.5, 0.004)
    return m.mat


def _mat_wood(name, dark=(0.20, 0.11, 0.05), light=(0.42, 0.26, 0.13), scale=6.0, axis="X", rough=0.6):
    """Gỗ cũ: vân sóng + noise, có vệt nước loang."""
    m = _NT(name)
    co = m.coord("Object")
    mp = m.n("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = {"X": (0.06, 1, 1.2), "Y": (1, 0.06, 1.2), "Z": (1.2, 1, 0.06)}[axis]
    m.link(co, mp.inputs["Vector"])
    w = m.n("ShaderNodeTexWave", wave_type="RINGS", rings_direction="SPHERICAL", wave_profile="SAW")
    w.inputs["Scale"].default_value = scale
    w.inputs["Distortion"].default_value = 10.0
    w.inputs["Detail"].default_value = 4.0
    m.link(mp.outputs[0], w.inputs["Vector"])
    r = m.ramp([(0.0, dark), (1.0, light)])
    m.link(w.outputs["Fac"], r.inputs["Fac"])
    stain = m.noise(4, 6, 0.6, co)
    st = m.ramp([(0.55, (0, 0, 0)), (0.7, (1, 1, 1))])
    m.link(stain.outputs["Fac"], st.inputs["Fac"])
    col = m.mix(st.outputs["Color"], r.outputs["Color"], tuple(c * 0.6 for c in dark))
    m.link(col, m.bsdf.inputs["Base Color"])
    m.set("Roughness", rough)
    m.bump(w.outputs["Fac"], 0.15, 0.002)
    return m.mat


def _mat_men_lam():
    """Sứ trắng men lam: viền xanh + hoạ tiết xanh loang."""
    m = _NT("men_lam")
    co = m.coord("Object")
    sep = m.n("ShaderNodeSeparateXYZ")
    m.link(co, sep.inputs[0])
    # viền xanh ở gần miệng (theo Z object của bát)
    band = m.ramp([(0.0, (1, 1, 1)), (0.62, (1, 1, 1)), (0.66, (0, 0, 0)), (0.72, (0, 0, 0)), (0.76, (1, 1, 1))])
    zr = m.n("ShaderNodeMapRange")
    zr.inputs["From Min"].default_value = 0.0
    zr.inputs["From Max"].default_value = 0.065
    m.link(sep.outputs["Z"], zr.inputs["Value"])
    m.link(zr.outputs[0], band.inputs["Fac"])
    flo = m.noise(30, 3, 0.5, co)
    fl = m.ramp([(0.6, (1, 1, 1)), (0.64, (0, 0, 0))])
    m.link(flo.outputs["Fac"], fl.inputs["Fac"])
    mul = m.n("ShaderNodeMix", data_type="RGBA", blend_type="MULTIPLY")
    mul.inputs[0].default_value = 1.0
    m.link(band.outputs["Color"], mul.inputs[6])
    m.link(fl.outputs["Color"], mul.inputs[7])
    col = m.mix(mul.outputs[2], (0.12, 0.25, 0.62), (0.93, 0.93, 0.90))
    m.link(col, m.bsdf.inputs["Base Color"])
    m.set("Roughness", 0.12)
    return m.mat


def _mat_bamboo_weave(name="tre_dan"):
    m = _NT(name)
    co = m.coord("Object")
    b = m.n("ShaderNodeTexBrick", offset=0.5)
    b.inputs["Scale"].default_value = 40
    b.inputs["Brick Width"].default_value = 0.5
    b.inputs["Row Height"].default_value = 0.25
    b.inputs["Mortar Size"].default_value = 0.03
    b.inputs["Color1"].default_value = (0.62, 0.47, 0.26, 1)
    b.inputs["Color2"].default_value = (0.52, 0.38, 0.19, 1)
    b.inputs["Mortar"].default_value = (0.2, 0.13, 0.06, 1)
    m.link(co, b.inputs["Vector"])
    m.link(b.outputs["Color"], m.bsdf.inputs["Base Color"])
    m.set("Roughness", 0.75)
    m.bump(b.outputs["Fac"], 0.6, 0.003)
    return m.mat


def _mat_glaze_brown():
    m = _NT("sanh_nau")
    co = m.coord("Object")
    n = m.noise(6, 8, 0.6, co)
    r = m.ramp([(0.3, (0.16, 0.07, 0.03)), (0.7, (0.32, 0.15, 0.06))])
    m.link(n.outputs["Fac"], r.inputs["Fac"])
    m.link(r.outputs["Color"], m.bsdf.inputs["Base Color"])
    m.set("Roughness", 0.18)
    return m.mat


def _mat_cast_iron():
    m = _NT("gang_den")
    co = m.coord("Object")
    n = m.noise(25, 8, 0.7, co)
    r = m.ramp([(0.4, (0.025, 0.024, 0.022)), (0.75, (0.09, 0.075, 0.06))])
    m.link(n.outputs["Fac"], r.inputs["Fac"])
    m.link(r.outputs["Color"], m.bsdf.inputs["Base Color"])
    m.set("Roughness", 0.75)
    m.set("Metallic", 0.4)
    m.bump(n.outputs["Fac"], 0.4, 0.003)
    return m.mat


def _mat_brick_stove():
    m = _NT("gach_kieng")
    co = m.coord("Object")
    n = m.noise(10, 8, 0.7, co)
    r = m.ramp([(0.3, (0.08, 0.04, 0.03)), (0.6, (0.38, 0.15, 0.08)), (0.9, (0.45, 0.2, 0.1))])
    m.link(n.outputs["Fac"], r.inputs["Fac"])
    m.link(r.outputs["Color"], m.bsdf.inputs["Base Color"])
    m.set("Roughness", 0.95)
    m.bump(n.outputs["Fac"], 0.5, 0.004)
    return m.mat


def _mat_ember():
    """Đầu củi cháy: than đỏ loang, phát sáng."""
    m = _NT("than_hong")
    co = m.coord("Object")
    n = m.noise(30, 6, 0.7, co)
    r = m.ramp([(0.35, (0.02, 0.015, 0.01)), (0.55, (1.0, 0.25, 0.03)), (0.8, (1.0, 0.55, 0.1))])
    m.link(n.outputs["Fac"], r.inputs["Fac"])
    m.link(r.outputs["Color"], m.bsdf.inputs["Base Color"])
    m.link(r.outputs["Color"], m.bsdf.inputs["Emission Color"])
    m.set("Emission Strength", 6.0)
    m.set("Roughness", 0.9)
    return m.mat


def _mat_emit(name, color, strength):
    m = _NT(name)
    m.set("Base Color", (*color, 1))
    m.set("Emission Color", (*color, 1))
    m.set("Emission Strength", strength)
    return m.mat


def _mat_thermos():
    """Vỏ phích sắt sơn đỏ, có hoa văn chấm trắng."""
    m = _NT("phich_do")
    co = m.coord("Object")
    v = m.n("ShaderNodeTexVoronoi")
    v.inputs["Scale"].default_value = 18
    m.link(co, v.inputs["Vector"])
    r = m.ramp([(0.0, (0.95, 0.9, 0.8)), (0.12, (0.95, 0.9, 0.8)), (0.14, (0.55, 0.05, 0.04))])
    m.link(v.outputs["Distance"], r.inputs["Fac"])
    m.link(r.outputs["Color"], m.bsdf.inputs["Base Color"])
    m.set("Roughness", 0.3)
    m.set("Metallic", 0.3)
    return m.mat


# ============================================================ hình học
def _link(obj):
    """Đưa object vào collection Kitchen (bỏ khỏi collection khác)."""
    col = bpy.data.collections["Kitchen"]
    for c in list(obj.users_collection):
        if c != col:
            c.objects.unlink(obj)
    if obj.name not in col.objects:
        col.objects.link(obj)
    return obj


def _assign(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    return obj


def _smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def _box(name, size, loc, mat, rot=(0, 0, 0), bevel=0.004):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.data.collections["Kitchen"].objects.link(o)
    o.location, o.rotation_euler = loc, rot
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL")
        b.width, b.segments = bevel, 2
        b.limit_method = "ANGLE"
    return _assign(o, mat)


def _cyl(name, r, h, loc, mat, rot=(0, 0, 0), verts=32, smooth=True):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r, depth=h)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.data.collections["Kitchen"].objects.link(o)
    o.location, o.rotation_euler = loc, rot
    _assign(o, mat)
    if smooth:
        _smooth(o)
        if hasattr(o.data, "set_sharp_from_angle"):
            o.data.set_sharp_from_angle(angle=math.radians(40))
    return o


def _lathe(name, prof, loc, mat, seg=48):
    """Tiện tròn quanh trục Z từ danh sách (r, z)."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0, z)) for r, z in prof]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, axis=(0, 0, 1), cent=(0, 0, 0), steps=seg, angle=2 * math.pi)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.data.collections["Kitchen"].objects.link(o)
    o.location = loc
    _assign(o, mat)
    _smooth(o)
    return o


def _curve(name, pts, bevel, mat, closed=False):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth, cu.bevel_resolution = bevel, 3
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (*c, 1)
    sp.use_endpoint_u = True
    sp.use_cyclic_u = closed
    sp.order_u = 3
    o = bpy.data.objects.new(name, cu)
    bpy.data.collections["Kitchen"].objects.link(o)
    cu.materials.append(mat)
    return o


# ============================================================ các phần của bếp
def _room(M):
    X, Y, H, T = ROOM_X, ROOM_Y, ROOM_H, WALL_T
    _box("san", (2 * X + 2 * T, 2 * Y + 2 * T, 0.05), (0, 0, -0.025), M["floor"], bevel=0)
    _box("tran", (2 * X + 2 * T, 2 * Y + 2 * T, 0.08), (0, 0, H + 0.04), M["ceiling"], bevel=0)
    # tường trái, phải
    _box("tuong_trai", (T, 2 * Y + 2 * T, H), (-X - T / 2, 0, H / 2), M["wall"], bevel=0)
    _box("tuong_phai", (T, 2 * Y + 2 * T, H), (X + T / 2, 0, H / 2), M["wall"], bevel=0)
    # tường sau có ô cửa sổ
    w = WINDOW
    yb = Y + T / 2
    _box("tuong_sau_trai", (w["x0"] + X, T, H), ((-X + w["x0"]) / 2, yb, H / 2), M["wall"], bevel=0)
    _box("tuong_sau_phai", (X - w["x1"], T, H), ((w["x1"] + X) / 2, yb, H / 2), M["wall"], bevel=0)
    ww = w["x1"] - w["x0"]
    cx = (w["x0"] + w["x1"]) / 2
    _box("tuong_sau_duoi", (ww, T, w["z0"]), (cx, yb, w["z0"] / 2), M["wall"], bevel=0)
    _box("tuong_sau_tren", (ww, T, H - w["z1"]), (cx, yb, (w["z1"] + H) / 2), M["wall"], bevel=0)
    # tường trước có cửa ra vào (x 0.2..1.2), camera đứng gần cửa
    d0, d1, dh = 0.2, 1.2, 2.1
    yf = -Y - T / 2
    _box("tuong_truoc_trai", (d0 + X, T, H), ((-X + d0) / 2, yf, H / 2), M["wall"], bevel=0)
    _box("tuong_truoc_phai", (X - d1, T, H), ((d1 + X) / 2, yf, H / 2), M["wall"], bevel=0)
    _box("tuong_truoc_tren", (d1 - d0, T, H - dh), ((d0 + d1) / 2, yf, (dh + H) / 2), M["wall"], bevel=0)
    # xà gỗ trần
    for x in (-1.2, 0.0, 1.2):
        _box(f"xa_tran_{x}", (0.1, 2 * Y, 0.12), (x, 0, H - 0.06), M["wood_dark"])


def _window(M):
    w = WINDOW
    y = ROOM_Y + WALL_T / 2
    cx = (w["x0"] + w["x1"]) / 2
    ww, hh = w["x1"] - w["x0"], w["z1"] - w["z0"]
    fr = 0.06
    for nm, size, loc in (
        ("khung_tren", (ww + 2 * fr, WALL_T + 0.04, fr), (cx, y, w["z1"] + fr / 2)),
        ("khung_duoi", (ww + 2 * fr, WALL_T + 0.1, fr), (cx, y - 0.03, w["z0"] - fr / 2)),
        ("khung_trai", (fr, WALL_T + 0.04, hh), (w["x0"] - fr / 2, y, (w["z0"] + w["z1"]) / 2)),
        ("khung_phai", (fr, WALL_T + 0.04, hh), (w["x1"] + fr / 2, y, (w["z0"] + w["z1"]) / 2)),
    ):
        _box(nm, size, loc, M["wood_dark"])
    # 7 song gỗ dọc
    n = 7
    for i in range(n):
        x = w["x0"] + ww * (i + 1) / (n + 1)
        _box(f"song_{i}", (0.035, 0.035, hh), (x, y, (w["z0"] + w["z1"]) / 2), M["wood_dark"], rot=(0, 0, math.radians(45)))
    # 2 cánh cửa gỗ mở ra ngoài
    for side, x in ((-1, w["x0"] - 0.02), (1, w["x1"] + 0.02)):
        o = _box(f"canh_cua_{side}", (ww / 2, 0.03, hh), (0, 0, 0), M["wood_dark"])
        o.location = (x + side * ww / 4 * math.cos(math.radians(70)), y + 0.06 + ww / 4 * math.sin(math.radians(70)), (w["z0"] + w["z1"]) / 2)
        o.rotation_euler = (0, 0, side * math.radians(70))
    # trời ngoài cửa sổ: tấm phát sáng màu chiều
    sky = _box("troi_ngoai", (6, 0.02, 4), (cx, ROOM_Y + 3.0, 1.6), M["sky"], bevel=0)
    sky.visible_shadow = False
    # bụi cây ngoài cửa (bóng tối mờ phía dưới) cho có chiều sâu
    for i, (dx, dz, s) in enumerate(((-0.8, 0.9, 0.7), (0.4, 0.7, 0.9), (1.4, 1.0, 0.6))):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=s, location=(cx + dx, ROOM_Y + 2.4, dz))
        o = _link(bpy.context.object)
        o.name = f"bui_cay_{i}"
        _assign(o, M["leaf"])
        _smooth(o)


def _shelf(M):
    """Kệ gỗ 1.4 x 0.6, mặt trên z=0.75, có tầng dưới."""
    L, D, T = 1.4, 0.6, 0.04
    cx, cy = 0.0, 0.2
    _box("ke_mat", (L, D, T), (cx, cy, SHELF_TOP - T / 2), M["wood"], bevel=0.008)
    _box("ke_tang_duoi", (L - 0.1, D - 0.06, 0.025), (cx, cy, 0.22), M["wood"])
    for sx in (-1, 1):
        for sy in (-1, 1):
            _box(f"ke_chan_{sx}{sy}", (0.05, 0.05, SHELF_TOP - T),
                 (cx + sx * (L / 2 - 0.05), cy + sy * (D / 2 - 0.05), (SHELF_TOP - T) / 2), M["wood_dark"])
    for sy in (-1, 1):
        _box(f"ke_giang_{sy}", (L - 0.1, 0.03, 0.06), (cx, cy + sy * (D / 2 - 0.05), 0.5), M["wood_dark"])
    # vài thứ ở tầng dưới: rổ khoai, nồi nhôm úp
    _lathe("ro_tang_duoi", [(0.0, 0.0), (0.14, 0.0), (0.18, 0.08), (0.185, 0.09)], (-0.35, 0.2, 0.235), M["bamboo"])
    for i in range(6):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.035, location=(-0.35 + 0.06 * math.cos(i), 0.2 + 0.06 * math.sin(i * 1.7), 0.29))
        o = _link(bpy.context.object)
        o.scale = (1.4, 1, 0.9)
        _assign(_smooth(o), M["sweet_potato"])
    _lathe("noi_nhom_up", [(0.0, 0.14), (0.15, 0.14), (0.16, 0.13), (0.16, 0.0), (0.17, 0.0)], (0.35, 0.2, 0.235), M["aluminium"])


def _bowl(name, loc, mat, scale=1.0):
    s = scale
    prof = [(0.0, 0.0), (0.03 * s, 0.0), (0.032 * s, 0.008 * s), (0.045 * s, 0.012 * s), (0.065 * s, 0.035 * s),
            (0.072 * s, 0.06 * s), (0.068 * s, 0.062 * s), (0.06 * s, 0.038 * s), (0.04 * s, 0.018 * s), (0.0, 0.015 * s)]
    return _lathe(name, prof, loc, mat)


def _shelf_items(M):
    top = SHELF_TOP
    # mâm nhôm bên phải nồi, có chồng 4 bát men lam + 1 đĩa
    tray = Vector((0.43, 0.18, top))
    _lathe("mam_nhom", [(0.0, 0.0), (0.2, 0.0), (0.215, 0.012), (0.22, 0.02), (0.212, 0.02), (0.205, 0.006), (0.0, 0.006)], tray, M["aluminium"], seg=64)
    for i in range(4):
        _bowl(f"bat_{i}", tray + Vector((0.07, 0.05, 0.006 + i * 0.022)), M["men_lam"])
    _bowl("bat_ngua", tray + Vector((-0.08, -0.07, 0.006)), M["men_lam"])
    _lathe("dia", [(0.0, 0.0), (0.06, 0.0), (0.1, 0.012), (0.11, 0.018), (0.105, 0.019), (0.09, 0.01), (0.0, 0.008)],
           tray + Vector((-0.06, 0.08, 0.006)), M["men_lam"])
    # ống đũa tre + đũa
    cup = Vector((-0.34, 0.38, top))
    _lathe("ong_dua", [(0.0, 0.0), (0.04, 0.0), (0.042, 0.15), (0.037, 0.15), (0.035, 0.01), (0.0, 0.01)], cup, M["bamboo_tube"])
    for i in range(9):
        a = i * 2.4
        o = _cyl(f"dua_{i}", 0.0035, 0.25, (0, 0, 0), M["chopstick"], verts=8)
        o.location = cup + Vector((0.018 * math.cos(a), 0.018 * math.sin(a), 0.13))
        o.rotation_euler = (0.08 * math.sin(a), 0.08 * math.cos(a), 0)
    # phích nước hoa (bên trái, phía sau)
    tp = Vector((-0.52, 0.33, top))
    _lathe("phich_than", [(0.0, 0.0), (0.06, 0.0), (0.062, 0.01), (0.062, 0.27), (0.05, 0.3), (0.0, 0.3)], tp, M["thermos"])
    _lathe("phich_vai", [(0.0, 0.0), (0.05, 0.0), (0.035, 0.03), (0.032, 0.05), (0.0, 0.05)], tp + Vector((0, 0, 0.3)), M["aluminium"])
    _cyl("phich_nut", 0.028, 0.03, tp + Vector((0, 0, 0.365)), M["cork"])
    # ấm tích sứ trắng men lam (bên trái, phía trước)
    kp = Vector((-0.4, 0.06, top))
    _lathe("am_than", [(0.0, 0.0), (0.05, 0.0), (0.075, 0.04), (0.08, 0.07), (0.07, 0.11), (0.045, 0.13), (0.0, 0.13)], kp, M["men_lam"])
    _lathe("am_nap", [(0.0, 0.03), (0.012, 0.03), (0.012, 0.02), (0.04, 0.0), (0.0, 0.0)], kp + Vector((0, 0, 0.128)), M["men_lam"])
    _curve("am_voi", [kp + Vector(p) for p in ((0.06, 0, 0.04), (0.1, 0, 0.07), (0.125, 0, 0.13))], 0.011, M["men_lam"])
    _curve("am_quai", [kp + Vector(p) for p in ((-0.045, 0, 0.13), (-0.02, 0, 0.21), (0.02, 0, 0.21), (0.045, 0, 0.13))], 0.004, M["bamboo_tube"])
    # chén uống trà nhỏ
    for i, d in enumerate(((-0.22, -0.02), (-0.27, -0.06))):
        _bowl(f"chen_{i}", Vector((d[0], d[1] + 0.06, top)), M["men_lam"], 0.55)


def _stove(M):
    """Bếp củi: kiềng 3 chân gạch, nồi gang, củi cháy, tro."""
    c = STOVE_POS
    # nền tro + đất nện
    _lathe("tro", [(0.0, 0.0), (0.45, 0.0), (0.5, 0.004), (0.0, 0.01)], c + Vector((0, 0, 0.001)), M["ash"], seg=40)
    # kiềng: 3 khối gạch đứng
    for i in range(3):
        a = math.radians(90 + i * 120)
        o = _box(f"kieng_{i}", (0.12, 0.2, 0.2), c + Vector((0.2 * math.cos(a), 0.2 * math.sin(a), 0.1)), M["brick_stove"],
                 rot=(0, 0, a + math.pi / 2), bevel=0.01)
    # nồi gang
    pot = c + Vector((0, 0, 0.2))
    _lathe("noi_gang", [(0.0, 0.0), (0.1, 0.0), (0.15, 0.04), (0.17, 0.1), (0.165, 0.17), (0.18, 0.18), (0.18, 0.19),
                        (0.155, 0.19), (0.155, 0.17), (0.16, 0.1), (0.14, 0.05), (0.0, 0.02)], pot, M["cast_iron"])
    _lathe("vung_go", [(0.0, 0.035), (0.08, 0.03), (0.165, 0.008), (0.17, 0.0), (0.0, 0.0)], pot + Vector((0, 0, 0.19)), M["wood_lid"])
    _box("num_vung", (0.07, 0.025, 0.025), pot + Vector((0, 0, 0.235)), M["wood_dark"])
    for s in (-1, 1):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.025, minor_radius=0.006, location=pot + Vector((s * 0.18, 0, 0.15)), rotation=(math.pi / 2, 0, 0))
        _assign(_link(bpy.context.object), M["cast_iron"])
    # củi: 5 thanh đâm vào tâm, đầu than hồng
    for i, a in enumerate((200, 235, 270, 305, 160)):
        ar = math.radians(a)
        d = Vector((math.cos(ar), math.sin(ar), 0))
        L = 0.55
        mid = c + d * (0.08 + L / 2) + Vector((0, 0, 0.04 + 0.015 * (i % 2)))
        o = _cyl(f"cui_{i}", 0.022 + 0.006 * (i % 3), L, mid, M["firewood"], verts=10)
        o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
        o.rotation_euler.rotate_axis("X", 0.12)
        e = _cyl(f"cui_than_{i}", 0.026 + 0.006 * (i % 3), 0.07, c + d * 0.1 + Vector((0, 0, 0.045)), M["ember"], verts=10)
        e.rotation_euler = o.rotation_euler
    # than vụn giữa bếp
    for i in range(14):
        a = i * 2.39
        r = 0.03 + 0.07 * ((i * 37) % 10) / 10
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.014 + 0.008 * (i % 3), location=c + Vector((r * math.cos(a), r * math.sin(a), 0.012)))
        _assign(_link(bpy.context.object), M["ember"])
    # que cời + đống củi xếp sát tường
    o = _cyl("que_coi", 0.008, 0.8, c + Vector((0.35, -0.35, 0.02)), M["firewood"], verts=8)
    o.rotation_euler = (math.pi / 2, 0, math.radians(30))
    for i in range(10):
        o = _cyl(f"dong_cui_{i}", 0.03, 0.6, (-1.88 + 0.05 * (i % 3), 0.15 + 0.065 * (i // 3) + 0.03 * (i % 2), 0.035 + 0.055 * (i % 3)),
                 M["firewood"], verts=10)
        o.rotation_euler = (math.pi / 2, 0, math.radians(90 + 4 * (i % 3)))
    # đèn lửa
    bpy.ops.object.light_add(type="POINT", location=c + Vector((0, 0, 0.12)))
    fire = _link(bpy.context.object)
    fire.name = "den_lua"
    fire.data.energy = 90
    fire.data.color = (1.0, 0.45, 0.12)
    fire.data.shadow_soft_size = 0.12
    return fire


def _cupboard(M):
    """Chạn bát gỗ 2 tầng, cửa lưới, sát tường phải."""
    x1 = ROOM_X
    d, w, h = 0.4, 0.8, 1.5
    cx, cy = x1 - d / 2, 0.85
    x0 = x1 - d
    # khung + vách
    _box("chan_noc", (d, w, 0.03), (cx, cy, h), M["wood"])
    _box("chan_day", (d, w, 0.03), (cx, cy, 0.35), M["wood"])
    _box("chan_giua", (d, w, 0.02), (cx, cy, 0.9), M["wood"])
    _box("chan_lung", (0.02, w, h - 0.35), (x1 - 0.01, cy, (h + 0.35) / 2), M["wood"])
    for s in (-1, 1):
        _box(f"chan_hong_{s}", (d, 0.025, h - 0.35), (cx, cy + s * w / 2, (h + 0.35) / 2), M["wood"])
        for sx in (0, 1):
            _box(f"chan_chan_{s}{sx}", (0.045, 0.045, 0.35), (x0 + 0.03 + sx * (d - 0.06), cy + s * (w / 2 - 0.02), 0.175), M["wood_dark"])
    # cửa lưới mặt trước (2 tầng x 2 cánh)
    for zi, (z0, z1) in enumerate(((0.37, 0.89), (0.91, 1.48))):
        for s in (-1, 1):
            yc = cy + s * w / 4
            zc = (z0 + z1) / 2
            hh = z1 - z0
            for nm, size, loc in (("t", (0.025, w / 2, 0.03), (x0, yc, z1 - 0.015)), ("b", (0.025, w / 2, 0.03), (x0, yc, z0 + 0.015)),
                                  ("l", (0.025, 0.03, hh), (x0, yc - w / 4 + 0.015, zc)), ("r", (0.025, 0.03, hh), (x0, yc + w / 4 - 0.015, zc))):
                _box(f"chan_cua_{zi}{s}{nm}", size, loc, M["wood_dark"])
            bpy.ops.mesh.primitive_grid_add(x_subdivisions=22, y_subdivisions=26, size=1, location=(x0 - 0.002, yc, zc), rotation=(0, math.pi / 2, 0))
            g = _link(bpy.context.object)
            g.scale = (hh - 0.04, w / 2 - 0.04, 1)
            wf = g.modifiers.new("luoi", "WIREFRAME")
            wf.thickness = 0.0025
            _assign(g, M["mesh_wire"])
    # bát đĩa bên trong (thấy qua lưới)
    for zi, z in enumerate((0.92, 0.37)):
        for i in range(3):
            for k in range(3 + (i % 2)):
                _bowl(f"chan_bat_{zi}_{i}_{k}", (cx + 0.02, cy - 0.25 + i * 0.25, z + 0.01 + k * 0.022), M["men_lam"])
    _lathe("chan_dia_dung", [(0.0, 0.0), (0.06, 0.0), (0.1, 0.012), (0.11, 0.018), (0.0, 0.01)], (cx + 0.1, cy + 0.1, 1.1), M["men_lam"]).rotation_euler = (0, math.radians(-75), 0)


def _jar(M):
    """Chum sành nâu, nắp gỗ, gáo dừa (góc trái phía trước)."""
    p = Vector((-1.62, -0.75, 0))
    _lathe("chum", [(0.0, 0.0), (0.16, 0.0), (0.2, 0.05), (0.27, 0.22), (0.28, 0.33), (0.24, 0.48), (0.17, 0.56), (0.175, 0.6),
                    (0.16, 0.6), (0.155, 0.56), (0.0, 0.55)], p, M["glaze_brown"], seg=56)
    _lathe("chum_nap", [(0.0, 0.02), (0.2, 0.012), (0.2, 0.0), (0.0, 0.0)], p + Vector((0, 0, 0.6)), M["wood_lid"])
    gao = _lathe("gao_dua", [(0.0, 0.0), (0.03, 0.002), (0.06, 0.02), (0.07, 0.05), (0.064, 0.05), (0.055, 0.024), (0.0, 0.008)],
                 p + Vector((0.03, 0.02, 0.62)), M["coconut"])
    o = _cyl("gao_can", 0.008, 0.28, p + Vector((0.16, 0.12, 0.66)), M["bamboo_tube"], verts=8)
    o.rotation_euler = (math.pi / 2, 0, math.radians(35))
    o.rotation_euler.rotate_axis("X", 0.2)
    return gao


def _baskets(M):
    """2 rổ rá tre treo trên tường sau (bên phải cửa sổ)."""
    y = ROOM_Y - 0.035
    for i, (x, z, r) in enumerate(((1.2, 1.55, 0.21), (1.55, 1.28, 0.17))):
        o = _lathe(f"ro_{i}", [(0.0, 0.0), (r * 0.7, 0.0), (r, 0.06), (r + 0.006, 0.065), (r * 0.98, 0.07), (r * 0.68, 0.006), (0.0, 0.006)],
                   (x, y - 0.04, z), M["bamboo"], seg=40)
        o.rotation_euler = (math.radians(-80), 0, 0)
        _cyl(f"dinh_{i}", 0.004, 0.06, (x, y, z + r * 0.95), M["iron_nail"], rot=(math.pi / 2, 0, 0), verts=8)
    # lịch treo tường cũ cho thêm chất sống
    _box("lich_to", (0.24, 0.005, 0.34), (-1.05, ROOM_Y - 0.004, 1.55), M["calendar"], bevel=0)
    _box("lich_dau", (0.26, 0.012, 0.05), (-1.05, ROOM_Y - 0.008, 1.74), M["calendar_red"])


# ============================================================ ánh sáng
def _lights():
    lights = []
    # nắng chiều 3500K chiếu xiên qua cửa sổ (từ phía sau-phải, thấp)
    bpy.ops.object.light_add(type="SUN", location=(0.2, 3.0, 3.0))
    sun = _link(bpy.context.object)
    sun.name = "nang_chieu"
    sun.data.energy = 6.0
    sun.data.color = (1.0, 0.72, 0.44)
    sun.data.angle = math.radians(1.2)
    d = Vector((-0.15, -1.0, -0.42)).normalized()  # nắng xiên thấp ~22°, vệt song cửa rơi đúng lên kệ + nồi
    sun.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    lights.append(sun)
    # ánh trời qua cửa sổ (area, mềm, ấm)
    bpy.ops.object.light_add(type="AREA", location=((WINDOW["x0"] + WINDOW["x1"]) / 2, ROOM_Y - 0.05, (WINDOW["z0"] + WINDOW["z1"]) / 2))
    win = _link(bpy.context.object)
    win.name = "anh_cua_so"
    win.data.shape = "RECTANGLE"
    win.data.size, win.data.size_y = WINDOW["x1"] - WINDOW["x0"], WINDOW["z1"] - WINDOW["z0"]
    win.data.energy = 45
    win.data.color = (1.0, 0.82, 0.62)
    win.rotation_euler = (math.radians(-90), 0, 0)
    lights.append(win)
    # ánh trời lạnh từ cửa ra vào
    bpy.ops.object.light_add(type="AREA", location=(0.7, -ROOM_Y + 0.05, 1.05))
    door = _link(bpy.context.object)
    door.name = "anh_cua_ra_vao"
    door.data.shape = "RECTANGLE"
    door.data.size, door.data.size_y = 1.0, 2.1
    door.data.energy = 22
    door.data.color = (0.7, 0.8, 1.0)
    door.rotation_euler = (math.radians(90), 0, 0)
    lights.append(door)
    # hắt sáng ấm từ trần (giả bounce)
    bpy.ops.object.light_add(type="AREA", location=(0.0, 0.2, ROOM_H - 0.2))
    fill = _link(bpy.context.object)
    fill.name = "hat_sang_tran"
    fill.data.size = 2.5
    fill.data.energy = 18
    fill.data.color = (1.0, 0.85, 0.65)
    fill.visible_glossy = False
    lights.append(fill)
    return lights


# ============================================================ API
def build_kitchen():
    _MATS.clear()
    sc = bpy.context.scene
    col = bpy.data.collections.get("Kitchen") or bpy.data.collections.new("Kitchen")
    if col.name not in sc.collection.children:
        sc.collection.children.link(col)

    M = {
        "wall": _mat_wall(),
        "floor": _mat_floor(),
        "ceiling": _mat_basic("tran_go", (0.12, 0.08, 0.05), 0.9),
        "wood": _mat_wood("go_ke", (0.20, 0.11, 0.05), (0.32, 0.19, 0.09), 4.0, "X"),
        "wood_dark": _mat_wood("go_dam", (0.09, 0.05, 0.025), (0.22, 0.12, 0.055), 8.0, "Z"),
        "wood_lid": _mat_wood("go_vung", (0.24, 0.15, 0.07), (0.45, 0.31, 0.16), 14.0, "Z"),
        "sky": _mat_emit("troi_chieu", (1.0, 0.78, 0.5), 3.0),
        "leaf": _mat_basic("la_cay", (0.06, 0.1, 0.03), 0.8),
        "aluminium": _mat_basic("nhom", (0.75, 0.75, 0.73), 0.32, 1.0),
        "men_lam": _mat_men_lam(),
        "bamboo": _mat_bamboo_weave(),
        "bamboo_tube": _mat_basic("tre_ong", (0.55, 0.42, 0.18), 0.5),
        "chopstick": _mat_basic("dua_tre", (0.62, 0.48, 0.26), 0.55),
        "thermos": _mat_thermos(),
        "cork": _mat_basic("nut_ban", (0.5, 0.34, 0.18), 0.8),
        "sweet_potato": _mat_basic("khoai_lang", (0.42, 0.12, 0.12), 0.7),
        "cast_iron": _mat_cast_iron(),
        "brick_stove": _mat_brick_stove(),
        "ember": _mat_ember(),
        "firewood": _mat_wood("cui", (0.06, 0.04, 0.025), (0.16, 0.11, 0.07), 20.0, "Z", 0.9),
        "ash": _mat_basic("tro_bep", (0.22, 0.21, 0.2), 1.0),
        "glaze_brown": _mat_glaze_brown(),
        "coconut": _mat_basic("gao_dua", (0.22, 0.13, 0.07), 0.7),
        "mesh_wire": _mat_basic("luoi_thep", (0.08, 0.08, 0.08), 0.6, 0.6),
        "iron_nail": _mat_basic("dinh_sat", (0.1, 0.1, 0.1), 0.5, 1.0),
        "calendar": _mat_basic("lich_giay", (0.9, 0.86, 0.75), 0.9),
        "calendar_red": _mat_basic("lich_do", (0.6, 0.06, 0.05), 0.6),
    }
    _room(M)
    _window(M)
    _shelf(M)
    _shelf_items(M)
    fire = _stove(M)
    _cupboard(M)
    _jar(M)
    _baskets(M)
    lights = _lights() + [fire]
    bpy.context.view_layer.update()
    return {"lights": lights, "materials": list(_MATS), "fire_light": fire}
