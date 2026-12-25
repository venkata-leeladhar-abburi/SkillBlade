"""Build a Rank Card world once and save it, so each mission render only has to load it. blender -b -P bake.py -- <forge|court> <glb dir> <out.blend>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props import *
kind, glb, out = sys.argv[sys.argv.index("--") + 1:]
reset(100, 100, 8, look="AgX - High Contrast"); {"forge": forge, "court": court}[kind](glb, "wide"); bpy.context.view_layer.update()
bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=out); print("SAVED", out)
