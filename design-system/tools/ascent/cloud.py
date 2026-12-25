"""One volumetric cloud bank with alpha. blender -b -P cloud.py -- <out.png> <seed> <w> <h> <spp>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
out, seed, w, h, spp = sys.argv[sys.argv.index("--") + 1:][:5]; seed = float(seed)
s = reset(int(w), int(h), int(spp), alpha=True, exposure=.35); c = s.cycles; c.volume_bounces = 3; c.volume_step_rate = 1.2; c.volume_max_steps = 128
o = box((10, 3.2, 3.6), (0, 0, 0), None, 0); m = bpy.data.materials.new("cloud"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); q = M.__new__(M); q.m, q.nt, q.b = m, nt, None
co = q.co("Object"); v = q.n("Mapping", 0, None, Vector=co, Scale=(.2, .62, .56)); L = q.n("VectorMath", 1, {"operation": "LENGTH"}, i0=v); z = q.n("SeparateXYZ", 2, None, i0=co)
p = q.n("Mapping", 0, None, Vector=co, Location=(seed * 5, seed * 3, seed)); n = q.noise(.62, 10, .6, .25, p); f = q.math("SUBTRACT", q.math("ADD", q.math("MULTIPLY", n, 1.75), q.rng(L, 0, 1, .28, -.78)), .52); f = q.math("SUBTRACT", f, q.rng(z, -1.6, -.7, .5, 0)); d = q.rng(f, 0, .22, 0, 1)
pv = nt.nodes.new("ShaderNodeVolumePrincipled"); pv.inputs["Color"].default_value = (.98, .97, .95, 1); pv.inputs["Anisotropy"].default_value = .25; nt.links.new(q.math("MULTIPLY", d, 7.0), pv.inputs["Density"]); oo = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(pv.outputs[0], oo.inputs["Volume"]); o.data.materials.append(m)
world((.42, .52, .60, 1), .75); sun((.55, .5, -.75), 7, (1, .88, .70), 2); camera((0, -20, .2), (0, 0, 0), ortho=10.2); render(out)
