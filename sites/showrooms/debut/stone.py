"""Run in a clean, background Blender process. Metres, Z up, origin at the foot."""
from math import pi, sin, cos
from pathlib import Path
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
destination = str(Path(__file__).parent / "public/assets/carving.glb")
# Flute depth is a field over the turning profile. The upper register opens
# into overlapping acanthus blades with rolled tips and a raised centre vein.
rings = [
    (0,.41,0),(.012,.427,0),(.052,.427,0),(.06,.42,0),(.07,.39,0),
    (.086,.39,0),(.09,.38,0),(.10,.36,0),(.12,.35,0),(.128,.35,0),
    (.132,.338,0),(.147,.329,.003),(.164,.31,.013),(.186,.295,.019),
    (.22,.29,.02),(.64,.29,.02),(.684,.295,.019),(.709,.3,.012),
    (.72,.316,0),(.73,.333,0),(.738,.333,0),(.746,.324,0),(.75,.32,0),
    (.79,.32,0),(.84,.345,0),(.887,.394,0),(.896,.42,0),(.902,.42,0),
    (.91,.407,0),(.926,.407,0),(.93,.46,0),(.94,.474,0),(.963,.48,0),
    (.991,.475,0),(1,.46,0)]
verts, faces, uv = [], [], []
def panel(n,m,sample):
    start=len(verts)
    for j in range(m+1):
        for i in range(n+1):
            x,y,z=sample(i/n,j/m,j)
            verts.append((x,y,z))
            uv.append((i/n,z))
            a=start+j*(n+1)+i
            if i*j: faces.append((a-n-2,a-n-1,a,a-1))
def turned(s,t,j):
    z,r,d=rings[j]
    a=2*pi*s
    r+=d*(.5+.5*cos(24*a))**2
    return r*cos(a),r*sin(a),z
panel(144,len(rings)-1,turned)
faces.extend([tuple(range(144))[::-1],tuple(range(len(verts)-145,len(verts)-1))])
for k in range(32):
    def carving(s,t,j):
        u=s*2-1
        length=(.157 if k%2 else .128)*(1-.16*u*u+.023*cos(9*u))
        a=k*pi/16+u*(.028+.086*sin(pi*t*.8))
        r=.315+.077*t*t+(.021*(1-u*u)+.004*cos(12*u))*sin(pi*t*.85)
        r+=.027*sin(t**4*pi)*(1-u*u)
        z=.747+length*t
        return r*cos(a),r*sin(a),z
    panel(10,9,carving)
mesh=bpy.data.meshes.new('Acanthus')
mesh.from_pydata(verts,[],faces)
mesh.validate()
mesh.update()
layer=mesh.uv_layers.new()
for loop in mesh.loops:
    layer.data[loop.index].uv=uv[loop.vertex_index]
for face in mesh.polygons:
    face.use_smooth=len(face.vertices)==4
obj=bpy.data.objects.new('Carved limestone',mesh)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.update()
dims=tuple(obj.dimensions)
assert 'FINISHED' in bpy.ops.export_scene.gltf(filepath=destination,export_format='GLB',export_yup=True, export_animations=False)
bpy.data.objects.remove(obj,do_unlink=True)
assert 'FINISHED' in bpy.ops.import_scene.gltf(filepath=destination)
result=bpy.context.scene.objects[0]
assert all(abs(a-b)<.001 for a,b in zip(dims,result.dimensions))
print("Round trip",tuple(result.dimensions),len(result.data.polygons),destination)
