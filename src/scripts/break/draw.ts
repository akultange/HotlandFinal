// The break, drawn (shape.ts). Between its edges it is black, and deep in it burns the club's red; the lower lip catches a
// little of the light that falls on the wall from above and the left, unevenly, as broken edges do. That light lies on the wall
// round it too, so that the dark wall shows the darker break; and beside where it stands open, the red. Where it has just gone,
// it is hot, and cools.
import { CORNER, GLOW, PIECE, type Shape } from './shape';

const LIGHT = 'const vec2 L=vec2(.42,.907); const float OPEN=170.;';
const PIECE_V = `#version 300 es
precision highp float;
layout(location=0) in vec2 c;
layout(location=1) in vec4 p; layout(location=2) in vec4 q; layout(location=3) in vec4 t; layout(location=4) in vec3 h;
uniform vec4 uView; // the canvas on the page: left, top, width, height
uniform float uS, uD, uK, uSide; // the scroll; points to a pixel; the size of things; which edge
${LIGHT}
vec4 on(vec2 x){ vec2 v=(x-uView.xy)/uView.zw; return vec4(v.x*2.-1.,1.-v.y*2.,0,1); }
`;
// the hair it is before it opens, and where it never does
const HAIR_V = `${PIECE_V}
out float vY, vE, vAge; out float vH;
void main(){
  float k=c.x*.5+.5, s=mix(t.x,t.y,k);
  vec2 d=p.zw-p.xy; float l=max(length(d),.001); d/=l;
  vH=mix(h.x,h.y,k); vE=mix(t.z,t.w,k); vAge=uS-s; float r=vH+1./uD; vY=c.y*r;
  gl_Position=min(t.x,t.y)>uS?vec4(2,2,2,1):on(mix(p.xy,p.zw,k)+d*c.x*.35/uD+vec2(-d.y,d.x)*vY);
}`;
const HAIR_F = `#version 300 es
precision highp float;
in float vY, vE, vAge, vH; uniform float uD, uGlow, uWarm; out vec4 o;
void main(){
  float a=clamp((vH-vY)*uD+.5,0.,1.)+clamp((vH+vY)*uD+.5,0.,1.)-1.; a=max(a,0.)*smoothstep(0.,16.,vAge);
  float hot=clamp(max(0.,vE-.55)*uGlow+exp(-max(vAge,0.)/70.)*uWarm*.7,0.,1.);
  o=vec4(vec3(.50,.035,.022)*hot*a,a*.94);
}`;
// between its edges
const GAP_V = `${PIECE_V}
out float vA, vE, vAge; flat out float vW, vR; flat out vec2 vN;
void main(){
  float k=c.x*.5+.5, s=mix(t.x,t.y,k), wide=smoothstep(0.,OPEN,uS-s), own=smoothstep(0.,OPEN,uS-.5*(t.x+t.y));
  vec2 d=normalize(p.zw-p.xy+1e-5), m=(q.xy+q.zw)*.5*own, x=mix(q.xy,q.zw,k)*wide;
  vW=d.x*m.y-d.y*m.x; vN=vec2(-d.y,d.x); vR=h.z; vE=mix(t.z,t.w,k); vAge=uS-s;
  float l=max(length(x),1e-3), lean=max(abs(vW)/max(length(m),1e-3),.2);
  float a=c.y*(.5+(1./uD)/(l*lean)); vA=a+.5;
  gl_Position=vW<.12/uD?vec4(2,2,2,1):on(mix(p.xy,p.zw,k)+x*a);
}`;
const GAP_F = `#version 300 es
precision highp float;
in float vA, vE, vAge; flat in float vW, vR; flat in vec2 vN; uniform float uD, uK, uGlow, uWarm; out vec4 o;
${LIGHT}
void main(){
  float a=vA*vW, b=(1.-vA)*vW; // how far from either edge
  float in_=clamp(a*uD+.5,0.,1.)+clamp(b*uD+.5,0.,1.)-1.; if(in_<=0.) discard;
  // the broken face under the lip that looks up at the light
  float thick=mix(.35,1.5,vR)*uK;
  float lit=max(0.,-dot(vN,L))*smoothstep(thick,0.,a)+max(0.,dot(vN,L))*smoothstep(thick,0.,b);
  vec3 col=vec3(.30,.30,.305)*lit*mix(.2,1.,fract(vR*7.3));
  // the red: far down between them, where there is room to see it
  float near=min(a,b)/uK, room=smoothstep(.9,2.8,vW/uK), hot=clamp(vE*uGlow*room+exp(-max(vAge,0.)/170.)*uWarm*mix(.45,1.,room),0.,1.3);
  col+=hot*(vec3(.62,.045,.028)*smoothstep(.25,1.5,near)+vec3(.20,.010,.008))+hot*hot*vec3(.42,.16,.09)*smoothstep(1.,2.6,near);
  o=vec4(min(col,1.)*in_,in_);
}`;
// its edges, on the wall's face
const LIP_V = `${PIECE_V}
out float vY, vE, vAge; flat out float vR, vF, vO;
void main(){
  float k=c.x*.5+.5, s=mix(t.x,t.y,k);
  vec2 A=p.xy+q.xy*.5*uSide*smoothstep(0.,OPEN,uS-t.x), B=p.zw+q.zw*.5*uSide*smoothstep(0.,OPEN,uS-t.y);
  vec2 d=normalize(B-A+1e-5), n=vec2(-d.y,d.x)*uSide;
  vF=dot(n,L); vR=fract(h.z*(uSide>0.?1.:3.7)); vE=mix(t.z,t.w,k); vAge=uS-s; vO=length(q.xy+q.zw)*.5;
  float r=2.4*uK; vY=(c.y*.5+.5)*(r+.5/uD)-.5/uD;
  gl_Position=min(t.x,t.y)>uS?vec4(2,2,2,1):on(mix(A,B,k)+d*c.x*.25/uD+n*vY);
}`;
const LIP_F = `#version 300 es
precision highp float;
in float vY, vE, vAge; flat in float vR, vF, vO; uniform float uD, uK, uGlow, uWarm; out vec4 o;
void main(){
  float thick=mix(.15,.95,vR*vR)*uK, in_=clamp((thick-vY)*uD+.5,0.,1.)*clamp(vY*uD+1.,0.,1.);
  float open=smoothstep(0.,170.,vAge)*smoothstep(.2,1.6,vO/uK);
  float lit=max(0.,vF)*mix(.1,1.,fract(vR*11.7))*open;
  float hot=clamp(vE*uGlow+exp(-max(vAge,0.)/170.)*uWarm,0.,1.3)*smoothstep(0.,60.,vAge);
  float a=in_*lit*.34;
  o=vec4(vec3(.46,.465,.47)*a+vec3(.30,.02,.013)*max(0.,hot-.35)*exp(-max(vY,0.)/(.7*uK)),a);
}`;
// the light on the wall round it, the red beside it, the dust along it: soft, so in a small picture of their own
const SHINE_V = `#version 300 es
layout(location=0) in vec2 c;
layout(location=1) in vec4 p; layout(location=2) in vec4 t; layout(location=3) in vec2 r;
uniform vec4 uView; uniform float uS, uK; out vec2 vP; flat out vec4 vA; flat out float vL; out float vE, vAge;
void main(){ vec2 d=p.zw-p.xy; float l=max(length(d),.001); d/=l; float R=90.*uK, k=c.x*.5+.5;
  vA=p; vL=r.y; vE=mix(t.z,t.w,k)*r.x; vAge=uS-mix(t.x,t.y,k); vP=mix(p.xy,p.zw,k)+d*c.x*R+vec2(-d.y,d.x)*c.y*R;
  vec2 v=(vP-uView.xy)/uView.zw; gl_Position=min(t.x,t.y)>uS?vec4(2,2,2,1):vec4(v.x*2.-1.,1.-v.y*2.,0,1); }`;
const SHINE_F = `#version 300 es
precision highp float;
in vec2 vP; flat in vec4 vA; flat in float vL; in float vE, vAge; uniform float uK, uGlow, uWarm; out vec4 o;
void main(){ vec2 a=vA.xy, d=vA.zw-a; float t=clamp(dot(vP-a,d)/max(dot(d,d),.001),0.,1.), y=length(vP-a-d*t)/uK;
  float hot=clamp(vE*uGlow+exp(-max(vAge,0.)/170.)*uWarm,0.,1.3)*smoothstep(0.,60.,vAge);
  float open=smoothstep(0.,170.,vAge), end=smoothstep(90.,45.,y);
  o=vec4(hot*exp(-y/5.5)*end,hot*exp(-y/19.)*end,open*exp(-y/4.5)*end,vL*open*exp(-y*y/1500.)*end); }`;
const LAY_V = `#version 300 es
layout(location=0) in vec2 c; out vec2 v; void main(){ v=c*.5+.5; gl_Position=vec4(c,0,1); }`;
const LAY_F = `#version 300 es
precision highp float;
in vec2 v; uniform sampler2D uPic; out vec4 o;
// a wall this dark has a dozen steps from black: each point goes to one step or the next by chance, so no step shows
float by(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))))-.5; }
void main(){ vec4 g=texture(uPic,v); if(g.r+g.g+g.b+g.a<.004){ o=vec4(0); return; }
  float d=by(gl_FragCoord.xy);
  o=vec4(max(vec3(0),vec3(.038)*g.a+vec3(.36,.020,.014)*g.r*.30+vec3(.26,.012,.010)*g.g*.20+d/255.),max(0.,g.b*.30+d*.083*step(.004,g.b))); }`;
// the bare plaster along it: rough at the scale of its sand
const BIT_V = `#version 300 es
layout(location=0) in vec4 p; uniform vec4 uView; uniform float uS; out float vL, vIn; out vec2 vP;
void main(){ vL=p.z; vP=p.xy; vIn=smoothstep(0.,50.,uS-p.w); vec2 v=(p.xy-uView.xy)/uView.zw; gl_Position=p.w>uS?vec4(2,2,2,1):vec4(v.x*2.-1.,1.-v.y*2.,0,1); }`;
const BIT_F = `#version 300 es
precision highp float;
in float vL, vIn; in vec2 vP; uniform float uK; out vec4 o;
float at(ivec2 p){ uvec2 q=uvec2(p)*uvec2(1597334673u,3812015801u); uint h=(q.x^q.y)*1597334673u; h^=h>>15; return float((h*2246822519u)>>8)/16777215.; }
float sand(vec2 p){ ivec2 i=ivec2(floor(p)); vec2 f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(at(i),at(i+ivec2(1,0)),f.x),mix(at(i+ivec2(0,1)),at(i+ivec2(1,1)),f.x),f.y); }
void main(){ vec2 p=vP/uK; float r=sand(p*.55)*.4+sand(p*1.5+31.)*.35+sand(p*3.4+77.)*.4;
  float l=clamp(vL*(.38+1.12*r)+.05*(r-.55),0.,1.);
  o=vec4(mix(vec3(.028),vec3(.47,.47,.468),l)*vIn,vIn); }`;

export interface Pen {
  /** Another break (the page or the window changed). */
  load(shape: Shape & { big: number }): void;
  size(w: number, h: number, dpr: number): void;
  /** The break as far as `s`, the canvas standing at `top` on the page; how much of the red comes through where it has cooled,
   *  and how warm it is where it has just gone. */
  draw(s: number, top: number, glow: number, warm: number): void;
  dispose(): void;
}

export function pen(canvas: HTMLCanvasElement, lost: () => void): Pen | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: devicePixelRatio < 2, // finer screens need none: only the splinters ask for it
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
  const hair = build(HAIR_V, HAIR_F),
    gap = build(GAP_V, GAP_F),
    lip = build(LIP_V, LIP_F),
    shine = build(SHINE_V, SHINE_F),
    lay = build(LAY_V, LAY_F),
    bit = build(BIT_V, BIT_F);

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
  const pieces = many(PIECE, [4, 4, 4, 3]),
    glows = many(GLOW, [4, 4, 2]),
    whole = many(1, []);
  whole.load(new Float32Array(1));
  const bits = gl.createVertexArray(),
    bitsOwn = gl.createBuffer();
  let nBits = 0;
  gl.bindVertexArray(bits);
  gl.bindBuffer(gl.ARRAY_BUFFER, bitsOwn);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

  const soft = gl.createTexture(),
    into = gl.createFramebuffer();
  let W = 0,
    H = 0,
    w = 0,
    h = 0,
    D = 1,
    k = 1;
  const SOFT = 4; // the small picture: a point to so many
  return {
    load(shape) {
      k = shape.big;
      pieces.load(shape.pieces);
      glows.load(shape.glows);
      gl.bindBuffer(gl.ARRAY_BUFFER, bitsOwn);
      gl.bufferData(gl.ARRAY_BUFFER, shape.splinters, gl.STATIC_DRAW);
      nBits = shape.splinters.length / CORNER;
    },
    size(nw, nh, dpr) {
      w = nw;
      h = nh;
      D = dpr;
      W = canvas.width = Math.round(w * dpr);
      H = canvas.height = Math.round(h * dpr);
      gl.bindTexture(gl.TEXTURE_2D, soft);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        Math.ceil(w / SOFT) * 2,
        Math.ceil(h / SOFT) * 2,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null,
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, into);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, soft, 0);
    },
    draw(s, top, glow, warm) {
      const use = ({ p, u }: ReturnType<typeof build>) => {
        gl.useProgram(p);
        gl.uniform4f(u.uView, 0, top, w, h);
        gl.uniform1f(u.uS, s);
        gl.uniform1f(u.uD, D);
        gl.uniform1f(u.uK, k);
        gl.uniform1f(u.uGlow, glow);
        gl.uniform1f(u.uWarm, warm);
        return u;
      };
      gl.enable(gl.BLEND);
      gl.clearColor(0, 0, 0, 0);
      // the light and the dust, each place once: where two stretches meet, the stronger
      gl.bindFramebuffer(gl.FRAMEBUFFER, into);
      gl.viewport(0, 0, Math.ceil(w / SOFT) * 2, Math.ceil(h / SOFT) * 2);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.blendEquation(gl.MAX);
      use(shine);
      glows.draw();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindTexture(gl.TEXTURE_2D, soft);
      use(lay);
      whole.draw();
      use(bit);
      gl.bindVertexArray(bits);
      if (nBits) gl.drawArrays(gl.TRIANGLES, 0, nBits);
      const u = use(lip);
      for (const side of [-1, 1]) {
        gl.uniform1f(u.uSide, side);
        pieces.draw();
      }
      use(hair);
      pieces.draw();
      use(gap);
      pieces.draw();
    },
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
