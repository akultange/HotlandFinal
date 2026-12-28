// The break, drawn. First its depth, piece by piece, then the light on that depth: a groove in a plain wall, lit from
// above and from the left, so that its lower lip catches the light and its upper one is in the dark. Where it has just gone, the
// club's red shows in it, and cools.
import { CHIP, PIECE, type Break } from './path';

const NOISE = `
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y); }
// straight between its points, not round: a break has corners
vec2 tri(vec2 p){ float s=(p.x+p.y)*.36602540378; vec2 i=floor(p+s); float t=(i.x+i.y)*.2113248654; vec2 f=p-(i-t);
  vec2 o=f.x>f.y?vec2(1,0):vec2(0,1); vec2 b=f-o+.2113248654, c=f-1.+2.*.2113248654;
  // the point's share of each corner of its triangle
  vec2 e0=o-.2113248654, e1=vec2(1.-2.*.2113248654); float d=e0.x*e1.y-e1.x*e0.y;
  float u=(f.x*e1.y-e1.x*f.y)/d, v=(e0.x*f.y-f.x*e0.y)/d;
  return h2(i)*(1.-u-v)+h2(i+o)*u+h2(i+1.)*v-.5; }`;

const CUT_V = `#version 300 es
layout(location=0) in vec2 c;
layout(location=1) in vec4 p; layout(location=2) in vec4 q; layout(location=3) in float k;
uniform vec4 uView; // the canvas on the page: left, top, width, height
uniform float uS, uPad;
out vec2 vP; flat out vec4 vA, vB; flat out float vK;
void main(){
  vA=p; vB=q; vK=k;
  vec2 d=p.zw-p.xy; float l=max(length(d),.001); d/=l;
  float r=max(q.x,q.y)*.5+uPad;
  vP=mix(p.xy,p.zw,c.x*.5+.5)+d*c.x*r+vec2(-d.y,d.x)*c.y*r;
  vec2 v=(vP-uView.xy)/uView.zw;
  // not gone yet: nothing to draw
  gl_Position=min(q.z,q.w)>uS?vec4(2,2,2,1):vec4(v.x*2.-1.,1.-v.y*2.,0,1);
}`;
const CUT_F = `#version 300 es
precision highp float;
in vec2 vP; flat in vec4 vA, vB; flat in float vK;
uniform float uS, uK, uWarm, uLit; // the size of things; the heat where it has just gone, and at the name
out vec4 o;
${NOISE}
void main(){
  vec2 z=vP/uK;
  // the break's own jagged line: big corners, then small ones
  vec2 q=vP+(tri(z/19.)*8.5+tri(z/6.3+17.)*3.2+tri(z/2.3+41.)*1.1)*uK;
  vec2 a=vA.xy, d=vA.zw-a; float t=clamp(dot(q-a,d)/max(dot(d,d),.001),0.,1.);
  float far=length(q-(a+d*t));
  float s=mix(vB.z,vB.w,t);
  float age=uS-s; if(age<0.) discard;
  float open=smoothstep(0.,vK<0.?120.:190.,age);
  float w=mix(vB.x,vB.y,t)*(.16+.84*open);
  float e=w*.5;
  // grains gone from its edges
  float g=n1(z/3.1+7.); e+=max(0.,g-.62)*2.6*min(1.,w/(2.2*uK))*uK*open;
  // an edge that is sharp here and crumbled there
  float soft=mix(.55,3.4*uK,pow(n1(z/23.),2.))*min(1.,w/(1.5*uK));
  float deep=1.-smoothstep(max(0.,e-.45),e+.45+soft,far);
  deep*=min(1.,w/.62);
  float hot=exp(-age/150.)*uWarm*(vK<0.?.5:.9);
  if(vK>=0.) hot=max(hot,(1.-smoothstep(10.,210.,vK/uK))*uLit);
  o=vec4(deep,0.,deep>.02?hot*smoothstep(.1,.8,deep):0.,1.);
}`;
const CHIP_V = `#version 300 es
layout(location=0) in vec2 c;
layout(location=1) in vec4 p; layout(location=2) in float s;
uniform vec4 uView; uniform float uS;
out vec2 vP; flat out vec4 vC; flat out float vAge;
void main(){ vC=p; vAge=uS-s; vP=p.xy+c*p.z*1.7; vec2 v=(vP-uView.xy)/uView.zw;
  gl_Position=s>uS?vec4(2,2,2,1):vec4(v.x*2.-1.,1.-v.y*2.,0,1); }`;
const CHIP_F = `#version 300 es
precision highp float;
in vec2 vP; flat in vec4 vC; flat in float vAge; uniform float uK;
out vec4 o;
${NOISE}
void main(){
  vec2 z=vP/uK; vec2 d=vP-vC.xy+(tri(z/8.+3.)*7.+tri(z/3.+9.)*2.6)*uK*min(1.,vC.z/(8.*uK));
  d*=mat2(cos(vC.x),-sin(vC.x),sin(vC.x),cos(vC.x)); d.y*=1.5;
  float r=vC.z*(.55+.45*smoothstep(0.,40.,vAge));
  float in_=1.-smoothstep(r-.7,r+.7,length(d));
  // its floor: rough, deeper towards one side
  mat2 m=mat2(.8,.6,-.6,.8);
  float f=vC.w*(.62+.16*n1(z*m/1.7)+.22*n1(m*z/4.3+5.)+.24*n1(z/9.+2.)+.2*d.x/vC.z);
  o=vec4(0.,in_*f,0.,1.);
}`;
const LIT_V = `#version 300 es
layout(location=0) in vec2 c; out vec2 v; void main(){ v=c*.5+.5; gl_Position=vec4(c,0,1); }`;
const LIT_F = `#version 300 es
precision highp float;
in vec2 v; uniform sampler2D uCut; uniform vec2 uPx; uniform vec4 uView; uniform float uK, uD;
out vec4 o;
${NOISE}
float dep(vec2 p){ vec4 c=texture(uCut,p); return max(c.r,c.g*.62); }
// the depth seen from far, without the squares of a small picture made large
vec4 far(vec2 p, float l){ vec2 s=vec2(textureSize(uCut,int(l))); p=p*s-.5; vec2 f=fract(p); p-=f;
  vec2 f2=f*f,f3=f2*f,w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3;
  vec2 g0=w0+w1,g1=w2+w3,a=(p-.5+w1/g0)/s,b=(p+1.5+w3/g1)/s;
  return (textureLod(uCut,vec2(a.x,a.y),l)*g0.x+textureLod(uCut,vec2(b.x,a.y),l)*g1.x)*g0.y
        +(textureLod(uCut,vec2(a.x,b.y),l)*g0.x+textureLod(uCut,vec2(b.x,b.y),l)*g1.x)*g1.y; }
void main(){
  vec4 w5=far(v,5.);
  if(w5.r+w5.g<.0008){ o=vec4(0.); return; }
  vec4 c=texture(uCut,v), w3=textureLod(uCut,v,3.);
  vec2 z=vec2(uView.x+v.x*uView.z,uView.y+(1.-v.y)*uView.w)/uK;
  // the slope of the wall there, from the depth round it (the picture's y runs up)
  vec2 u=uPx*uD;
  float l=dep(v-vec2(u.x,0.)), r=dep(v+vec2(u.x,0.)), t=dep(v+vec2(0.,u.y)), b=dep(v-vec2(0.,u.y));
  vec2 g=vec2(r-l,b-t); // deeper to the right, deeper below
  // the wall's own grain shows where it is broken, and dies away from there
  float near=smoothstep(0.,.16,w3.r+w3.g*.4+far(v,4.).r*.8);
  vec2 gr=(vec2(n1(z*.9+3.),n1(z*.9+31.))-.5)*.34+(vec2(n1(z*.31),n1(z*.31+9.))-.5)*.2;
  // the plate stands a little proud along the break
  vec2 q=uPx*uD*20.;
  vec2 wg=vec2(far(v+vec2(q.x,0.),5.).r-far(v-vec2(q.x,0.),5.).r,far(v-vec2(0.,q.y),5.).r-far(v+vec2(0.,q.y),5.).r);
  // light from above, a little from the left: a slope faces it, or away
  vec2 L=vec2(.42,.9);
  float lip=dot(g,L)*-1.; // + the lower lip, - the upper
  float grain=dot(gr,L)*near;
  float void_=smoothstep(.35,.95,c.r);
  float up=max(0.,lip)*.62+max(0.,grain)*.10;
  float down=max(0.,-lip)*.95+max(0.,-grain)*.22;
  float plate=dot(wg,L)*-1.;
  float hi=min(.5,up)*(1.-void_)+max(0.,plate)*.16*(1.-void_);
  float sh=min(.85,down+near*.16+max(0.,-plate)*.7)*(1.-void_);
  // a chip's floor: raw, in its own shade
  float raw=smoothstep(.05,.2,c.g)*(1.-void_);
  sh=mix(sh,min(.85,sh+.22),raw);
  // in the break itself: black
  float a=mix(sh,.98,void_);
  vec3 col=vec3(.80,.83,.86)*hi;
  // the red deep in it, away from both lips
  float hot=c.b, in_=min(min(dep(v+u*vec2(.6,1.7)),dep(v-u*vec2(.6,1.7))),min(dep(v+u*vec2(1.7,-.6)),dep(v-u*vec2(1.7,-.6))));
  float core=smoothstep(.45,1.,in_)*(.6+.4*n1(z/7.));
  col+=(vec3(.20,.008,.006)*void_+vec3(.66,.045,.03)*core)*hot*sqrt(hot);
  // and on the wall beside it
  float halo=w3.b*.55+far(v,4.).b*.9+w5.b*1.1;
  col+=vec3(.60,.03,.02)*halo*(.35+hi*3.)*(1.-void_)*.8;
  o=vec4(col,a);
}`;

export interface Pen {
  /** Another break (the page or the window changed); `k`: the size of things on it. */
  load(br: Break, k: number): void;
  size(w: number, h: number, dpr: number): void;
  /** The break as far as `s`, the canvas standing at `top` on the page; how warm it is where it has just gone, and how lit
   *  at the name. */
  draw(s: number, top: number, warm: number, lit: number): void;
  dispose(): void;
}

export function pen(canvas: HTMLCanvasElement, lost: () => void): Pen | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: 'low-power',
  });
  if (!gl) return null;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost();
  });
  const build = (vs: string, fs: string) => {
    const p = gl.createProgram();
    for (const [kind, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error(
        [gl.getProgramInfoLog(p), ...(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s))].join('\n'),
      );
    const u: Record<string, WebGLUniformLocation | null> = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const { name } = gl.getActiveUniform(p, i)!;
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  };
  const cut = build(CUT_V, CUT_F),
    chip = build(CHIP_V, CHIP_F),
    lit = build(LIT_V, LIT_F);

  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  /** A square, drawn once for each run of `stride` numbers, which are its own, in parts. */
  const many = (stride: number, parts: number[]) => {
    const vao = gl.createVertexArray(),
      own = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, own);
    let from = 0;
    parts.forEach((n, i) => {
      gl.enableVertexAttribArray(i + 1);
      gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, stride * 4, from * 4);
      gl.vertexAttribDivisor(i + 1, 1);
      from += n;
    });
    let n = 0;
    return {
      load(data: Float32Array) {
        gl.bindBuffer(gl.ARRAY_BUFFER, own);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        n = data.length / stride;
      },
      draw() {
        if (!n) return;
        gl.bindVertexArray(vao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      },
    };
  };
  const pieces = many(PIECE, [4, 4, 1]),
    chips = many(CHIP, [4, 1]),
    whole = many(1, []);
  whole.load(new Float32Array(1));

  const depth = gl.createTexture(),
    into = gl.createFramebuffer();
  let W = 0,
    H = 0,
    w = 0,
    h = 0,
    D = 1,
    k = 1;
  return {
    load(br, size) {
      k = size;
      pieces.load(br.pieces);
      chips.load(br.chips);
    },
    size(nw, nh, dpr) {
      w = nw;
      h = nh;
      D = dpr;
      W = canvas.width = Math.round(w * dpr);
      H = canvas.height = Math.round(h * dpr);
      gl.bindTexture(gl.TEXTURE_2D, depth);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, into);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, depth, 0);
      gl.viewport(0, 0, W, H);
    },
    draw(s, top, warm, end) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, into);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      // where two pieces meet, the deeper one
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      gl.useProgram(cut.p);
      gl.uniform4f(cut.u.uView, 0, top, w, h);
      gl.uniform1f(cut.u.uS, s);
      gl.uniform1f(cut.u.uK, k);
      gl.uniform1f(cut.u.uPad, 13 * k);
      gl.uniform1f(cut.u.uWarm, warm);
      gl.uniform1f(cut.u.uLit, end);
      pieces.draw();
      gl.useProgram(chip.p);
      gl.uniform4f(chip.u.uView, 0, top, w, h);
      gl.uniform1f(chip.u.uS, s);
      gl.uniform1f(chip.u.uK, k);
      chips.draw();
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, depth);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.useProgram(lit.p);
      gl.uniform2f(lit.u.uPx, 1 / W, 1 / H);
      gl.uniform1f(lit.u.uD, Math.max(1, D * 0.8));
      gl.uniform4f(lit.u.uView, 0, top, w, h);
      gl.uniform1f(lit.u.uK, k);
      whole.draw();
    },
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
