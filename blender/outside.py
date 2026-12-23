"""Schoolyard at sunset, main street at dusk, riverfront at night. Chalk line runs along three.js -x at z = LZ."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
random.seed(11); S=reset()
part=sys.argv[1]; mode=sys.argv[2] if len(sys.argv)>2 else 'preview'
GZ=-.75; LZ=3.4; CY=-LZ               # ground height, line axis (three z) and its blender y
groups={}
def G(g,*o):
    for x in o: groups.setdefault(g,[]).extend(x if isinstance(x,list) else [x])
J=lambda s:(random.random()-.5)*s

# ───────── materials
def asphalt(name,base,scale=1.,cracks=True,lines=None):
    n=N(name); p=n.pos(); big=n.noise(.35*scale,7,.62); fine=n.noise(60,3,.7); mid=n.noise(4,6,.65)
    c=n.mix([x*.6 for x in base],[x*1.45 for x in base],n.ramp(big,[(.3,0.),(.7,1.)])); c=n.mix(c,n.ramp(fine,[(.3,.6),(.7,1.25)]),.7,'MULTIPLY'); c=n.mix(c,n.ramp(mid,[(.3,.8),(.7,1.1)]),.6,'MULTIPLY')
    if cracks:
        v=n.node('ShaderNodeTexVoronoi',{'feature':'DISTANCE_TO_EDGE'},Vector=n.mix(p,n.noise(1.5,5),.35,'ADD') ,Scale=.33); c=n.mix(c,(.008,.008,.008),n.math('MULTIPLY',n.ramp(v.outputs[0],[(.0,.8),(.009,0.)]),n.ramp(n.noise(.55,4),[(.47,0.),(.56,1.)])))
    n.col(c); n.bump(fine,.35,.006); return n.rough(.8).m
def brick(name,a,b,mortar,scale=1.):
    n=N(name); g=n.pos(); s=n.sep(g); cb=n.node('ShaderNodeCombineXYZ'); n.t.links.new(n.math('ADD',s[0],s[1]),cb.inputs[0]); n.t.links.new(s[2],cb.inputs[1])
    t=n.node('ShaderNodeTexBrick',Vector=cb.outputs[0],Scale=1.,Mortar_Size=.006,Mortar_Smooth=.2,Brick_Width=.23,Row_Height=.076); t.inputs['Color1'].default_value=(*a,1); t.inputs['Color2'].default_value=(*b,1); t.inputs['Mortar'].default_value=(*mortar,1)
    c=n.mix(t.outputs[0],n.ramp(n.noise(.9,8,.68),[(.3,.6),(.7,1.2)]),.75,'MULTIPLY'); c=n.mix(c,n.ramp(n.noise(1,7,.6,n.pos((6,6,.35))),[(.45,1.),(.8,.6)]),.6,'MULTIPLY')
    n.col(c); n.bump(t.outputs[1],-.5,.008); return n.rough(.85).m
def stucco(name,c):
    n=N(name); k=n.mix([x*.65 for x in c],[x*1.15 for x in c],n.ramp(n.noise(.8,8,.65),[(.3,0.),(.7,1.)])); k=n.mix(k,n.ramp(n.noise(1,7,.6,n.pos((5,5,.4))),[(.45,1.),(.8,.62)]),.7,'MULTIPLY'); n.col(k); n.bump(n.noise(30,4),.2,.005); return n.rough(.9).m
def pavers(name,c,w=.9,h=.6):
    n=N(name); t=n.node('ShaderNodeTexBrick',Vector=n.pos(),Scale=1.,Mortar_Size=.009,Brick_Width=w,Row_Height=h); t.inputs['Color1'].default_value=(*[x*.75 for x in c],1); t.inputs['Color2'].default_value=(*[x*1.15 for x in c],1); t.inputs['Mortar'].default_value=(.02,.018,.016,1)
    k=n.mix(t.outputs[0],n.ramp(n.noise(1.1,8,.7),[(.3,.6),(.7,1.2)]),.8,'MULTIPLY'); k=n.mix(k,n.ramp(n.noise(40,3),[(.3,.8),(.7,1.1)]),.6,'MULTIPLY'); n.col(k); n.bump(t.outputs[1],-.5,.01); return n.rough(.75).m
WHITE=flat('w',(.62,.60,.55),.6); TRIM=flat('trim',(.40,.37,.31),.7); IRON=flat('iron',(.018,.02,.02),.45); CONC=stucco('conc',(.34,.32,.29)); GLASS=flat('gl',(.018,.022,.03),.1,.3,.8)
RUB=flat('rub',(.012,.012,.012),.8); ORANGE=flat('or',(.75,.2,.03),.5); YEL=flat('yel',(.75,.36,.02),.4); BARK=flat('bark',(.09,.06,.04),.9,.35,12); DKGRN=flat('dg',(.02,.06,.04),.5); WOODD=wood('wd',(.05,.028,.015),(.16,.09,.05),'X')
LINE=flat('ln',(.55,.53,.47),.8,.3,14)

def car(x,y,ang,paint,kind='sedan',lights=False):
    """low-poly but rounded: lofted sections"""
    L,Wd,Hh={'sedan':(4.5,1.78,1.42),'suv':(4.6,1.86,1.72),'van':(5.0,1.95,2.05)}[kind]
    prof={'sedan':[(-2.25,.52,.50),(-2.18,.80,.62),(-1.5,.92,.72),(-.95,.96,.80),(-.35,1.40,.62),(.75,1.42,.62),(1.5,1.02,.78),(2.1,.98,.72),(2.25,.60,.55)],
          'suv':[(-2.3,.60,.55),(-2.2,.95,.68),(-1.35,1.08,.78),(-.85,1.14,.84),(-.35,1.70,.66),(1.7,1.72,.66),(2.15,1.15,.78),(2.28,.65,.6)],
          'van':[(-2.5,.62,.6),(-2.4,1.02,.72),(-1.75,1.18,.84),(-1.1,2.0,.72),(2.3,2.05,.74),(2.45,1.2,.84),(2.5,.6,.7)]}[kind]
    o=[]
    def section(px,top,tw,bot=.24):
        w=Wd/2; belt=min(top,.95 if kind!='van' else 1.12); return [(px,-w*.92,bot),(px,-w,.5 if belt>.5 else belt*.9),(px,-w*.97,belt),(px,-w*tw/.84*.93 if top>belt+.05 else -w*.93,top-.04),(px,-w*tw*.8,top),(px,w*tw*.8,top),(px,w*tw/.84*.93 if top>belt+.05 else w*.93,top-.04),(px,w*.97,belt),(px,w,.5 if belt>.5 else belt*.9),(px,w*.92,bot)]
    v=[];f=[]
    for p in prof: v+=section(*p)
    k=10
    for i in range(len(prof)-1):
        for j in range(k): f.append((i*k+j,(i+1)*k+j,(i+1)*k+(j+1)%k,i*k+(j+1)%k))
    f.append(tuple(range(k))); f.append(tuple((len(prof)-1)*k+j for j in range(k))[::-1])
    b=mesh_obj('car',v,f,paint); bpy.context.view_layer.objects.active=b
    b.data.materials.append(GLASS)
    for p in b.data.polygons:
        c=p.center
        if c.z>1.0 and (abs(p.normal.z)<.86) and c.z<Hh: p.material_index=1
    m=b.modifiers.new('b','BEVEL'); m.width=.07; m.segments=3; m.limit_method='ANGLE'; m.angle_limit=.4
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(b.evaluated_get(dg)); b.modifiers.clear(); b.data=me; b.data.shade_smooth(); b.data.set_sharp_from_angle(angle=.75)
    o.append(b)
    for wx in (-L*.31,L*.30):
        for s in (-1,1): o+=[cyl(.33,.22,(wx,s*(Wd/2-.10),.33),RUB,(math.pi/2,0,0),20),cyl(.2,.23,(wx,s*(Wd/2-.095),.33),flat('hub',(.35,.35,.35),.3),(math.pi/2,0,0),12)]
    hl=emissive('hl',(1,.8,.5),3.) if lights else flat('hl2',(.6,.58,.5),.2); tl=emissive('tl',(1,.05,.02),2.2 if lights else .25)
    fz=.70 if kind=='sedan' else .82
    for s in (-1,1): o+=[box((.05,.34,.13),(-L/2+.05,s*Wd*.36,fz),hl,.01),box((.05,.30,.12),(L/2-.05,s*Wd*.37,fz+.05),tl,.01)]
    o+=[box((.04,.5,.11),(L/2+.0,0,.5),WHITE,.004),box((.06,Wd*.9,.1),(-L/2+.02,0,.42),RUB,.02),box((.06,Wd*.9,.1),(L/2-.02,0,.42),RUB,.02)]
    return xform(o,(x,y,GZ),ang)
def leaves(center,rad,count,size,mat,squash=.8):
    c=Vector(center); v=[];f=[]
    blobs=[(c+Vector((J(1.5),J(1.5),J(1.2)))*rad*.62,rad*(.42+random.random()*.25)) for _ in range(11)]
    for i in range(count):
        b,r=random.choice(blobs); d=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1)*squash)).normalized()*r*(random.random()**.25); p=b+d
        a=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized(); e=a.cross(Vector((random.gauss(0,1),random.gauss(0,1),.3))).normalized(); s=size*(.6+random.random()*.8); k=len(v)
        v+=[p-a*s,p+e*s*.5,p+a*s,p-e*s*.5]; f.append((k,k+1,k+2,k+3))
    return mesh_obj('lv',v,f,mat)
def tree(x,y,h,rad,n,col,size=.16):
    o=[]; lm=N('leaf'); lm.col(lm.ramp(lm.noise(1.3),[(.3,[c*.6 for c in col]),(.7,[min(1,c*1.3) for c in col])])); lm.set(lm.b,{'Subsurface Weight':.0})
    pts=[(x+J(.1)*i,y+J(.1)*i,GZ+h*.62*i/5) for i in range(6)]; o.append(tube(pts,.10+h*.008,BARK,8))
    top=pts[-1]
    for k in range(6): a=k*1.05+J(.5); o.append(tube([top if k%2 else pts[-2],(top[0]+math.cos(a)*rad*.4,top[1]+math.sin(a)*rad*.4,top[2]+rad*.35),(top[0]+math.cos(a)*rad*.8,top[1]+math.sin(a)*rad*.8,top[2]+rad*(.6+J(.4)))],.045,BARK,5))
    o.append(leaves((x,y,GZ+h*.62+rad*.55),rad,n,size,lm.m)); return o
def lamp(x,y,arm,on=True,g='props'):
    e=emissive('bulb',(1,.62,.28),26. if on else .2)
    o=[cyl(.10,.5,(x,y,GZ+.25),IRON,n=12),tube([(x,y,GZ),(x,y,GZ+4.0),(x,y+arm*.25,GZ+4.35),(x,y+arm*.8,GZ+4.42)],.045,IRON,8),cyl(.20,.16,(x,y+arm*.8,GZ+4.36),IRON,n=16,r2=.05),sphere(.105,(x,y+arm*.8,GZ+4.24),e,12)]
    if on:
        l=bpy.data.lights.new('lp','POINT'); l.energy=430; l.color=(1,.60,.27); l.shadow_soft_size=.12; q=link(bpy.data.objects.new('lp',l)); q.location=(x,y+arm*.8,GZ+4.05)
    G(g,o)
def sunlight(d,e,c,ang=1.):
    l=bpy.data.lights.new('sun','SUN'); l.energy=e; l.color=c; l.angle=math.radians(ang); o=link(bpy.data.objects.new('sun',l)); o.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler()
def world(top,hor,k):
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; t=w.node_tree; b=t.nodes['Background']; b.inputs[1].default_value=k
    g=t.nodes.new('ShaderNodeTexCoord'); s=t.nodes.new('ShaderNodeSeparateXYZ'); r=t.nodes.new('ShaderNodeValToRGB'); t.links.new(g.outputs['Generated'],s.inputs[0]); t.links.new(s.outputs[2],r.inputs[0]); t.links.new(r.outputs[0],b.inputs[0]); r.color_ramp.elements[0].color=(*hor,1); r.color_ramp.elements[1].position=.6; r.color_ramp.elements[1].color=(*top,1)
def ground(name,x0,x1,y0,y1,z,mat): return quad((x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z),mat,name)

CARC=[flat('c%d'%i,c,.3,.03) for i,c in enumerate([(.30,.02,.02),(.05,.07,.12),(.45,.44,.42),(.025,.027,.03),(.10,.16,.13),(.42,.30,.12),(.16,.17,.18)])]
def building(x0,x1,side,h,wall,shop=True,lit=.35,awn=True):
    """main-street block. side=+1 -> facade faces the street from blender +y side"""
    y=CY+side*6.6; o=[]; w=x1-x0; d=.35; F=lambda yy: y-side*yy      # F(+)=toward the street
    g=GZ+.12; sh=3.5 if shop else 0
    def bx(sx,sy,sz,x,yy,z,m,b=0.): o.append(box((sx,sy,sz),(x,F(yy),z),m,b))
    n=max(2,int(w/2.4)); pw=w/n; ww=min(1.25,pw*.52); floors=max(1,int((h-sh-.7)/3.1)); 
    wl=[((1,.58,.24),1.15),((1,.70,.38),.8),((.9,.5,.2),.5)]
    # masonry as piers + spandrels so windows are really recessed
    zs=[g+sh+.95+3.1*k for k in range(floors)]; wh=1.75
    z=g+sh
    def slab(za,zb): bx(w,d,zb-za,(x0+x1)/2,-d/2,(za+zb)/2,wall)
    for zz in zs: slab(z,zz); z=zz+wh; [bx((pw-ww)/2,d,wh,x0+i*pw+(pw-ww)/4+(pw+ww)/2*k,-d/2,zz+wh/2,wall) for i in range(n) for k in (0,1)]
    slab(z,g+h)
    bx(w,.1,h-sh,(x0+x1)/2,-1.25,g+sh+(h-sh)/2,flat('in',(.02,.018,.015)))
    for zz in zs:
        for i in range(n):
            xc=x0+(i+.5)*pw; on=random.random()<lit
            if on: c,k=random.choice(wl); pm=emissive('win',c,k)
            else: pm=GLASS
            bx(ww,.02,wh,xc,-.24,zz+wh/2,pm)
            if on and random.random()<.7: s=random.choice((-1,1)); bx(ww*.3,.02,wh,xc+s*ww*.34,-.22,zz+wh/2,flat('curt',(.5,.33,.2)))
            for a in (-1,0,1): bx(.05,.06,wh,xc+a*(ww/2-.02),-.2,zz+wh/2,TRIM)
            for a in (0,.5,1): bx(ww,.06,.05,xc,-.2,zz+.02+a*(wh-.04),TRIM)
            bx(ww+.24,.16,.09,xc,.03,zz-.045,TRIM); bx(ww+.2,.10,.22,xc,.01,zz+wh+.11,TRIM)
    bx(w+.1,.42,.16,(x0+x1)/2,.05,g+h-.08,TRIM); bx(w,.26,.10,(x0+x1)/2,.03,g+h-.42,TRIM)
    for i in range(int(w/.42)): bx(.1,.2,.18,x0+.2+i*.42,.02,g+h-.27,TRIM)
    if shop:
        pc=random.choice([(.03,.08,.06),(.12,.03,.025),(.04,.05,.09),(.10,.07,.04)]); pm=flat('shop',pc,.5)
        bx(w,.16,.62,(x0+x1)/2,.0,g+sh-.31,pm); bx(w,.10,.55,(x0+x1)/2,-.05,g+.275,pm)
        ns=max(2,int(w/3.0)); sw=w/ns; door=random.randrange(ns)
        for i in range(ns+1): bx(.22,.2,sh-.6,x0+min(max(i*sw,.11),w-.11),-.02,g+(sh-.6)/2,pm)
        for i in range(ns):
            c,k=random.choice(wl); xc=x0+(i+.5)*sw
            nm=N('shopin'); zz=nm.sep(nm.pos())[2]; nm.col((.02,.012,.008)); nm.emit(nm.ramp(nm.math('MULTIPLY',nm.math('SUBTRACT',zz,g+.4),.36),[(0.,(.16,.07,.025)),(.55,(.55,.28,.10)),(.95,(1.,.62,.29))]),random.uniform(.5,1.15))
            bx(sw-.2,.02,sh-1.1,xc,-1.05,g+.5+(sh-1.1)/2,nm.m)
            dk=flat('goods',random.choice([(.10,.05,.03),(.05,.06,.07),(.16,.09,.04),(.12,.03,.03)]),.8)
            for q in range(random.randint(2,3)):
                zq=g+.62+q*.62; bx(sw-.3,.3,.035,xc,-.8,zq,WOODD); xx=xc-sw/2+.3
                while xx<xc+sw/2-.35: gw=random.uniform(.07,.3); gh=random.uniform(.1,.46); (bx(gw,.16,gh,xx+gw/2,-.8,zq+gh/2,dk if random.random()<.6 else random.choice(CARC)) if random.random()<.75 else None); xx+=gw+random.uniform(.03,.14)
            bx(.06,.9,sh-1.1,xc-sw/2+.1,-.6,g+.5+(sh-1.1)/2,TRIM)
            gl=bpy.data.lights.new('sl','AREA'); gl.size=1.2; gl.energy=22; gl.color=(1,.66,.34); go=link(bpy.data.objects.new('sl',gl)); go.location=(xc,F(-.35),g+sh-.75); go.rotation_euler=Vector((0,-side*.8,-1)).to_track_quat('-Z','Y').to_euler()
            for a in (-.25,.25): bx(.045,.07,sh-1.1,xc+a*sw,-.22,g+.5+(sh-1.1)/2,pm)
            bx(sw,.07,.05,xc,-.2,g+2.45,pm)
            if i==door: bx(1.0,.08,.95,xc,-.18,g+.5,pm)
        aw=random.choice([(.30,.05,.03),(.05,.14,.10),(.36,.27,.14),None])
        if aw and awn:
            am=N('aw'); wv=am.node('ShaderNodeTexWave',{'bands_direction':'X'},Vector=am.pos(),Scale=.8); am.col(am.ramp(wv.outputs[1],[(.49,aw),(.51,(.55,.5,.42))])); am.rough(.9)
            zt=g+sh-.66; o.append(mesh_obj('awn',[(x0+.2,F(.02),zt),(x1-.2,F(.02),zt),(x1-.2,F(1.15),zt-.62),(x0+.2,F(1.15),zt-.62),(x1-.2,F(1.15),zt-.82),(x0+.2,F(1.15),zt-.82)],[(0,1,2,3),(3,2,4,5)],am.m))
    # return walls + roof
    for xx in (x0,x1): o.append(box((.12,7,h),(xx+(.06 if xx==x0 else -.06),F(-3.6),g+h/2),wall))
    o.append(box((w,7,.1),((x0+x1)/2,F(-3.6),g+h-.6),IRON)); return o

BR=[brick('b1',(.20,.065,.038),(.30,.10,.055),(.30,.26,.21)),brick('b2',(.27,.13,.075),(.36,.19,.11),(.32,.28,.22)),brick('b3',(.13,.05,.036),(.19,.075,.05),(.2,.17,.14)),stucco('s1',(.46,.36,.22)),stucco('s2',(.40,.26,.17)),brick('b4',(.42,.36,.28),(.50,.44,.35),(.4,.36,.3))]
def sign(x,z,side,text,size,mat,back=None):
    c=bpy.data.curves.new('t','FONT'); c.body=text; c.size=size; c.extrude=.02; c.align_x='CENTER'; c.align_y='CENTER'; o=link(bpy.data.objects.new('t',c)); y=CY+side*6.6-side*.11
    o.location=(x,y,z); o.rotation_euler=(math.pi/2,0,0 if side>0 else math.pi); bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(o); q=link(bpy.data.objects.new('t',me)); q.matrix_world=o.matrix_world.copy(); bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(mat); return q

ya=CY-5.6; yb=CY+5.6
if part=='yard':
    X0,X1=-29.,-5.3; Y0,Y1=-17.,9.
    # school wall outside the window is behind the camera: cheap occluder only
    G('occl',box((.3,40,9),(-5.0+.0,-20-4.6,3.5),BR[0]))
    yard=ground('yard',X0,X1,Y0,Y1,GZ,asphalt('asph',(.050,.048,.046)))
    # court lines
    def ln(a,b,w=.05): 
        d=(Vector(b)-Vector(a)).normalized(); q=Vector((-d.y,d.x,0))*w/2; A=Vector((*a,GZ+.003)); B=Vector((*b,GZ+.003)); G('yprops',mesh_obj('ln',[A-q,B-q,B+q,A+q],[(0,1,2,3)],LINE))
    cx,cy=-20.,4.5
    for a,b in (((-27,.8),(-13,.8)),((-27,8.2),(-13,8.2)),((-27,.8),(-27,8.2)),((-13,.8),(-13,8.2)),((-20,.8),(-20,8.2))): ln(a,b)
    for i in range(36): a,b=i/36*2*math.pi,(i+1)/36*2*math.pi; ln((cx+1.8*math.cos(a),cy+1.8*math.sin(a)),(cx+1.8*math.cos(b),cy+1.8*math.sin(b)))
    # hoop
    hx,hy=-26.6,4.5; G('yprops',cyl(.07,3.4,(hx-.7,hy,GZ+1.7),IRON),tube([(hx-.7,hy,GZ+3.2),(hx-.1,hy,GZ+3.35)],.05,IRON),box((.05,1.8,1.1),(hx,hy,GZ+3.45),WHITE,.01),box((.055,.6,.04),(hx+.002,hy,GZ+3.55),ORANGE),box((.055,.6,.04),(hx+.002,hy,GZ+3.15),ORANGE),torus(.225,.012,(hx+.3,hy,GZ+3.05),ORANGE,n=24,k=6))
    # perimeter wall, gate on the line axis, railings
    wallm=BR[1]
    for a,b in ((Y0,CY-2.2),(CY+2.2,Y1)):
        G('yprops',box((.28,b-a,.9),(X0,(a+b)/2,GZ+.45),wallm),box((.38,b-a,.08),(X0,(a+b)/2,GZ+.94),CONC,.01))
        y=a+.1
        while y<b: G('yprops',box((.022,.022,1.0),(X0,y,GZ+1.45),IRON)); y+=.16
        for z in (1.12,1.88): G('yprops',box((.03,b-a,.035),(X0,(a+b)/2,GZ+z),IRON))
    for s in (-1,1): G('yprops',box((.55,.55,2.3),(X0,CY+s*2.35,GZ+1.15),wallm,.0),box((.7,.7,.12),(X0,CY+s*2.35,GZ+2.36),CONC,.02),sphere(.17,(X0,CY+s*2.35,GZ+2.57),CONC,16))
    # flagpole, benches, bus sign, bike rack
    G('yprops',cyl(.045,7.5,(-24,-9.5,GZ+3.75),WHITE),sphere(.08,(-24,-9.5,GZ+7.55),BRASS if False else YEL,12))
    for x,y in ((-10.5,6.6),(-16,8.2)): 
        for k in range(4): G('yprops',box((1.7,.09,.035),(x,y+k*.11,GZ+.45),WOODD,.006))
        for k in range(3): G('yprops',box((1.7,.03,.09),(x,y+.42,GZ+.58+k*.12),WOODD,.006))
        for s in (-.7,.7): G('yprops',box((.05,.42,.45),(x+s,y+.17,GZ+.22),IRON),box((.05,.05,.5),(x+s,y+.44,GZ+.66),IRON))
    # bus stop pole by the poem (slide 11)
    G('yprops',cyl(.035,2.6,(-15.6,-6.35,GZ+1.3),IRON),box((.03,.46,.46),(-15.58,-6.35,GZ+2.4),YEL,.02,(0,0,math.radians(-25))),box((.034,.36,.05),(-15.57,-6.35,GZ+2.42),IRON,0,(0,0,math.radians(-25))))
    for t in ((-9.5,7.9,5.2,2.1,2600,(.30,.17,.02)),(-26,-13.4,6,2.5,2800,(.34,.15,.02)),(-24.5,8.3,5.4,2.1,2400,(.20,.17,.03)),(-14,-15.2,6.5,2.6,2600,(.13,.15,.03)),(-27.2,6.9,5.0,1.7,2200,(.33,.12,.02)),(-19,-14.6,5.6,2.2,2400,(.30,.20,.03))): G('foliage',tree(*t))
    fallen=[]; 
    for i in range(260): x,y=random.uniform(X0,X1-2),random.choice((random.gauss(7.5,1.6),random.gauss(-13,2.2))); a=random.random()*6; fallen+=[mesh_obj('fl',[(x,y,GZ+.012),(x+.07*math.cos(a),y+.07*math.sin(a),GZ+.02),(x+.12*math.cos(a+.6),y+.12*math.sin(a+.6),GZ+.012),(x+.07*math.cos(a+1.2),y+.07*math.sin(a+1.2),GZ+.03)],[(0,1,2,3)],YEL if i%3 else ORANGE)]
    G('foliage',fallen)
    # stand-ins that shape light from the street side
    for s in (-1,1): G('occl',box((14,7,8),(-41,CY+s*10.4,GZ+4),BR[0]))
    sunlight((5,4,-.95),12,(1,.60,.30),.8); world((.30,.32,.45),(1.,.60,.36),.85)
    JB=[('yard',yard,4096,4096*26//24//8*8,False)]
    ATL=[('yprops',2048)]; VC=['foliage']
elif part=='street':
    X0,X1=-126.,-29.; 
    road=asphalt('road',(.055,.052,.052),1.,True); 
    gA=ground('groundA',-78,X1,CY-3.4,CY+3.4,GZ,road); gB=ground('groundB',X0,-78,CY-3.4,CY+3.4,GZ,road)
    side_m=pavers('side',(.30,.27,.23),.9,.9)
    sw=[]
    for s in (-1,1):
        a,b=sorted((CY+s*3.4,CY+s*6.7)); q=ground('sw',X0,X1,a,b,GZ+.12,side_m); q.data.uv_layers.remove(q.data.uv_layers[0]); G('walks',q); G('walks',box((X1-X0,.16,.13),((X0+X1)/2,CY+s*3.42,GZ+.06),CONC))
    # dashed centre line pieces off-axis so the chalk line stays clear
    x=X1-2
    # buildings, unique seeds; the two "text walls" (slides 12, 13) are plain brick side bays
    for s in (-1,1):
        x=X1-1.; k=0; plan=[]
        while x>X0+4:
            w=random.choice((7.5,9,10.5,12)); w=min(w,x-X0-1); plan.append((x-w,x)); x-=w
        for i,(a,b) in enumerate(plan):
            hit=(s<0 and a<-53 and b>-62) or (s>0 and a<-88 and b>-97)
            g=f"fac{'S' if s<0 else 'N'}{'A' if (a+b)/2>-78 else 'B'}"
            m=BR[(i*2+(s>0))%len(BR)]; h=random.choice((7.6,8.2,10.6,11.4)); G(g,building(a,b,s,h,m,True,.38,not hit))
    # text walls: stand proud of the row (three z faces the street)
    tA=ground('x',0,1,0,1,0,CONC); bpy.data.objects.remove(tA)
    WA=brick('wa',(.080,.034,.025),(.115,.048,.034),(.095,.080,.066)); WB=brick('wb',(.062,.038,.031),(.092,.052,.041),(.085,.074,.062))
    ya=CY-5.6; wallA=quad((-61,ya,GZ+.12),(-54,ya,GZ+.12),(-54,ya,GZ+4.3),(-61,ya,GZ+4.3),WA,'wallA')      # faces +y
    # quad normal must face street: for S side facade faces +y
    wallA.data.flip_normals()
    G('facSA',box((7.2,1.2,.16),(-57.5,ya-.5,GZ+4.36),CONC,.02),box((.1,1.2,4.2),(-53.95,ya-.61,GZ+2.2),WA),box((.1,1.2,4.2),(-61.05,ya-.61,GZ+2.2),WA))
    yb=CY+5.6; wallB=quad((-96,yb,GZ+.12),(-89,yb,GZ+.12),(-89,yb,GZ+4.3),(-96,yb,GZ+4.3),WB,'wallB')
    G('facNB',box((7.2,1.2,.16),(-92.5,yb+.5,GZ+4.36),CONC,.02),box((.1,1.2,4.2),(-88.95,yb+.61,GZ+2.2),WB),box((.1,1.2,4.2),(-96.05,yb+.61,GZ+2.2),WB))
    # a lit, curtained window next to slide 13's text
    wx=-90.25; e=N('curtain'); wv=e.node('ShaderNodeTexWave',{'bands_direction':'X'},Vector=e.pos(),Scale=3.2,Distortion=2.); e.col((0,0,0)); e.emit(e.ramp(wv.outputs[1],[(0,(.42,.17,.05)),(1,(1.,.55,.22))]),1.9)
    G('bprops',box((1.1,.03,1.5),(wx,yb-.01,GZ+2.05),e.m)); 
    for a in (-.56,0,.56): G('bprops',box((.06,.09,1.6),(wx+a,yb-.04,GZ+2.05),WHITE,.005))
    for a in (-.76,0,.76): G('bprops',box((1.2,.09,.06),(wx,yb-.04,GZ+2.05+a),WHITE,.005))
    G('bprops',box((1.4,.26,.09),(wx,yb-.1,GZ+1.22),CONC,.01))
    l=bpy.data.lights.new('wl','AREA'); l.size=1; l.energy=26; l.color=(1,.6,.28); o=link(bpy.data.objects.new('wl',l)); o.location=(wx,yb-.12,GZ+2.05); o.rotation_euler=Vector((0,-1,-.3)).to_track_quat('-Z','Y').to_euler()
    # signs
    sg=emissive('sg',(1,.78,.45),2.4); G('facNA',sign(-37,GZ+3.35,1,'LIBRARY',.55,sg)); G('facSA',sign(-41,GZ+3.35,-1,'BAKERY',.5,sg)); G('facNB',sign(-104,GZ+3.35,1,'BOOKS',.5,sg)); G('facSB',sign(-86,GZ+3.35,-1,'DINER',.5,sg))
    # cars and the bus
    for s in (-1,1):
        x=-34.
        while x>-122:
            skip=(s<0 and -64<x<-51.) or (s>0 and -99<x<-86.)
            if not skip and random.random()<.86: G('cars',car(x,CY+s*2.52+J(.1),(0 if s>0 else math.pi)+J(.03),random.choice(CARC),random.choice(('sedan','suv','sedan','van','suv')),random.random()<.18))
            x-=5.6+random.random()*.9
    def bus(x,y):
        o=[box((8.5,2.3,1.9),(x+.4,y,GZ+1.75),YEL,.18,seg=3),box((1.5,2.0,.95),(x-4.4,y,GZ+1.2),YEL,.16,seg=3),box((8.2,2.33,.10),(x+.4,y,GZ+1.45),RUB),box((8.2,2.33,.06),(x+.4,y,GZ+1.05),RUB)]
        for i in range(8): o.append(box((.78,2.34,.62),(x-2.9+i*.98,y,GZ+2.15),emissive('bw',(1,.7,.35),.9),.03))
        o.append(box((.05,1.9,.8),(x-3.86,y,GZ+2.2),GLASS,.02))
        for wx in (-4.2,3.1):
            for s in (-1,1): o.append(cyl(.48,.3,(x+wx,y+s*1.0,GZ+.48),RUB,(math.pi/2,0,0),24))
        for s in (-.7,.7): o.append(box((.06,.24,.2),(x-5.15,y+s,GZ+1.15),emissive('bh',(1,.85,.55),4.),.02)); 
        return o
    # street lamps
    for i in range(6): lamp(-43-14*i,CY+3.9,-1,True,'lamps'); lamp(-36.5-14*i,CY-3.9,1,True,'lamps')
    for x,y,s in ((-57.5,ya,1),(-92.6,yb,-1)):
        for dx in (-1.9,1.9):
            l=bpy.data.lights.new('wall','AREA'); l.size=.9; l.energy=78; l.color=(1,.66,.34); o=link(bpy.data.objects.new('wall',l)); o.location=(x+dx,y+s*1.75,GZ+4.55); o.rotation_euler=Vector((0,-s*.95,-1.)).to_track_quat('-Z','Y').to_euler()
            G('lamps',tube([(x+dx,y,GZ+4.0),(x+dx,y+s*.5,GZ+4.55),(x+dx,y+s*1.1,GZ+4.5)],.025,IRON,8),cyl(.17,.16,(x+dx,y+s*1.13,GZ+4.42),IRON,n=16,r2=.05))
    for x,s in ((-47,1),(-70,-1),(-84,1),(-113,-1),(-100,-1)): G('foliage',tree(x,CY+s*4.6,4.6,1.35,1500,(.22,.13,.03),.13))
    for x,s in ((-44,-1),(-66,1),(-81,-1),(-108,1)): G('cars',box((1.5,.42,.05),(x,CY+s*5.6,GZ+.57),WOODD,.01),box((1.5,.05,.35),(x,CY+s*5.82,GZ+.85),WOODD,.01),box((.06,.4,.45),(x-.6,CY+s*5.6,GZ+.33),IRON),box((.06,.4,.45),(x+.6,CY+s*5.6,GZ+.33),IRON))
    sunlight((5,2.2,-1.),.55,(1,.42,.30),6); world((.10,.085,.17),(.62,.25,.20),.55)
    JB=[('groundA',gA,4096,568,False),('groundB',gB,4096,568,False),('wallA',wallA,2048,1224,False),('wallB',wallB,2048,1224,False)]
    ATL=[('facNA',3072),('facNB',3072),('facSA',3072),('facSB',3072),('walks',2048),('bprops',512)]; VC=['cars','foliage','lamps']
else:  # river
    X0,X1=-141.,-126.
    dock=ground('dock',X0,X1,CY-16,CY+16,GZ,pavers('dk',(.20,.17,.14),1.9,1.25))
    G('rprops',box((.5,32,.9),(X0-.0,CY,GZ-.46),CONC),box((.55,32,.14),(X0+.05,CY,GZ+.0),CONC,.02))
    for y in (-13,-8,-3.6,4.4,9,14): G('rprops',cyl(.13,.34,(X0+.8,CY+y,GZ+.24),IRON,n=20),cyl(.20,.10,(X0+.8,CY+y,GZ+.44),IRON,n=20,r2=.15),cyl(.2,.05,(X0+.8,CY+y,GZ+.09),IRON,n=20))
    # rowboat
    def boat():
        v=[];f=[]; K=14;R=9
        for i in range(K+1):
            t=i/K; w=.62*math.sin(math.pi*min(1,.12+t*.88))**.6*(1 if t<.75 else 1-(t-.75)*2.6); w=max(w,.02); sheer=.42+.22*(2*t-1)**2
            for j in range(R): a=math.pi*j/(R-1); v.append(((t-.5)*3.6,-math.cos(a)*w,sheer-math.sin(a)**.7*(sheer+.05)))
        for i in range(K):
            for j in range(R-1): f.append((i*R+j,(i+1)*R+j,(i+1)*R+j+1,i*R+j+1))
        o=[mesh_obj('bt',v,f,flat('bt',(.30,.13,.05),.5),True)]
        for x in (-.8,.2,1.0): o.append(box((.24,.98 if x<.9 else .7,.04),(x,0,.3),WOODD,.008))
        for s in (-1,1): o.append(tube([((i/K-.5)*3.6,s*abs(v[i*R][1]),v[i*R][2]) for i in range(K+1)],.025,WHITE,6))
        o.append(tube([(-1.0,-.5,.42),(1.1,-.25,.46)],.02,WOODD,6)); return o
    G('boat',xform(boat(),(0,0,0),0))
    for x,y,a in ((-130,-7.6,1),(-130,9.4,-1)): lamp(x,CY+y,a,True,'lamps')
    for x,y in ((-131.5,-11.5),(-131.5,13)): G('foliage',tree(x,CY+y,5,1.9,2000,(.10,.10,.025),.15))
    G('rprops',box((.45,1.8,.06),(-129.2,CY-10.4,GZ+.46),WOODD,.01),box((.06,1.8,.4),(-128.95,CY-10.4,GZ+.75),WOODD,.01),box((.4,.07,.46),(-129.2,CY-11.1,GZ+.23),IRON),box((.4,.07,.46),(-129.2,CY-9.7,GZ+.23),IRON))
    world((.045,.05,.07),(.24,.12,.09),.55); sunlight((4,1,-1.4),.10,(.6,.55,.8),8)
    JB=[('dock',dock,1920,4096,False)]; ATL=[('rprops',1024),('boat',1024)]; VC=['foliage','lamps']

if mode=='save': save(sys.argv[3],*{'yard':((-3.6,-3.2,1.75),(-20,-2.6,.6)),'street':((-34,CY,GZ+1.6),(-80,CY,GZ+2.2)),'river':((-129,CY-.6,GZ+1.7),(-145,CY,GZ+.8))}[part]); sys.exit()
if mode=='preview':
    P={'yard':[((-3.6,-3.2,1.75),(-20,-2.6,.6),24),((-14,CY-1,3.4),(-16.5,CY-3.2,GZ),26)],'street':[((-34,CY,GZ+1.6),(-80,CY,GZ+2.2),24),((-57.5,CY+1.8,GZ+1.7),(-57.5,ya,GZ+2.1),24),((-91.8,CY-1.6,GZ+1.7),(-91.8,yb,GZ+2.1),24)],'river':[((-129,CY-.6,GZ+1.7),(-145,CY,GZ+.8),24)]}[part]
    for i,(a,b,l) in enumerate(P):
        if len(sys.argv)>3 and str(i) not in sys.argv[3]: continue
        preview(f'{OUT}/pv_{part}{i}.png',a,b,l,768,432,20)
    sys.exit()
want=sys.argv[3].split(',') if len(sys.argv)>3 else None
JO={k:join(v,k) for k,v in groups.items()}
for n,o,a,b,wh in JB:
    if want and n not in want: continue
    export(o,n,tex=n); bake(o,a,b,n,white=wh)
for n,sz in ATL:
    if want and n not in want: continue
    uv_smart(JO[n],.0014 if sz>2000 else .003); export(JO[n],n,tex=n); bake(JO[n],sz,sz,n,lf=.30)
for n in VC:
    if want and n not in want: continue
    bake_vcol(JO[n],n); export(JO[n],part+'_'+n,vcol=True)
