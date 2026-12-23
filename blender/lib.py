"""Shared helpers: geometry, procedural materials, Cycles baking, export for the web deck."""
import bpy, bmesh, math, os, json, time, random
import numpy as np
from mathutils import Vector, Matrix, Euler

OUT = os.environ.get('CHALK_OUT', '/tmp/chalk_out')
Q = float(os.environ.get('CHALK_SCALE', '1'))        # texture scale (use .25 for previews)
SPP = int(os.environ.get('CHALK_SPP', '192'))
os.makedirs(OUT, exist_ok=True)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'
    s.cycles.max_bounces = 5; s.cycles.diffuse_bounces = 4; s.cycles.glossy_bounces = 1
    s.cycles.sample_clamp_indirect = 6
    s.view_settings.view_transform = 'Standard'
    return s

# ───────────── geometry
def link(o): bpy.context.scene.collection.objects.link(o); return o
def mesh_obj(name, verts, faces, mat=None, smooth=False):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(v) for v in verts], [], faces); m.update()
    o = link(bpy.data.objects.new(name, m))
    if mat: m.materials.append(mat)
    if smooth: m.shade_smooth()
    return o
def bm_obj(name, bm, mat=None, smooth=False, loc=(0,0,0), rot=(0,0,0)):
    m = bpy.data.meshes.new(name); bm.to_mesh(m); bm.free()
    o = link(bpy.data.objects.new(name, m)); o.location = loc; o.rotation_euler = rot
    if mat: m.materials.append(mat)
    if smooth: m.shade_smooth()
    return o
def box(size, loc, mat, bevel=0.0, rot=(0,0,0), seg=1, name='box'):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, affect='EDGES', profile=.6)
    return bm_obj(name, bm, mat, False, loc, rot)
def cyl(r, h, loc, mat, rot=(0,0,0), n=16, r2=None, smooth=True, name='cyl', caps=True):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=caps, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h)
    o = bm_obj(name, bm, mat, False, loc, rot)
    if smooth:
        for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    return o
def sphere(r, loc, mat, n=24, scale=(1,1,1), rot=(0,0,0), name='sph'):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=max(6, n//2), radius=r)
    bmesh.ops.scale(bm, vec=scale, verts=bm.verts)
    return bm_obj(name, bm, mat, True, loc, rot)
def torus(R, r, loc, mat, rot=(0,0,0), n=32, k=8, arc=2*math.pi, name='tor'):
    v=[];f=[]; full = abs(arc-2*math.pi)<1e-6; N = n if full else n+1
    for i in range(N):
        a=arc*i/n
        for j in range(k):
            b=2*math.pi*j/k; v.append(((R+r*math.cos(b))*math.cos(a),(R+r*math.cos(b))*math.sin(a),r*math.sin(b)))
    for i in range(n):
        for j in range(k):
            a,b=i*k+j,i*k+(j+1)%k; c,d=((i+1)%N)*k+(j+1)%k,((i+1)%N)*k+j; f.append((a,d,c,b))
    o=mesh_obj(name,v,f,mat,True); o.location=loc; o.rotation_euler=rot; return o
def tube(pts, r, mat, k=8, name='tube'):
    pts=[Vector(p) for p in pts]; v=[];f=[]; up=Vector((0,0,1))
    for i,p in enumerate(pts):
        t=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        a=t.cross(up if abs(t.z)<.95 else Vector((1,0,0))).normalized(); b=t.cross(a)
        for j in range(k):
            q=2*math.pi*j/k; v.append(p+a*math.cos(q)*r+b*math.sin(q)*r)
    for i in range(len(pts)-1):
        for j in range(k): f.append((i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j))
    f.append(tuple(range(k))[::-1]); f.append(tuple((len(pts)-1)*k+j for j in range(k)))
    return mesh_obj(name,v,f,mat,True)
def quad(a,b,c,d,mat,name='quad',uv=True):
    """a b c d counter-clockwise; uv 0,0 → 1,1"""
    o=mesh_obj(name,[a,b,c,d],[(0,1,2,3)],mat); l=o.data.uv_layers.new(name='bake')
    for i,u in enumerate([(0,0),(1,0),(1,1),(0,1)]): l.data[i].uv=u
    return o
def xform(objs, loc=(0,0,0), rotz=0, scale=1):
    M=Matrix.Translation(loc)@Matrix.Rotation(rotz,4,'Z')@Matrix.Scale(scale,4)
    bpy.context.view_layer.update()
    for o in objs: o.matrix_world=M@o.matrix_world
    return objs
def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    if len(objs)>1: bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active; o.name=name
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    return o

# ───────────── materials
class N:
    """tiny node-tree builder"""
    def __init__(s, name):
        s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.t.nodes.clear()
        s.out=s.t.nodes.new('ShaderNodeOutputMaterial'); s.b=s.t.nodes.new('ShaderNodeBsdfPrincipled')
        s.t.links.new(s.b.outputs[0], s.out.inputs[0]); s.set(s.b,{'Roughness':.7,'Specular IOR Level':.25})
    def set(s,n,d):
        for k,v in d.items():
            i=n.inputs[k]
            if hasattr(v,'is_output') and v.is_output: s.t.links.new(v,i)
            else: i.default_value = v
        return n
    def node(s,typ,props=None,**inp):
        n=s.t.nodes.new(typ)
        for k,v in (props or {}).items(): setattr(n,k,v)
        s.set(n,{k.replace('_',' '):v for k,v in inp.items()}); return n
    def pos(s,scale=(1,1,1),rot=(0,0,0)):
        g=s.t.nodes.new('ShaderNodeNewGeometry'); m=s.t.nodes.new('ShaderNodeMapping'); s.t.links.new(g.outputs['Position'],m.inputs['Vector'])
        m.inputs['Scale'].default_value=scale; m.inputs['Rotation'].default_value=rot; return m.outputs[0]
    def obj(s,scale=(1,1,1)):
        g=s.t.nodes.new('ShaderNodeTexCoord'); m=s.t.nodes.new('ShaderNodeMapping'); s.t.links.new(g.outputs['Object'],m.inputs['Vector']); m.inputs['Scale'].default_value=scale; return m.outputs[0]
    def noise(s,scale,detail=6,rough=.55,vec=None,dist=0):
        return s.node('ShaderNodeTexNoise',Vector=vec or s.pos(),Scale=scale,Detail=detail,Roughness=rough,Distortion=dist).outputs[0]
    def ramp(s,fac,stops,interp='LINEAR'):
        r=s.t.nodes.new('ShaderNodeValToRGB'); s.t.links.new(fac,r.inputs[0]); e=r.color_ramp.elements; r.color_ramp.interpolation=interp
        while len(e)<len(stops): e.new(.5)
        for el,(p,c) in zip(e,stops): el.position=p; el.color=(*c,1) if hasattr(c,'__len__') else (c,c,c,1)
        return r.outputs[0]
    def mix(s,a,b,f,mode='MIX'):
        n=s.t.nodes.new('ShaderNodeMix'); n.data_type='RGBA'; n.blend_type=mode
        for sock,v in ((n.inputs[0],f),(n.inputs[6],a),(n.inputs[7],b)):
            if hasattr(v,'is_output'): s.t.links.new(v,sock)
            else: sock.default_value = v if not hasattr(v,'__len__') else (*v[:3],1)
        return n.outputs[2]
    def math(s,op,a,b=0.):
        n=s.t.nodes.new('ShaderNodeMath'); n.operation=op
        for i,v in enumerate((a,b)):
            if hasattr(v,'is_output'): s.t.links.new(v,n.inputs[i])
            else: n.inputs[i].default_value=v
        return n.outputs[0]
    def sep(s,vec): return s.node('ShaderNodeSeparateXYZ',Vector=vec).outputs
    def col(s,c): s.set(s.b,{'Base Color': c if hasattr(c,'is_output') else (*c,1)}); return s
    def bump(s,h,strength=.3,dist=.01):
        n=s.node('ShaderNodeBump',Height=h,Strength=strength,Distance=dist); s.t.links.new(n.outputs[0],s.b.inputs['Normal']); return s
    def emit(s,c,k): s.set(s.b,{'Emission Color': c if hasattr(c,'is_output') else (*c,1),'Emission Strength':k}); return s
    def rough(s,r): s.set(s.b,{'Roughness':r}); return s

def flat(name,c,rough=.7,var=.12,scale=9):
    n=N(name); k=n.noise(scale); n.col(n.mix([x*(1-var) for x in c],[min(1,x*(1+var)) for x in c],k)); return n.rough(rough).m
def wood(name,dark,light,axis='X',scale=1.,gloss=.45):
    n=N(name); sc={'X':(1.2,14,14),'Y':(14,1.2,14),'Z':(14,14,1.2)}[axis]
    v=n.pos([x*scale for x in sc]); g=n.noise(2.2,8,.62,v,1.6); fine=n.noise(9,6,.7,v)
    base=n.ramp(g,[(.3,dark),(.52,[ (a+b)/2 for a,b in zip(dark,light)]),(.72,light)])
    c=n.mix(base,n.ramp(fine,[(.35,.55),(.6,1.)]),.55,'MULTIPLY')
    wear=n.noise(3.,8,.7); c=n.mix(c,n.ramp(wear,[(.3,.72),(.65,1.05)]),.7,'MULTIPLY')
    n.col(c); n.bump(fine,.25,.004); return n.rough(gloss).m
def emissive(name,c,k):
    n=N(name); n.col((0,0,0)); return n.emit(c,k).m

# ───────────── bake + export
def uv_smart(o, margin=.002, angle=66):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    me=o.data
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    me.uv_layers.new(name='bake')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=margin, area_weight=.2, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')

HDR=4.0; GAM=2.4
def encode(rgb):
    return np.clip(np.clip(rgb/HDR,0,1)**(1/GAM),0,1)

def denoise(img, w, h):
    """OIDN through the compositor."""
    s0=bpy.context.window.scene if bpy.context.window else bpy.context.scene
    s=bpy.data.scenes.new('dn'); s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100
    s.view_settings.view_transform='Raw'; s.render.compositor_device='CPU'; s.render.compositor_denoise_device='CPU'
    g=bpy.data.node_groups.new('dn','CompositorNodeTree'); s.compositing_node_group=g
    g.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor')
    i=g.nodes.new('CompositorNodeImage'); i.image=img; d=g.nodes.new('CompositorNodeDenoise'); o=g.nodes.new('NodeGroupOutput')
    g.links.new(i.outputs[0],d.inputs[0]); g.links.new(d.outputs[0],o.inputs[0])
    cam=bpy.data.objects.new('dncam',bpy.data.cameras.new('dncam')); s.collection.objects.link(cam); s.camera=cam
    p=os.path.join(OUT,'_dn.exr'); s.render.image_settings.file_format='OPEN_EXR'; s.render.image_settings.color_depth='16'; s.render.filepath=p
    bpy.ops.render.render(write_still=True, scene=s.name)
    r=bpy.data.images.load(p, check_existing=False); a=np.empty(w*h*4,np.float32); r.pixels.foreach_get(a)
    bpy.data.images.remove(r); bpy.data.scenes.remove(s); bpy.data.node_groups.remove(g)
    return a.reshape(h,w,4)

def _bake_pass(o, w, h, typ, filt, spp, margin):
    img=bpy.data.images.new('bk',w,h,alpha=False,float_buffer=True); img.colorspace_settings.name='Linear Rec.709'
    mats={m for m in o.data.materials if m}
    for m in mats:
        n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.name='BAKE'; n.image=img; n.select=True; m.node_tree.nodes.active=n
    s=bpy.context.scene; s.cycles.samples=spp; s.cycles.use_adaptive_sampling=False
    s.render.bake.margin=margin; s.render.bake.use_clear=True
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    o.data.uv_layers['bake'].active=True
    bpy.ops.object.bake(type=typ,**({'pass_filter':filt} if filt else {}))
    for m in mats: m.node_tree.nodes.remove(m.node_tree.nodes['BAKE'])
    return img
def _px(img,w,h):
    a=np.empty(w*h*4,np.float32); img.pixels.foreach_get(a); return a.reshape(h,w,4)[...,:3]
def bake(o, w, h, name, white=False, spp=None, lf=.4):
    """albedo + emission at full resolution, irradiance at lf x resolution (denoised), multiplied together"""
    from PIL import Image
    t=time.time(); w=int(w*Q)//4*4; h=int(h*Q)//4*4
    if white: lf=1.
    lw=max(64,int(w*lf)); lh=max(64,int(h*lf))
    li=_bake_pass(o,lw,lh,'DIFFUSE',{'DIRECT','INDIRECT'},spp or SPP,6); a=denoise(li,lw,lh)[...,:3]; bpy.data.images.remove(li); t1=time.time()-t
    if not white:
        up=np.stack([np.asarray(Image.fromarray(a[...,c].astype(np.float32),'F').resize((w,h),Image.BICUBIC)) for c in range(3)],-1); up=np.maximum(up,0)
        ci=_bake_pass(o,w,h,'DIFFUSE',{'COLOR'},2,8); a=up*_px(ci,w,h); bpy.data.images.remove(ci)
        if any(n.type=='BSDF_PRINCIPLED' and n.inputs['Emission Strength'].default_value>0 and max(n.inputs['Emission Color'].default_value[:3])>0 for m in o.data.materials if m for n in m.node_tree.nodes):
            ei=_bake_pass(o,w,h,'EMIT',None,4,8); a=a+_px(ei,w,h); bpy.data.images.remove(ei)
    rgb=encode(a)+(np.random.rand(h,w,1)-.5)/255
    Image.fromarray((np.clip(rgb,0,1)*255+.5).astype(np.uint8)[::-1]).save(f'{OUT}/{name}.png')
    print(f'BAKED {name} {w}x{h} mean={a.mean():.3f} max={a.max():.2f} light={t1:.0f}s total={time.time()-t:.0f}s',flush=True)

def bake_vcol(o, name, spp=None):
    t=time.time(); me=o.data
    a=me.color_attributes.new('vc','FLOAT_COLOR','CORNER'); me.color_attributes.active_color=a
    s=bpy.context.scene; s.cycles.samples=spp or SPP
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    s.render.bake.target='VERTEX_COLORS'
    bpy.ops.object.bake(type='COMBINED',pass_filter={'DIRECT','INDIRECT','DIFFUSE','EMIT'})
    s.render.bake.target='IMAGE_TEXTURES'
    print(f'VBAKED {name} {len(me.vertices)}v {time.time()-t:.0f}s',flush=True)

def export(o, name, vcol=False, tex=None, extra=None):
    """de-indexed→indexed arrays in three.js axes (x, z, -y)"""
    me=o.data; me.calc_loop_triangles(); L=len(me.loops)
    co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    mw=np.array(o.matrix_world); co=co@mw[:3,:3].T+mw[:3,3]
    vi=np.empty(L,np.int32); me.loops.foreach_get('vertex_index',vi)
    nr=np.empty(L*3,np.float32); me.corner_normals.foreach_get('vector',nr); nr=nr.reshape(-1,3)@mw[:3,:3].T
    cols=[co[vi][:,[0,2,1]]*[1,1,-1], nr[:,[0,2,1]]*[1,1,-1]]
    if 'bake' in me.uv_layers and not vcol:
        uv=np.empty(L*2,np.float32); me.uv_layers['bake'].uv.foreach_get('vector',uv); cols.append(uv.reshape(-1,2))
    else: cols.append(np.zeros((L,2)))
    if vcol:
        c=np.empty(L*4,np.float32); me.color_attributes['vc'].data.foreach_get('color',c); cols.append(encode(c.reshape(-1,4)[:,:3]))
    V=np.concatenate(cols,1).astype(np.float32)
    tri=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('loops',tri)
    key=np.round(V*[2000]*1 if False else V*np.array([2000]*3+[60]*3+[8192]*2+[200]*(V.shape[1]-8)),0).astype(np.int64)
    _,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); V=V[first]; idx=inv.reshape(-1)[tri].astype(np.uint32)
    lo=V[:,:3].min(0); hi=V[:,:3].max(0); ext=np.maximum(hi-lo,1e-6)
    P=np.round((V[:,:3]-lo)/ext*65535).astype(np.uint16); Nn=np.round(np.clip(V[:,3:6],-1,1)*127).astype(np.int8); U=np.round(np.clip(V[:,6:8],0,1)*65535).astype(np.uint16)
    blob=P.tobytes()+(b'' if P.nbytes%4==0 else b'\0\0')
    off={'p':0,'n':len(blob)}; blob+=Nn.tobytes(); blob+=b'\0'*(-len(blob)%4); off['u']=len(blob); blob+=U.tobytes()
    if vcol: off['c']=len(blob); blob+=np.round(V[:,8:11]*255).astype(np.uint8).tobytes(); blob+=b'\0'*(-len(blob)%4)
    off['i']=len(blob); blob+=idx.tobytes()
    open(f'{OUT}/{name}.bin','wb').write(blob)
    json.dump({'name':name,'nv':len(V),'ni':int(idx.size),'lo':lo.tolist(),'ext':ext.tolist(),'off':off,'tex':tex,**(extra or {})},open(f'{OUT}/{name}.json','w'))
    print('EXPORT',name,len(V),'v',idx.size//3,'t',flush=True)

def preview(path, loc, target, lens=28, w=960, h=540, spp=48):
    s=bpy.context.scene; c=bpy.data.objects.new('pcam',bpy.data.cameras.new('pcam')); link(c); c.location=loc
    c.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); c.data.lens=lens; s.camera=c
    s.render.resolution_x=w; s.render.resolution_y=h; s.cycles.samples=spp; s.cycles.use_denoising=True; s.render.image_settings.file_format='PNG'; s.render.filepath=path
    bpy.ops.render.render(write_still=True)


def save(path, loc=None, target=None, lens=24):
    """write the scene as a normal .blend with a camera, ready to open in Blender"""
    if loc:
        c=bpy.data.objects.new('Camera',bpy.data.cameras.new('Camera')); link(c); c.data.lens=lens; c.location=loc
        c.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.camera=c
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(path),compress=True,copy=True); print('SAVED',path)
