// Shared GLSL: decode of baked light, noise, sky, fog
export const COMMON = /* glsl */`
precision highp float; precision highp sampler2D;
uniform sampler2D uNoise; uniform float uT, uTod, uGold; uniform vec3 uSunDir;
vec3 dec(vec3 c){ return pow(c, vec3(2.4)) * 4.0; }
float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
vec3 mix3(vec3 a, vec3 b, vec3 c, float t){ return t < 1. ? mix(a,b,t) : mix(b,c,t-1.); }
vec3 skyBase(vec3 d){
  float h = clamp(d.y, -.05, 1.);
  float sun = max(dot(d, uSunDir), 0.);
  vec3 hor = mix3(vec3(1.35,.66,.30), vec3(.62,.25,.13), vec3(.080,.052,.026), uTod);
  vec3 mid = mix3(vec3(.80,.50,.40), vec3(.225,.115,.12), vec3(.016,.021,.016), uTod);
  vec3 top = mix3(vec3(.26,.30,.42), vec3(.068,.055,.080), vec3(.006,.010,.008), uTod);
  vec3 c = mix(hor, mid, smoothstep(0., .20, h)); c = mix(c, top, smoothstep(.14, .65, h));
  c += vec3(1.7,.72,.24) * pow(sun, 7.) * max(0., 1.-uTod) * .9 + vec3(5.,2.6,1.) * pow(sun, 220.) * max(0.,1.-uTod*1.6);
  return c;
}
vec3 sky(vec3 d){
  vec3 c = skyBase(d);
  float k = 1./(max(d.y,0.)+.09); vec2 u = d.xz*k*.035 + vec2(uT*.0006, 0.);
  float n = texture2D(uNoise, u*vec2(1.,2.1)).a*.62 + texture2D(uNoise, u*vec2(2.7,5.2)+.3).a*.28 + texture2D(uNoise, u*vec2(8.,14.)).r*.10;
  float cl = smoothstep(.47,.72,n) * smoothstep(.0,.10,d.y);
  float lit = max(dot(d,uSunDir),0.);
  vec3 cc = mix3(mix(vec3(.62,.36,.30), vec3(2.1,1.0,.45), lit*lit), vec3(.40,.17,.12), vec3(.030,.033,.024), uTod);
  c = mix(c, cc, cl*.62);
  float st = step(.9985, hash2(floor(d.zy/abs(d.x+1e-4)*340.))) * smoothstep(1.3,2.,uTod) * smoothstep(.12,.4,d.y);
  return c + st*vec3(.16)*(1.-cl);
}
vec3 fogged(vec3 c, vec3 wp, float dens){
  vec3 v = wp - cameraPosition; float d = length(v); v /= d; float f = 1.-exp(-d*dens);
  return mix(c, skyBase(normalize(vec3(v.x, max(v.y,.0)+.015, v.z)))*.8, f);
}`;

export const BAKED_VS = /* glsl */`
attribute vec3 vcol; varying vec2 vUv; varying vec3 vW, vN, vCol;
void main(){ vUv = uv; vCol = vcol; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }`;

// baked surface + optional "the writing takes over the room" layer
export const BAKED_FS = COMMON + /* glsl */`
uniform sampler2D map, uScript; uniform float uUseMap, uGain, uSheen, uFlood, uDark, uFall, uFog, uDetail, uRoom, uGoldK; uniform vec4 uFocus;
varying vec2 vUv; varying vec3 vW, vN, vCol;
void main(){
  vec3 c = uUseMap > .5 ? dec(texture2D(map, vUv).rgb) : dec(vCol);
  vec3 n = normalize(vN), V = normalize(cameraPosition - vW);
  float dt = texture2D(uNoise, (abs(n.y)>.6 ? vW.xz : abs(n.x)>.6 ? vW.zy : vW.xy)*2.3).r; c *= 1. + (dt-.5)*uDetail;
  c *= uGain;
  vec3 R = reflect(-V, n); float fr = pow(1.-max(dot(n,V),0.),4.);
  if (uRoom > .5) { // varnish picks up the window light
    vec3 p = vW + R*((-5.-vW.x)/min(R.x,-1e-3)); float hit = step(R.x,-1e-3)*smoothstep(.7,1.1,p.y)*smoothstep(3.2,2.8,p.y)*smoothstep(2.4,2.9,p.z)*smoothstep(8.6,8.1,p.z);
    c += uSheen*(.04+fr)*hit*vec3(1.5,1.,.62);
    { float l = max(c.r,max(c.g,c.b)); c *= l > .30 ? (.30+(l-.30)/(1.+(l-.30)*2.2))/l : 1.; }
    if (uFlood > 0.) {
      vec2 uv; float big;
      if (n.y < -.6 && vW.y > 3.) { vec2 q = vW.xz-vec2(0.,3.6); float r = length(q); float row = floor(r*8.)/8.; uv = vec2(-atan(q.y,q.x)/6.2832*max(1.,floor(row*1.6)), r/4.); }
      else if (abs(n.y) > .6) uv = vec2(vW.x, -vW.z)/4.;
      else if (abs(n.x) > .6) uv = vec2(vW.z*sign(-n.x), vW.y)/4.;
      else uv = vec2(vW.x*sign(n.z), vW.y)/4.;
      float band = floor(uv.y*4.); big = step(.72, hash(band+3.)); vec2 u2 = mix(uv, uv*vec2(.5,.5)+vec2(0.,.13), big);
      float row = floor(u2.y*32.); float h = hash(row + band*7.);
      u2.x += h*.7; u2.y += uFall*uFall*(.3+hash(floor(vW.x*40.)+floor(vW.z*40.)))*.25;
      float s = texture2D(uScript, u2).r; float g = texture2D(uNoise, uv*9.).r;
      float d = distance(vW, vec3(-2.2,.8,0.)); float front = uFlood*15. - d + (h-.5)*3.6 + (hash(row+band)-.5);
      float m = smoothstep(0.,.10,front) * smoothstep(uFall*1.25-.2, uFall*1.25, g*.6+.4*hash(row*3.+band)+.001);
      float lum = dot(c, vec3(.3,.6,.1));
      vec2 sc = gl_FragCoord.xy/uFocus.xy; float foc = 1.-uFocus.z*smoothstep(1.,.35, length((sc-vec2(.5,.56))/vec2(.50,.30)));
      c = mix(c, c*vec3(.05,.085,.07), uDark);
      c += s*m*mix(vec3(.35,.33,.28)*(.25+lum*4.), vec3(.40,.43,.40), uDark)*foc*(big>.5?1.15:.85);
      c *= mix(1., foc, uDark);
    }
  } else {
    c = mix(c, c*vec3(1.75,1.2,.82)+vec3(.010,.006,.003), uGold*uGoldK);
    { float l = max(c.r,max(c.g,c.b)); c *= l > .35 ? (.35+(l-.35)/(1.+(l-.35)*1.6))/l : 1.; }
    c += uSheen*fr*skyBase(normalize(vec3(R.x,abs(R.y),R.z)));
  }
  gl_FragColor = vec4(fogged(c, vW, uFog), 1.);
}`;

export const BOARD_FS = COMMON + /* glsl */`
uniform sampler2D map, uGhost, uScript; uniform float uGain, uFlood, uDark, uFall, uFog, uWipe; uniform vec4 uFocus; uniform vec3 uTipA, uTipB; uniform float uTipSh;
varying vec2 vUv; varying vec3 vW, vN, vCol;
void main(){
  vec3 E = dec(texture2D(map, vUv).rgb); vec2 p = vW.xy;
  float fine = texture2D(uNoise, p*7.).r, mid = texture2D(uNoise, p*1.3).a, tooth = texture2D(uNoise, p*31.).b, streak = texture2D(uNoise, vec2(p.x*.35+p.y*.12, p.y*2.4)).a;
  vec3 slate = vec3(.040,.047,.034) * (.72 + .55*mid) * (.80+.4*fine) * (.86+.28*tooth);
  float dust = smoothstep(.42,.75,streak)*.022 + smoothstep(.45,.8,mid)*.012; float gh = texture2D(uGhost, vUv).r; 
  float gg = texture2D(uNoise, p*17.).r; dust += gh*.30*smoothstep(.25,.7,gg); dust *= .7+.6*tooth;
  // scratches
  float sc = smoothstep(.985,1., texture2D(uNoise, vec2(p.x*.8+p.y*3.1, p.y*.05)).b); dust += sc*.015;
  vec3 alb = slate*.9 + dust*.8*vec3(.80,.80,.72); E = E/(1.+.42*E);
  // shadow of the chalk stick
  if (uTipSh > 0.) { vec2 a = uTipA.xy, b = uTipB.xy, ab = b-a; float t = clamp(dot(p-a,ab)/dot(ab,ab),0.,1.); float d = length(p-a-ab*t); float r = uTipA.z; float soft = mix(.0006,.004,t)+uTipB.z; E *= 1. - uTipSh*(1.-smoothstep(r-soft,r+soft,d))*clamp((dot(E,vec3(.33))-.25)*1.2,.25,.93); }
  vec3 c = alb*E*uGain;
  vec3 V = normalize(cameraPosition-vW); c += pow(1.-max(V.z,0.),5.)*.05*vec3(1.,.8,.6);
  if (uFlood > 0.) {
    vec2 uv = p/4.; float row = floor(uv.y*32.), h = hash(row+9.); float s = texture2D(uScript, uv+vec2(h,0.)).r; float g = texture2D(uNoise, uv*9.).r;
    float front = uFlood*15. - distance(vW, vec3(-2.2,.8,0.)) - 1.6 + (h-.5)*2.; float m = smoothstep(0.,.1,front)*smoothstep(uFall*1.25-.2,uFall*1.25,g+.001);
    vec2 q = gl_FragCoord.xy/uFocus.xy; float foc = 1.-uFocus.z*smoothstep(1.,.35,length((q-vec2(.5,.56))/vec2(.50,.30)));
    c = mix(c, c*vec3(.05,.08,.07), uDark); c += s*m*mix(vec3(.10),vec3(.32,.35,.32),uDark)*foc; c *= mix(1.,foc,uDark);
  }
  gl_FragColor = vec4(c,1.);
}`;

export const CHALK_VS = /* glsl */`
attribute vec2 aL; attribute vec4 aS; varying vec2 vL; varying vec4 vS; varying vec3 vW;
void main(){ vL = aL; vS = aS; vW = position; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }`;
// aS: writing time, across (-1..1), distance to the ends in half-widths, random
export const CHALK_FS = COMMON + /* glsl */`
uniform sampler2D map; uniform float uP, uErase, uLit, uGainC, uGrain, uAlpha, uFog, uGlow, uDimF; uniform vec4 uMapX, uMapY; uniform vec3 uCol; uniform vec2 uWipeX;
varying vec2 vL; varying vec4 vS; varying vec3 vW;
void main(){
  if (vS.x > uP) discard;
  float a = abs(vS.y)*1.7, e = max(0., 1.-vS.z); float d = length(vec2(a, e*1.));
  vec2 g = vL*uGrain; float n = texture2D(uNoise, g).r, n2 = texture2D(uNoise, g*3.7+.37).b, n3 = texture2D(uNoise, g*.23+.6).a;
  float edge = 1.-smoothstep(.62, 1.02, d + (n-.5)*.75 + (n2-.5)*.35);
  float body = mix(.52, 1., smoothstep(.36,.56, n*.55+n2*.45 + (n3-.5)*.5)) ;
  float al = edge*body + .055*(1.-smoothstep(.8,1.7,d))*smoothstep(.4,.7,n);
  if (uErase > 0.) { float x = (vL.x-uWipeX.x)/(uWipeX.y-uWipeX.x); float k = smoothstep(0.,.18, uErase*1.35 - x*.95 + (n3-.5)*.25); al *= mix(1., .0, k); }
  al *= uAlpha; if (al < .004) discard;
  vec3 L = vec3(1.);
  if (uLit > .5) { vec2 uv = vec2(dot(vec4(vW,1.),uMapX), dot(vec4(vW,1.),uMapY)); L = dec(texture2D(map, uv, 3.).rgb); if (uLit > 1.5) L = mix(vec3(1.,.84,.62),vec3(1.),.35)*dot(L,vec3(.3,.5,.2)); L *= uGainC; L = L/(1.+.34*L) + .17; L /= uGainC; }
  float tipg = exp(-(uP-vS.x)*5.)*uGlow;
  vec3 c = uCol*L*uGainC*(.86+.28*n) * (1.+tipg) * mix(1.,uDimF,uErase*0.);
  gl_FragColor = vec4(fogged(c, vW, uFog), min(al,1.));
}`;

export const SKY_FS = COMMON + /* glsl */`varying vec3 vW; void main(){ vec3 d = normalize(vW-cameraPosition); vec3 c = sky(d);
  // far treeline + rooftops haze
  float az = atan(d.z,d.x); float tl = .012 + .020*texture2D(uNoise, vec2(az*1.7,.2)).a + .010*texture2D(uNoise, vec2(az*9.,.7)).r; float m = smoothstep(tl+.002,tl-.002,d.y)*(1.-smoothstep(1.,1.6,uTod));
  c = mix(c, skyBase(vec3(d.x,.02,d.z))*mix(vec3(.42,.40,.42),vec3(.3),uTod*.5), m*.85);
  gl_FragColor = vec4(c,1.); }`;

export const WATER_FS = COMMON + /* glsl */`
uniform sampler2D uSkyline; uniform float uSkyA; varying vec3 vW;
vec4 shore(vec3 o, vec3 d){ float t = (-620.-o.x)/min(d.x,-1e-4); vec3 p = o+d*t; vec2 uv = vec2(.5-(p.z-3.4)/860., (p.y+2.6)/99.2); if (uv.y<0.||uv.y>1.||uv.x<0.||uv.x>1.) return vec4(0.); vec4 s = texture2D(uSkyline, uv, 2.); return vec4(dec(s.rgb), s.a); }
void main(){
  vec3 v = vW-cameraPosition; float dist = length(v); v /= dist;
  vec2 p = vW.xz; vec2 g = vec2(0.); float a = 1.;
  vec2 q1 = p*vec2(.055,.028)+vec2(uT*.012,uT*.004), q2 = p*vec2(.17,.10)+vec2(-uT*.016,uT*.013), q3 = p*vec2(.62,.40)+vec2(uT*.03,-uT*.022);
  vec4 n1 = texture2D(uNoise,q1), n2 = texture2D(uNoise,q2), n3 = texture2D(uNoise,q3);
  g = (n1.ag-.5)*.34 + (n2.ag-.5)*.30 + (n3.rg-.5)*.22*exp(-dist*.02);
  float att = 1./(1.+dist*.010); vec3 N = normalize(vec3(g.x*.62*att, 1., g.y*.40*att));
  vec3 R = reflect(v,N); R.y = abs(R.y)+.002; R = normalize(R);
  vec3 s = sky(R)*.82; vec3 acc = vec3(0.); 
  for (int i=0;i<6;i++){ float k = (float(i)-1.+hash2(gl_FragCoord.xy+float(i)))/6.; vec3 r2 = normalize(R + vec3(0.,k*.11,(k-.4)*.008)); vec4 sh = shore(vW,r2); acc += mix(s, sh.rgb*2.2, sh.a*uSkyA); }
  acc /= 6.;
  float F = .06 + .94*pow(1.-max(dot(-v,N),0.),4.);
  vec3 deep = mix3(vec3(.05,.045,.05),vec3(.022,.013,.016),vec3(.0022,.0055,.0042),uTod);
  vec3 c = mix(deep, acc, clamp(F,0.,1.));
  gl_FragColor = vec4(fogged(c, vW, .00035), 1.);
}`;

export const SHORE_FS = COMMON + /* glsl */`uniform sampler2D uSkyline; uniform float uSkyA; varying vec2 vUv; varying vec3 vW;
void main(){ vec4 s = texture2D(uSkyline, vUv); vec3 c = dec(s.rgb); float tw = .75+.5*texture2D(uNoise, vUv*vec2(37.,9.)+uT*.02).r; float l = dot(c,vec3(.33)); c *= mix(1.,tw,smoothstep(.1,.5,l))*mix(.65,1.35,smoothstep(1.,1.8,uTod));
  vec3 land = mix3(vec3(.10,.07,.06),vec3(.055,.026,.028),vec3(.008,.009,.006),uTod); c += land*(1.-smoothstep(.0,.2,l));
  gl_FragColor = vec4(mix(c, skyBase(vec3(-1.,.02,0.)), .10), s.a*uSkyA); }`;

export const PART_VS = /* glsl */`
precision highp float; attribute vec3 aA, aB; attribute vec4 aR; uniform sampler2D uNoise; uniform float uM, uSize, uT, uSpinA, uSpinB, uPx, uMirror, uFly, uBreathe; uniform vec3 uO, uX, uY, uZ, uOffA, uOffB; uniform vec2 uSc; varying float vA;
vec3 rotY(vec3 p, float a){ float c=cos(a), s=sin(a); return vec3(c*p.x+s*p.z, p.y, -s*p.x+c*p.z); }
void main(){
  float d = aR.x*.45; float m = clamp((uM*1.45-d)/1., 0., 1.); m = m*m*(3.-2.*m);
  vec3 a = rotY(aA,uSpinA)*uSc.x+uOffA, b = rotY(aB,uSpinB)*uSc.y+uOffB;
  vec3 p = mix(a,b,m); float w = sin(m*3.14159);
  vec3 q = p*.13 + aR.yzw*.12; vec3 sw = vec3(texture2D(uNoise,q.xy+uT*.02).a, texture2D(uNoise,q.yz+.3).a, texture2D(uNoise,q.zx+.7-uT*.015).a)-.5;
  p += sw*w*(5.5+aR.y*7.)*uFly; float ang = w*(1.2-aR.z)*.9*uFly; p.xy = mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*p.xy;
  p += (aR.yzw-.5)*.05*uBreathe*sin(uT*(.6+aR.x)+aR.y*20.);
  vec3 W = uO + uX*p.x + uY*p.y + uZ*p.z;
  if (uMirror > .5) { W.y = -3.3 - W.y; W.z += (texture2D(uNoise, vec2(W.y*.09+uT*.05, W.x*.02)).a-.5)*4.; W.y -= aR.w*2.; }
  vec4 mv = viewMatrix*vec4(W,1.); gl_Position = projectionMatrix*mv; if (uMirror > .5 && W.y > -1.7) gl_Position.w = -1.;
  float s = uSize*(.55+aR.w*aR.w*1.5); gl_PointSize = max(1.1, s*uPx/-mv.z); vA = (.42+.58*aR.z)*min(1., (s*uPx/-mv.z)/1.1+.25);
}`;
export const PART_FS = /* glsl */`precision highp float; varying float vA; uniform float uOp; uniform vec3 uPC; void main(){ vec2 c = gl_PointCoord-.5; float r = dot(c,c)*4.; if (r>1.) discard; gl_FragColor = vec4(uPC*vA*uOp*(1.-r*.6), 1.); }`;

export const FS_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }`;
export const DOWN_FS = `precision highp float; varying vec2 vUv; uniform sampler2D tex; uniform vec2 px; uniform float first;
vec3 s(vec2 o){ vec3 c = min(texture2D(tex, vUv+o*px).rgb, vec3(12.)); if (first>.5) { float l = max(c.r,max(c.g,c.b)); c *= smoothstep(.55,1.9,l); } return c; }
void main(){ vec3 c = s(vec2(0.))*.25 + (s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)))*.125 + (s(vec2(2.,0.))+s(vec2(-2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625; gl_FragColor = vec4(c,1.); }`;
export const UP_FS = `precision highp float; varying vec2 vUv; uniform sampler2D tex, add; uniform vec2 px; uniform float k;
void main(){ vec3 c = vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ float w = (x==0?2.:1.)*(y==0?2.:1.)/16.; c += texture2D(tex, vUv+vec2(float(x),float(y))*px).rgb*w; } gl_FragColor = vec4(texture2D(add,vUv).rgb + c*k, 1.); }`;

export const POST_FS = COMMON + /* glsl */`
varying vec2 vUv; uniform sampler2D tColor, tDepth, tBloom; uniform mat4 uInvVP, uPrevVP, uVPi; uniform vec3 uCamP, uFade; uniform vec2 uRes; uniform float uExp, uShut, uDof, uFocusD, uNear, uFar, uShaft, uVig, uBlack, uGrainK, uHaze; uniform vec3 uSunL; uniform float uMB;
float lin(float z){ float n = z*2.-1.; return 2.*uNear*uFar/(uFar+uNear-n*(uFar-uNear)); }
vec3 world(vec2 uv, float z){ vec4 p = uInvVP*vec4(vec3(uv,z)*2.-1.,1.); return p.xyz/p.w; }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
float win(vec3 p){ // is the point inside one of the sun beams?
  float k = (p.x+5.12)/uSunL.x; vec3 q = p-uSunL*k; float m = 0.; float y = smoothstep(.98,1.03,q.y)*smoothstep(2.92,2.87,q.y); 
  for (int i=0;i<3;i++){ float a = 2.7+2.1*float(i); m += smoothstep(a+.05,a+.10,q.z)*smoothstep(a+1.35,a+1.30,q.z)*mix(1., smoothstep(.02,.05,abs(q.z-a-.7)), float(i>0)); } return m*y; }
void main(){
  float z = texture2D(tDepth, vUv).r; float ld = lin(z); vec3 wp = world(vUv,z);
  float ign = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))) + uT*7.13);
  vec4 pc = uPrevVP*vec4(wp,1.); vec2 vel = (vUv - (pc.xy/pc.w*.5+.5))*uShut; if (pc.w<=0.) vel = vec2(0.); float vl = length(vel*vec2(uRes.x/uRes.y,1.)); vel *= min(1., .085/max(vl,1e-5));
  vec3 c = vec3(0.); float tw = 0.;
  float coc = clamp(abs(1./uFocusD-1./ld)*uDof, 0., .016);
  if (vl > .0012*uMB + 1e4*(1.-uMB)) { for (int i=0;i<11;i++){ float k = (float(i)+ign)/11.-.5; c += texture2D(tColor, vUv+vel*k).rgb; } c /= 11.; }
  else if (uDof > 0.) {
    c = texture2D(tColor,vUv).rgb; tw = 1.;
    for (int i=0;i<22;i++){ float r = sqrt((float(i)+.5)/22.), a = float(i)*2.39996+ign*6.283; vec2 o = vec2(cos(a),sin(a))*r*.016; vec2 u = vUv+o*vec2(uRes.y/uRes.x,1.); float dl = lin(texture2D(tDepth,u).r); float cc = clamp(abs(1./uFocusD-1./dl)*uDof,0.,.016); if (dl > ld) cc = min(cc, coc*1.2); float w = smoothstep(r*.016-.0012, r*.016+.0012, cc)/(1.+cc*cc*16000.); c += min(texture2D(tColor,u).rgb,vec3(6.))*w; tw += w; }
    c /= tw;
  } else c = texture2D(tColor,vUv).rgb;
  if (uShaft > 0.) { vec3 o = uCamP, d = wp-o; float L = min(length(d), 14.); d = normalize(d); float s = 0.; for (int i=0;i<18;i++){ vec3 p = o+d*L*(float(i)+ign)/18.; if (p.x>-5.) s += win(p)*(.45+1.1*texture2D(uNoise, p.xy*.11+p.z*.07+uT*.006).a); } s *= L/18.; float ph = .35+.65*pow(max(dot(d,-uSunL)*.5+.5,0.),2.); c += s*uShaft*ph*vec3(1.,.66,.36); }
  c += uHaze*vec3(.62,.46,.30)*(.6+.6*texture2D(uNoise, vUv*vec2(.6,.35)+vec2(uT*.01,uT*.03)).a)*(1.-exp(-ld*.35));
  c += texture2D(tBloom, vUv).rgb*.085;
  c *= uExp; vec2 q = vUv-.5; float v = 1.-uVig*smoothstep(.15,.95,dot(q,q)*2.2); c *= v;
  c = aces(c*.92);
  float l = dot(c,vec3(.3,.59,.11)); c = mix(vec3(l),c,.90); c = mix(c, c*vec3(1.035,1.0,.90)+vec3(.004,.007,.003), .9); // film: warm lights, olive blacks
  c = pow(c, vec3(1./2.2)); c = mix(c, c*c*(3.-2.*c), .16);
  float gr = hash2(gl_FragCoord.xy+fract(uT)*91.7)-.5; c += gr*uGrainK*(1.-.6*l);
  c = mix(c, uFade, uBlack);
  gl_FragColor = vec4(c,1.);
}`;
