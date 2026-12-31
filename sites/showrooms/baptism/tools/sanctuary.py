"""Run with Blender --background --factory-startup --python sanctuary.py.
Metres, Z up. The importer converts to Y up. Wing origins are shoulder joints.
"""
import bpy, math
from math import pi, sin, cos
from pathlib import Path
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
def mesh(name,verts,faces,parent=None,smooth=True):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.update()
    obj=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    obj.parent=parent
    for f in data.polygons: f.use_smooth=smooth
    return obj
def pivot(name,point,parent=None):
    obj=bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(obj)
    obj.location=point
    obj.parent=parent
    return obj
arch=pivot('Portico',(0,0,0))
def rows(n,m):
    return [(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(m-1) for j in range(n)]
profile=[(.39,0),(.39,.21),(.35,.24),(.35,.28),(.295,.29),(.295,.39),(.32,.42),(.32,.45),(.27,.48),(.25,.55),(.25,.58),(.237,.61),(.23,.64),(.23,.68),(.22,2.87),(.218,2.93),(.237,2.94),(.24,3),(.27,3.01),(.29,3.1),(.32,3.13),(.32,3.16),(.29,3.18),(.35,3.2),(.35,3.26),(.37,3.27),(.37,3.33)]
for sign in (-1,1):
    verts=[]
    for r,h in profile:
        for j in range(96):
            a=j*pi/48
            k=r-(.009*(1-cos(16*a)) if .68<=h<=2.87 else 0)
            verts.append((sign*1.91+k*cos(a),k*sin(a),h))
    col=mesh('Fluted',verts,rows(96,len(profile)),arch)
    for r,z,d in [(.395,.13,.26),(.36,3.295,.12)]:
        bpy.ops.mesh.primitive_cube_add(size=2,location=(sign*1.91,0,z))
        plinth=bpy.context.object
        plinth.scale=(r,r,d/2)
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        plinth.parent=arch
        bevel=plinth.modifiers.new('edge','BEVEL')
        bevel.width=.013
        bevel.segments=3
profile=[(1.66,-.31),(1.66,.31),(1.71,.31),(1.73,.26),(1.77,.26),(1.8,.23),(2.06,.23),(2.08,.28),(2.13,.29),(2.14,.32),(2.18,.32),(2.18,-.32),(2.14,-.32),(2.13,-.29),(2.08,-.28),(2.06,-.23),(1.8,-.23),(1.77,-.26),(1.73,-.26),(1.71,-.31)]
for i in range(21):
    verts=[]
    for j in range(6):
        a=pi*(i+.005+.99*j/5)/21
        for radius,depth in profile:
            r=radius+(.07 if i==10 else 0)
            verts.append((r*cos(a),depth,3.345+r*sin(a)))
    n=len(profile)
    obj=mesh('Voussoir',verts,rows(n,6)+[tuple(range(n-1,-1,-1)),tuple(range(5*n,6*n))],arch,False)
    for poly in obj.data.polygons: poly.flip()
    b=obj.modifiers.new('chisel','BEVEL')
    b.width=.005;b.segments=2
dove=pivot('Dove',(0,0,0))
def oval(name,loc,scale,rot=0,parent=dove):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12)
    o=bpy.context.object;o.name=name;o.parent=parent;o.location=loc;o.scale=scale;o.rotation_euler.y=rot
    for p in o.data.polygons:p.use_smooth=True
    return o
# A single continuous outline from the grounded breast through the neck and crown.
def shell(name, sections, n=32, parent=dove):
    m=len(sections)
    faces=rows(n,m)+[tuple(range(n-1,-1,-1)),tuple(range((m-1)*n,m*n))]
    obj=mesh(name,[p for ring in sections for p in ring],faces,parent)
    mod=obj.modifiers.new('Porcelain','SUBSURF')
    mod.levels=2
    mod.render_levels=2
    return obj

outline=[
    (.001,-.007,.06,.039),(.002,-.007,.072,.045),(.012,-.009,.093,.061),
    (.038,.002,.137,.078),(.078,.022,.172,.092),(.108,.023,.179,.094),
    (.141,.012,.171,.09),(.168,-.029,.12,.077),(.192,-.069,.075,.063),
    (.211,-.084,.06,.055),(.233,-.097,.061,.056),(.266,-.108,.068,.061),
    (.295,-.114,.059,.053),(.317,-.112,.039,.036),(.327,-.111,.008,.009)]
shell('Porcelain', [[(x+rx*cos(i*pi/16),ry*sin(i*pi/16),z) for i in range(32)] for z,x,rx,ry in outline])
for side in (-1,1):
    oval('Eye',(-.141,side*.048,.279),(.007,.005,.007))
    wing=pivot('Wing'+('Left' if side==-1 else 'Right'),(-.052,side*.063,.12),dove)
    oval('Shoulder',(.084,side*.015,.035),(.106,.033,.064),-.33,wing)
    # Tapered primaries and two smaller ranks of overlapping coverts.
    for layer in range(3):
        for j in range(10-layer):
            a=.098*j+.29+layer*.175
            length=(.232+.087*sin(a*1.57)-layer*.084)
            feather=oval('Quill',(.041+length*.443*cos(a),side*(.008+.003*j+.015*layer),
                .012+length*.44*sin(a)),(.555*length,.012-.001*layer,.028-layer*.003),-a,wing)
            for v in feather.data.vertices:
                v.co.z*=1-.39*v.co.x
                v.co.y+=side*(.46*v.co.x**2-.18)
    for j in range(4):
        tail=oval('Tail',(.195,side*(.012+j*.018),.104),(.148-j*.009,.019,.009),-.12-j*.02)
        tail.rotation_euler.z=side*j*.106
# Tapered gold bill with a slightly curved top.
bill=oval('Beak',(-.184,0,.258),(.045,.015,.015),-.27)
for v in bill.data.vertices:
    v.co.y*=1+.66*v.co.x
    v.co.z=(1+.52*v.co.x)*v.co.z-.19*v.co.x**2
out=Path(__file__).resolve().parents[1]/'public/assets/sanctuary.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_apply=True,export_animations=False,export_materials='NONE')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out))
for name in ('Portico','Dove','WingLeft','WingRight'):
    obj=bpy.data.objects[name]
    pts=[o.matrix_world@Vector(p) for o in obj.children_recursive if o.type=='MESH' for p in o.bound_box]
    dims=[round(max(p[k] for p in pts)-min(p[k] for p in pts),3) for k in range(3)]
    print(name,dims)
    assert all(v>0 for v in dims)
    if name=='Portico':assert 5.45<dims[2]<5.7
    if name=='Dove':
        assert abs(min(p.z for p in pts))<.004
        assert .35<dims[2]<.5 and .49<dims[0]<.62
