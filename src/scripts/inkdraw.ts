// The live drawing (2026-12-16, Luka: "i dont like this transition when this comic art appears, i think better will
// be, drawing, like they are drawing in live effect"): a panel drawn on a canvas over it by its map, the moment the pen
// reaches each pixel (tools/inkfilm/drawmap.py), then handed back to the panel itself. Two kinds of panel:
//   ink   (the closing cards' Sin City panels): the panel's black is the stone; a pixel shows once its moment has passed,
//         the freshest ink a little lighter, as wet ink catches the light;
//   paper (the house rules' pen sketches, solid): the panel's dark sheet comes first, then its strokes are drawn on it.
// Without WebGL, drawLive answers false and the page shows the panel as it would have.
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const HEAD = 'precision mediump float;varying vec2 v;uniform sampler2D img,tm;uniform float t;const float soft=.035;void main(){vec4 c=texture2D(img,v);float k=texture2D(tm,v).r;float s=1.-smoothstep(t-soft,t,k);float pen=smoothstep(t-soft*3.,t-soft,k)*s;';
const FS_INK = HEAD + 'vec3 col=mix(c.rgb,vec3(1.),pen*.55);float a=c.a*s;gl_FragColor=vec4(col*a,a);}';
const FS_PAPER = HEAD + 'vec3 col=min(c.rgb*s*(1.+pen*.6),vec3(1.));float a=c.a*clamp(t/.08,0.,1.);gl_FragColor=vec4(col*a,a);}';

export const loadImage = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
  const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = rej; im.src = src;
});

interface Opts { paper?: boolean; ms?: number; onStart?: () => void }

/** Draws `im` on `cv` by its map `tm`; resolves true once drawn, false if it can't draw here. */
export async function drawLive(cv: HTMLCanvasElement, im: HTMLImageElement, tm: HTMLImageElement, opts: Opts = {}): Promise<boolean> {
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return false;
  const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.max(1, Math.min(im.naturalWidth, Math.round(r.width * dpr)));
  cv.height = Math.max(1, Math.min(im.naturalHeight, Math.round(r.height * dpr)));
  gl.viewport(0, 0, cv.width, cv.height);
  const sh = (type: number, src: string) => { const x = gl.createShader(type)!; gl.shaderSource(x, src); gl.compileShader(x); return x; };
  const pr = gl.createProgram()!;
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, opts.paper ? FS_PAPER : FS_INK)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  ([[im, 'img'], [tm, 'tm']] as const).forEach(([src, name], unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.uniform1i(gl.getUniformLocation(pr, name), unit);
  });
  const ut = gl.getUniformLocation(pr, 't');
  gl.clearColor(0, 0, 0, 0);
  const frame = (t: number) => { gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(ut, t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  frame(0);
  opts.onStart?.();
  // (the pen at once, slowing toward the end, where the colour comes)
  const D = opts.ms ?? 3200, t0 = performance.now();
  await new Promise<void>((done) => {
    const step = (now: number) => {
      const x = Math.min(1, (now - t0) / D);
      frame((1 - Math.pow(1 - x, 1.5)) * 1.04);
      if (x < 1) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  });
  return true;
}

/** Lets the canvas's GPU memory go and takes it out of the page, once the panel itself shows again. */
export const release = (cv: HTMLCanvasElement) => {
  (cv.getContext('webgl') as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext();
  cv.remove();
};
