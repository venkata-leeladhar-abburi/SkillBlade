"""Turns a Blender scene into a place the browser can walk through: merged meshes, baked light, compressed GLB.
Materials here are only an average colour for the light bake. The browser adds the real surface (see engine/surface.ts)."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
import json, math, random
import bpy, bmesh, numpy as np
from mathutils import Vector, Matrix, Euler, noise
import lib
from lib import M, prism, lathe, tube, link, sun, area, point, world, camera, F_GOLD

AVG = dict(basalt=(.075, .072, .07), slab=(.10, .098, .095), stone=(.30, .30, .27), rock=(.26, .25, .22), turf=(.10, .16, .06), moor=(.24, .23, .16), marble=(.80, .78, .73), jade=(.05, .16, .09), gold=(.80, .54, .18), steel=(.45, .45, .46), iron=(.17, .17, .175), lacquer=(.01, .13, .04), tile=(.03, .07, .05), wood=(.10, .06, .03), cloth=(.80, .78, .72), green=(.01, .18, .05), rope=(.5, .36, .15))
MATS = {}
def mat(key):
    if key not in MATS: MATS[key] = M(key, color=AVG[key] + (1,), rough=1.0)
    return MATS[key]
def glow(key, color, strength):
    if key not in MATS: MATS[key] = M(key, color=(0, 0, 0, 1), emit=color + (1,), es=strength)
    return MATS[key]

def begin(spp):
    MATS.clear(); s = lib.reset(64, 64, spp); s.cycles.use_denoising = False; s.cycles.max_bounces = 5; s.cycles.diffuse_bounces = 4; s.cycles.glossy_bounces = 1; s.cycles.sample_clamp_indirect = 4; return s

def box(size, loc=(0, 0, 0), m="stone", bevel=.02, rot=(0, 0, 0)):
    return lib.box(size, loc, mat(m) if isinstance(m, str) else m, bevel, rot, 1)

def blocks(o, u, n, L, H, m, bw=1.15, bh=.56, rnd=None, hole=None, cham=.028, z0=0.0):
    """Coursed stone facing: chamfered block faces only, so a whole hall stays light. o corner, u along, n out of the wall."""
    R = rnd or random.Random(3); o, u, n = Vector(o), Vector(u), Vector(n); up = Vector((0, 0, 1)); v, f = [], []; z = z0; row = 0
    while z < H:
        h = min(bh * R.uniform(.82, 1.18), H - z + .01); x = -(row % 2) * bw * .5
        while x < L:
            w = bw * R.uniform(.7, 1.35); a, b = max(0, x), min(L, x + w)
            if b - a > .12 and not (hole and hole((a + b) / 2, z + h / 2, (b - a) / 2, h / 2)):
                d = R.uniform(-.035, .035); g = .012; k = len(v); c = cham * R.uniform(.7, 1.6)
                for (p, q), dd in (((a + g, z + g), -.09), ((b - g, z + g), -.09), ((b - g, z + h - g), -.09), ((a + g, z + h - g), -.09), ((a + g, z + g), d - c), ((b - g, z + g), d - c), ((b - g, z + h - g), d - c), ((a + g, z + h - g), d - c), ((a + g + c, z + g + c), d), ((b - g - c, z + g + c), d), ((b - g - c, z + h - g - c), d), ((a + g + c, z + h - g - c), d)): v.append(o + u * p + up * q + n * dd)
                flip = u.cross(up).dot(n) < 0
                for q in range(4):
                    r = (q + 1) % 4
                    for e in (0, 4): F = (k + e + q, k + e + r, k + e + 4 + r, k + e + 4 + q); f.append(F[::-1] if flip else F)
                F = (k + 8, k + 9, k + 10, k + 11); f.append(F[::-1] if flip else F)
            x += w
        z += h; row += 1
    back = len(v); v += [o + n * -.085, o + u * L + n * -.085, o + u * L + up * H + n * -.085, o + up * H + n * -.085]
    if not hole: f.append((back, back + 1, back + 2, back + 3))
    me = bpy.data.meshes.new("blocks"); me.from_pydata(v, [], f); me.update(); return link(me, "blocks", mat(m), smooth=False)

# Round shapes made straight from numbers. Blender's own operators redraw the whole scene each time, which takes minutes in a big place.
def _new(me, m, loc, rot=(0, 0, 0), sc=(1, 1, 1), name="o"):
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if m: me.materials.append(m)
    o.matrix_world = Matrix.LocRotScale(Vector(loc), Euler(rot), Vector(sc)); return o
def round_ring(R0, r, a, b, loc=(0, 0, 0), rot=(0, 0, 0), m=None):
    v = [(math.cos(i / a * math.tau) * (R0 + math.cos(j / b * math.tau) * r), math.sin(i / a * math.tau) * (R0 + math.cos(j / b * math.tau) * r), math.sin(j / b * math.tau) * r) for i in range(a) for j in range(b)]; f = [(i * b + j, (i + 1) % a * b + j, (i + 1) % a * b + (j + 1) % b, i * b + (j + 1) % b) for i in range(a) for j in range(b)]; me = bpy.data.meshes.new("t"); me.from_pydata(v, [], f); me.update(); return _new(me, m, loc, rot)
_BALL = {}
def round_ball(kind, n, r, loc=(0, 0, 0), rot=(0, 0, 0), sc=(1, 1, 1), m=None):
    if (kind, n) not in _BALL:
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=n, radius=1) if kind == "ico" else bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=int(n * .64), radius=1); me = bpy.data.meshes.new("b"); bm.to_mesh(me); bm.free(); _BALL[(kind, n)] = me
    return _new(_BALL[(kind, n)].copy(), m, loc, rot, [q * r for q in sc])

def rock(loc, size, m, seed, squash=.7, sub=4, rough=.42):
    o = round_ball('ico', sub, 1, loc); off = Vector((seed * 3.1, seed * 1.7, seed))
    for v in o.data.vertices:
        d = v.co.normalized(); nn = noise.fractal(d * 1.1 + off, .9, 2.1, 5) * rough; cell = noise.voronoi(d * 2.2 + off)[0][0]; k = 1 + nn + cell * .22; v.co = Vector((d.x * k, d.y * k, d.z * k * squash)) * size
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(mat(m).m); return o

def _read(o, dg):
    ev = o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev, depsgraph=dg); mw = o.matrix_world; n = len(me.vertices)
    co = np.empty(n * 3, np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3); m = np.array(mw, dtype=np.float32); co = co @ m[:3, :3].T + m[:3, 3]
    li = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", li); ls = np.empty(len(me.polygons), np.int32); lt = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get("loop_start", ls); me.polygons.foreach_get("loop_total", lt)
    nr = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get("vector", nr); nm = np.linalg.inv(m[:3, :3]).T; nr = nr.reshape(-1, 3) @ nm.T; nr /= np.maximum(1e-9, np.linalg.norm(nr, axis=1, keepdims=True)); uv = None
    if me.uv_layers: uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
    if np.linalg.det(m[:3, :3]) < 0: pass
    bpy.data.meshes.remove(me); return co, li, ls, lt, nr, uv

def merge(objs, name, m, origin=(0, 0, 0), keep_uv=False):
    """Many objects become one mesh with the same shading. UV 0 is a box projection in metres."""
    dg = bpy.context.evaluated_depsgraph_get(); parts = [_read(o, dg) for o in objs]; vo = lo = 0; C, LI, LS, LT, N, U = [], [], [], [], [], []
    for co, li, ls, lt, nr, uv in parts: C.append(co); LI.append(li + vo); LS.append(ls + lo); LT.append(lt); N.append(nr); U.append(uv if uv is not None else np.zeros((len(li), 2), np.float32)); vo += len(co); lo += len(li)
    C, LI, LS, LT, N, U = (np.concatenate(a) for a in (C, LI, LS, LT, N, U)); W = C.copy(); C = C - np.array(origin, np.float32)
    me = bpy.data.meshes.new(name); me.vertices.add(len(C)); me.vertices.foreach_set("co", C.ravel()); me.loops.add(len(LI)); me.loops.foreach_set("vertex_index", LI); me.polygons.add(len(LS)); me.polygons.foreach_set("loop_start", LS); me.polygons.foreach_set("loop_total", LT); me.update(calc_edges=True)
    me.polygons.foreach_set("use_smooth", np.ones(len(LS), bool)); me.normals_split_custom_set(N.tolist())
    if not keep_uv:
        pn = np.empty(len(LS) * 3, np.float32); me.polygons.foreach_get("normal", pn); pn = np.abs(pn.reshape(-1, 3)); ax = np.repeat(np.argmax(pn, 1), LT); order = np.concatenate([np.arange(s, s + t) for s, t in zip(LS, LT)]) if len(LS) < 4000000 else None
        P = W[LI[order]]; uv = np.where((ax == 2)[:, None], P[:, [0, 1]], np.where((ax == 0)[:, None], P[:, [1, 2]], P[:, [0, 2]])); U = np.zeros((len(LI), 2), np.float32); U[order] = uv
    L = me.uv_layers.new(name="uv"); L.data.foreach_set("uv", U.astype(np.float32).ravel())
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = origin; me.materials.append(m)
    for q in objs: bpy.data.objects.remove(q, do_unlink=True)
    return o

def static(weights=None, skip=()):
    """Join every loose mesh by material. Objects named live_* or in skip stay as they are."""
    weights = weights or {}; g = {}
    for o in list(bpy.context.scene.objects):
        if o.type not in ("MESH", "CURVE") or o.name.startswith("live_") or o.name in skip or o.get("inst"): continue
        mm = (o.data.materials[0] if o.data.materials else None)
        if mm: g.setdefault((mm.name, o.get("w", 1.0), o.get("g", "")), []).append(o)
    out = []
    for (k, w, gg), objs in g.items(): o = merge(objs, (f"{k}" if w == 1.0 else f"{k}__{int(w * 100)}") + (f"__{gg}" if gg else ""), bpy.data.materials[k]); o["w"] = w; out.append(o); print("PART", o.name, len(o.data.polygons), flush=True)
    return out

def live(name, objs, origin=(0, 0, 0), keep_uv=False):
    """A moving part: one node, one mesh per material, turning about origin."""
    e = bpy.data.objects.new("live_" + name, None); bpy.context.collection.objects.link(e); e.location = origin; g = {}
    bpy.context.view_layer.update()
    for o in objs: g.setdefault(o.data.materials[0].name, []).append(o)
    for k, L in g.items(): o = merge(L, f"live_{name}_{k}", bpy.data.materials[k], origin, keep_uv); o.parent = e; o.location = (0, 0, 0)
    bpy.context.view_layer.update(); return e

def unwrap(objs, margin=.0012):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: L = o.data.uv_layers.new(name="lm"); o.data.uv_layers.active = L; L.active_render = False; o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(76), island_margin=0, area_weight=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT")
    for o in objs:  # same texels per metre everywhere, then by weight
        me = o.data; me.calc_loop_triangles(); uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers["lm"].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2); t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("loops", t); t = t.reshape(-1, 3); a = uv[t]; au = np.abs((a[:, 1, 0] - a[:, 0, 0]) * (a[:, 2, 1] - a[:, 0, 1]) - (a[:, 2, 0] - a[:, 0, 0]) * (a[:, 1, 1] - a[:, 0, 1])).sum() / 2; ar = sum(p.area for p in me.polygons)
        uv *= math.sqrt(ar / max(au, 1e-9)) * o.get("w", 1.0) * .01; me.uv_layers["lm"].data.foreach_set("uv", uv.ravel())
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.pack_islands(rotate=True, rotate_method="AXIS_ALIGNED", scale=True, margin_method="FRACTION", margin=margin, shape_method="AABB"); bpy.ops.object.mode_set(mode="OBJECT")

def fill(px):
    """Empty texels take the light of their neighbours, so no tiny face ever samples black."""
    m = (px.max(-1, keepdims=True) > 1e-4).astype(np.float32); L = [(px * m, m)]
    while L[-1][0].shape[0] > 1: c, w = L[-1]; n = c.shape[0] // 2; q = lambda a: a.reshape(n, 2, n, 2, -1).sum((1, 3)); L.append((q(c), q(w)))
    up = L[-1][0] / np.maximum(L[-1][1], 1e-6)
    for c, w in L[-2::-1]: up = up.repeat(2, 0).repeat(2, 1); up = np.where(w > 0, c / np.maximum(w, 1e-6), up)
    return up

def bake(objs, out, size):
    """Irradiance only (no surface colour), saved as linear EXR and cleaned with the denoiser."""
    s = bpy.context.scene; im = bpy.data.images.new("lm", size, size, float_buffer=True, alpha=False); im.colorspace_settings.name = "Non-Color"
    for o in objs:
        for m in o.data.materials:
            nt = m.node_tree; n = nt.nodes.get("LM") or nt.nodes.new("ShaderNodeTexImage"); n.name = "LM"; n.image = im; nt.nodes.active = n
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]
    s.render.bake.margin = 6; s.render.bake.margin_type = "EXTEND"; s.render.bake.use_clear = True
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=6, use_clear=True); q = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(q); q = q.reshape(size, size, 4); q[..., :3] = fill(q[..., :3]); im.pixels.foreach_set(q.ravel()); im.update(); im.filepath_raw = out + ".raw.exr"; im.file_format = "OPEN_EXR"; im.save()
    s.use_nodes = True; nt = s.node_tree; nt.nodes.clear(); a = nt.nodes.new("CompositorNodeImage"); a.image = im; d = nt.nodes.new("CompositorNodeDenoise"); d.use_hdr = True; c = nt.nodes.new("CompositorNodeComposite"); nt.links.new(a.outputs[0], d.inputs[0]); nt.links.new(d.outputs[0], c.inputs[0])
    s.render.resolution_x = s.render.resolution_y = size; s.render.image_settings.file_format = "OPEN_EXR"; s.render.image_settings.color_depth = "16"; s.render.filepath = out + ".exr"; cam = s.camera or camera((0, 0, 500), (0, 0, 501)); eng = s.render.engine; s.render.engine = "BLENDER_WORKBENCH"; bpy.ops.render.render(write_still=True); s.render.engine = eng; s.use_nodes = False
    im2 = bpy.data.images.load(out + ".exr"); px = np.empty(size * size * 4, np.float32); im2.pixels.foreach_get(px); px = px.reshape(size, size, 4)[..., :3]; lit = px[px.max(-1) > 1e-4]; hi = float(np.percentile(lit.max(-1), 99.3)) if len(lit) else 1.0
    enc = (np.clip(px / hi, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)[::-1]; open(out + ".rgb", "wb").write(enc.tobytes()); json.dump(dict(size=size, scale=round(hi, 4)), open(out + ".json", "w")); print("BAKED", out, "scale", round(hi, 3), flush=True)
    os.remove(out + ".raw.exr"); os.remove(out + ".exr"); return round(hi, 4)

def export(objs, path):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
        for c in o.children_recursive: c.select_set(True)
    for m in bpy.data.materials:
        if m.use_nodes and m.node_tree.nodes.get("LM"): m.node_tree.nodes.remove(m.node_tree.nodes["LM"])
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=False, export_normals=True, export_tangents=False, export_materials="EXPORT", export_image_format="NONE", export_animations=False, export_yup=True, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=16, export_draco_normal_quantization=9, export_draco_texcoord_quantization=14, export_extras=False)
    print("GLB", path, os.path.getsize(path) // 1024, "KB", flush=True)

three = lambda p: [round(p[0], 3), round(p[2], 3), round(-p[1], 3)]
def spline(P, n):
    P = [Vector(p) for p in P]; o = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(n): t = k / n; o.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return o + [P[-1]]
