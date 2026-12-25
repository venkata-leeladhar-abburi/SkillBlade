"""Shared Blender helpers for the Ascent artwork: Cycles setup, brand materials, lights and geometry helpers."""
import bpy, math, os, random
from mathutils import Vector, Matrix, noise

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.normpath(os.path.join(HERE, "../../../portal/public"))

def lin(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in c) + (1,)

GREEN, GREEN_D, GREEN_L = lin("#097526"), lin("#024B18"), lin("#259F3C")
GOLD, GOLD_L, INK, PEARL = lin("#D29C27"), lin("#E7CA56"), lin("#030504"), lin("#F5F5F0")
F_GOLD, F_STEEL = (1.0, .66, .235, 1), (.56, .57, .58, 1)

def reset(w, h, spp=96, alpha=False, look="AgX - Medium High Contrast", exposure=0.0, threads=14):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = "CYCLES"; c = s.cycles
    c.device = "CPU"; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
    c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.denoising_prefilter = "ACCURATE"
    c.max_bounces = 7; c.glossy_bounces = 5; c.transmission_bounces = 7; c.diffuse_bounces = 3; c.volume_bounces = 0; c.volume_step_rate = 4; c.volume_max_steps = 48
    c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.blur_glossy = .4
    s.render.threads_mode = "FIXED"; s.render.threads = int(os.environ.get("THREADS", threads))
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    s.render.film_transparent = alpha; s.render.use_persistent_data = True
    s.view_settings.view_transform = "AgX"; s.view_settings.look = look; s.view_settings.exposure = exposure
    s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA" if alpha else "RGB"; s.render.image_settings.color_depth = "8"
    wd = bpy.data.worlds.new("w"); s.world = wd; wd.use_nodes = True
    return s

def world(color=(.01, .011, .012, 1), strength=1.0, exr=None, rot=0.0):
    nt = bpy.context.scene.world.node_tree; bg = nt.nodes["Background"]; bg.inputs[1].default_value = strength
    if exr:
        e = nt.nodes.new("ShaderNodeTexEnvironment"); e.image = bpy.data.images.load(os.path.join(bpy.utils.resource_path("LOCAL"), "datafiles/studiolights/world", exr + ".exr"))
        m = nt.nodes.new("ShaderNodeMapping"); t = nt.nodes.new("ShaderNodeTexCoord"); m.inputs["Rotation"].default_value[2] = rot
        nt.links.new(t.outputs["Generated"], m.inputs[0]); nt.links.new(m.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], bg.inputs[0])
    else: bg.inputs[0].default_value = color

def camera(loc, target, lens=85, sensor=36, fstop=None, focus=None, ortho=None, shift=(0, 0)):
    d = bpy.data.cameras.new("cam"); o = bpy.data.objects.new("cam", d); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    d.lens = lens; d.sensor_width = sensor; d.shift_x, d.shift_y = shift; d.clip_end = 4000
    if ortho: d.type = "ORTHO"; d.ortho_scale = ortho
    if fstop: d.dof.use_dof = True; d.dof.aperture_fstop = fstop; d.dof.focus_distance = (Vector(focus if focus is not None else target) - Vector(loc)).length
    bpy.context.scene.camera = o; return o

def area(loc, target, size, power, color=(1, 1, 1), size_y=None, spread=180, visible=True):
    d = bpy.data.lights.new("a", "AREA"); d.energy = power; d.color = color[:3]; d.size = size; d.spread = math.radians(spread)
    if size_y: d.shape = "RECTANGLE"; d.size_y = size_y
    o = bpy.data.objects.new("a", d); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = False; o.visible_glossy = visible; return o

def point(loc, power, color=(1, 1, 1), r=.05):
    d = bpy.data.lights.new("p", "POINT"); d.energy = power; d.color = color[:3]; d.shadow_soft_size = r
    o = bpy.data.objects.new("p", d); bpy.context.collection.objects.link(o); o.location = loc; o.visible_camera = False; return o

def sun(direction, power, color=(1, 1, 1), angle=1.0):
    d = bpy.data.lights.new("s", "SUN"); d.energy = power; d.color = color[:3]; d.angle = math.radians(angle)
    o = bpy.data.objects.new("s", d); bpy.context.collection.objects.link(o); o.rotation_euler = Vector(direction).to_track_quat("-Z", "Y").to_euler(); return o

class M:
    """Small node-graph builder around a Principled BSDF."""
    def __init__(self, name, **kw):
        self.m = bpy.data.materials.new(name); self.m.use_nodes = True; self.nt = self.m.node_tree; self.b = self.nt.nodes["Principled BSDF"]; self.set(**kw); self._co = None
    def set(self, **kw):
        names = dict(color="Base Color", metal="Metallic", rough="Roughness", ior="IOR", trans="Transmission Weight", coat="Coat Weight", coatr="Coat Roughness", sheen="Sheen Weight", sheenr="Sheen Roughness", sheenc="Sheen Tint", emit="Emission Color", es="Emission Strength", aniso="Anisotropic", sss="Subsurface Weight", spec="Specular IOR Level", alpha="Alpha")
        for k, v in kw.items(): self.plug(v, self.b.inputs[names[k]])
        return self
    def plug(self, v, sock):
        if hasattr(v, "links") or hasattr(v, "is_output"): self.nt.links.new(v, sock)
        else: sock.default_value = v
    def n(self, t, out=0, props=None, **inp):
        x = self.nt.nodes.new("ShaderNode" + t)
        for k, v in (props or {}).items(): setattr(x, k, v)
        for k, v in inp.items():
            key = int(k[1:]) if k[0] == "i" and k[1:].isdigit() else k.replace("_", " ")
            self.plug(v, x.inputs[key])
        return x.outputs[out]
    def co(self, kind="Object"): return self.n("TexCoord", kind)
    def scaled(self, s, kind="Object"):
        return self.n("Mapping", 0, None, Vector=self.co(kind), Scale=s if isinstance(s, tuple) else (s, s, s))
    def noise(self, scale, detail=8, rough=.6, dist=0, co=None, out=0): return self.n("TexNoise", out, None, Vector=co or self.co(), Scale=scale, Detail=detail, Roughness=rough, Distortion=dist)
    def ramp(self, f, stops):
        x = self.nt.nodes.new("ShaderNodeValToRGB"); e = x.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for i, (p, c) in enumerate(stops): e[i].position = p; e[i].color = c if isinstance(c, tuple) else (c, c, c, 1)
        self.nt.links.new(f, x.inputs[0]); return x.outputs[0]
    def mix(self, f, a, b, mode="MIX"):
        x = self.nt.nodes.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = mode
        self.plug(f, x.inputs[0]); self.plug(a, x.inputs[6]); self.plug(b, x.inputs[7]); return x.outputs[2]
    def math(self, op, a, b=0.0, clamp=False):
        x = self.nt.nodes.new("ShaderNodeMath"); x.operation = op; x.use_clamp = clamp; self.plug(a, x.inputs[0]); self.plug(b, x.inputs[1]); return x.outputs[0]
    def rng(self, f, a, b, c, d): return self.n("MapRange", 0, None, i0=f, i1=a, i2=b, i3=c, i4=d)
    def bump(self, h, strength=.3, dist=.02, normal=None):
        x = self.nt.nodes.new("ShaderNodeBump"); x.inputs["Strength"].default_value = strength; x.inputs["Distance"].default_value = dist; self.nt.links.new(h, x.inputs["Height"])
        if normal: self.nt.links.new(normal, x.inputs["Normal"])
        self.nt.links.new(x.outputs[0], self.b.inputs["Normal"]); return x.outputs[0]
    def edge(self, r=.02, lo=.5, hi=.62):
        """1 on worn convex edges."""
        g = self.n("NewGeometry", "Pointiness"); return self.rng(g, lo, hi, 0.0, 1.0)

def metal(name, f0=F_GOLD, rough=.2, wear=.5, scale=6.0, dirt=(.05, .03, .01, 1), scratches=True, brushed=None):
    """Conductor with smears, scratches, worn edges and dirt in the recesses."""
    m = M(name, metal=1.0); smear = m.noise(scale * .6, 6, .65, .6); grain = m.noise(scale * 60, 3, .5)
    r = m.math("ADD", m.rng(smear, .3, .75, rough * .6, rough * 1.7), m.rng(grain, .3, .7, -.03, .04))
    h = grain
    if scratches:
        sc = m.n("TexNoise", 0, None, Vector=m.scaled((scale * 2, scale * 90, scale * 40)), Scale=1.0, Detail=4, Roughness=.6)
        r = m.math("ADD", r, m.rng(sc, .55, .75, 0.0, .13)); h = m.math("ADD", m.math("MULTIPLY", sc, .7), m.math("MULTIPLY", grain, .3))
    ao = m.n("AmbientOcclusion", 1, None, Distance=.05); d = m.math("MULTIPLY", m.rng(ao, .25, .85, 1.0, 0.0), m.rng(m.noise(scale * 2), .3, .6, .4, 1.0), True)
    d = m.math("MULTIPLY", d, wear, True); e = m.edge()
    col = m.mix(d, f0, dirt); col = m.mix(m.math("MULTIPLY", e, .35), col, tuple(min(1, c * 1.25) for c in f0[:3]) + (1,))
    m.set(color=col, rough=m.math("ADD", r, m.math("MULTIPLY", d, .45), True)); m.bump(h, .06, .004); return m

def render(path):
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True); print("SAVED", path, flush=True)

def link(me, name="o", mat=None, loc=(0, 0, 0), smooth=True):
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = loc
    if mat: me.materials.append(mat.m if isinstance(mat, M) else mat)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return o

def box(size, loc=(0, 0, 0), mat=None, bevel=.01, rot=(0, 0, 0), seg=3, name="box"):
    x, y, z = [s / 2 for s in size]; me = bpy.data.meshes.new(name)
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    me.from_pydata(v, [], [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); me.update()
    o = link(me, name, mat, loc); o.rotation_euler = rot
    if bevel: b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = seg; b.harden_normals = False; o.modifiers.new("w", "WEIGHTED_NORMAL")
    return o

def prism(pts, depth, loc=(0, 0, 0), mat=None, bevel=.01, seg=3, name="prism", axis="Y", holes=()):
    """Extruded 2D outline (x, z) with bevelled edges, centred on depth. Holes are further outlines."""
    c = bpy.data.curves.new(name, "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; c.extrude = max(.0001, depth / 2 - bevel); c.bevel_depth = bevel; c.bevel_resolution = seg
    for pp in (pts, *holes):
        s = c.splines.new("POLY"); s.points.add(len(pp) - 1); s.use_cyclic_u = True
        for i, (a, b) in enumerate(pp): s.points[i].co = (a, b, 0, 1)
    c.offset = -bevel
    o = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (math.pi / 2, 0, 0) if axis == "Y" else (0, 0, 0)
    if mat: c.materials.append(mat.m if isinstance(mat, M) else mat)
    return o

def lathe(pts, loc=(0, 0, 0), mat=None, seg=96, smooth=True, name="lathe", sub=0):
    me = bpy.data.meshes.new(name); v, f = [], []; n = len(pts)
    for i in range(seg):
        a = i / seg * math.tau
        for r, z in pts: v.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(seg):
        j = (i + 1) % seg
        for k in range(n - 1): f.append((i * n + k, j * n + k, j * n + k + 1, i * n + k + 1))
    me.from_pydata(v, [], f); me.update(); o = link(me, name, mat, loc, smooth)
    if smooth: o.modifiers.new("e", "EDGE_SPLIT").split_angle = math.radians(38)
    return o

def tube(pts, r, mat=None, cyclic=False, res=6, name="tube", taper=None):
    c = bpy.data.curves.new(name, "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = res; c.use_fill_caps = True
    s = c.splines.new("NURBS" if len(pts) > 3 else "POLY"); s.points.add(len(pts) - 1); s.use_cyclic_u = cyclic
    if len(pts) > 3: s.order_u = 4; s.use_endpoint_u = not cyclic
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = taper(i / (len(pts) - 1)) if taper else 1
    o = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(o)
    if mat: c.materials.append(mat.m if isinstance(mat, M) else mat)
    return o

def img(path):
    return bpy.data.images.load(path, check_existing=True)
