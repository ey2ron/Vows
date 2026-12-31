"""Run with Blender -b --factory-startup -P tools/mobile.py.
Coordinates in the design tables are Three.js metres, Y up, +Z toward the lens.
The bear's seat and the crescent's centre are their local origins.
"""
from pathlib import Path
from math import sin, cos, pi
import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path(__file__).resolve().parents[1] / 'public' / 'assets' / 'mobile.glb'
slots = {name: bpy.data.materials.new(name) for name in
         ('Honey', 'Oat', 'Espresso', 'Button', 'Silk', 'Blush', 'Moon', 'Catchlight')}

def xyz(x,y,z):
    return Vector((x,-z,y))

def finish(obj, slot):
    obj.data.materials.append(slots[slot])
    for f in obj.data.polygons:
        f.use_smooth=True
    return obj

def piece(slot, position, radii, tilt=0, detail=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=detail, ring_count=detail//2+2, location=xyz(*position))
    o = bpy.context.object
    rx,ry,rz=radii
    for point in o.data.vertices:
        x,y,z=point.co
        # A little extra stuffing at the cheeks and belly
        k=1-z*(.14 if ry>.31 else .055)
        point.co=(rx*x*k,rz*y*k,ry*z)
    o.rotation_euler.y=-tilt
    for loop in o.data.uv_layers.active.data:
        u,v=loop.uv
        loop.uv=(u*max(1,round((rx+rz)*6)),v*ry*6)
    return finish(o,slot)

def cord(slot, points, width):
    data=bpy.data.curves.new('thread','CURVE')
    data.dimensions='3D'
    data.resolution_u=5
    data.bevel_depth=width
    data.bevel_resolution=2
    line=data.splines.new('BEZIER')
    line.bezier_points.add(len(points)-1)
    for v,pt in zip(line.bezier_points,points):
        v.co=xyz(*pt)
        v.handle_left_type=v.handle_right_type='AUTO'
    obj=bpy.data.objects.new('thread',data)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    obj.select_set(False)
    return finish(obj,slot)

piece('Honey',(0,.372,0),(.305,.378,.268),detail=36)
piece('Oat',(0,.36,.192),(.202,.244,.09))
piece('Honey',(0,.951,0),(.421,.363,.352),detail=44)
piece('Oat',(0,.876,.302),(.182,.134,.089))
piece('Espresso',(0,.931,.388),(.064,.043,.032),pi)
cord('Espresso',[(0,.921,.403),(0,.874,.395),(0,.844,.389)],.008)
for d in (-1,1):
    piece('Honey',(.338*d,1.202,-.026),(.147,.15,.098))
    piece('Blush',(.342*d,1.208,.037),(.091,.097,.046))
    piece('Button',(.162*d,1.017,.318),(.032,.036,.029))
    piece('Catchlight',(.162*d-.008,1.029,.344),(.007,.007,.004),detail=10)
    piece('Blush',(.247*d,.907,.279),(.048,.024,.017))
    cord('Espresso',[(0,.849,.391),(.034*d,.829,.386),(.064*d,.833,.38),(.081*d,.85,.377)],.007)
    piece('Honey',(.329*d,.454,.079),(.119,.244,.12),d*.485)
    piece('Honey',(.237*d,.153,.215),(.16,.141,.259),-.06*d)
    piece('Honey',(.269*d,.158,.381),(.156,.184,.119),-.15*d)
    piece('Oat',(.27*d,.143,.477),(.106,.112,.036))
    for j in range(3):
        piece('Blush',(.27*d+(j-1)*.046,.228-abs(j-1)*.012,.504),(.015,.016,.008),detail=12)
    cord('Silk',[(0,.625,.259),(.175*d,.7,.226),(.203*d,.666,.231),(.15*d,.617,.252),(0,.631,.274)],.018)
    cord('Silk',[(0,.631,.269),(.077*d,.534,.302),(.104*d,.403,.294)],.026)
piece('Silk',(0,.634,.265),(.055,.051,.047))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.join()
bear=bpy.context.object
bear.name='Teddy'
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)

# A lenticular cross-section along two arcs, thinning to rolled tips.
verts=[]
faces=[]
n,m=96,28
for i in range(n+1):
    t=i/n
    a=1.08+(2*pi-2*1.08)*t
    b=1.62+(2*pi-2*1.62)*t
    outer=Vector((1.55*cos(a),1.55*sin(a)))
    inner=Vector((.8+1.369*cos(b),1.369*sin(b)))
    for j in range(m):
        c=2*pi*j/m
        x,y=outer.lerp(inner,.5-.5*cos(c))
        verts.append(xyz(x,y,.38*(sin(pi*t)**.73)*sin(c)))
        if i:
            k=i*m+j
            h=i*m+(j+1)%m
            faces.append((k-m,k,h,h-m))
mesh=bpy.data.meshes.new('Crescent')
mesh.from_pydata(verts,[],faces)
mesh.update()
uv=mesh.uv_layers.new()
for loop in mesh.loops:
    pt=mesh.vertices[loop.vertex_index].co
    uv.data[loop.index].uv=(pt.x*.65,pt.z*.65)
obj=bpy.data.objects.new('Crescent',mesh)
bpy.context.collection.objects.link(obj)
finish(obj,'Moon')
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,export_animations=False)
bounds={o.name:tuple(o.dimensions) for o in bpy.context.scene.objects}
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out))
for o in bpy.context.scene.objects:
    print(o.name,tuple(o.dimensions),len(o.data.polygons))
    assert (o.dimensions-Vector(bounds[o.name])).length<.002 and o.data.uv_layers
