"""Build indexed browser buffers from the Petal Edition .blend. Blender 5.3, background only.
blender -b "Vows in the Sky.blend" -P tools/export_venue.py
Positions are in local Blender coordinates. The web player applies one Z-up to Y-up conversion.
"""
import bpy, json, math, sys, gzip, base64
from pathlib import Path
import numpy as np
assert bpy.app.background
D=Path(__file__).resolve().parents[1]/'sites'/'showrooms'/'weddings'/'public'
s=bpy.context.scene
s.frame_set(216)
objects=[];meshes=[];cache={};buf=bytearray()
times=list(range(48,217,3))
counts=[0,0]
def emit(a):
    buf.extend(bytes(-len(buf)%4))
    k=len(buf);buf.extend(a.tobytes())
    return [k,a.size]
def vec(v):return [round(float(a),6) for a in v]
def pose(o):
    p,q,k=o.matrix_world.decompose()
    return vec(p)+vec((q.x,q.y,q.z,q.w))+vec(k)
def pack(o,kind):
    if o.data.name in cache:return cache[o.data.name]
    m=len(meshes);cache[o.data.name]=m
    for mod in o.modifiers:
        if mod.type=='SUBSURF':mod.show_viewport=False
    if kind in ('pillar','stone','arch','ground','bands') and len(o.data.polygons)>1200:
        scale={'pillar':.208,'stone':.34,'arch':.54,'ground':.265,'bands':.585}[kind]
        d=o.modifiers.new('Browser detail','DECIMATE');d.ratio=scale;d.use_collapse_triangulate=True
    dg=bpy.context.evaluated_depsgraph_get();eo=o.evaluated_get(dg)
    me=eo.to_mesh();me.calc_loop_triangles()
    counts[0]+=len(o.data.polygons)*2
    counts[1]+=len(me.loop_triangles)
    raw=np.empty((len(me.vertices),3),np.float32);me.vertices.foreach_get('co',raw.ravel())
    lo=raw.min(axis=0);size=np.maximum(raw.max(axis=0)-lo,1e-7)
    geo={'min':vec(lo),'size':vec(size),'sets':[]}
    # Deduplicate identical corners without flattening split normals along the trim.
    vmap=np.empty(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',vmap)
    nr=np.empty((len(me.loops),3),np.float32);me.corner_normals.foreach_get('vector',nr.ravel())
    nr=np.rint(nr*127).astype(np.int8)
    ids=np.column_stack((vmap,nr));u,ri=np.unique(ids,axis=0,return_inverse=True)
    ri=ri.ravel()
    assert len(u)<65536,(o.name,len(u))
    geo['p']=emit(np.rint((raw[u[:,0]]-lo)/size*65535).astype('<u2'))
    geo['n']=emit(u[:,1:].astype('i1'))
    tri=np.empty((len(me.loop_triangles),3),np.int32);me.loop_triangles.foreach_get('loops',tri.ravel())
    mats=np.empty(len(tri),np.int32);me.loop_triangles.foreach_get('material_index',mats)
    for i,mat in enumerate(me.materials):
        ii=ri[tri[mats==i]]
        if len(ii):geo['sets'].append([int(mat.name[:2]),emit(ii.astype('<u2'))])
    if kind=='veil':
        # Retain the original cloth motion as six relative morph targets.
        keys=o.data.shape_keys.key_blocks
        assert raw.shape[0]==len(keys[0].data)
        def verts(idx):
            pix=np.empty_like(raw);keys[1+idx].data.foreach_get('co',pix.ravel())
            return pix[u[:,0]]
        geo['wind']=[]
        for k in [0,2,4,6,8,10]:
            delta=verts(k)-raw[u[:,0]]
            amp=float(abs(delta).max()) or 1.
            geo['wind'].append([round(amp,6),emit(np.rint(delta*32767/amp).astype('<i2'))])
    if kind=='pillar':
        print('PILLAR',len(me.loop_triangles))
    eo.to_mesh_clear();meshes.append(geo)
    return m
tracks=[]
for coll in s.collection.children:
    num=int(coll.name[:2])
    for o in coll.objects:
        if o.type!='MESH' or num not in [2,3,4,5,7,10]:continue
        n=o.name
        kind={2:'letter',3:'stone',4:'arch',5:'veil',7:'ground',10:'burst'}[num]
        if 'suspended' in n:continue
        if 'fluted shaft' in n:kind='pillar'
        if 'fragments' in n:continue
        if 'Wax' in n:kind='seal'
        obj={'name':n,'kind':kind,'mesh':pack(o,kind),'base':pose(o)}
        if kind in ('letter','seal'):
            obj['anim']=[];tracks.append((o,obj))
        objects.append(obj)
for f in times:
    s.frame_set(f)
    for o,j in tracks:j['anim']+=pose(o)
for o,j in tracks:
    j['anim']=emit(np.array(j['anim'],dtype='<f4'))
meta={'items':objects,'meshes':meshes,'start':times[0],'stride':3,'samples':len(times)}
payload=base64.b64encode(gzip.compress(buf,compresslevel=7,mtime=0)).decode()
(D/'assets'/'chapel.js').write_text('window.chapelAsset='+json.dumps(meta,separators=(',',':'))+';\nwindow.chapelAsset.data="'+payload+'";\n',encoding='utf8')
print('EXPORT',len(objects),'objects',len(meshes),'meshes',counts,len(buf),len(payload))
