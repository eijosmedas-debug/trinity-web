/* Drawn by the graphics card: the fine sand a broken screen turns into, and the portal between
   two games. ui.js calls TrinityVeil.sand(...) and TrinityVeil.portal(...). Both give null when
   the browser cannot do it, and then the game does without. */
(() => {
const NOISE = `
float hash(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
function setup(canvas, vertex, fragment, more) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, ...more });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, 'precision highp float;' + code); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const at = {}, u = n => at[n] ??= gl.getUniformLocation(program, n);
  return { gl, program, u, free() { gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}

/* The sand. Every grain is a soft dot about two pixels wide in the colour of the picture where it
   lay. It is let go when the wind reaches it, and neighbours follow the same currents, so that
   the sand moves in waves. Behind the grains drifts a thin haze of dust.
   canvas: W by H pixels; picture: a canvas with the colours; far: how far the wind has to go. */
function sand(canvas, picture, W, H, x0, y0, far) {
  const k = Math.min(2, devicePixelRatio || 1);
  canvas.width = W * k; canvas.height = H * k;
  const v = setup(canvas, `
    attribute vec2 home; attribute vec4 seed;
    uniform vec2 size, middle; uniform float far, time, blow, k, step_; uniform sampler2D picture;
    varying vec4 tint; varying float soft;
    void main(){
      float haze = step(1.5, seed.w), luck = fract(seed.w);
      vec2 off = home - middle; float d = length(off) + .001; vec2 out_ = off / d, side = vec2(-out_.y, out_.x);
      float edge = d + 26. * sin(home.x * .021 + home.y * .013) + 16. * sin(home.y * .034 - home.x * .017);
      float q = (-.35 + sqrt(.1225 + 2.6 * clamp(edge / far, 0., 1.))) / 1.3;
      float age = time - q * blow - seed.x * .16, life = mix(.72, 1.25, luck * luck) + haze * .15, u = age / life;
      if (age < 0. || u > 1.) { gl_Position = vec4(3.); gl_PointSize = 1.; tint = vec4(0.); soft = 0.; return; }
      float go = u * u * (1.6 - .6 * u);
      // Currents shared by the whole neighbourhood, in three sizes.
      vec2 flow = vec2(sin(home.y * .0090 + time * 1.7), cos(home.x * .0080 - time * 1.4)) * 120.
                + vec2(sin(home.y * .0230 - home.x * .0110 + time * 2.6), cos(home.x * .0210 + home.y * .0130 + time * 2.2)) * 52.
                + vec2(sin(home.x * .0610 + time * 4.), cos(home.y * .0570 - time * 3.6)) * 14.;
      float gust = 210. + 90. * sin(atan(off.y, off.x) * 5. + d * .006);
      vec2 p = home + out_ * gust * go * (.55 + .9 * seed.y) + side * 95. * go * sin(d * .010 + 1.) + flow * go
             + (seed.yz - .5) * vec2(120., 90.) * go * u + vec2(0., -70.) * go;
      gl_Position = vec4(p.x / size.x * 2. - 1., 1. - p.y / size.y * 2., 0., 1.);
      vec3 c = texture2D(picture, vec2(home.x / size.x, home.y / size.y)).rgb;
      if (haze > .5) {
        float s = mix(50., 130., seed.y) * (1. + u);
        gl_PointSize = s * k; soft = 0.; tint = vec4(mix(c, vec3(.80, .64, .44), .45), .085 * smoothstep(0., .25, u) * (1. - u));
      } else {
        float lit = smoothstep(0., .10, u) * (1. - smoothstep(.10, .55, u));      // the grains glint as they lift
        c = c * mix(1., .82 + .42 * seed.z, smoothstep(0., .1, u)) + vec3(.55, .40, .20) * lit * (.12 + .5 * step(.93, luck));
        float s = mix(step_ * 1.75, mix(1., 1.9, seed.z), smoothstep(0., .09, u));
        gl_PointSize = max(1.5, s * k); soft = 1.;
        tint = vec4(c, (1. - smoothstep(.45, 1., u)) * .95);
      }
      tint.rgb *= tint.a;
    }`, `
    varying vec4 tint; varying float soft;
    void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = mix(1., 1. - smoothstep(.5, 1., d), soft);
      if (tint.a < .09 && soft == 0.) a = exp(-d * d * 3.5) * step(d, 1.);
      gl_FragColor = tint * a; }`);
  if (!v) return null;
  const { gl, program, u } = v, grid = Math.max(1.7, Math.sqrt(W * H / 300000)), cols = Math.ceil(W / grid), rows = Math.ceil(H / grid), haze = W < 760 ? 260 : 520;
  const data = new Float32Array((cols * rows + haze) * 6), r = Math.random;
  let n = 0;
  for (let i = 0; i < haze; i++) { data.set([r() * W, r() * H, r(), r(), r(), 2 + r() * .999], n); n += 6; }
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    data[n++] = (x + .5) * grid + (r() - .5) * grid * .6; data[n++] = (y + .5) * grid + (r() - .5) * grid * .6;
    data[n++] = r(); data[n++] = r(); data[n++] = r(); data[n++] = r() * .999;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  for (const [name, size, from] of [['home', 2, 0], ['seed', 4, 8]]) { const a = gl.getAttribLocation(program, name); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, 24, from); }
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(u('size'), W, H); gl.uniform2f(u('middle'), x0, y0); gl.uniform1f(u('far'), far); gl.uniform1f(u('k'), k); gl.uniform1f(u('step_'), grid);
  const draw = (time, blow) => { gl.uniform1f(u('time'), time); gl.uniform1f(u('blow'), blow); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, data.length / 6); };
  draw(-1, 1);                                  // warm up, so that the first grain does not stutter
  return { draw, last: 1.4, count: cols * rows, free: v.free };
}

/* The portal: a whirl in the four suit colours round a white-hot heart. radius is in pixels;
   outside it there is only a glow. fall: how far you have fallen into it. */
function portal(W, H) {
  const canvas = document.createElement('canvas'), k = Math.min(1.25, devicePixelRatio || 1);
  canvas.width = W * k; canvas.height = H * k;
  const v = setup(canvas, 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }', NOISE + `
    uniform vec2 size, middle; uniform float radius, fall, time, heart, k;
    float smoke(vec3 p){ return noise(p) * .54 + noise(p * 2.03 + 7.) * .28 + noise(p * 4.1 + 3.) * .18; }
    vec3 suit(float a){ a = fract(a) * 4.; vec3 o = vec3(1., .48, .10), b = vec3(.25, .72, 1.), g = vec3(.22, .85, .36), r = vec3(.95, .20, .44);
      float f = smoothstep(.25, .75, fract(a)); return a < 1. ? mix(o, b, f) : a < 2. ? mix(b, g, f) : a < 3. ? mix(g, r, f) : mix(r, o, f); }
    void main(){
      vec2 p = vec2(gl_FragCoord.x / k, size.y - gl_FragCoord.y / k) - middle;
      float d = length(p) + .5, a = atan(p.y, p.x), x = d / radius, unit = min(size.x, size.y);
      float ragged = 1. + .055 * (smoke(vec3(cos(a) * 2.2, sin(a) * 2.2, time * 1.3)) - .5) * 2.;
      x /= ragged;
      float deep = log(d / unit + .02), spin = a + deep * 1.5 - time * 1.1;       // equal steps outwards look equally deep
      vec3 q = vec3(cos(spin) * 1.7, sin(spin) * 1.7, deep * 1.9 - fall);
      float n = smoke(q * 1.5 + smoke(q * 1.1) * 1.4), arms = .5 + .5 * sin(spin * 4. + n * 5.), thread = pow(1. - abs(2. * smoke(q * 2.6 + 11.) - 1.), 7.);
      vec3 c = mix(vec3(.05, .01, .10), suit(spin / 6.2832 + n * .22), pow(arms, 1.6) * (.25 + .9 * n));
      c += suit(spin / 6.2832 + .1) * thread * .75 + vec3(1., .9, .75) * thread * thread * .55;
      c *= .55 + .75 * smoothstep(1.3, .1, d / unit);
      float h = heart * unit; c += vec3(1., .93, .78) * (exp(-d * d / (h * h + 1.)) * 1.5 + .5 * h / (d + h) * exp(-d / (h * 3.5 + 1.)));
      float rim = exp(-pow((x - .97) * 13., 2.)), inside = 1. - smoothstep(.985, 1.01, x);
      vec3 ring = mix(vec3(1., .80, .42), suit(a / 6.2832 + time * .2), .45) * 1.25;
      c = c * inside + ring * rim * 1.3;
      float glow = (1. - inside) * exp(-(x - 1.) * 5.) * .75, alpha = clamp(max(inside, rim) + glow, 0., 1.);
      c += ring * glow * .8;
      gl_FragColor = vec4(min(c, vec3(1.)) , 1.) * alpha;
    }`, { preserveDrawingBuffer: true });
  if (!v) return null;
  const { gl, program, u } = v;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(u('size'), W, H); gl.uniform1f(u('k'), k);
  return { canvas, free: v.free, draw(x, y, s) { gl.uniform2f(u('middle'), x, y); for (const n of ['radius', 'fall', 'time', 'heart']) gl.uniform1f(u(n), s[n]); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
}
const FLAT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }', HEAD = NOISE + 'uniform vec2 size; uniform float k, time;';
/* One picture that fills the screen, painted by a fragment program: gives draw(numbers). */
function screen(W, H, fragment, picture, k = Math.min(1.25, devicePixelRatio || 1)) {
  const canvas = document.createElement('canvas'); canvas.width = W * k; canvas.height = H * k;
  const v = setup(canvas, FLAT, HEAD + fragment, { preserveDrawingBuffer: true });
  if (!v) return null;
  const { gl, program, u } = v;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  if (picture) {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [x, y] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, x, y);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture); } catch { v.free(); return null; }      // opened from the disk, a picture may be off limits
  }
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(u('size'), W, H); gl.uniform1f(u('k'), k);
  return { canvas, free: v.free, draw(s) { for (const [n, x] of Object.entries(s)) if (Array.isArray(x)) x.length > 2 ? gl.uniform3f(u(n), ...x) : gl.uniform2f(u(n), x[0], x[1]); else gl.uniform1f(u(n), x); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
}
/* Fire that eats its way outwards. front: how far it has come, in pixels, from from. Behind it lies what is burnt:
   nothing at all (bare: the picture underneath shows), or black coal. open: how far the coal has fallen away again. */
const BLAZE = `
    uniform vec2 from; uniform float front, open, bare;
    float smoke(vec3 p){ return noise(p) * .54 + noise(p * 2.03 + 7.) * .28 + noise(p * 4.1 + 3.) * .18; }
    float left(vec2 p){ return front - length((p - from) * vec2(1., 1.12)) + (smoke(vec3(p * .0075, 1.)) - .5) * 330. + (smoke(vec3(p * .034, 4.)) - .5) * 70.; }
    vec3 heat(float v){ return vec3(min(1., v * 2.1), pow(clamp(v, 0., 1.), 1.7) * .92, pow(clamp(v, 0., 1.), 5.) * .75); }
    void main(){
      vec2 p = vec2(gl_FragCoord.x / k, size.y - gl_FragCoord.y / k); float b = left(p);
      // Tongues: what burns a little below licks up over this spot.
      float n = smoke(vec3(p.x * .021, p.y * .014 + time * 2.6, time * .7)), m = smoke(vec3(p.x * .058, p.y * .035 + time * 4.6, 9. + time)), up = 0.;
      for (int i = 1; i < 6; i++) { float h = float(i) * 21.; float q = left(p + vec2((n - .5) * h * .9, h)); up = max(up, smoothstep(-8., 20., q) * (1. - smoothstep(60., 150., q)) * (1. - float(i) / 6.4)); }
      float here = smoothstep(-6., 14., b) * (1. - smoothstep(20., 170., b)), fire = clamp((max(here, up) * 1.55 - .34) * (.35 + 1.25 * n * (.55 + .9 * m)), 0., 1.2), burnt = smoothstep(0., 10., b);
      float rim = exp(-pow((b - 3.) / 7., 2.)), crack = pow(1. - abs(2. * smoke(vec3(p * .022, 3.)) - 1.), 22.), fresh = exp(-max(b, 0.) / 420.), glint = .6 + .4 * sin(time * 5. + n * 20.);
      vec3 coal = vec3(.035, .026, .024) * (.6 + .9 * smoke(vec3(p * .05, 8.))) + vec3(1., .32, .06) * crack * (.25 + .9 * fresh) * glint;
      float gone = open < 0. ? 0. : smoothstep(0., 9., open - length(p - from) + (smoke(vec3(p * .011, 12.)) - .5) * 260. + (smoke(vec3(p * .05, 14.)) - .5) * 50.), ash = open < 0. ? 0. : exp(-pow((open - length(p - from) + (smoke(vec3(p * .011, 12.)) - .5) * 260. + (smoke(vec3(p * .05, 14.)) - .5) * 50. + 5.) / 9., 2.));
      float solid = burnt * (1. - bare) * (1. - gone); vec3 c = coal * solid; float a = solid;
      vec3 f = heat(fire) + vec3(1., .72, .3) * rim * .9 + vec3(1., .45, .1) * ash; float fa = clamp(max(fire * 1.5, rim) + ash, 0., 1.) * (1. - gone * (1. - ash));
      c = c * (1. - fa * .85) + f * fa; a = max(a, fa);
      float hot = exp(-max(-b, 0.) / 80.) * step(b, 0.) * .38; c += vec3(1., .36, .08) * hot * (.6 + .7 * n) * (1. - a); a = max(a, hot * .4);
      gl_FragColor = vec4(min(c, vec3(1.)) , a);
    }`, blaze = (W, H) => screen(W, H, BLAZE);
/* A big program takes the graphics card a second or two to get ready the first time. ready() lets that happen in the
   background, well before it is needed; after that it starts at once. */
const known = new Map();
function ready(fragment = BLAZE) {
  if (!known.has(fragment)) known.set(fragment, prepare(fragment));
  return known.get(fragment);
}
const prepare = fragment => new Promise(done => {
  const c = document.createElement('canvas'); c.width = c.height = 2;
  const gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }), side = gl?.getExtension('KHR_parallel_shader_compile');
  if (!side) return done();
  const program = gl.createProgram();
  for (const [kind, code] of [[gl.VERTEX_SHADER, FLAT], [gl.FRAGMENT_SHADER, HEAD + fragment]]) { const s = gl.createShader(kind); gl.shaderSource(s, 'precision highp float;' + code); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program);
  const end = performance.now() + 20000, look = setInterval(() => { if (performance.now() < end && !gl.getProgramParameter(program, side.COMPLETION_STATUS_KHR)) return; clearInterval(look); gl.useProgram(program); gl.drawArrays(gl.TRIANGLES, 0, 3); setTimeout(() => { gl.getExtension('WEBGL_lose_context')?.loseContext(); done(); }, 40); }, 60);
});
window.TrinityVeil = { sand, portal, screen, blaze, ready };
})();
