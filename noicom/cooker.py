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
from mathutils import Matrix, Vector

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
           transmission=0.0, ior=1.45, coat=0.0, code=None, edge_k=0.8, vcol=False, bump=None,
           code_mix=0.65):
    """Vật liệu có 2 trạng thái: thật (Principled) <-> X-ray (kính trong viền sáng).

    Node "xray" (Value) trộn giữa hai trạng thái. Node "glow" (Value) điều khiển phát sáng.
    vcol: màu/kim loại/độ nhám/mặt nạ phát sáng đọc từ thuộc tính đỉnh "Col" (rgb + a = kim loại)
          và "Aux" (r = mặt nạ phát sáng, g = độ nhám) -> một vật liệu có nhiều chi tiết nhiều màu.
    bump: dict(kind="noise"|"voronoi", scale, strength, detail) -> nhám/hạt bề mặt (giữ cả khi X-ray).
    Màu mã (code) TRỘN với màu thật (code_mix) thay vì phủ phẳng, để chi tiết còn đọc được.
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
    # nguồn màu thật
    msk = None  # socket mặt nạ phát sáng
    real_col = N.new("ShaderNodeRGB"); real_col.outputs[0].default_value = (*color, 1)
    col_sock = real_col.outputs[0]
    metal_sock = None
    if vcol:
        vc = N.new("ShaderNodeVertexColor"); vc.layer_name = "Col"
        ax = N.new("ShaderNodeVertexColor"); ax.layer_name = "Aux"
        sp = N.new("ShaderNodeSeparateColor")
        L.new(ax.outputs["Color"], sp.inputs["Color"])
        L.new(vc.outputs["Color"], pr.inputs["Base Color"])
        L.new(vc.outputs["Alpha"], pr.inputs["Metallic"])
        L.new(sp.outputs["Green"], pr.inputs["Roughness"])
        col_sock, metal_sock, msk = vc.outputs["Color"], vc.outputs["Alpha"], sp.outputs["Red"]
    elif image:
        tex = N.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(str(image), check_existing=True)
        L.new(tex.outputs["Color"], pr.inputs["Base Color"])
        col_sock = tex.outputs["Color"]
    # bump dùng chung cho cả nhánh thật và nhánh màu mã
    nrm = None
    if bump:
        tc = N.new("ShaderNodeTexCoord")
        if bump.get("kind", "noise") == "voronoi":
            tx = N.new("ShaderNodeTexVoronoi"); tx.feature = "F1"
            tx.inputs["Scale"].default_value = bump["scale"]
            tx.inputs["Randomness"].default_value = 0.9
            h = tx.outputs["Distance"]
        else:
            tx = N.new("ShaderNodeTexNoise")
            tx.inputs["Scale"].default_value = bump["scale"]
            tx.inputs["Detail"].default_value = bump.get("detail", 6.0)
            tx.inputs["Roughness"].default_value = 0.65
            h = tx.outputs["Fac"]
        L.new(tc.outputs["Object"], tx.inputs["Vector"])
        bm_ = N.new("ShaderNodeBump")
        bm_.inputs["Strength"].default_value = bump.get("strength", 0.3)
        bm_.inputs["Distance"].default_value = bump.get("distance", 0.002)
        bm_.invert = bump.get("kind") == "voronoi"
        L.new(h, bm_.inputs["Height"])
        nrm = bm_.outputs["Normal"]
        L.new(nrm, pr.inputs["Normal"])
    g = N.new("ShaderNodeValue"); g.name = g.label = "glow"; g.outputs[0].default_value = 0.0
    if glow:
        pr.inputs["Emission Color"].default_value = (*glow, 1)
        if msk is not None:
            gm = N.new("ShaderNodeMath"); gm.operation = "MULTIPLY"
            L.new(g.outputs[0], gm.inputs[0]); L.new(msk, gm.inputs[1])
            L.new(gm.outputs[0], pr.inputs["Emission Strength"])
        else:
            L.new(g.outputs[0], pr.inputs["Emission Strength"])
    # nhánh "màu mã": TRỘN màu thật với màu mã, giữ bump + kim loại một phần + phát sáng nhẹ
    real = pr
    if code:
        cp = N.new("ShaderNodeBsdfPrincipled")
        mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"
        mx.inputs[0].default_value = code_mix
        if vcol:  # hệ số trộn nhân với kênh B của Aux (mặc định 1) -> từng chi tiết trộn màu mã khác nhau
            mk_ = N.new("ShaderNodeMath"); mk_.operation = "MULTIPLY"; mk_.inputs[0].default_value = code_mix
            L.new(sp.outputs["Blue"], mk_.inputs[1]); L.new(mk_.outputs[0], mx.inputs[0])
        L.new(col_sock, mx.inputs[6]); mx.inputs[7].default_value = (*code, 1)
        L.new(mx.outputs[2], cp.inputs["Base Color"])
        cp.inputs["Roughness"].default_value = min(0.55, rough * 0.6 + 0.2)
        cp.inputs["Coat Weight"].default_value = 0.25
        if metal_sock is not None:
            mm_ = N.new("ShaderNodeMath"); mm_.operation = "MULTIPLY"; mm_.inputs[1].default_value = 0.5
            L.new(metal_sock, mm_.inputs[0]); L.new(mm_.outputs[0], cp.inputs["Metallic"])
        else:
            cp.inputs["Metallic"].default_value = metal * 0.5
        if nrm is not None:
            L.new(nrm, cp.inputs["Normal"])
        cp.inputs["Emission Color"].default_value = (*code, 1)
        if msk is not None:
            gm2 = N.new("ShaderNodeMath"); gm2.operation = "MULTIPLY"
            L.new(g.outputs[0], gm2.inputs[0]); L.new(msk, gm2.inputs[1])
            gsrc = gm2.outputs[0]
        else:
            gsrc = g.outputs[0]
        ga = N.new("ShaderNodeMath"); ga.operation = "ADD"; ga.inputs[1].default_value = 0.15
        L.new(gsrc, ga.inputs[0]); L.new(ga.outputs[0], cp.inputs["Emission Strength"])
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


# ------------------------------------------------------------------ bộ dựng lưới nhiều màu (linh kiện chi tiết)
# Mỗi chi tiết là một "spec" (rgb, kim_loại, độ_nhám[, mặt_nạ_phát_sáng]) ghi vào thuộc tính đỉnh Col/Aux.
ALU = ((0.60, 0.60, 0.62), 0.95, 0.5)
ALU_D = ((0.34, 0.34, 0.36), 0.9, 0.6)
STEEL = ((0.72, 0.72, 0.75), 1.0, 0.22)
STEEL_D = ((0.30, 0.30, 0.33), 1.0, 0.38)
BRASS = ((0.80, 0.58, 0.20), 1.0, 0.3)
COPPER = ((0.85, 0.42, 0.22), 1.0, 0.28)
SILVER = ((0.93, 0.93, 0.95), 1.0, 0.12)
CERAMIC = ((0.93, 0.92, 0.88), 0.0, 0.45)
BAKE = ((0.30, 0.13, 0.065), 0.0, 0.4)
CREAM = ((0.90, 0.85, 0.68), 0.0, 0.35)
CREAM_D = ((0.50, 0.46, 0.36), 0.0, 0.5)
FERRITE = ((0.07, 0.075, 0.085), 0.25, 0.45)
SHEATH = ((0.33, 0.27, 0.24), 0.7, 0.4)
AMBER = ((0.85, 0.66, 0.28), 0.0, 0.7)
INS_R = ((0.60, 0.04, 0.04), 0.0, 0.5)
INS_K = ((0.025, 0.025, 0.028), 0.0, 0.5)
MAG_N = ((0.62, 0.04, 0.04), 0.3, 0.4)
NONSTICK = ((0.035, 0.035, 0.04), 0.0, 0.5)
WHITE = ((0.92, 0.92, 0.92), 0.0, 0.4)


def _rot(axis):
    a = {"x": Vector((1, 0, 0)), "y": Vector((0, 1, 0)), "z": Vector((0, 0, 1))}.get(axis) if isinstance(axis, str) else Vector(axis).normalized()
    return Vector((0, 0, 1)).rotation_difference(a).to_matrix().to_4x4()


class MB:
    """Dựng một object mesh nhiều chi tiết, mỗi chi tiết một màu/kim loại/độ nhám (vertex color)."""

    def __init__(self, name):
        self.name = name
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.float_color.new("Col")
        self.aux = self.bm.loops.layers.float_color.new("Aux")

    def _paint(self, verts, spec):
        rgb, metal, rough = spec[0], spec[1], spec[2]
        em = spec[3] if len(spec) > 3 else 1.0
        faces = {f for v in verts for f in v.link_faces}
        for f in faces:
            for l in f.loops:
                l[self.col] = (*rgb, metal); l[self.aux] = (em, rough, spec[4] if len(spec) > 4 else 1.0, 1.0)

    def cyl(self, c, r, h, spec, axis="z", seg=24, r2=None, caps=True):
        M = Matrix.Translation(Vector(c)) @ _rot(axis)
        res = bmesh.ops.create_cone(self.bm, cap_ends=caps, cap_tris=False, segments=seg, radius1=r,
                                    radius2=r if r2 is None else r2, depth=h, matrix=M)
        self._paint(res["verts"], spec)

    def box(self, c, size, spec, rot=None):
        M = Matrix.Translation(Vector(c))
        if rot is not None:
            M = M @ rot
        M = M @ Matrix.Diagonal((*size, 1.0))
        res = bmesh.ops.create_cube(self.bm, size=1.0, matrix=M)
        self._paint(res["verts"], spec)

    def sphere(self, c, r, spec, seg=10):
        res = bmesh.ops.create_uvsphere(self.bm, u_segments=seg, v_segments=max(4, seg // 2), radius=r,
                                        matrix=Matrix.Translation(Vector(c)))
        self._paint(res["verts"], spec)

    def lathe(self, prof, spec, c=(0, 0, 0), axis="z", seg=48, closed=False, specs=None):
        """Xoay biên dạng [(r, z), ...]; closed=True nối điểm cuối về điểm đầu; specs: màu theo từng đoạn."""
        M = Matrix.Translation(Vector(c)) @ _rot(axis)
        n = len(prof)
        ring = []
        for r, z in prof:
            if r < 1e-9:
                ring.append([self.bm.verts.new(M @ Vector((0, 0, z)))] * seg)
            else:
                ring.append([self.bm.verts.new(M @ Vector((r * math.cos(2 * math.pi * i / seg),
                                                           r * math.sin(2 * math.pi * i / seg), z)))
                             for i in range(seg)])
        nseg = n if closed else n - 1
        for k in range(nseg):
            a, b = ring[k], ring[(k + 1) % n]
            vs = []
            for i in range(seg):
                j = (i + 1) % seg
                quad = [a[i], a[j], b[j], b[i]]
                uq = []
                for v in quad:
                    if v not in uq:
                        uq.append(v)
                if len(uq) >= 3:
                    try:
                        f = self.bm.faces.new(uq)
                    except ValueError:
                        continue
                    vs.extend(uq)
            self._paint(vs, specs[k] if specs else spec)

    def torus(self, c, R, r, spec, axis="z", seg=40, seg2=10):
        prof = [(R + r * math.cos(2 * math.pi * i / seg2), r * math.sin(2 * math.pi * i / seg2)) for i in range(seg2)]
        self.lathe(prof, spec, c=c, axis=axis, seg=seg, closed=True)

    def ring(self, c, r_in, r_out, h, spec, axis="z", seg=32):
        hh = h / 2
        self.lathe([(r_in, -hh), (r_out, -hh), (r_out, hh), (r_in, hh)], spec, c=c, axis=axis, seg=seg, closed=True)

    def hexnut(self, c, r, h, hole, spec, axis="z"):
        self.lathe([(hole, -h / 2), (r, -h / 2), (r, h / 2), (hole, h / 2)], spec, c=c, axis=axis, seg=6, closed=True)

    def sweep(self, pts, radius, spec, seg=8, caps=True):
        pts = [Vector(p) for p in pts]
        n = len(pts)
        tans = []
        for i in range(n):
            a = pts[max(i - 1, 0)]; b = pts[min(i + 1, n - 1)]
            tans.append((b - a).normalized())
        t0 = tans[0]
        ref = Vector((0, 0, 1)) if abs(t0.z) < 0.9 else Vector((1, 0, 0))
        nrm = t0.cross(ref).normalized()
        rings = []
        for i in range(n):
            t = tans[i]
            nrm = (nrm - t * nrm.dot(t)).normalized()
            bn = t.cross(nrm)
            rr = radius[i] if isinstance(radius, (list, tuple)) else radius
            rings.append([self.bm.verts.new(pts[i] + (nrm * math.cos(2 * math.pi * k / seg)
                                                     + bn * math.sin(2 * math.pi * k / seg)) * rr)
                          for k in range(seg)])
        allv = [v for rg in rings for v in rg]
        for i in range(n - 1):
            for k in range(seg):
                k2 = (k + 1) % seg
                self.bm.faces.new((rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]))
        if caps:
            for rg, p in ((rings[0], pts[0]), (rings[-1], pts[-1])):
                cv = self.bm.verts.new(p); allv.append(cv)
                for k in range(seg):
                    self.bm.faces.new((rg[k], rg[(k + 1) % seg], cv))
        self._paint(allv, spec)

    def strap(self, p0, p1, w, t, spec, wdir=(1, 0, 0), ext=0.0):
        """Thanh dẹt từ p0 tới p1: rộng w theo wdir, dày t."""
        p0, p1 = Vector(p0), Vector(p1)
        ez = (p1 - p0).normalized()
        ex = Vector(wdir); ex = (ex - ez * ex.dot(ez)).normalized()
        ey = ez.cross(ex)
        mid = (p0 + p1) / 2
        ln = (p1 - p0).length + 2 * ext
        rot = Matrix(((ex.x, ey.x, ez.x), (ex.y, ey.y, ez.y), (ex.z, ey.z, ez.z))).to_4x4()
        self.box(mid, (w, t, ln), spec, rot=rot)

    def mesh(self, me, matrix, spec):
        """Chèn một mesh có sẵn (vd chữ) với ma trận biến đổi."""
        vm = {}
        nv = []
        for v in me.vertices:
            bv = self.bm.verts.new(matrix @ v.co); vm[v.index] = bv; nv.append(bv)
        for p in me.polygons:
            try:
                self.bm.faces.new([vm[i] for i in p.vertices])
            except ValueError:
                pass
        self._paint(nv, spec)

    def build(self, mat, coll, loc=(0, 0, 0), sharp=38, bevel=0.0, rot=None, shift=True):
        bm = self.bm
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        lim = math.radians(sharp)
        for e in bm.edges:
            if len(e.link_faces) == 2 and e.calc_face_angle(0.0) > lim:
                e.smooth = False
        for f in bm.faces:
            f.smooth = True
        if shift and any(loc):
            bmesh.ops.translate(bm, vec=-Vector(loc), verts=bm.verts)
        me = bpy.data.meshes.new(self.name)
        bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new(self.name, me)
        o.location = loc
        if rot:
            o.rotation_euler = rot
        coll.objects.link(o)
        assign(o, mat)
        if bevel:
            b = o.modifiers.new("bevel", "BEVEL"); b.width = bevel; b.segments = 2
            b.limit_method = "ANGLE"; b.angle_limit = math.radians(40)
        return o


def catmull(pts, per=8):
    """Nội suy Catmull-Rom qua các điểm điều khiển -> đa tuyến mịn."""
    P = [Vector(p) for p in pts]
    P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for s in range(per):
            t = s / per
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(P[-2])
    return out


def text_mesh(body, size, font):
    cu = bpy.data.curves.new("tmp", "FONT")
    cu.body = body; cu.size = size; cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.extrude = 0.0003
    if font:
        cu.font = font
    o = bpy.data.objects.new("tmp", cu)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o); bpy.data.curves.remove(cu)
    return me


def parent_keep(o, parent):
    bpy.context.view_layer.update()
    mw = o.matrix_world.copy(); o.parent = parent; o.matrix_world = mw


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
        "pot": xr_mat("long_noi_nhom", (0.78, 0.79, 0.8), 0.3, metal=1.0, edge=(0.8, 0.85, 0.9), code=(0.55, 0.6, 0.68), edge_k=0.4, vcol=True),
        "rice": xr_mat("gao", (0.95, 0.94, 0.9), 0.55, edge=(0.95, 0.95, 0.9), code=(0.92, 0.9, 0.82), edge_k=0.4,
                       bump=dict(kind="voronoi", scale=300, strength=0.5, distance=0.0010)),
        "water": xr_mat("nuoc", (0.75, 0.9, 1.0), 0.02, transmission=1.0, ior=1.33, glow=(0.2, 0.55, 1.0), code=(0.1, 0.4, 0.95), edge_k=0.4,
                        bump=dict(kind="noise", scale=75, strength=0.14, detail=3.0, distance=0.001)),
        "plate": xr_mat("mam_nhiet", (0.62, 0.62, 0.62), 0.5, metal=0.9, glow=(1.0, 0.42, 0.08), code=(0.95, 0.42, 0.1), edge_k=0.4, vcol=True,
                        bump=dict(kind="noise", scale=520, strength=0.55, detail=9.0, distance=0.0008)),
        "element": xr_mat("soi_dot", (0.35, 0.2, 0.15), 0.4, metal=0.6, glow=(1.0, 0.25, 0.05), code=(1.0, 0.15, 0.05), edge_k=0.4, vcol=True),
        "magnet": xr_mat("nam_cham", (0.2, 0.22, 0.25), 0.5, glow=(0.0, 0.85, 1.0), code=(0.0, 0.8, 0.95), edge_k=0.4, vcol=True,
                         bump=dict(kind="noise", scale=900, strength=0.25, detail=4.0, distance=0.0004)),
        "copper": xr_mat("dong", (0.85, 0.5, 0.3), 0.3, metal=1.0, glow=(1.0, 0.75, 0.3), code=(0.85, 0.5, 0.25), edge_k=0.4, vcol=True),
        "spring": xr_mat("lo_xo", (0.75, 0.75, 0.78), 0.25, metal=1.0, glow=(0.6, 0.9, 1.0), code=(0.85, 0.9, 0.95), edge_k=0.4, vcol=True),
        "lever": xr_mat("can_gat", (0.75, 0.7, 0.5), 0.35, metal=0.9, glow=(1.0, 0.85, 0.05), code=(1.0, 0.8, 0.05), edge_k=0.4, vcol=True),
        "bimetal": xr_mat("luong_kim", (0.7, 0.5, 0.75), 0.3, metal=0.9, glow=(0.75, 0.3, 1.0), code=(0.65, 0.25, 0.95), edge_k=0.4, vcol=True),
        "fuse": xr_mat("cau_chi", (0.9, 0.9, 0.88), 0.4, glow=(1, 1, 1), code=(0.95, 0.95, 0.95), edge_k=0.4, vcol=True),
        "wire_r": xr_mat("day_do", (0.6, 0.05, 0.04), 0.5, glow=(1.0, 0.2, 0.1), code=(0.85, 0.1, 0.08), edge_k=0.4, vcol=True),
        "wire_k": xr_mat("day_den", (0.03, 0.03, 0.03), 0.5, glow=(0.9, 0.9, 0.9), code=(0.15, 0.15, 0.17), edge_k=0.4, vcol=True),
        "slider": xr_mat("phim_thanh_truot", (0.9, 0.85, 0.7), 0.35, glow=(1, 1, 1), code=(0.97, 0.97, 1.0), edge_k=0.4, vcol=True),
        "rubber": xr_mat("cao_su", (0.03, 0.03, 0.03), 0.8),
        "led_r": xr_mat("den_do", (0.25, 0.02, 0.02), 0.2, glow=(1.0, 0.05, 0.02)),
        "led_y": xr_mat("den_vang", (0.25, 0.17, 0.02), 0.2, glow=(1.0, 0.6, 0.05)),
        "badge": xr_mat("huy_hieu_xam", (0.62, 0.63, 0.65), 0.2, metal=0.3, coat=0.6),
        "label_r": xr_mat("chu_do", (0.7, 0.04, 0.04), 0.4),
        "label_g": xr_mat("chu_xam", (0.22, 0.22, 0.23), 0.4),
        "slot": xr_mat("khe_xam", (0.25, 0.25, 0.26), 0.5),
        "key": xr_mat("phim_xam_nhat", (0.78, 0.78, 0.76), 0.3, coat=0.3),  # (cũ, không còn dùng)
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
    # phím gạt nhựa kem: rãnh chống trượt, thân phím xuyên khe vào thanh trượt (thấy được khi X-ray)
    km = MB("phim_gat")
    km.box((0, -0.1657, 0.051), (0.026, 0.0135, 0.014), CREAM)
    for k in range(5):
        km.box((0, -0.1730, 0.0455 + k * 0.0027), (0.021, 0.0012, 0.0013), CREAM_D)
    key = km.build(M["slider"], coll, sharp=40, bevel=0.0015)
    parent_keep(key, sw_pivot)
    sl = MB("thanh_truot")
    sl.box((0, -0.1470, 0.051), (0.011, 0.0250, 0.007), CREAM)              # thân phím xuyên qua khe
    sl.box((0, -0.1352, 0.051), (0.016, 0.0034, 0.052), ((0.80, 0.80, 0.78), 0.8, 0.3))  # thanh trượt kim loại
    for sx in (-1, 1):
        sl.box((sx * 0.0068, -0.1352, 0.051), (0.0016, 0.0034, 0.050), STEEL_D)
    sl.cyl((0, -0.1285, 0.051), 0.0015, 0.0140, STEEL, axis="y", seg=12)       # chốt khớp với rãnh cần gạt
    sl.cyl((0, -0.1215, 0.051), 0.0026, 0.0012, STEEL, axis="y", seg=12)       # đầu chốt
    slider = sl.build(M["slider"], coll, sharp=40)
    parent_keep(slider, sw_pivot)
    P["switch"] = sw_pivot
    P["switch_cook_z"], P["switch_warm_z"] = -0.008, 0.009  # NẤU: phím ở dưới khe; Ủ: bật lên
    sw_pivot.location.z = P["switch_cook_z"]
    # dây nguồn phía sau
    tube("day_nguon", [(0, 0.15, 0.03), (0, 0.24, 0.02), (0.05, 0.32, 0.004), (0.2, 0.36, 0.004)],
         0.0035, M["rubber"], coll, "BEZIER")

    # ---- BÊN TRONG
    # vỏ trong (tôn mạ kẽm): đáy hở ở giữa (r<0.1) để cụm cảm biến + mâm nhiệt lộ ra
    P["housing"] = smooth(lathe("vo_trong", [(0.1, 0.0145), (0.124, 0.0145), (0.126, 0.04), (0.126, 0.196)],
                                M["housing"], coll), solidify=0.0015)

    # ---- LÒNG NỒI: nhôm ngoài, phủ chống dính đen bên trong, gờ vắt miệng, vạch mực nước in thành trong
    pot_o = [(0.0, 0.045), (0.098, 0.045), (0.108, 0.048), (0.112, 0.058), (0.112, 0.178), (0.1155, 0.1825),
             (0.1215, 0.1835)]
    pot_lip = [(0.1222, 0.1850), (0.1210, 0.1864), (0.1175, 0.1864)]
    pot_in = [(0.1140, 0.1850), (0.1098, 0.1795), (0.1098, 0.0605), (0.1070, 0.0505), (0.0985, 0.0472), (0.0, 0.0472)]
    pp = pot_o + pot_lip + pot_in
    specs = [ALU] * (len(pot_o) - 1 + len(pot_lip)) + [ALU] + [NONSTICK] * (len(pot_in))
    pm = MB("long_noi")
    pm.lathe(pp, ALU, seg=96, closed=True, specs=specs[:len(pp)])
    mk = MB("vach_muc_nuoc")  # vạch + số in trên thành trong (nằm ở nửa x<0 nên không cần cắt)
    for ph, tphi in ((math.radians(112), math.radians(121)), (math.radians(180), math.radians(189))):
        for n, zl in enumerate((0.0715, 0.0865, 0.1015, 0.1165, 0.1315), start=1):
            ux, uy = math.cos(ph), math.sin(ph)
            tang = Vector((-uy, ux, 0))
            mk.box((0.1095 * ux, 0.1095 * uy, zl), (0.0009, 0.014 if n % 2 else 0.011, 0.0008),
                   WHITE, rot=Matrix(((ux, -uy, 0), (uy, ux, 0), (0, 0, 1))).to_4x4())
            tu = Vector((math.cos(tphi), math.sin(tphi), 0))
            X = Vector((tu.y, -tu.x, 0)); Zn = -tu
            mt = Matrix(((X.x, 0, Zn.x, 0.1093 * tu.x), (X.y, 0, Zn.y, 0.1093 * tu.y),
                         (X.z, 1, Zn.z, zl), (0, 0, 0, 1)))
            mk.mesh(text_mesh(str(n), 0.0075, font), mt, WHITE)
    P["pot"] = pm.build(M["pot"], coll, sharp=50)
    mk.build(M["pot"], coll, sharp=50)

    # ---- GẠO + NƯỚC (+ bọt khí nổi trong nước)
    P["rice"] = smooth(prim("cylinder", coll, M["rice"], "gao", radius=0.109, depth=0.05, vertices=64,
                            location=(0, 0, 0.073)), bevel=0.004)
    P["water"] = prim("cylinder", coll, M["water"], "nuoc", radius=0.109, depth=0.066, vertices=64,
                      location=(0, 0, 0.08))
    P["water_top"] = 0.113  # mặt nước (z) khi đầy
    import random
    rnd = random.Random(7)
    bb = MB("bot_khi")
    for _ in range(46):
        rr = 0.108 * math.sqrt(rnd.random()); a = rnd.random() * 2 * math.pi
        z = rnd.uniform(0.100, 0.1105) if rnd.random() < 0.8 else rnd.uniform(0.07, 0.1)
        if z < 0.098 and rr < 0.1:  # trong hạt gạo thì thôi: dạt ra sát thành nồi
            rr = rnd.uniform(0.1, 0.1085)
        bb.sphere((rr * math.cos(a), rr * math.sin(a), z), rnd.uniform(0.0012, 0.0034), WHITE, seg=10)
    bubbles = bb.build(M["water"], coll)
    parent_keep(bubbles, P["water"])
    for o in (P["water"], bubbles):  # nước trong không che sáng cho gạo bên trong
        o.visible_shadow = False

    # ---- MÂM NHIỆT: đĩa nhôm đúc, mặt trên lõm ôm đáy nồi, mặt dưới gờ vòng dày (rãnh ôm sợi đốt),
    # 3 tai bắt vít, lỗ giữa cho cụm cảm biến; bề mặt đúc nhám (bump)
    plate = MB("mam_nhiet")
    wz = 0.0295  # đáy gờ vòng
    plate.lathe([(0.0225, 0.0422), (0.060, 0.0436), (0.096, 0.0446), (0.1005, 0.0440), (0.1015, 0.0425),
                 (0.1010, 0.0395), (0.0995, 0.0380), (0.0775, 0.0380), (0.0775, wz), (0.0715, wz),
                 (0.0715, 0.0368), (0.0585, 0.0368), (0.0585, wz), (0.0525, wz), (0.0525, 0.0380),
                 (0.0285, 0.0380), (0.0285, 0.0325), (0.0225, 0.0325)], ALU, seg=64, closed=True)
    P["plate"] = plate.build(M["plate"], coll, sharp=45, bevel=0.0005)
    ears = []
    for deg in (90, 210, 330):  # tai bắt vít hướng ra ngoài (mỗi tai một object để mặt cắt rẻ)
        plate = MB(f"mam_nhiet_tai_{deg}")
        a = math.radians(deg); ux, uy = math.cos(a), math.sin(a)
        rc = 0.1065
        Rm = Matrix(((ux, -uy, 0), (uy, ux, 0), (0, 0, 1))).to_4x4()
        plate.box(((0.09 + rc) / 2 * ux, (0.09 + rc) / 2 * uy, 0.0360), (rc - 0.09, 0.0184, 0.0040), ALU, rot=Rm)
        plate.ring((rc * ux, rc * uy, 0.0360), 0.0042, 0.0092, 0.0040, ALU, seg=20)
        plate.cyl((rc * ux, rc * uy, 0.0280), 0.0066, 0.0136, ALU_D, seg=14)           # trụ đỡ dưới tai
        plate.cyl((rc * ux, rc * uy, 0.0345), 0.0028, 0.0100, STEEL, seg=8)            # thân vít
        plate.ring((rc * ux, rc * uy, 0.03835), 0.0030, 0.0068, 0.0007, STEEL, seg=14)  # long đền
        plate.cyl((rc * ux, rc * uy, 0.0400), 0.0052, 0.0028, STEEL, seg=14)           # đầu vít
        for sx_ in (0, 1):
            plate.box((rc * ux, rc * uy, 0.0415), (0.0072, 0.0010, 0.0006) if sx_ == 0 else (0.0010, 0.0072, 0.0006),
                      STEEL_D)
        ears.append(plate.build(M["plate"], coll, sharp=45))
    plate_ears = ears[0]  # tai ở 90 độ nằm đúng mặt cắt x=0 -> cần boolean; tai 210 (x<0) giữ nguyên; tai 330 (x>0) ẩn khi cắt

    # ---- SỢI ĐỐT: ống nhiệt vỏ kim loại uốn gần kín vòng (chữ C), hai đầu chụm về phía trước nối 2 cực
    ez = 0.0325
    el = MB("soi_dot")
    ring_pts = [(0.065 * math.cos(math.radians(t)), 0.065 * math.sin(math.radians(t)), ez)
                for t in range(-70, 251, 4)]
    legs = {}
    for sgn, endp, tp in ((1, ring_pts[0], (0.0125, -0.0889)), (-1, ring_pts[-1], (-0.0125, -0.0889))):
        mid = (endp[0] * 0.55 + tp[0] * 0.45, endp[1] * 0.55 + tp[1] * 0.45, ez)
        legs[sgn] = [endp, mid, (tp[0], tp[1], ez)]
    path = legs[1][::-1] + ring_pts[1:-1] + legs[-1]
    path = catmull(path, per=3)
    el.sweep(path, 0.0045, SHEATH, seg=14)
    for sgn in (-1, 1):  # chi tiết ở 2 cực: trụ ren, sứ cách điện trắng, đai ốc
        X, Y = sgn * 0.0125, -0.0889
        el.cyl((X, Y, 0.0240), 0.0033, 0.0215, STEEL, seg=14)
        for k in range(7):
            el.torus((X, Y, 0.0135 + k * 0.0013), 0.0033, 0.0004, STEEL_D, seg=14, seg2=6)
        el.cyl((X, Y, 0.0330), 0.0085, 0.0090, CERAMIC, seg=28)
        for zf in (0.0292, 0.0368):
            el.cyl((X, Y, zf), 0.0096, 0.0011, CERAMIC, seg=28)
        el.ring((X, Y, 0.0277), 0.0034, 0.0072, 0.0007, STEEL, seg=24)  # long đền
        el.hexnut((X, Y, 0.0252), 0.0058, 0.0028, 0.0032, STEEL, axis="z")
        el.hexnut((X, Y, 0.0220), 0.0058, 0.0028, 0.0032, STEEL, axis="z")
    P["element"] = el.build(M["element"], coll, loc=(0, 0, ez), sharp=45)

    # ---- CỤM CẢM BIẾN NAM CHÂM (tâm). Từ trên xuống: chén đồng, nam châm nhiệt (ferrite), [ống bọc inox],
    # nam châm vĩnh cửu ở cuối thanh đẩy, lò xo thép, giá chữ U; thanh đẩy xuyên qua giá.
    sensor = bpy.data.objects.new("cam_bien", None)
    sensor.location = (0, 0, 0)
    coll.objects.link(sensor)
    cm = MB("coc_dong")
    cm.lathe([(0.0, 0.0445), (0.0195, 0.0445), (0.0197, 0.0443), (0.0197, 0.0391), (0.0217, 0.0391),
              (0.0217, 0.0386), (0.0187, 0.0386), (0.0187, 0.0436), (0.0, 0.0436)], COPPER, seg=64, closed=True)
    cup = cm.build(M["copper"], coll, sharp=50)
    fm = MB("nam_cham_nhiet")
    fm.cyl((0, 0, 0.03975), 0.0155, 0.0075, FERRITE, seg=64)
    fm.cyl((0, 0, 0.0364), 0.0166, 0.0012, STEEL_D, seg=64)
    fm.torus((0, 0, 0.0425), 0.0125, 0.0007, STEEL_D, seg=48, seg2=6)
    mag = fm.build(M["magnet"], coll, loc=(0, 0, 0.03975), sharp=45, bevel=0.0007)
    for o in (cup, mag):
        parent_keep(o, sensor)
    P["sensor"] = sensor
    P["magnet_mat"] = M["magnet"]
    # lò xo thép: 6 vòng, dây dày
    sp = MB("lo_xo")
    turns, zs0, zs1, rs = 6, 0.0133, 0.0292, 0.0115
    npt = turns * 22
    hp = [(rs * math.cos(2 * math.pi * turns * i / npt), rs * math.sin(2 * math.pi * turns * i / npt),
           zs0 + (zs1 - zs0) * i / npt) for i in range(npt + 1)]
    sp.sweep(hp, 0.0012, STEEL, seg=8)
    P["spring"] = sp.build(M["spring"], coll, sharp=60)
    # nam châm vĩnh cửu (N đỏ / S bạc) ở cuối thanh đẩy
    fx = MB("nam_cham_co_dinh")
    fx.cyl((0, 0, 0.0319), 0.0095, 0.0028, STEEL, seg=40)
    fx.cyl((0, 0, 0.0346), 0.0095, 0.0028, MAG_N, seg=40)
    P["fixed_mag"] = fx.build(M["magnet"], coll, loc=(0, 0, 0.0333), sharp=45, bevel=0.0004)
    # ống bọc inox có gờ + giá chữ U + thanh đẩy
    st = MB("ong_boc_inox")
    st.lathe([(0.0165, 0.0262), (0.0185, 0.0262), (0.0185, 0.0318), (0.0245, 0.0318), (0.0245, 0.0330),
              (0.0165, 0.0330)], STEEL, seg=64, closed=True)
    st.torus((0, 0, 0.0288), 0.0187, 0.0007, STEEL_D, seg=64, seg2=6)
    for a in (45, 135, 225, 315):  # 4 vít trên gờ
        ar = math.radians(a)
        st.cyl((0.0215 * math.cos(ar), 0.0215 * math.sin(ar), 0.0334), 0.0017, 0.0008, STEEL_D, seg=10)
    sleeve = st.build(M["spring"], coll, sharp=50)
    ub = MB("gia_chu_U")
    ub.box((0, 0, 0.01125), (0.025, 0.0470, 0.0015), STEEL_D)
    for sy in (-1, 1):
        ub.box((0, sy * 0.0235, 0.0215), (0.013, 0.0015, 0.0215), STEEL_D)
        ub.box((0, sy * 0.0205, 0.0108), (0.013, 0.0060, 0.0015), STEEL_D)
        ub.box((0, sy * 0.0242, 0.0318), (0.013, 0.0090, 0.0012), STEEL_D)
    P["rod_frame"] = ub.build(M["spring"], coll, sharp=45)
    rd = MB("thanh_day")
    rd.cyl((0, 0, 0.0185), 0.0028, 0.0245, STEEL, seg=16)       # thanh đẩy (xuyên qua giá)
    rd.cyl((0, 0, 0.0290), 0.0045, 0.0016, STEEL_D, seg=20)     # đệm thanh đẩy
    rd.cyl((0, 0, 0.0078), 0.0036, 0.0012, STEEL_D, seg=16)     # chặn ở đầu dưới thanh đẩy
    rod = rd.build(M["spring"], coll, sharp=45)
    # cụm nam châm vĩnh cửu + thanh đẩy: khi nút bật, lò xo đẩy cụm này tụt xuống (empty "nc_cum")
    nc = bpy.data.objects.new("nc_cum", None)
    nc.location = (0, 0, 0)
    coll.objects.link(nc)
    parent_keep(rod, nc); parent_keep(P["fixed_mag"], nc)
    P["magnet_asm"] = nc
    P["pop_drop"] = 0.0065

    # ---- CẦN GẠT: thép lá dập tiết diện chữ nhật 6x1.5 mm, có chỗ gập, lỗ trục (hai má gập), khấc dưới thanh đẩy
    lever_pivot = bpy.data.objects.new("truc_can_gat", None)
    lever_pivot.location = (0, -0.07, 0.006)
    coll.objects.link(lever_pivot)
    lv = MB("can_gat_L")
    LEV = ((0.78, 0.70, 0.45), 1.0, 0.28)
    path_yz = [(0.012, 0.00525), (-0.100, 0.00525), (-0.1105, 0.0075), (-0.1285, 0.0175), (-0.1285, 0.0405)]
    for (y0, z0), (y1, z1) in zip(path_yz, path_yz[1:]):
        lv.strap((0, y0, z0), (0, y1, z1), 0.006, 0.0015, LEV, ext=0.00075)
    lv.box((0, -0.05, 0.0060), (0.0016, 0.095, 0.0006), LEV)                    # gân tăng cứng
    for sx in (-1, 1):
        lv.box((sx * 0.0045, 0.0045, 0.0083), (0.0012, 0.0070, 0.0058), LEV)       # khấc đỡ thanh đẩy
        lv.ring((sx * 0.0042, -0.07, 0.006), 0.0021, 0.0042, 0.0012, LEV, axis="x", seg=20)  # má có lỗ trục
        lv.box((sx * 0.0042, -0.07, 0.00425), (0.0012, 0.0084, 0.0035), LEV)
        lv.box((sx * 0.0028, -0.1285, 0.0490), (0.0020, 0.0015, 0.0170), LEV)      # hai thanh bên của rãnh
    lv.box((0, -0.1285, 0.0590), (0.0076, 0.0015, 0.0030), LEV)                  # thanh ngang trên
    lever = lv.build(M["lever"], coll, sharp=40)
    parent_keep(lever, lever_pivot)
    P["lever"] = lever_pivot
    # giá chữ U của trục xoay + chốt
    pv = MB("gia_truc_can_gat")
    pv.box((0, -0.07, 0.0006), (0.0185, 0.0150, 0.0012), STEEL_D)
    for sx in (-1, 1):
        pv.box((sx * 0.0072, -0.07, 0.0070), (0.0012, 0.0090, 0.0124), STEEL_D)
        pv.cyl((sx * 0.0086, -0.07, 0.006), 0.0027, 0.0012, STEEL, axis="x", seg=14)
    pv.cyl((0, -0.07, 0.006), 0.0017, 0.0190, STEEL, axis="x", seg=12)
    pivot_bracket = pv.build(M["lever"], coll, sharp=45)

    # ---- CÔNG TẮC / TIẾP ĐIỂM: đế bakelite + 2 lá đồng đàn hồi có chấm tiếp điểm bạc
    sb = MB("de_cach_dien")
    sb.box((0.0315, -0.133, 0.0510), (0.030, 0.0070, 0.0330), BAKE)
    for sx in (0.021, 0.042):
        sb.cyl((sx, -0.1294, 0.0400), 0.0028, 0.0012, STEEL, axis="y", seg=14)
        sb.cyl((sx, -0.1294, 0.0620), 0.0028, 0.0012, STEEL, axis="y", seg=14)
    for xt in (0.0245, 0.0375):
        sb.box((xt, -0.133, 0.0315), (0.0040, 0.0008, 0.0060), BRASS)
    base_sw = sb.build(M["copper"], coll, sharp=45, bevel=0.0004)
    la = MB("tiep_diem_0")
    la.box((0.0245, -0.1330, 0.0780), (0.0008, 0.0060, 0.0225), COPPER)
    la.cyl((0.0255, -0.1330, 0.0870), 0.0022, 0.0012, SILVER, axis="x", seg=18)
    leaf_a = la.build(M["copper"], coll, sharp=45)
    lb = MB("tiep_diem_1")
    lb.box((0.0377, -0.1330, 0.0700), (0.0008, 0.0060, 0.0100), COPPER)
    lb.strap((0.0377, -0.1330, 0.0700), (0.0277, -0.1330, 0.0870), 0.0060, 0.0008, COPPER, wdir=(0, 1, 0))
    lb.cyl((0.0267, -0.1330, 0.0870), 0.0022, 0.0012, SILVER, axis="x", seg=18)
    leaf_b = lb.build(M["copper"], coll, sharp=45)
    P["contacts"] = [leaf_a, leaf_b, base_sw]

    # ---- THANH LƯỠNG KIM: 2 lá dán nhau (đồng trên, thép dưới) uốn được (modifier "uon"), kẹp trên giá có vít chỉnh,
    # cặp tiếp điểm ở đầu tự do. Thanh dựng trục Z cục bộ để Simple Deform uốn theo trục Z rồi xoay -90 độ quanh X.
    bc = (0.085, 0.045, 0.018)
    bm_ = MB("thanh_luong_kim")
    Lh, hw, th = 0.022, 0.007, 0.0018
    bm_.box((0, -th / 2, 0), (2 * Lh, th, 2 * hw), ((0.90, 0.42, 0.16), 1.0, 0.3, 1.0, 0.55))      # lá đồng (trên)
    bm_.box((0, th / 2, 0), (2 * Lh, th, 2 * hw), ((0.72, 0.73, 0.78), 1.0, 0.2))        # lá thép (dưới)
    bm_.cyl((0.0165, -th - 0.0006, 0), 0.0027, 0.0013, SILVER, axis="y", seg=16)
    bim = bm_.build(M["bimetal"], coll, loc=bc, rot=(-math.pi / 2, 0, 0), sharp=60, shift=False)
    sub = bim.modifiers.new("chia", "SUBSURF"); sub.levels = sub.render_levels = 3; sub.subdivision_type = "SIMPLE"
    bend = bim.modifiers.new("uon", "SIMPLE_DEFORM"); bend.deform_method = "BEND"; bend.deform_axis = "Z"
    bend.angle = math.radians(5)
    pivot = bpy.data.objects.new("tam_uon_luong_kim", None)  # uốn quanh đầu cố định (đầu kẹp giá)
    pivot.location = (bc[0] - Lh, bc[1], bc[2]); pivot.rotation_euler = (-math.pi / 2, 0, 0)
    coll.objects.link(pivot)
    bend.origin = pivot
    P["bimetal"] = bim
    bb2 = MB("gia_luong_kim")
    bb2.box((0.0605, 0.045, 0.0130), (0.0100, 0.0170, 0.0055), BAKE)                  # đế giá
    bb2.box((0.0605, 0.045, 0.0210), (0.0100, 0.0170, 0.0024), STEEL)                 # má kẹp trên
    for xs_ in (0.0580, 0.0630):
        bb2.cyl((xs_, 0.045, 0.0229), 0.0022, 0.0014, STEEL, seg=12)
    bb2.box((0.0655, 0.045, 0.0249), (0.0020, 0.0170, 0.0052), STEEL)                  # trụ đỡ vít chỉnh
    bb2.box((0.0780, 0.045, 0.0266), (0.0270, 0.0100, 0.0020), STEEL)                  # tay đòn
    bb2.cyl((0.0830, 0.045, 0.0238), 0.0022, 0.0075, SILVER, seg=14)                   # vít chỉnh (thân)
    bb2.hexnut((0.0830, 0.045, 0.0287), 0.0042, 0.0022, 0.0022, STEEL_D, axis="z")     # đai ốc khoá
    bb2.cyl((0.0830, 0.045, 0.0318), 0.0046, 0.0026, SILVER, seg=18)                   # đầu vít
    bb2.box((0.0830, 0.045, 0.0332), (0.0072, 0.0011, 0.0008), STEEL_D)                # rãnh đầu vít
    bb2.box((0.1015, 0.0555, 0.0192), (0.0070, 0.0040, 0.0100), BAKE)                  # trụ tiếp điểm trên
    bb2.box((0.1015, 0.0500, 0.0230), (0.0050, 0.0120, 0.0008), COPPER)                # lá tiếp điểm trên
    bb2.cyl((0.1015, 0.0452, 0.0220), 0.0027, 0.0013, SILVER, seg=16)
    P["luong_kim_gia"] = bb2.build(M["bimetal"], coll, sharp=45)

    # ---- CẦU CHÌ NHIỆT: thân sứ trắng hình trụ + mũ kim loại + 2 chân dây + ống gen cách điện
    fz = MB("cau_chi_nhiet")
    fcx, fcy, fcz = 0.03, 0.12, 0.014
    fz.cyl((fcx, fcy, fcz), 0.0048, 0.0170, CERAMIC, axis="x", seg=24)
    for dx in (-0.0075, 0.0075):
        fz.cyl((fcx + dx, fcy, fcz), 0.0054, 0.0012, CERAMIC, axis="x", seg=24)
    for sx in (-1, 1):
        fz.cyl((fcx + sx * 0.0100, fcy, fcz), 0.0040, 0.0030, STEEL, axis="x", seg=18)
        fz.cyl((fcx + sx * 0.0150, fcy, fcz), 0.0007, 0.0100, SILVER, axis="x", seg=8)
        fz.cyl((fcx + sx * 0.0190, fcy, fcz), 0.0021, 0.0075, AMBER, axis="x", seg=14)
    P["fuse"] = fz.build(M["fuse"], coll, loc=(fcx, fcy, fcz), sharp=45)

    # ---- DÂY ĐIỆN: dây bọc + đầu cos tròn (cực sợi đốt) / cos ghim (tiếp điểm) + ống gen ở chỗ nối
    def lug_ring(w, term, d):
        """Đầu cos tròn tại trụ `term` (vòng ôm trụ), đuôi hướng về phía dây theo d (đơn vị, trong mặt phẳng XY)."""
        d = Vector((d[0], d[1], 0)).normalized()
        w.ring(term, 0.0034, 0.0068, 0.0008, BRASS, seg=24)
        w.strap(Vector(term) + d * 0.0060, Vector(term) + d * 0.0118, 0.0046, 0.0008, BRASS, wdir=(-d.y, d.x, 0))
        w.cyl(Vector(term) + d * 0.0140, 0.0023, 0.0050, BRASS, axis=d, seg=12)       # ống ép
        w.cyl(Vector(term) + d * 0.0178, 0.0031, 0.0072, AMBER, axis=d, seg=14)       # ống gen

    def pin_end(w, tip, d):
        """Đầu cos ghim (ferrule) + ống gen."""
        d = Vector(d).normalized()
        w.cyl(Vector(tip) + d * 0.0028, 0.0020, 0.0060, BRASS, axis=d, seg=12)
        w.cyl(Vector(tip) + d * 0.0075, 0.0030, 0.0072, AMBER, axis=d, seg=14)

    def end_pt(term, d, off=0.0212):
        d = Vector((d[0], d[1], 0)).normalized()
        return (term[0] + d.x * off, term[1] + d.y * off, term[2])

    wires = []
    # dây đỏ 1: ổ cắm -> chân trái cầu chì
    w1 = MB("day_trong_do")
    w1.sweep(catmull([(0.0, 0.152, 0.030), (0.003, 0.140, 0.022), (0.004, 0.128, 0.015), (0.0120, 0.1200, 0.0140)],
                     per=8), 0.0016, INS_R, seg=8)
    wires.append(w1.build(M["wire_r"], coll, sharp=60))
    # dây đỏ 2: chân phải cầu chì -> lá tiếp điểm A (cos ghim ở cuối)
    w2 = MB("day_trong_do_2")
    w2.sweep(catmull([(0.0480, 0.1200, 0.0140), (0.0560, 0.0850, 0.0120), (0.0500, 0.0000, 0.0110),
                      (0.0400, -0.0600, 0.0125), (0.0300, -0.1100, 0.0190), (0.0245, -0.1330, 0.0240)], per=8),
             0.0016, INS_R, seg=8)
    pin_end(w2, (0.0245, -0.1330, 0.0275), (0, 0, 1))
    wires.append(w2.build(M["wire_r"], coll, sharp=60))
    # dây đỏ 3: lá tiếp điểm B -> cực phải sợi đốt (cos tròn)
    tR = (0.0125, -0.0889, 0.0270)
    dR = Vector((0.55, -0.35, 0)).normalized()
    w3 = MB("day_cong_tac")
    w3.sweep(catmull([(0.0375, -0.1330, 0.0240), (0.0330, -0.1160, 0.0190), (0.0220, -0.1000, 0.0240),
                      end_pt(tR, dR)], per=8), 0.0016, INS_R, seg=8)
    pin_end(w3, (0.0375, -0.1330, 0.0275), (0, 0, 1))
    lug_ring(w3, tR, dR)
    wires.append(w3.build(M["wire_r"], coll, sharp=60))
    # dây đen: ổ cắm -> cực trái sợi đốt (cos tròn)
    tK = (-0.0125, -0.0889, 0.0270)
    dK = Vector((-0.45, -0.1, 0)).normalized()
    w4 = MB("day_trong_den")
    w4.sweep(catmull([(0.0, 0.152, 0.025), (-0.030, 0.100, 0.012), (-0.050, 0.000, 0.011),
                      (-0.060, -0.050, 0.0160), (-0.045, -0.080, 0.0240), end_pt(tK, dK)], per=8),
             0.0016, INS_K, seg=8)
    lug_ring(w4, tK, dK)
    wires.append(w4.build(M["wire_k"], coll, sharp=60))
    P["wires"] = wires

    # ---- mặt cắt: hộp cắt nửa X>0 (đặt xa = tắt; trượt xuống = cắt dần từ trên)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0.2, 0, 1.5))
    cutter = bpy.context.object; cutter.name = "hop_cat"; _link(cutter, coll)
    cutter.scale = (0.4, 0.5, 0.4)
    cutter.hide_render = True; cutter.display_type = "WIRE"
    for o in (P["body"], lid, inner_lid, P["housing"], P["pot"], P["plate"], P["rice"], P["water"], panel, P["base"],
              sleeve, cup, bubbles, pivot_bracket, plate_ears):
        b = o.modifiers.new("mat_cat", "BOOLEAN"); b.object = cutter; b.operation = "DIFFERENCE"
        b.solver = "EXACT"
        if o is plate_ears:
            b.use_self = True
            # boolean tự-giao nặng (~0,4 s/khung): chỉ bật khi hộp cắt hạ xuống gần mâm nhiệt
            for prop in ("show_viewport", "show_render"):
                d = b.driver_add(prop).driver
                d.type = "SCRIPTED"; d.expression = "z < 0.3"
                v = d.variables.new(); v.name = "z"; v.type = "TRANSFORMS"
                v.targets[0].id = cutter; v.targets[0].transform_type = "LOC_Z"
                v.targets[0].transform_space = "LOCAL_SPACE"
    P["cutter"] = cutter
    d = ears[2].driver_add("hide_render").driver
    d.type = "SCRIPTED"; d.expression = "z < 0.3"
    v = d.variables.new(); v.name = "z"; v.type = "TRANSFORMS"
    v.targets[0].id = cutter; v.targets[0].transform_type = "LOC_Z"; v.targets[0].transform_space = "LOCAL_SPACE"
    d2 = ears[2].driver_add("hide_viewport").driver
    d2.type = "SCRIPTED"; d2.expression = "z < 0.3"
    v2 = d2.variables.new(); v2.name = "z"; v2.type = "TRANSFORMS"
    v2.targets[0].id = cutter; v2.targets[0].transform_type = "LOC_Z"; v2.targets[0].transform_space = "LOCAL_SPACE"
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
    P["layer1"] = [M[k] for k in ("body", "lid", "dark", "steel", "housing", "rubber", "badge", "label_r", "label_g", "slot")]
    P["layer2"] = [M[k] for k in ("pot", "rice")]
    return P


# ------------------------------------------------------------------ trạng thái nhanh (cho preview)
INTERNAL = ("pot", "rice", "water", "plate", "element", "magnet", "copper", "spring", "lever",
            "bimetal", "fuse", "wire_r", "wire_k", "slider")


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
        if layer2:
            v = 1.0 if (xray >= 2 or dim) else (0.7 if (xray >= 1 and focus is None) else 0.0)
        elif k == "water":
            v = 0.9 if (xray >= 1 and (focus is None or k not in focus)) else 0.0
        else:
            v = 0.88 if dim else 0.0
        set_val(m, "xray", v)
        set_val(m, "glow", 0.0)
    for k, v in (glow or {}).items():
        set_val(M[k], "glow", v)
    P["cutter"].location.z = P["cut_on_z"] if cut else P["cut_off_z"]
    P["switch"].location.z = P["switch_warm_z"] if popped else P["switch_cook_z"]
    P["lever"].rotation_euler.x = math.radians(-6 if popped else 0)
    P["magnet_asm"].location.z = -P["pop_drop"] if popped else 0.0
    set_val(M["led_r"], "glow", 0 if popped else 25)
    set_val(M["led_y"], "glow", 25 if popped else 0)
