// The 3D stage: topographic wallpaper, podium, and the figure with selectable muscles.
import * as THREE from 'three';

export const ZONES = ['none','chest','fdelt','sdelt','rdelt','biceps','triceps','forearms','abs','obliques','traps','lats','midback','lowback','glutes','quads','hams','calves'];
const NZ = ZONES.length;
// Shuffled 0..255, same seed as the original wallpaper, so the terrain is the same terrain.
const PERM = [179,250,124,68,137,95,171,161,125,134,229,148,61,38,153,62,201,122,107,71,135,41,248,117,246,69,200,170,220,243,33,43,240,227,108,182,32,194,249,186,214,51,57,45,20,139,0,234,242,231,56,6,165,60,136,222,187,160,205,196,35,31,66,91,183,92,88,197,177,233,162,188,98,85,74,226,221,77,144,24,19,163,141,22,75,53,254,192,238,185,63,230,215,146,208,50,64,84,16,195,145,102,123,255,87,149,106,26,129,138,236,191,193,72,4,52,168,96,156,5,100,253,219,73,142,97,94,152,133,209,235,39,7,206,252,207,82,58,40,121,12,115,67,17,225,169,70,78,251,13,164,59,147,154,173,155,212,93,247,10,89,34,11,83,203,3,181,55,42,2,49,128,151,176,28,116,90,132,223,211,158,159,112,23,118,105,180,131,175,204,47,190,184,79,48,104,110,126,44,37,172,224,130,30,76,218,120,237,14,150,103,166,216,127,140,25,114,113,99,27,213,18,119,239,109,217,46,1,15,111,157,189,9,36,198,80,228,232,101,178,65,81,210,167,241,143,199,8,244,86,54,29,202,21,174,245];
export const METALS = {
  gold:     { hi:'#F5D77F', mid:'#D4AF37', lo:'#996515', line:'#D69E42', glow:'#FFB45A', face:'#D2A766' },
  rose:     { hi:'#F6CDB8', mid:'#D49A7E', lo:'#8E4F3C', line:'#D08A6C', glow:'#FF9E7A', face:'#C99A82' },
  platinum: { hi:'#F2F1EC', mid:'#C9C8C2', lo:'#77787A', line:'#B9B8B0', glow:'#E9E4D6', face:'#B9B2A6' },
  emerald:  { hi:'#F5D77F', mid:'#D4AF37', lo:'#996515', line:'#D69E42', glow:'#FFB45A', face:'#D2A766' }   // gold room, muscles light up green
};
const col = h => new THREE.Color(h);
const raw = h => new THREE.Color().setHex(new THREE.Color(h).getHex(THREE.SRGBColorSpace), THREE.LinearSRGBColorSpace); // screen colour, for shaders that write straight to the screen
const TOP = 1.785; // floor to the top of the hair, metres
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ease = t => t * t * (3 - 2 * t);

/* ------------------------------------------------------------------ wallpaper */
const NOISE = `
precision highp float; precision highp sampler2D; precision highp usampler2D;
uniform usampler2D uP;
int pm(int i){return int(texelFetch(uP,ivec2(i&255,0),0).r);}
float gd(int h,vec4 d){h&=31;int z=h>>3,m=h&7;float s=0.;int b=0;for(int q=0;q<4;q++){if(q==z)continue;float v=((m>>b)&1)==1?1.:-1.;b++;s+=v*d[q];}return s;}
float noise(vec4 p){vec4 f=floor(p);ivec4 I=ivec4(f);vec4 d=p-f,u=d*d*d*(d*(d*6.-15.)+10.);float r=0.;
 for(int i=0;i<16;i++){int a=i&1,b=(i>>1)&1,c=(i>>2)&1,e=i>>3;int h=pm(pm(pm(pm(I.x+a)+I.y+b)+I.z+c)+I.w+e);
  r+=(a==1?u.x:1.-u.x)*(b==1?u.y:1.-u.y)*(c==1?u.z:1.-u.z)*(e==1?u.w:1.-u.w)*gd(h,d-vec4(a,b,c,e));}return r;}`;
const VS = `out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const FIELD = NOISE + `
in vec2 vUv;out vec4 o;uniform vec2 uSize;uniform vec2 uOff;uniform float uPh;uniform float uUnit;
void main(){vec2 q=vec2(vUv.x,1.-vUv.y)*uSize/uUnit+uOff;float c=cos(uPh),s=sin(uPh);vec2 p=q+vec2(.16*c+7.3,.16*s+3.1);
 float m=noise(vec4(p*.95+vec2(80.,33.),.45*c+70.,.45*s+70.));
 vec2 w=vec2(noise(vec4(p.x*.7+40.,p.y*.7,.35*c+5.,.35*s+5.)),noise(vec4(p.x*.7,p.y*.7+60.,.35*c+9.,.35*s+9.)));p+=.45*w;
 float g=noise(vec4(p,.55*c+20.,.55*s+20.))+.34*noise(vec4(p*2.1+vec2(11.,17.),.6*c+30.,.6*s+30.))+.05*noise(vec4(p*4.7,.6*c+50.,.6*s+50.));
 o=vec4(g,m,0.,1.);}`;
const CUBIC = `
vec4 cub(sampler2D t,vec2 uv,vec2 res){vec2 p=uv*res-.5,f=fract(p);p-=f;vec2 f2=f*f,f3=f2*f;
 vec2 w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3;vec2 g0=w0+w1,g1=w2+w3;
 vec2 a=(p-.5+w1/g0)/res+.0*f,b=(p+1.5+w3/g1)/res;a+=.0;vec2 h=.5/res;a+=h*0.;
 return g0.y*(g0.x*texture(t,vec2(a.x,a.y)+h*0.)+g1.x*texture(t,vec2(b.x,a.y)))+g1.y*(g0.x*texture(t,vec2(a.x,b.y))+g1.x*texture(t,b));}`;
const LINES = `precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D uF;uniform vec2 uRes,uFR;uniform float uPh,uDpr,uGain;uniform vec3 uGold,uGlow;${CUBIC}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
void main(){vec4 f=cub(uF,vUv,uFR);float v=f.r*28.+100.;vec2 g=vec2(dFdx(v),dFdy(v));float gr=length(g)+1e-5;float L=floor(v+.5),d=abs(v-L)/gr;
 float M=step(abs(mod(L+.5,5.)-.5),.1),T=step(abs(mod(L+.5,10.)-.5),.1);vec2 n=vec2(g.x,-g.y)/gr;
 float gd=T*ss(-.10,.16,f.g)+M*(1.-T)*.55*ss(.06,.30,f.g);float hw=(M>.5?1.05+.75*gd:.62)*uDpr*.62;float al=clamp(hw+.5-d,0.,1.);
 float lit=.5+.5*(n.x*.6+n.y*.8),el=ss(90.,109.,v);vec2 u=vUv*2.-1.;float vg=1.-.45*ss(.25,1.9,dot(u,u));
 float I=(M>.5?(.30+.26*el+.20*lit):(.10+.15*el+.12*lit))*vg;vec3 w=I*vec3(.60,.545,.47);
 vec2 l=vec2(cos(uPh),sin(uPh));float sp=max(dot(n,l),0.);sp*=sp;sp*=sp;sp*=sp;vec3 G=(uGold*(.66+.28*lit)+vec3(.18,.26,.34)*sp)*vg;
 vec3 c=al*mix(w,G,gd);
 float db=abs(v-round(v/10.)*10.)/gr;float halo=exp(-db/(5.5*uDpr))*ss(-.10,.16,f.g)*(.20+.45*sp);c+=uGlow*vec3(1.,.72,.42)*halo*.30*vg;
 float sheen=.5+.5*sin(v*.22+uPh*3.);c+=vec3(.020,.018,.017)*(.35+.65*el)*vg+uGold*uGold*.012*sheen*vg;
 o=vec4(c*uGain,1.);}`;

class Wallpaper {
  constructor(r, metal) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const p = new THREE.DataTexture(new Uint8Array(PERM), 256, 1, THREE.RedIntegerFormat, THREE.UnsignedByteType); p.internalFormat = 'R8UI'; p.needsUpdate = true; this.p = p;
    this.rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.tri = tri;
    const mk = (fs, u) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'in vec3 position;' + VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
    this.mf = mk(FIELD, { uP: { value: p }, uSize: { value: new THREE.Vector2(1, 1) }, uOff: { value: new THREE.Vector2() }, uPh: { value: 0 }, uUnit: { value: 500 } });
    this.ml = mk(LINES, { uF: { value: this.rt.texture }, uRes: { value: new THREE.Vector2() }, uFR: { value: new THREE.Vector2() }, uPh: { value: 0 }, uDpr: { value: 1 }, uGain: { value: 1 }, uGold: { value: raw(metal.line) }, uGlow: { value: raw(metal.glow) } });
    this.sf = new THREE.Scene(); this.sf.add(new THREE.Mesh(tri, this.mf)); this.mesh = new THREE.Mesh(tri, this.ml); this.mesh.frustumCulled = false; this.mesh.renderOrder = -10; this.sf.children[0].frustumCulled = false;
  }
  size(w, h, dpr) { const k = 8 / 1; this.w = w; this.h = h; const fw = Math.max(32, Math.ceil(w / k)) + 1, fh = Math.max(32, Math.ceil(h / k)) + 1; this.rt.setSize(fw, fh); this.mf.uniforms.uSize.value.set(w, h); this.mf.uniforms.uUnit.value = clamp(w * .62, 330, 560); this.ml.uniforms.uFR.value.set(fw, fh); this.ml.uniforms.uRes.value.set(w * dpr, h * dpr); this.ml.uniforms.uDpr.value = dpr; }
  field(t, ox, oy) { const ph = t / 40 * Math.PI * 2; this.mf.uniforms.uPh.value = ph; this.ml.uniforms.uPh.value = ph; this.mf.uniforms.uOff.value.set(ox, oy); const o = this.r.getRenderTarget(); this.r.setRenderTarget(this.rt); this.r.render(this.sf, this.cam); this.r.setRenderTarget(o); }
  metal(m) { this.ml.uniforms.uGold.value.copy(raw(m.line)); this.ml.uniforms.uGlow.value.copy(raw(m.glow)); }
  dispose() { this.rt.dispose(); this.p.dispose(); this.tri.dispose(); this.mf.dispose(); this.ml.dispose(); }
}

/* ------------------------------------------------------------------ helpers */
/** the geometry, sent as base64 text inside JSON because a page may not serve raw binary files */
async function getBuf(url, onp) {
  const r = await fetch(url); if (!r.ok) throw new Error('figure ' + r.status);
  const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onp(n * .75); }
  const t = JSON.parse(await new Blob(parts).text()).data, s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return u.buffer;
}
async function getTex(url, srgb, opts = {}) {
  const b = await (await fetch(url)).blob(); const bm = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const t = new THREE.Texture(bm); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = !opts.nearest; t.minFilter = opts.nearest ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter; t.magFilter = opts.nearest ? THREE.NearestFilter : THREE.LinearFilter; t.anisotropy = opts.nearest ? 1 : 4; t.needsUpdate = true; t.userData = { bm }; return t;
}
function studio(renderer, m) {   // a dark room with long gold strip lights: what the metal reflects
  const s = new THREE.Scene(), box = (c, i, p, sz) => { const q = new THREE.Mesh(new THREE.BoxGeometry(...sz), new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(i), side: THREE.DoubleSide })); q.position.set(...p); q.lookAt(0, 0, 0); s.add(q); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: 0x050506, side: THREE.BackSide })));
  box('#fff0d6', 17, [-2.2, 8.5, 5.2], [5.4, 2.6, .1]); box('#ffe6bd', 9, [-6.8, 2.4, 5.4], [.7, 6.5, .1]); box('#e8ecf6', 3.2, [6.4, 3.4, 6.2], [.6, 6, .1]);
  box(m.hi, 20, [-7.6, 2, -4.2], [1.1, 10, .1]); box(m.hi, 17, [7.8, 2.2, -4.0], [1.1, 10, .1]); box('#fff4e0', 6, [2.5, 9.5, -4], [5, 1.4, .1]); box(m.mid, 3.2, [0, -7.5, 3.5], [8, 3, .1]); box('#aeb8cc', .55, [0, 1.5, 12], [9, 7, .1]);
  const g = new THREE.PMREMGenerator(renderer), rt = g.fromScene(s, .02); g.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return rt;
}

/** Soft glow: copies the finished frame, keeps what is bright, blurs it small and adds it back. */
class Glow {
  constructor(r, tri) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const rt = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, type: THREE.HalfFloatType }); this.a = rt(); this.b = rt(); this.c = rt(); this.d = rt();
    const mk = (fs, u, add) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'in vec3 position;' + VS, fragmentShader: 'precision highp float;in vec2 vUv;out vec4 o;' + fs, uniforms: u, depthTest: false, depthWrite: false, transparent: !!add, blending: add ? THREE.AdditiveBlending : THREE.NoBlending });
    this.mb = mk('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 q=vec2(i&1,i>>1)*2.-1.;c+=texture(t,vUv+q*p).rgb;}c*=.25;float m=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(.72,1.05,m),1.);}', { t: { value: null }, p: { value: new THREE.Vector2() } });
    this.mg = mk('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture(t,vUv).rgb*.227;c+=(texture(t,vUv+p*1.385).rgb+texture(t,vUv-p*1.385).rgb)*.316;c+=(texture(t,vUv+p*3.231).rgb+texture(t,vUv-p*3.231).rgb)*.0703;o=vec4(c,1.);}', { t: { value: null }, p: { value: new THREE.Vector2() } });
    this.mc = mk('uniform sampler2D t,u;uniform float k;void main(){o=vec4((texture(t,vUv).rgb*.55+texture(u,vUv).rgb*.75)*k,1.);}', { t: { value: null }, u: { value: null }, k: { value: .8 } }, true);
    this.s = new THREE.Scene(); this.q = new THREE.Mesh(tri, this.mb); this.q.frustumCulled = false; this.s.add(this.q);
  }
  size(w, h) { this.w = w = Math.floor(w); this.h = h = Math.floor(h); this.t?.dispose(); this.t = new THREE.FramebufferTexture(w, h); this.t.minFilter = this.t.magFilter = THREE.LinearFilter; const a = Math.max(2, w >> 2), b = Math.max(2, h >> 2); this.a.setSize(a, b); this.b.setSize(a, b); this.c.setSize(a >> 1, b >> 1); this.d.setSize(a >> 1, b >> 1); }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.cam); }
  run() { const r = this.r, ac = r.autoClear; r.copyFramebufferToTexture(this.t); r.autoClear = false; const { mb, mg, mc, a, b, c, d } = this, w = this.w, h = this.h; mb.uniforms.t.value = this.t; mb.uniforms.p.value.set(1.2 / w, 1.2 / h); this.pass(mb, a);
    const g = (x, y, px, py) => { mg.uniforms.t.value = x.texture; mg.uniforms.p.value.set(px, py); this.pass(mg, y); }; g(a, b, 4 / w, 0); g(b, a, 0, 4 / h); g(a, c, 8 / w, 0); g(c, d, 0, 8 / h); g(d, c, 16 / w, 0); g(c, d, 0, 16 / h); mc.uniforms.t.value = a.texture; mc.uniforms.u.value = d.texture; this.pass(mc, null); r.autoClear = ac; }
  dispose() { for (const x of [this.a, this.b, this.c, this.d, this.t, this.mb, this.mg, this.mc]) x?.dispose(); }
}

/* ------------------------------------------------------------------ stage */
export class Stage {
  constructor(canvas, o = {}) {
    this.o = o; this.canvas = canvas; this.metalName = o.metal || 'gold'; this.m = METALS[this.metalName];
    this.reduced = o.reduced ?? matchMedia('(prefers-reduced-motion:reduce)').matches;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false }); r.setClearColor(0x08080a); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.autoClear = true;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(26, 1, .1, 40); this.clock = 0; this.last = 0; this.dirty = true; this.on = true;
    this.yaw = 0; this.vy = 0; this.pitch = .03; this.vp = 0; this.zoom = 1; this.zoomT = 1; this.yawT = null; this.auto = !this.reduced; this.idle = 0; this.px = 0; this.py = 0; this.ox = 0; this.oy = 0; this.shift = 0; this.shiftT = 0; this.fy = 1.2; this.lift = 0; this.liftT = 0;
    this.scan = -1; this.scanning = false; this.wipe = 0; this.mode = 'status'; this.sel = 0; this.hov = 0; this.pulses = []; this.q = 1; this.ft = [];
    this.vals = Array.from({ length: NZ }, () => ({ c: new THREE.Color(0x2a2a32), k: 0, g: 0 })); this.cur = this.vals.map(v => ({ c: v.c.clone(), k: 0, g: 0 }));
    this.wall = new Wallpaper(r, this.m); this.scene.add(this.wall.mesh); this.glow = new Glow(r, this.wall.tri); this.lights(); this.podium(); this.dust();
    this.bind();
  }
  lights() {
    this.env = studio(this.r, this.m); this.scene.environment = this.env.texture; this.scene.environmentIntensity = 1.0;
    const k = this.key = new THREE.DirectionalLight('#ffe9cc', 1.7); k.position.set(-1.6, 4.2, 2.6); this.scene.add(k);
    const a = this.ra = new THREE.DirectionalLight(this.m.hi, 4.2), b = this.rb = new THREE.DirectionalLight(this.m.hi, 3.6); a.position.set(-3, 1.6, -2.6); b.position.set(3.2, 1.9, -2.4); this.scene.add(a, b);
  }
  podium() {
    const g = this.pod = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, metalness: .7, roughness: .38 }), pts = [[0, 0], [.60, 0], [.615, -.012], [.615, -.085], [.70, -.10], [.70, -.125], [.98, -.135], [1.0, -.15], [1.0, -.19]].map(p => new THREE.Vector2(...p));
    g.add(this.disc = new THREE.Mesh(new THREE.LatheGeometry(pts, 96), dark));
    this.glowMat = new THREE.MeshBasicMaterial({ color: col(this.m.mid).lerp(col(this.m.hi), .35).multiplyScalar(1.15), toneMapped: true });
    const ring = (r, t, y, a0 = 0, a1 = Math.PI * 2) => { const q = new THREE.Mesh(new THREE.TorusGeometry(r, t, 6, 128, a1 - a0), this.glowMat); q.rotation.x = Math.PI / 2; q.rotation.z = -a0; q.position.y = y; return q; };
    g.add(ring(.52, .0024, .001)); for (let i = 0; i < 4; i++) { const f = Math.PI / 2 * (i + 1) - .70, d = Math.PI / 2 * (i + .5) - .62; g.add(ring(.668, .0056, -.096, -f, -f + 1.40)); g.add(ring(1.02, .0045, -.186, -d, -d + 1.24)); }
    // soft light the rings throw on the floor and the disc
    const halo = (w, y, op) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: raw(this.m.mid) }, k: { value: op } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float k;void main(){float r=length(u);float a=exp(-pow((r-.42)/.12,2.))*.9+exp(-pow((r-.62)/.22,2.))*.35;gl_FragColor=vec4(c*c*a*k*smoothstep(1.,.7,r),1.);}' })); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
    this.h1 = halo(2.5, -.188, .34); this.h2 = halo(1.24, .0015, .16); g.add(this.h1, this.h2);
    // contact shadow
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .8), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;float f(vec2 c){vec2 d=(u-c)*vec2(1.,.8);return exp(-dot(d,d)*14.);}void main(){gl_FragColor=vec4(0.,0.,0.,min(.85,f(vec2(-.37,-.08))+f(vec2(.37,-.08))));}' })); sh.rotation.x = -Math.PI / 2; sh.position.y = .003; this.shadow = sh;
    // floor: the same contour lines, lying down and fading away
    const fl = this.floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uF: { value: this.wall.rt.texture }, uFR: this.wall.ml.uniforms.uFR, c: { value: raw(this.m.hi) }, k: { value: 1 } }, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec2 u;varying vec3 w;uniform sampler2D uF;uniform vec2 uFR;uniform vec3 c;uniform float k;${CUBIC.replace(/texture\(/g, 'texture2D(')}
      void main(){vec2 q=vec2(w.x*.12+.5,w.z*.17+.42);float v=cub(uF,fract(q*.5+.25),uFR).r*15.+100.;float g=fwidth(v)+1e-5;float L=floor(v+.5),d=abs(v-L)/g;float M=step(abs(mod(L+.5,3.)-.5),.1);float a=exp(-d*.75)*.9*M+exp(-d*1.6)*.10+M*exp(-d*.13)*.16;float r=length(w.xz);a*=smoothstep(4.6,1.4,r)*smoothstep(1.0,1.25,r);gl_FragColor=vec4(c*c*vec3(1.,.86,.66)*a*k*.42,1.);}` })); fl.rotation.x = -Math.PI / 2; fl.position.y = -.19; g.add(fl);
    this.scene.add(g); g.add(sh);
  }
  dust() {
    const n = 170, p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * 5; p[i * 3 + 1] = Math.random() * 2.6 - .2; p[i * 3 + 2] = (Math.random() - .5) * 3.4; s[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
    this.dustM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, d: { value: 1 }, c: { value: raw(this.m.hi) } }, vertexShader: 'attribute float s;uniform float t,d;varying float a;void main(){vec3 p=position;p.y=mod(p.y+.2+t*(.018+.03*s),2.7)-.2;p.x+=sin(t*.21+s*40.)*.10;p.z+=cos(t*.17+s*70.)*.10;vec4 m=modelViewMatrix*vec4(p,1.);a=(.25+.75*s)*(.55+.45*sin(t*(.6+s)+s*90.));gl_PointSize=d*(1.+2.6*s*s)*5./-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float a;uniform vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*a*smoothstep(1.,.0,r)*.55,1.);}' });
    this.dustP = new THREE.Points(g, this.dustM); this.dustP.frustumCulled = false; this.scene.add(this.dustP);
  }
  async load(base, onp = () => {}) {
    const total = 1.95e6 + 2.6e6; let a = 0, b = 0; const up = () => onp(Math.min(.99, (a + b) / total));
    const [buf, nT, mT, dT, zT] = await Promise.all([getBuf(base + 'figure.json', n => { a = n; up(); }), getTex(base + 'normal.jpg').then(t => (b += 1.3e6, up(), t)), getTex(base + 'mask.jpg').then(t => (b += .8e6, up(), t)), getTex(base + 'detail.jpg').then(t => (b += .3e6, up(), t)), getTex(base + 'zones.png', false, { nearest: true }).then(t => (b += .2e6, up(), t))]);
    if (this.dead) return;
    const hl = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), at = 4 + hl, part = (i, T) => new T(buf, at + H.parts[i][0], H.parts[i][1] / T.BYTES_PER_ELEMENT);
    this.H = H; this.anch = H.anchors; const S = H.sc * .1, lo = H.lo, foot = lo[1];
    // zone map for picking
    { const bm = zT.userData.bm, c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(bm, 0, 0, 1024, 1024); const d = x.getImageData(0, 0, 1024, 1024).data; this.zmap = new Uint8Array(1024 * 1024); for (let i = 0; i < this.zmap.length; i++) this.zmap[i] = d[i * 4]; }
    const fig = this.fig = new THREE.Group(); this.scene.add(fig);
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(part(0, Uint16Array).slice(0, H.v * 3), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(part(1, Uint16Array).slice(0, H.v * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(part(2, H.wide ? Uint32Array : Uint16Array).slice(0, H.i), 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(.22, .5, .09), .62); g.boundingBox = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 1, 1));
    const U = this.U = { uZone: { value: zT }, uMask: { value: mT }, uDet: { value: dT }, uCol: { value: this.cur.map(v => v.c) }, uKG: { value: this.cur.map(() => new THREE.Vector4(0, 0, 0, 0)) }, uScan: { value: 9 }, uT: { value: 0 }, uFace: { value: col(this.m.face) }, uGold: { value: col(this.m.mid) }, uHi: { value: col(this.m.hi) }, uDone: { value: 0 }, uDim: { value: 0 }, uHeat: { value: 0 }, uFoot: { value: new THREE.Vector4(lo[0] * .1, lo[1] * .1, lo[2] * .1, S) }, uFade: { value: 1 } };
    const mat = this.mat = new THREE.MeshStandardMaterial({ metalness: .6, roughness: .45, normalMap: nT, normalMapType: THREE.ObjectSpaceNormalMap });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying vec2 vU;uniform vec4 uFoot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=vec3(position*uFoot.w+uFoot.xyz);vO.y-=uFoot.y;vU=uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vO;varying vec2 vU;uniform sampler2D uZone,uMask,uDet;uniform vec3 uCol[${NZ}],uFace,uGold,uHi;uniform vec4 uKG[${NZ}];uniform float uScan,uT,uDone,uHeat,uDim;
vec3 gEm;float gR,gM,gAO;`)
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', `if(vO.y>uScan)discard;vec4 diffuseColor=vec4(diffuse,opacity);
{ vec4 m=texture2D(uMask,vU),d=texture2D(uDet,vU);float ao=m.r,e=m.g,tone=m.b*1.3,fib=d.r-.5,sh=d.g;
  vec3 cc=vec3(0.);float k=0.,glow=0.,hl=0.,pu=0.;vec2 px=vec2(.5/2048.);
  for(int q=0;q<4;q++){vec2 o=vec2(q&1,q>>1)*2.-1.;int z=int(texture2D(uZone,vU+o*px).r*255.+.5);z=clamp(z,0,${NZ - 1});vec4 g=uKG[z];cc+=uCol[z]*g.x;k+=g.x;glow+=g.y;hl+=g.z;pu+=g.w;}
  cc/=max(k,1e-4);k*=.25;glow*=.25;hl*=.25;pu*=.25;
  float fy=smoothstep(1.500,1.556,vO.y)*step(abs(vO.x),.12);
  vec3 gra=vec3(.082,.080,.090)*(1.+fib*.45);gra=mix(gra,vec3(.042,.041,.046),sh*.8);
  vec3 skin=mix(vec3(.012,.009,.007),uFace*.90,pow(clamp(tone,0.,1.15),1.45));
  vec3 base=mix(gra,skin,fy);float in_=smoothstep(.0,.10,e);
  vec3 met=cc*(1.+fib*.30)*(1.-.10*sh)*mix(vec3(.46,.33,.22),vec3(1.),smoothstep(.15,.85,ao));k*=d.b;glow*=d.b;hl*=mix(.4,1.,d.b);base=mix(base,met,k*mix(.55,1.,in_));
  gR=mix(mix(.40,.58,sh),mix(.62,.47,smoothstep(.3,.9,tone)),fy);gR=mix(gR,mix(.31,.46,uHeat),k)+.05*sh;gR-=fib*.06;
  gM=mix(mix(.72,.40,sh),mix(.30,.62,smoothstep(.3,.9,tone)),fy);gM=mix(gM,mix(1.,.45,uHeat),k);
  gAO=ao*mix(1.,.07,uDim);base*=mix(1.,.16,uDim);gR=mix(gR,.6,uDim);diffuseColor.rgb=base*(.30+.70*ao);
  float seam=exp(-e*e*160.)*step(.004,e+k*.01);float br=.72+.28*sin(uT*2.1);
  gEm=cc*glow*(seam*1.7+max(fib,0.)*.35+.035)*br*k*(1.-.5*sh);
  gEm+=uHi*hl*(seam*.55+.05+max(fib,0.)*.25);
  float rip=0.;if(pu>.001){rip=pu;}gEm+=uHi*rip*(.35+seam*1.6+max(fib,0.)*1.2);
  float sc=uScan-vO.y;gEm+=uHi*(exp(-sc*sc*9000.)*3.2+exp(-sc*22.)*.55)*step(uScan,2.2);
  gEm+=uGold*uDone*.10+cc*k*uDim*(.05+seam*.5);
}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gR,.12,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(gM,0.,1.);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=mix(.18,1.,gAO*gAO);reflectedLight.directSpecular*=mix(.35,1.,gAO);reflectedLight.directDiffuse*=mix(.55,1.,gAO);')
      .replace('#include <emissivemap_fragment>', `nonPerturbedNormal=normal;float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.2);totalEmissiveRadiance+=gEm+uGold*rim*(.16+uDone*1.6)*gAO;`);
    };
    const body = this.body = new THREE.Mesh(g, mat); body.scale.setScalar(S); body.position.set(lo[0] * .1, 0, lo[2] * .1); body.frustumCulled = false; fig.add(body);
    this.hair(H, part, fig, foot); this.eyes(H, fig, foot);
    // holographic wire
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', g.attributes.position); wg.setIndex(new THREE.BufferAttribute(part(6, Uint16Array).slice(0, H.wire), 1)); wg.boundingSphere = g.boundingSphere;
    this.wm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uScan: U.uScan, uFoot: U.uFoot, c: { value: raw(this.m.hi) }, a: { value: 0 }, full: { value: 0 }, uT: U.uT }, vertexShader: 'uniform vec4 uFoot;varying float y;void main(){y=position.y*uFoot.w;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;uniform float uScan,a,full,uT;uniform vec3 c;void main(){float d=y-uScan;float k=mix(step(0.,d)*exp(-d*3.2),1.,full);float s=.75+.25*sin(y*60.-uT*5.);gl_FragColor=vec4(c*a*k*s,1.);}' });
    this.wire = new THREE.LineSegments(wg, this.wm); this.wire.scale.copy(body.scale); this.wire.position.copy(body.position); this.wire.frustumCulled = false; this.wire.visible = false; fig.add(this.wire);
    this.sparks(g, fig, body); this.bones(H, part, fig); this.plane(fig);
    this.ready = true; this.dirty = true; onp(1);
  }
  hair(H, part, fig) {
    const n = H.locks, K = H.K, C = part(3, Uint16Array), R = part(4, Uint8Array), A = part(5, Uint8Array), s = 4, V = n * K * s, p = new Float32Array(V * 3), N = new Float32Array(V * 3), ao = new Float32Array(V), ix = new Uint32Array(n * (K - 1) * s * 6), k = (H.sc + 2) / 65535 * .1, prof = [.85, .94, 1, .97, .92, .87, .78, .66, .54, .32, .06];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), ref = new THREE.Vector3(.13, .31, .94).normalize(); let q = 0; const get = (o, i, j) => { const e = (i * K + clamp(j, 0, K - 1)) * 3; return o.set(C[e] * k + (H.lo[0] - 1) * .1, C[e + 1] * k - .1, C[e + 2] * k + (H.lo[2] - 1) * .1); };
    for (let i = 0; i < n; i++) for (let j = 0; j < K; j++) { get(a, i, j - 1); get(b, i, j + 1); t.subVectors(b, a).normalize(); get(a, i, j); u.crossVectors(t, ref).normalize(); w.crossVectors(t, u); const r = R[i] / 255 * .005 * prof[j];
      for (let e = 0; e < s; e++) { const v = (i * K + j) * s + e, h = e / s * 6.2832, c = Math.cos(h), d = Math.sin(h); for (let x = 0; x < 3; x++) { const nn = u.getComponent(x) * c + w.getComponent(x) * d; N[v * 3 + x] = nn; p[v * 3 + x] = a.getComponent(x) + nn * r; } ao[v] = .25 + .75 * (A[i * K + j] / 255) * (.45 + .55 * j / (K - 1)); if (j < K - 1) { const v2 = (i * K + j) * s + (e + 1) % s; ix[q++] = v; ix[q++] = v2; ix[q++] = v2 + s; ix[q++] = v; ix[q++] = v2 + s; ix[q++] = v + s; } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('ao', new THREE.BufferAttribute(ao, 1)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    const m = this.hm = new THREE.MeshStandardMaterial({ color: 0x2a211a, roughness: .34, metalness: .55, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uScan = this.U.uScan; s.uniforms.uHi = this.U.uHi; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ao;varying float vA;varying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=ao;vY=position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA;varying float vY;uniform float uScan;uniform vec3 uHi;').replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'if(vY>uScan)discard;vec4 diffuseColor=vec4(diffuse*vA,opacity);').replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular*=vA*vA;reflectedLight.directSpecular*=vA;float sc=uScan-vY;reflectedLight.indirectDiffuse+=uHi*exp(-sc*sc*9000.)*3.*step(uScan,2.2);'); };
    this.hairM = new THREE.Mesh(g, m); this.hairM.frustumCulled = false; fig.add(this.hairM);
  }
  eyes(H, fig) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#cbb898'; x.fillRect(0, 0, 256, 256); const X = 128, Y = 128, R = 47; let g = x.createRadialGradient(X, Y, R * .3, X, Y, R); g.addColorStop(0, '#1a0f08'); g.addColorStop(.55, '#4a2a12'); g.addColorStop(.86, '#2a170a'); g.addColorStop(1, '#080504'); x.fillStyle = g; x.beginPath(); x.arc(X, Y, R, 0, 7); x.fill(); x.strokeStyle = 'rgba(190,130,60,.35)'; x.lineWidth = 1; for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283; x.beginPath(); x.moveTo(X + Math.cos(a) * R * .42, Y + Math.sin(a) * R * .42); x.lineTo(X + Math.cos(a + .04) * R * .84, Y + Math.sin(a + .04) * R * .84); x.stroke(); } x.fillStyle = '#030202'; x.beginPath(); x.arc(X, Y, R * .40, 0, 7); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.eyeT = t; const m = this.em = new THREE.MeshStandardMaterial({ map: t, roughness: .12, metalness: .05, color: 0xb8a68a }); const sg = new THREE.SphereGeometry(1, 28, 20); { const p = sg.attributes.position, u = sg.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, .5 + p.getX(i) * .5 * (p.getZ(i) > 0 ? 1 : 0) + (p.getZ(i) > 0 ? 0 : .49), .5 + p.getY(i) * .5); }
    this.eyeG = sg; this.eyeM = H.eyes.map(e => { const q = new THREE.Mesh(sg, m); q.position.set(e[0] * .1, (e[1] - H.lo[1]) * .1, e[2] * .1); q.scale.setScalar(e[3] * .1 * .985); fig.add(q); return q; });
  }
  sparks(g, fig, body) {
    const n = 2600, p = g.attributes.position, a = new Float32Array(n * 3), s = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const j = Math.random() * p.count | 0; a[i * 3] = p.getX(j); a[i * 3 + 1] = p.getY(j); a[i * 3 + 2] = p.getZ(j); s[i * 3] = Math.random() - .5; s[i * 3 + 1] = Math.random(); s[i * 3 + 2] = Math.random() - .5; }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(a, 3)); q.setAttribute('s', new THREE.BufferAttribute(s, 3));
    this.sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uScan: this.U.uScan, uFoot: this.U.uFoot, d: this.dustM.uniforms.d, c: { value: raw(this.m.hi) }, uT: this.U.uT }, vertexShader: 'attribute vec3 s;uniform float uScan,d,uT;uniform vec4 uFoot;varying float a;void main(){float y=position.y*uFoot.w,k=(uScan-y)/.34;vec3 p=position;float on=step(0.,k)*step(k,1.);float pre=step(k,0.)*step(-1.4,k);p+=(vec3(s.x*.5,.55*(.4+s.y),s.z*.5)*k+vec3(sin(uT*3.+s.x*30.),0.,cos(uT*3.+s.z*30.))*.012*k)/uFoot.w*.22*on;a=on*(1.-k)*(.5+s.y)+pre*.5*(1.+k/1.4);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=d*(1.4+2.6*s.y*on)*4.6/-m.z*step(.001,a);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float a;uniform vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*a*smoothstep(1.,0.,r)*1.6,1.);}' });
    this.sp = new THREE.Points(q, this.sm); this.sp.scale.copy(body.scale); this.sp.position.copy(body.position); this.sp.frustumCulled = false; this.sp.visible = false; fig.add(this.sp);
  }
  bones(H, part, fig) {
    const g = new THREE.BufferGeometry(), v = part(7, Uint16Array), n = H.sv; g.setAttribute('position', new THREE.BufferAttribute(v.slice(0, n * 3), 3, true)); g.setIndex(new THREE.BufferAttribute(part(8, Uint16Array).slice(0, H.st), 1)); g.computeVertexNormals();
    this.bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: raw('#fff2d6') }, a: { value: 0 } }, vertexShader: 'varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=-m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 n,v;uniform vec3 c;uniform float a;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c*a*(.09+.62*pow(f,1.6)),1.);}' });
    const s = (H.sc + 1) * .1, m = this.bone = new THREE.Mesh(g, this.bm); m.scale.setScalar(s); m.position.set((H.lo[0] - .5) * .1, -.05, (H.lo[2] - .5) * .1); m.visible = false; m.frustumCulled = false; fig.add(m);
    this.xm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...this.U, a: { value: 1 }, nm: { value: this.mat.normalMap } }, vertexShader: 'varying vec2 vU;varying vec3 v;varying float y;uniform vec4 uFoot;void main(){vU=uv;y=position.y*uFoot.w;vec4 m=modelViewMatrix*vec4(position,1.);v=-m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec2 vU;varying vec3 v;varying float y;uniform sampler2D nm,uZone,uMask;uniform mat3 normalMatrix;uniform vec3 uCol[${NZ}],uHi,uGold;uniform vec4 uKG[${NZ}];uniform float uScan,a;void main(){if(y>uScan)discard;vec3 n=normalize(normalMatrix*(texture2D(nm,vU).xyz*2.-1.));float f=1.-abs(dot(n,normalize(v)));int z=int(texture2D(uZone,vU).r*255.+.5);vec3 c=pow(mix(uGold*.45,uCol[z],uKG[z].x),vec3(.4545));gl_FragColor=vec4(c*c*1.25*(pow(f,2.4)*.95+.035+uKG[z].x*.05+uKG[z].z*.12)*a,1.);}` });
  }
  plane(fig) {
    this.pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: raw(this.m.hi) }, a: { value: 0 }, uT: this.U.uT }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float a,uT;void main(){float r=length(u);float k=smoothstep(.02,.0,abs(r-.92))*1.4+smoothstep(.012,.0,abs(r-.80))*.5+exp(-r*2.2)*.22+smoothstep(.03,0.,abs(fract(r*9.-uT*.5)-.5))*.05*step(r,.9);gl_FragColor=vec4(c*k*a*step(r,1.),1.);}' });
    this.pl = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), this.pm); this.pl.rotation.x = -Math.PI / 2; this.pl.visible = false; this.scene.add(this.pl);
  }
  /* ---- controls ---- */
  bind() {
    const c = this.canvas, P = new Map(); let moved = 0, pd = 0, t0 = 0; const xy = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; };
    const L = this.L = []; const add = (t, n, f, o) => { t.addEventListener(n, f, o); L.push([t, n, f, o]); };
    add(c, 'pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture?.(e.pointerId); moved = 0; t0 = performance.now(); this.yawT = null; this.idle = 0; this.wake(); });
    add(c, 'pointermove', e => { const p = P.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') { this.px = xy(e)[0]; this.py = xy(e)[1]; const n = performance.now(); if (this.ready && n - (this.ht || 0) > 60) { this.ht = n; this.hover(this.pick(...xy(e))); } } return; }
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (P.size === 1) { moved += Math.abs(dx) + Math.abs(dy); if (moved > 5) { this.vy = dx * .0085; this.yaw += this.vy; this.vp = dy * .0016; this.pitch = clamp(this.pitch + this.vp, -.16, .5); } } P.set(e.pointerId, [e.clientX, e.clientY]);
      if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) this.zoomT = clamp(this.zoomT * d / pd, .8, 3.2); pd = d; moved = 99; } this.idle = 0; this.wake(); });
    const up = e => { if (!P.has(e.pointerId)) return; P.delete(e.pointerId); pd = 0; if (moved < 6 && performance.now() - t0 < 500 && e.type === 'pointerup' && this.ready) { const z = this.pick(...xy(e)); this.o.onPick?.(z); } };
    add(c, 'pointerup', up); add(c, 'pointercancel', up); add(c, 'pointerleave', () => { this.px = this.py = 0; this.hover(0); });
    add(c, 'wheel', e => { if (!this.o.wheel?.()) return; e.preventDefault(); this.zoomT = clamp(this.zoomT * Math.exp(-e.deltaY * .0012), .8, 3.2); this.idle = 0; this.wake(); }, { passive: false });
    add(c, 'dblclick', () => this.turn('reset'));
    add(c, 'webglcontextlost', e => { e.preventDefault(); this.lost = true; }); add(c, 'webglcontextrestored', () => { this.lost = false; this.o.onLost?.(); });
    this.ray = new THREE.Raycaster();
  }
  pick(x, y) { if (!this.ready || this.scanning) return 0; this.ray.setFromCamera({ x, y }, this.cam); const h = this.ray.intersectObject(this.body, false)[0]; if (!h) return -1; const u = Math.min(1023, h.uv.x * 1024 | 0), v = Math.min(1023, h.uv.y * 1024 | 0); let z = this.zmap[v * 1024 + u]; if (!z) for (let r = 4; r <= 28 && !z; r += 4) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) z ||= this.zmap[clamp(v + b, 0, 1023) * 1024 + clamp(u + a, 0, 1023)]; return z < NZ ? z : 0; }
  hover(z) { z = Math.max(0, z); if (z !== this.hov) { this.hov = z; this.canvas.style.cursor = z ? 'pointer' : 'grab'; this.wake(); this.o.onHover?.(z); } }
  turn(v) { const Y = { front: 0, back: Math.PI, left: -Math.PI / 2, right: Math.PI / 2, reset: 0 }; this.go(Y[v]); if (v === 'reset') { this.zoomT = 1; this.pitchT = .03; } this.idle = 0; }
  go(y) { const T = Math.PI * 2; y = this.yaw + ((y - this.yaw) % T + T * 1.5) % T - T / 2; this.yawT = y; this.vy = 0; this.wake(); }
  face(z) { const a = this.anch?.[ZONES[z]]; if (!a) return; this.go(clamp(-Math.atan2(a.n[0] * .75, a.n[2]), -Math.PI, Math.PI)); this.idle = -6; }
  set(mode, vals) { this.mode = mode; for (let i = 1; i < NZ; i++) { const v = vals[ZONES[i]]; if (v) { this.vals[i].c.set(v.c); this.vals[i].k = v.k; this.vals[i].g = v.g || 0; } } this.wake(); }
  look(l) { this.view = l; if (!this.ready) return; const x = l === 'xray', w = l === 'wire'; this.body.material = x ? this.xm : this.mat; this.bone.visible = x; this.bm.uniforms.a.value = x ? 1 : 0; this.hairM.visible = !x; this.eyeM.forEach(e => e.visible = !x); this.wireT = w ? 1 : 0; this.wake(); }
  select(z) { this.sel = z; this.wake(); }
  /** a ripple over one muscle, by name or number */
  pulse(z) { this.pulses.push({ z: typeof z === 'string' ? ZONES.indexOf(z) : z, t: this.clock }); this.wake(); }
  /** turn to a muscle and move in on it */
  focus(name, zoom = 1.9) { const i = ZONES.indexOf(name), a = this.anch?.[name]; if (i < 1 || !a) return; this.select(i); this.face(i); this.zoomT = zoom; this.fyT = a.p[1]; this.pitchT = .03; this.wake(); }
  unfocus() { this.select(0); this.zoomT = 1; this.fyT = 1.2; this.idle = 0; this.wake(); }
  replay(d = 3.6) { if (!this.ready) return; if (this.reduced) { this.scan = 9; this.scanning = false; this.wake(); return this.o.onDone?.(); } this.scan = -.06; this.scanning = true; this.sd = d; this.dn = 0; this.wake(); }
  hide() { this.scan = -1; this.scanning = false; this.wake(); }
  show() { this.scan = 9; this.scanning = false; this.wake(); }
  metal(n) { this.metalName = n; const m = this.m = METALS[n] || METALS.gold; this.wall.metal(m); this.scene.environment = null; this.env.dispose(); this.env = studio(this.r, m); this.scene.environment = this.env.texture; this.ra.color.set(m.hi); this.rb.color.set(m.hi); this.glowMat.color.copy(col(m.mid).lerp(col(m.hi), .35).multiplyScalar(1.15)); for (const h of [this.h1, this.h2]) h.material.uniforms.c.value.copy(raw(m.mid)); this.floor.material.uniforms.c.value.copy(raw(m.hi)); this.dustM.uniforms.c.value.copy(raw(m.hi)); if (this.ready) { this.U.uFace.value.set(m.face); this.U.uGold.value.set(m.mid); this.U.uHi.value.set(m.hi); for (const q of [this.wm, this.sm, this.pm]) q.uniforms.c.value.copy(raw(m.hi)); } this.wake(); }
  /** screen position of a muscle, in canvas pixels, plus whether it faces the viewer */
  anchor(name, side = 1) { const a = this.anch?.[name]; if (!a || !this.fig) return null; const p = new THREE.Vector3(a.p[0] * side, a.p[1], a.p[2]), n = new THREE.Vector3(a.n[0] * side, a.n[1], a.n[2]); this.fig.localToWorld(p); n.applyQuaternion(this.fig.quaternion); const v = p.clone().project(this.cam); const to = this.cam.position.clone().sub(p).normalize(); return { x: (v.x * .5 + .5) * this.w, y: (.5 - v.y * .5) * this.h, f: n.dot(to) }; }
  resize(w, h, dpr = Math.min(devicePixelRatio || 1, 2.25)) { if (!w || !h) return; this.w = w; this.h = h; this.dpr = dpr; const d = dpr * this.q; this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.wall.size(w, h, d); this.glow.size(this.r.domElement.width, this.r.domElement.height); this.dustM.uniforms.d.value = d; this.frame(); this.wake(); }
  /** keep the whole figure in the free part of the screen: top and bottom insets in px */
  inset(t, b, now) { if (t === this.it && b === this.ib && !this.fitp) return; this.it = t; this.ib = b; this.fitp = null; if (now) this.D = null; this.frame(); this.wake(); }
  /** line the figure up with two screen heights in px: top of the hair and the floor under the feet */
  fit(yh, yf) { this.fitp = [yh, yf]; this.D = null; this.frame(); this.wake(); }
  frame() {
    const w = this.w, h = this.h, T = 2 * Math.tan(this.cam.fov * Math.PI / 360); if (!h) return;
    if (this.fitp) { const [a, b] = this.fitp, vis = TOP * h / (b - a); this.Dt = vis / T; this.cyt = ((b - h / 2) * vis / h - .845) / vis; }
    else { const t = this.it || 0, b = this.ib || 0, free = Math.max(160, h - t - b); this.Dt = Math.max(2.02 / T * h / free, 1.08 / T / this.cam.aspect); this.cyt = (t - b) / 2 / h; }
    if (this.D == null) { this.D = this.Dt; this.cy = this.cyt; }
  }
  /** hold the scan at a height (metres). Used while the page scrolls; past the top it completes once */
  scrub(h) { if (!this.ready) return; if (h >= 1.86) { if (!this.whole) { this.whole = true; this.scanning = false; this.scan = 9; this.dn = this.reduced ? 0 : 1; } } else { this.whole = false; this.scanning = true; this.sd = 1e9; this.scan = h; } this.wake(); }
  /** where the scan line crosses the screen, in px from the top */
  scanY(h = this.scan) { const v = new THREE.Vector3(0, h, 0).project(this.cam); return (.5 - v.y * .5) * this.h; }
  /** how far the figure stands from the middle of the canvas, in px */
  get shiftPx() { return -this.shift * this.w; }
  wake() { this.dirty = true; }
  /* ---- loop ---- */
  start() { if (this.raf) return; const f = n => { this.raf = requestAnimationFrame(f); this.tick(n); }; this.raf = requestAnimationFrame(f); }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  tick(now) {
    if (this.lost || !this.w || this.paused) { this.last = now; return; }
    // 60 to 90 frames a second is plenty, even on 120 and 144 Hz screens; half that once nobody is touching it
    const rest = this.resting = this.idle > 12 && !this.scanning && !this.pulses.length && !this.dn, gap = now - this.last; if (gap < (rest ? 30 : 11)) return; this.last = now;
    // slower phones get fewer pixels before they get fewer frames
    if (!rest && gap < 200) { this.ft.push(gap); if (this.ft.length > 50) { const a = this.ft.reduce((x, y) => x + y) / this.ft.length; this.ft.length = 0; if (a > 24 && this.q > .5) { this.q = Math.max(.5, this.q * .82); this.resize(this.w, this.h, this.dpr); } } } else this.ft.length = 0;
    this.step(Math.min(.05, gap / 1e3)); this.draw();
  }
  step(dt) {
    this.clock += dt; const c = this.clock, k = 1 - Math.exp(-dt * 7), U = this.U; this.idle += dt;
    if (this.yawT != null) { this.yaw += (this.yawT - this.yaw) * (1 - Math.exp(-dt * 5.5)); if (Math.abs(this.yawT - this.yaw) < .002) this.yawT = null; } else { this.yaw += this.auto && this.idle > 4 && !this.sel && !this.scanning ? dt * .22 * ease(clamp((this.idle - 4) / 2, 0, 1)) : 0; if (this.idle > .02) { this.yaw += this.vy; this.vy *= Math.exp(-dt * 3.4); } }
    if (this.pitchT != null) { this.pitch += (this.pitchT - this.pitch) * k; if (Math.abs(this.pitchT - this.pitch) < .002) this.pitchT = null; }
    if (this.D != null) { const q = 1 - Math.exp(-dt * 5); this.D += (this.Dt - this.D) * q; this.cy += (this.cyt - this.cy) * q; }
    this.zoom += (this.zoomT - this.zoom) * k; this.fy += ((this.fyT ?? 1.2) - this.fy) * k; this.ox += (this.px * .035 - this.ox) * k * .5; this.oy += (-this.py * .025 - this.oy) * k * .5; this.shift += (this.shiftT - this.shift) * k * .7;
    if (this.fig) this.fig.rotation.y = this.yaw; this.pod.rotation.y = 0; if (this.shadow) this.shadow.rotation.z = this.yaw;
    if (this.scanning) { this.scan += dt * 1.92 / this.sd; if (this.scan > 1.86) { this.scanning = false; this.scan = 9; this.dn = 1; this.o.onDone?.(); } }
    if (this.dn > 0) this.dn = Math.max(0, this.dn - dt * .75);
    if (!this.ready) return;
    U.uT.value = c; U.uScan.value = this.scan; U.uDone.value = this.dn ? Math.sin(this.dn * Math.PI) : 0; const heat = this.mode === 'fatigue' ? 1 : 0; U.uHeat.value += (heat - U.uHeat.value) * k;
    this.pulses = this.pulses.filter(p => c - p.t < 1.6);
    for (let i = 1; i < NZ; i++) { const v = this.vals[i], q = this.cur[i], u = U.uKG.value[i]; q.c.lerp(v.c, k * .6); q.k += (v.k - q.k) * k * .6; q.g += (v.g - q.g) * k * .6; const h = i === this.sel ? 1 : i === this.hov ? .55 : 0; q.h = (q.h || 0) + (h - (q.h || 0)) * k * 1.4; let p = 0; for (const s of this.pulses) if (s.z === i) { const t = (c - s.t) / 1.6; p += Math.sin(Math.min(1, t * 1.15) * Math.PI) * (1 - t) * (1 + .35 * Math.sin(t * 22)) * 1.7; } u.set(q.k, q.g, q.h, p); }
    U.uDim.value += ((this.wireT ? 1 : 0) - U.uDim.value) * k; const w = this.scanning ? .30 : 0; this.wa = this.wa || 0; this.wa += ((this.wireT ? .42 : 0) - this.wa) * k; const full = this.wireT || (!this.scanning && this.wa > .004); this.wm.uniforms.a.value = Math.max(w, this.wa); this.wm.uniforms.full.value = full && !this.scanning ? 1 : 0; this.wire.visible = this.scanning || this.wa > .004; this.sp.visible = this.scanning; this.pl.visible = this.scanning; this.pm.uniforms.a.value = this.scanning ? .55 : 0; this.pl.position.y = this.scan;
    this.eyeM.forEach(e => { e.visible = this.view !== 'xray' && this.scan > e.position.y; });
    if (this.view === 'wire') { this.mat.envMapIntensity = 1; }
  }
  draw() {
    const z = this.zoom, D = this.D / z, c = this.cam, ty = .845 + (this.fy - .845) * clamp((z - 1) / .9, 0, 1); const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch); const vis = 2 * Math.tan(c.fov * Math.PI / 360) * D, off = this.cy * vis, sx = this.shift * vis * c.aspect;
    c.position.set(sx + this.ox, ty + off + sp * D + this.oy, cp * D); c.lookAt(sx, ty + off, 0); c.updateMatrixWorld();
    this.dustM.uniforms.t.value = this.clock; const wf = (this.wf = (this.wf || 0) + 1); if (this.resting || wf % 2 || !this.wall.done) { this.wall.field(this.reduced ? 3 : this.clock, this.ox * 1.2 + this.yaw * .015 + this.shift * .2, this.oy * 1.2); this.wall.done = 1; }
    this.r.render(this.scene, c); if (this.q > .6) this.glow.run(); this.o.onFrame?.();
  }
  /** the figure alone on a clear ground, seen from the front. Drawn once on black and once as a white shape, which gives clean soft edges */
  snap(h = 820) {
    if (!this.ready || this.scanning || this.scan < 2 || this.view || this.sel || this.dn > 0 || this.wa > .01 || this.mode !== 'status' || !this.w) return null;
    return this.cut(-.16, h);
  }
  cut(turn, h) {
    const c = this.cam, r = this.r, off = [], S = this.scene, V = r.domElement, W = V.width, H = V.height, yaw = this.fig.rotation.y, z = 2.04 / 2 / Math.tan(c.fov * Math.PI / 360) * Math.max(1, 1.02 / 2.04 / c.aspect), take = () => { r.render(S, c); const k = document.createElement('canvas'); k.width = W; k.height = H; const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(V, 0, 0); return [k, g, g.getImageData(0, 0, W, H)]; };
    for (const o of S.children) if (o !== this.fig && !o.isLight && o.visible) { o.visible = false; off.push(o); }
    for (let i = 1; i < NZ; i++) this.U.uKG.value[i].z = this.U.uKG.value[i].w = 0;
    this.fig.rotation.y = turn; c.position.set(0, .92, z); c.lookAt(0, .92, 0); c.updateMatrixWorld(); r.setClearColor(0); const [k, g, a] = take(); S.overrideMaterial = this.white ??= new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }); const b = take()[2]; S.overrideMaterial = null;
    r.setClearColor(0x08080a); for (const o of off) o.visible = true; this.fig.rotation.y = yaw; this.draw();
    let x0 = W, x1 = 0, y0 = H, y1 = 0; const A = a.data, B = b.data; for (let i = 0; i < A.length; i += 4) { const m = B[i]; A[i + 3] = m; if (!m) continue; if (m < 255) for (let j = 0; j < 3; j++) A[i + j] = Math.min(255, A[i + j] * 255 / m); if (m > 20) { const p = i >> 2, x = p % W, y = p / W | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 - x0 < 20 || y1 - y0 < 60) return null; g.putImageData(a, 0, 0); const w = x1 - x0 + 1, t = y1 - y0 + 1, q = Math.min(1, h / t), o = document.createElement('canvas'); o.width = Math.round(w * q); o.height = Math.round(t * q); const og = o.getContext('2d'); og.imageSmoothingQuality = 'high'; og.drawImage(k, x0, y0, w, t, 0, 0, o.width, o.height); return o;
  }
  /** a picture of the figure with its own colours, turned `yaw`, for a sheet. The live figure is left as it was */
  lit(vals, yaw, h = 460) {
    if (!this.ready || this.view || !this.w) return null; if (this.scanning || this.scan < 2) this.show(); // a guide opened before the scan ended
    const U = this.U; U.uScan.value = 9; this.wire.visible = this.sp.visible = this.pl.visible = false; const kept = this.cur.map((q, i) => [q.c.clone(), U.uKG.value[i].clone()]), dim = U.uDim.value, heat = U.uHeat.value, done = U.uDone.value;
    for (let i = 1; i < NZ; i++) { const v = vals[ZONES[i]]; if (v) { this.cur[i].c.set(v.c); U.uKG.value[i].set(v.k, v.g || 0, 0, 0); } } U.uDim.value = U.uHeat.value = U.uDone.value = 0;
    const o = this.cut(yaw, h); kept.forEach(([c, g], i) => { this.cur[i].c.copy(c); U.uKG.value[i].copy(g); }); U.uDim.value = dim; U.uHeat.value = heat; U.uDone.value = done; this.draw(); this.wake(); return o && o.toDataURL('image/png');
  }
  dispose() { this.dead = true; this.stop(); for (const [t, n, f, o] of this.L) t.removeEventListener(n, f, o); this.scene.traverse(o => { o.geometry?.dispose(); if (o.material) for (const m of [].concat(o.material)) { for (const k of ['map', 'normalMap']) m[k]?.dispose?.(); m.dispose(); } }); for (const k of ['uZone', 'uMask', 'uDet']) this.U?.[k].value?.dispose(); this.xm?.dispose(); this.env.dispose(); this.glow.dispose(); this.wall.dispose(); this.r.dispose(); }
}
