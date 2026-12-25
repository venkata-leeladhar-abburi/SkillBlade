"""360 degree far view for each place: sky, clouds and mountains. blender -b -P pano.py -- <moor-a|moor-b|sky-a|court-a|court-b> <out.rgb> <width> <spp>
Covers 30 degrees below the horizon to straight up, so width : height is 3 : 1."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import worlds as W
kind, out, w, spp = sys.argv[sys.argv.index("--") + 1:][:4]; w = int(w); h = w // 3
#        sky ramp by height (0 horizon, 1 up)                                                     clouds: lit, shade, cover, strength; sea of clouds; sun dir, colour, power, glow; mountains colour, air colour, reach
K = {"moor-a": dict(sky=[(0, (.46, .47, .45)), (.18, (.34, .37, .38)), (.55, (.17, .21, .24)), (1, (.08, .11, .14))], cl=((.50, .51, .50), (.16, .19, .21), (.40, .66)), sun=((.13, .965, .10), (.8, .85, .95), .5, .10), rock=((.05, .055, .055), (.20, .21, .21)), air=(.42, .44, .44), reach=330),
     "moor-b": dict(sky=[(0, (1.5, .86, .40)), (.10, (1.15, .74, .42)), (.30, (.52, .56, .50)), (.65, (.17, .30, .36)), (1, (.06, .14, .21))], cl=((1.5, .92, .55), (.24, .26, .27), (.44, .68)), sun=((.13, .965, .205), (1, .66, .32), 4.6, 1.0), rock=((.06, .06, .05), (.24, .22, .18)), air=(1.0, .70, .42), reach=300),
     "sky-a": dict(sky=[(0, (1.25, 1.02, .60)), (.14, (.70, .86, .60)), (.42, (.16, .46, .40)), (1, (.02, .17, .17))], cl=((1.15, 1.02, .80), (.30, .42, .40), (.50, .72)), sea=((1.05, .97, .78), (.36, .50, .44)), sun=((-.55, -.34, .62), (1, .84, .58), 4.4, .35), rock=((.03, .08, .045), (.16, .26, .13)), air=(.80, .90, .58), reach=420),
     "court-a": dict(sky=[(0, (1.02, .90, .70)), (.16, (.62, .74, .78)), (.5, (.16, .33, .52)), (1, (.04, .12, .25))], cl=((1.25, 1.15, 1.0), (.42, .50, .56), (.50, .70)), sea=((1.18, 1.08, .92), (.50, .56, .60)), sun=((.60, -.30, .60), (1, .85, .62), 4.6, .35), rock=((.30, .31, .32), (.75, .74, .70)), air=(.96, .90, .78), reach=420),
     "court-b": dict(sky=[(0, (1.7, .82, .22)), (.08, (1.25, .74, .26)), (.19, (.58, .68, .40)), (.36, (.10, .42, .36)), (.62, (.02, .20, .20)), (1, (.008, .08, .09))], cl=((2.0, 1.25, .66), (.40, .30, .24), (.46, .68)), sea=((1.9, 1.20, .66), (.42, .36, .27)), sun=((-.26, .93, .27), (1, .70, .34), 2.6, .95), rock=((.07, .075, .06), (.34, .29, .20)), air=(1.35, .86, .42), reach=400)}[kind]
s = lib.reset(w, h, int(spp)); s.cycles.max_bounces = 8; s.cycles.transparent_max_bounces = 24; s.cycles.diffuse_bounces = 1; s.cycles.adaptive_threshold = .05; s.view_settings.view_transform = "Raw"; s.view_settings.look = "None"
nt = s.world.node_tree; bg = nt.nodes["Background"]; q = M.__new__(M); q.m, q.nt, q.b = s.world, nt, None; V = lambda c: tuple(c) + (1,)
g = q.n("TexCoord", "Generated"); g = q.n("VectorMath", 0, {"operation": "NORMALIZE"}, i0=g); X, Y, Z = (q.n("SeparateXYZ", i, None, i0=g) for i in range(3)); up = q.math("MAXIMUM", Z, 0.0); S = Vector(K["sun"][0]).normalized()
base = q.ramp(up, [(p, V(c)) for p, c in K["sky"]]); dot = q.n("VectorMath", 1, {"operation": "DOT_PRODUCT"}, i0=g, i1=tuple(S)); gl = q.math("MAXIMUM", dot, 0.0); glow_ = q.math("ADD", q.math("MULTIPLY", q.math("POWER", gl, 6), .35), q.math("MULTIPLY", q.math("POWER", gl, 90), 1.3)); base = q.mix(q.math("MULTIPLY", glow_, K["sun"][3]), base, V([c * 2.4 for c in K["sun"][1]]), "ADD")
def layer(den, off, sc, shift, detail=11):
    inv = q.math("DIVIDE", sc, den); px, py = q.math("MULTIPLY", X, inv), q.math("MULTIPLY", Y, inv); p = q.n("CombineXYZ", 0, None, X=px, Y=py, Z=off); p2 = q.n("VectorMath", 0, {"operation": "ADD"}, i0=p, i1=(S.x * shift, S.y * shift, 0)); return q.noise(1.0, detail, .60, .25, p), q.noise(1.0, detail - 3, .60, .25, p2)
n1, n2 = layer(q.math("ADD", up, .10), 3.7, .9, .16); lo, hi = K["cl"][2]; cov = q.math("MULTIPLY", q.rng(n1, lo, hi, 0, 1), q.rng(up, .015, .16, .0, 1)); lit = q.rng(q.math("SUBTRACT", n1, n2), -.07, .09, 0, 1); col = q.mix(q.math("MULTIPLY", cov, .92), base, q.mix(lit, V(K["cl"][1]), V(K["cl"][0])))
n3, _ = layer(q.math("ADD", up, .22), 9.1, 2.6, .1); col = q.mix(q.math("MULTIPLY", q.rng(n3, .52, .74, 0, .5), q.rng(up, .08, .3, 0, 1)), col, V(K["cl"][0]))
hz = V(K["air"]); dn = q.math("MAXIMUM", q.math("MULTIPLY", Z, -1.0), 0.0)
if "sea" in K:
    m1, m2 = layer(q.math("ADD", dn, .012), 5.5, .55, .12, 13); l2 = q.rng(q.math("ADD", q.math("MULTIPLY", q.math("SUBTRACT", m1, m2), 5.0), q.math("SUBTRACT", m1, .5)), -.35, .45, 0, 1); sea = q.mix(l2, V(K["sea"][1]), V(K["sea"][0])); below = q.mix(q.rng(dn, .0, .14, 1, 0), sea, hz)
else: below = q.mix(q.rng(dn, 0, .10, 0, 1), hz, V([c * .55 for c in K["air"]]))
nt.links.new(q.mix(q.rng(Z, -.004, .004, 0, 1), below, col), bg.inputs[0]); bg.inputs[1].default_value = 1.0
sun(tuple(-S), K["sun"][2], K["sun"][1], 1.5)
far = M("far", rough=1.0); fn = far.noise(.05, 9, .65); upn = far.n("SeparateXYZ", 2, None, i0=far.n("NewGeometry", "Normal")); z = far.n("SeparateXYZ", 2, None, i0=far.co("Object")); snow = far.math("MULTIPLY", far.rng(upn, .45, .75, 0, 1), far.rng(far.math("ADD", z, far.math("MULTIPLY", fn, 40)), 58, 78, 0, 1), True); far.set(color=far.mix(snow, far.mix(far.rng(fn, .35, .65, 0, 1), V(K["rock"][0]), V(K["rock"][1])), (.85, .87, .88, 1))); far.bump(fn, .9, 2.5)
seaz = -26 if "sea" in K else -7
def ring(dist, amp, seed, wob, base_z):
    na, nr = 900, 46; v, f = [], []
    for j in range(nr):
        t = j / (nr - 1); r = dist * (1 + .62 * t)
        for i in range(na): a = i / na * math.tau; x, y = math.cos(a) * r, math.sin(a) * r; e = math.sin(math.pi * min(1, t * .92 + .03)); m = noise.fractal(Vector((math.cos(a) * wob, math.sin(a) * wob, seed)), 1, 2, 3); hh = noise.ridged_multi_fractal(Vector((x / dist * 2.6 + seed, y / dist * 2.6, seed * .7)), .95, 2.1, 9, 1.0, 2.0); v.append((x, y, base_z + amp * e * max(0, (.30 + .52 * m + .34 * (hh - .7)))))
    for j in range(nr - 1):
        for i in range(na): k = (i + 1) % na; f.append((j * na + i, (j + 1) * na + i, (j + 1) * na + k, j * na + k))
    me = bpy.data.meshes.new("ring"); me.from_pydata(v, [], f); me.update(); link(me, "ring", far)
for d, a, sd, wb in ((95, 34, 3.1, 2.2), (175, 78, 8.4, 1.8), (330, 170, 15.2, 1.5)): ring(d, a, sd, wb, seaz - d * .05)
if kind.startswith("moor"):  # the whole climb, seen from the first step: fire low down, gold halfway, light at the top
    pk = lambda x, y: max(0, 1 - math.hypot((x - 16) / 78, (y - 172) / 62)); fh = lambda x, y: -16 + 128 * pk(x, y) ** 1.75 * (1 + .16 * (noise.ridged_multi_fractal(Vector((x * .03, y * .03, 4)), .95, 2.1, 9, 1, 2) - 1.0)) + 22 * pk(x, y) * (1 - pk(x, y)) * 4 * .5 * noise.ridged_multi_fractal(Vector((x * .045 + 3, y * .045, 9)), .95, 2.1, 8, 1, 2); W.terrain(-80, 112, 100, 240, 420, 260, fh, far)
    for x, y, z, r, c, e in ((-14, 142, 0, 1.0, (1, .20, .03), 14), (-12.4, 141.5, 0, .5, (1, .3, .05), 14), (4, 146, 0, .55, (.95, 1, .5), 12), (9, 150, 0, .55, (1, .85, .35), 12), (16, 170, 1, .95, (1, .92, .7), 22)): bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=r, location=(x, y, fh(x, y) + z + .8)); bpy.context.object.data.materials.append(M("glow", color=(0, 0, 0, 1), emit=V(c), es=e).m)
W.haze(V(K["air"]), 40, K["reach"] * 1.35, .88, 0); s.use_nodes = False
fo = next(n for n in far.nt.nodes if n.type == "OUTPUT_MATERIAL"); src = fo.inputs[0].links[0].from_socket; vd = far.n("CameraData", 2); el = far.math("DIVIDE", far.n("SeparateXYZ", 2, None, i0=far.n("NewGeometry", "Position")), vd); mist = far.rng(far.math("ADD", el, far.math("MULTIPLY", far.math("SUBTRACT", far.noise(.035, 7, .6), .5), .10)), -.055, .055, 1, 0); em = far.nt.nodes.new("ShaderNodeBsdfTransparent"); mxs = far.nt.nodes.new("ShaderNodeMixShader"); far.nt.links.new(mist, mxs.inputs[0]); far.nt.links.new(src, mxs.inputs[1]); far.nt.links.new(em.outputs[0], mxs.inputs[2]); far.nt.links.new(mxs.outputs[0], fo.inputs[0])
cd = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", cd); bpy.context.collection.objects.link(co); s.camera = co; cd.type = "PANO"; cd.clip_end = 5000; co.rotation_euler = (math.pi / 2, 0, 0); tgt = cd if hasattr(cd, "latitude_min") else cd.cycles
(setattr(cd, "panorama_type", "EQUIRECTANGULAR") if hasattr(cd, "panorama_type") else setattr(cd.cycles, "panorama_type", "EQUIRECTANGULAR")); tgt.latitude_min = -math.pi / 6; tgt.latitude_max = math.pi / 2; tgt.longitude_min = -math.pi; tgt.longitude_max = math.pi
s.render.image_settings.file_format = "OPEN_EXR"; s.render.image_settings.color_depth = "16"; s.render.filepath = out + ".exr"; bpy.ops.render.render(write_still=True)
im = bpy.data.images.load(out + ".exr"); px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(h, w, 4)[..., :3]; sc = 2.5
r = np.random.default_rng(1); e = np.clip(px / sc, 0, 1) ** (1 / 2.2) * 255 + r.random(px.shape) * .9; open(out, "wb").write(np.clip(e, 0, 255).astype(np.uint8)[::-1].tobytes()); os.remove(out + ".exr"); print("PANO", kind, "scale", sc, flush=True)
