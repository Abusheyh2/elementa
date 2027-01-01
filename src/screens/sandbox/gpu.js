// Draws the powder world on the graphics card (WebGL 2), from the one number per pixel that engine.cpp packs. The colors are those of
// paint.js, the painter for computers without a usable graphics card: a change there belongs here too.
// Three passes: the glow (one pixel per air cell), the dots (one pixel per dot), and both together at the size of the screen.
import { createPalette, HEAT, HOT, FLAME, PH } from './paint.js';
import { VIEW } from './engine.js';

const VERTEX = `#version 300 es
out vec2 at; void main() { at = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.); gl_Position = vec4(at * 2. - 1., 0., 1.); }`;

const LOOKS = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D;
uniform usampler2D pic; uniform sampler2D materials, ramps, tint; uniform int view;
in vec2 at; out vec4 color;
vec3 rgb(float r, float g, float b) { return vec3(r, g, b) / 255.; }
vec3 ramp(int row, int i) { return texelFetch(ramps, ivec2(i, row), 0).rgb; }
// color of a dot, and in shine the light it gives to the air around it
vec3 dot_(uint p, out vec3 shine) {
  int m = int(p & 255u), t = int(p >> 8 & 1023u), extra = int(p >> 18 & 255u), charge = int(p >> 28);
  vec4 base = texelFetch(materials, ivec2(m, 0), 0), own = texelFetch(materials, ivec2(m, 1), 0);
  int look = int(base.a * 255. + .5), kind = int(own.a * 255. + .5); shine = vec3(0.);
  if (look == 3) { if (extra == 255) { shine = rgb(150., 190., 255.) * .5; return rgb(214., 232., 255.); } shine = rgb(255., 200., 90.) * .35; return extra > 16 ? rgb(255., 255., 216.) : extra > 8 ? rgb(255., 220., 96.) : rgb(255., 144., 40.); }
  if (look == 2) {
    vec4 f = texelFetch(materials, ivec2(t & 255, 2), 0);
    if (f.a > .5) { shine = f.rgb * .14; return f.rgb * (.55 + min(.45, float(extra) / 40.)); }
    shine = rgb(255., 130., 40.) * .14; return (t & 512) != 0 ? rgb(255., 255., 244.) : ramp(2, min(39, extra));
  }
  float s = (kind & 1) != 0 ? .03 : (kind & 2) != 0 ? .05 : .1; vec3 v = min(vec3(1.), base.rgb * (1. - s + float(p >> 26 & 3u) * s * .7));
  if (charge > 0) { bool wet = (kind & 1) != 0; shine = rgb(255., 240., 120.) * (wet ? .02 : .1) * float(charge) / 16.; vec3 c = rgb(255., 255., 150.); return charge > 6 ? (wet ? mix(v, c, .4) : c) : v; }
  if (look == 4 && extra > 0) { shine = rgb(255., 225., 140.) * .5; return rgb(255., 244., 190.); }
  if (look == 5 && extra > 0) return rgb(112., 214., 92.);
  if (look == 6 && extra > 0) return ramp(3, extra);
  if (look == 7 && extra > 0) { shine = own.rgb * .3; return own.rgb; }
  if ((kind & 4) != 0) { shine = rgb(255., 90., 20.) * .07; return mix(v, ramp(1, min(399, t * 4 / 5)), .55); }
  if (t > 97 && (kind & 2) == 0) { float f = min(1., float(t * 8 - 776) / 500.); shine = rgb(255., 110., 40.) * .07 * f; return mix(v, ramp(1, min(399, t * 4 / 5)), f); }
  if ((kind & 8) != 0) { shine = own.rgb * .06; return mix(v, own.rgb, .4); }
  return v;
}`;

const GLOW = `${LOOKS}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy) * 4; vec3 sum = vec3(0.), one;
  for (int i = 0; i < 16; i++) { uint p = texelFetch(pic, c + ivec2(i & 3, i >> 2), 0).r; if ((p & 255u) != 0u) { dot_(p, one); sum += one; } }
  color = vec4(min(sum, 1.), 1.);
}`;

const DOTS = `${LOOKS}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy); uint p = texelFetch(pic, c, 0).r; bool dot = (p & 255u) != 0u; vec3 v, none;
  if (view == ${VIEW.heat}) { v = ramp(0, min(599, int(p >> 8 & 1023u))); if (!dot) v *= .35; }
  else if (view == ${VIEW.air}) {
    float q = texelFetch(tint, c / 4, 0).r * 24.; vec3 back = rgb(10., 13. + clamp(q, 0., 190.), 24. + clamp(-q, 0., 210.)), s = texelFetch(materials, ivec2(int(p & 255u), 0), 0).rgb; int kind = int(texelFetch(materials, ivec2(int(p & 255u), 1), 0).a * 255. + .5); s *= (kind & 1) != 0 ? .97 : (kind & 2) != 0 ? .95 : .9;
    v = (p >> 31) != 0u ? vec3(1.) : dot ? vec3(s.r * .6, back.g * .4 + s.g * .5, back.b * .4 + s.b * .5) : back;
  } else if (dot) v = dot_(p, none);
  else {
    float d = clamp(texture(tint, gl_FragCoord.xy / vec2(400., 224.)).r, -5., 5.), a = max(0., abs(d) - .06), f = a / (a + .8);
    v = d > 0. ? rgb(10. + 4. * f, 13. + 66. * f, 24. + 20. * f) : rgb(10. + 10. * f, 13. + 26. * f, 24. + 92. * f);
    v = mix(v, rgb(190., 214., 235.), float(p >> 8) / 255.);
  }
  color = vec4(v, 1.);
}`;

const SCREEN = `#version 300 es
precision highp float; uniform sampler2D dots, glow; uniform float shine; in vec2 at; out vec4 color;
void main() { vec2 p = vec2(at.x, 1. - at.y); vec3 v = texture(dots, p).rgb, g = texture(glow, p).rgb * shine; color = vec4(v + g - v * g, 1.); }`;

const WANTS = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' };      // low-power: the integrated card is plenty
/** Some browsers imitate a graphics card on the processor. That is slower than paint.js, so look at the name first, on a throw-away canvas. */
function realCard() {
  const gl = new OffscreenCanvas(1, 1).getContext('webgl2', { ...WANTS, failIfMajorPerformanceCaveat: true }); if (!gl) return false;
  const info = gl.getExtension('WEBGL_debug_renderer_info'), name = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER); gl.getExtension('WEBGL_lose_context')?.loseContext();
  return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

/** Returns draw(view, glow, k60), or null when this computer has no graphics card that is worth using. */
export function createGpu(canvas, M, sim, { anyway = false } = {}) {
  if (!anyway && !realCard()) return null;
  const gl = canvas.getContext('webgl2', WANTS); if (!gl) return null;
  const { W, H, mem, air: { AW, AH } } = sim; let set = null;

  function setup() {
    const program = (fragment) => {
      const p = gl.createProgram();
      for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) || gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join(''));
      gl.useProgram(p); ['pic', 'materials', 'ramps', 'tint', 'dots', 'glow'].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(p, n), i)); return p;
    };
    const texture = (unit, format, w, h, filter) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filter); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; };
    const target = (t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
    gl.bindVertexArray(gl.createVertexArray()); gl.disable(gl.DITHER);
    texture(0, gl.R32UI, W, H, gl.NEAREST);
    const { base, glow, flame } = createPalette(M, mem.look); texture(1, gl.RGBA8, 256, 3, gl.NEAREST); [base, glow, flame].forEach((row, y) => gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, row));
    texture(2, gl.RGBA8, 600, 4, gl.NEAREST); [HEAT, HOT, FLAME, PH].forEach((row, y) => gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, row.length, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(row.buffer)));
    texture(3, gl.R16F, AW, AH, gl.LINEAR);
    const dots = target(texture(4, gl.RGBA8, W, H, gl.NEAREST)), glows = target(texture(5, gl.RGBA8, AW, AH, gl.LINEAR));
    const passes = { glow: program(GLOW), dots: program(DOTS), screen: program(SCREEN) };
    return { dots, glows, passes, view: gl.getUniformLocation(passes.dots, 'view'), shine: gl.getUniformLocation(passes.screen, 'shine') };
  }
  const pass = (program, where, w, h) => { gl.useProgram(program); gl.bindFramebuffer(gl.FRAMEBUFFER, where); gl.viewport(0, 0, w, h); };

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); set = null; });
  canvas.addEventListener('webglcontextrestored', () => { set = setup(); });
  set = setup();

  return function draw(view, glow, k60) {
    if (!set) return;
    sim.picture(view, k60); const shine = glow && view === 'normal';
    gl.activeTexture(gl.TEXTURE0); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RED_INTEGER, gl.UNSIGNED_INT, mem.pic);
    if (view !== 'heat') { gl.activeTexture(gl.TEXTURE3); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, AW, AH, gl.RED, gl.FLOAT, mem.tint); }
    if (shine) { pass(set.passes.glow, set.glows, AW, AH); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    pass(set.passes.dots, set.dots, W, H); gl.uniform1i(set.view, VIEW[view]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    pass(set.passes.screen, null, canvas.width, canvas.height); gl.uniform1f(set.shine, shine ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
