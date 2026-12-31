"""Run headlessly with blender -b -t 2 -P chair.py. Metres, centered on floor, facing -Y."""
from pathlib import Path
import math
import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
parts = []
def mesh(name, verts, faces):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    for f in data.polygons:
        f.use_smooth = True
    parts.append(obj)
    return obj

# Continuous upholstered horseshoe, with a rising back and piped top.
def shell(piping):
    verts, faces = [], []
    n, m = 48, 16
    for i in range(n+1):
        u = i/n
        a = (u-.5)*4.44
        rise = math.sin(u*math.pi)**1.6
        top = .56+.29*rise
        height = (top-.29)/2
        for j in range(m):
            b = j/m*2*math.pi
            c, s = math.cos(b), math.sin(b)
            if piping:
                radius, z = .071+.005*c, top-.035+.005*s
            else:
                radius = .08*math.copysign(abs(c)**.57, c)
                z = .29 + height*(1+math.copysign(abs(s)**.45, s))
            taper = min(1,(min(u,1-u)*30)**.5+.25)
            r = .38 + radius*taper + .095*(z-.32)
            verts.append((r*math.sin(a),.93*r*math.cos(a)-.045,z))
            k = i*m+j
            next_j = i*m+(j+1)%m
            if i:
                faces.append((k-m,k,next_j,next_j-m))
    faces.extend([tuple(reversed(range(m))),tuple(range(n*m,(n+1)*m))])
    obj=mesh("Cord" if piping else "Shell",verts,faces)
    mod=obj.modifiers.new('Contour','SUBSURF')
    mod.levels=1
    mod.render_levels=1

shell(False)
shell(True)
bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=20,location=(0,-.065,.36))
seat=bpy.context.object
seat.name='Cushion'
for v in seat.data.vertices:
    for axis, radius in enumerate([.368,.369,.105]):
        value=v.co[axis]
        v.co[axis]=math.copysign(abs(value)**(.56 if axis==2 else .77),value)*radius
for f in seat.data.polygons: f.use_smooth=True
parts.append(seat)
for x in [-1,1]:
    for y in [-1,1]:
        foot=Vector((x*.303,y*.267-.045,.005))
        post=Vector((x*.22,y*.185-.045,.315))
        bpy.ops.mesh.primitive_cone_add(vertices=12,radius1=.014,radius2=.029,depth=(post-foot).length,location=(post+foot)/2)
        leg=bpy.context.object
        leg.name='Foot'
        leg.rotation_euler=(post-foot).to_track_quat('Z','Y').to_euler()
        parts.append(leg)

for obj in parts:
    mod=obj.modifiers.new("Consistent outside","WELD")
    mod.merge_threshold=.00001
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
path=str(Path(__file__).parent/'public/assets/salon.glb')
def bounds():
    points=[o.matrix_world@Vector(c) for o in bpy.context.scene.objects if o.type=='MESH' for c in o.bound_box]
    return [round(fn(v[i] for v in points),3) for fn in (min,max) for i in range(3)]
bpy.context.view_layer.update()
before=bounds()
bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_yup=True,export_materials='NONE',export_texcoords=False,export_animations=False)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=path)
bpy.context.view_layer.update()
print("Source and reimport",before,bounds())
assert before==bounds()
