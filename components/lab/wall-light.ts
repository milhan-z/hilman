import { LAMP } from "@/lib/wall/sheet";

/** How the wall is lit: its colour, and how much light there is where. */
export interface Look {
  wall: [number, number, number];
  /** Light from everywhere, light from the lamp, how dark the corners get, how far the picture is opened. */
  ambient: number;
  lamp: number;
  corners: number;
  open: number;
  /** For a projector: the picture fades to nothing at its edges, in parts of its width. */
  edge: number;
}

export const LOOKS: Record<"light" | "dark" | "projector", Look> = {
  light: { wall: [0.98, 0.965, 0.933], ambient: 0.34, lamp: 0.72, corners: 0.25, open: 1.25, edge: 0 },
  // The same wall at night, with one lamp left on.
  dark: { wall: [0.93, 0.9, 0.855], ambient: 0.1, lamp: 0.68, corners: 0.58, open: 1.12, edge: 0 },
  projector: { wall: [1, 0.99, 0.965], ambient: 0.16, lamp: 0.86, corners: 0.1, open: 1.2, edge: 0.07 },
};

const VERTEX = `#version 300 es
out vec2 at;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  at = vec2(p.x, 1.0 - p.y);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

// The map is coarse, about four pixels a cell, so it is read through a cubic
// B-spline: a curve, where plain filtering would show the cells as facets.
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D map;
uniform vec2 cells;
uniform vec3 toLamp;
uniform vec3 wall;
uniform vec4 light;
uniform float edge;
uniform float dot_;
in vec2 at;
out vec4 colour;

float grain(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec4 cell(vec2 uv) {
  vec2 p = uv * cells - 0.5;
  vec2 f = fract(p);
  p -= f;
  vec2 g = 1.0 - f;
  vec2 w0 = g * g * g / 6.0;
  vec2 w3 = f * f * f / 6.0;
  vec2 w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
  vec2 w2 = 1.0 - w0 - w1 - w3;
  vec2 a = w0 + w1;
  vec2 b = w2 + w3;
  vec2 lo = (p - 0.5 + w1 / a) / cells;
  vec2 hi = (p + 1.5 + w3 / b) / cells;
  return a.y * (a.x * texture(map, vec2(lo.x, lo.y)) + b.x * texture(map, vec2(hi.x, lo.y)))
       + b.y * (a.x * texture(map, vec2(lo.x, hi.y)) + b.x * texture(map, vec2(hi.x, hi.y)));
}

void main() {
  vec4 c = cell(at);
  vec2 px = floor(gl_FragCoord.xy / dot_);
  float g = grain(px);
  vec2 rough = vec2(g - grain(px + vec2(1.0, 0.0)), g - grain(px + vec2(0.0, 1.0))) * 0.05;
  vec3 n = normalize(vec3(-c.yz * 1.25 + rough, 1.0));
  float direct = max(0.0, dot(n, toLamp)) * (0.1 + 0.9 * c.w);
  float bounced = max(0.0, dot(n, normalize(vec3(0.7, 0.35, 0.6)))) * 0.12;
  vec2 off = at - vec2(0.38, 0.32);
  float lit = (light.x * c.x + bounced * c.x * (light.x / 0.34) + light.y * direct) * light.w;
  lit *= max(0.0, 1.0 - light.z * dot(off * off, vec2(2.0, 1.7)));
  lit = lit < 0.55 ? lit : 0.55 + 0.45 * (1.0 - exp((0.55 - lit) / 0.45));
  vec3 shade = wall * lit + (grain(px + 91.0) - 0.5) / 128.0;
  if (edge > 0.0) {
    vec2 near = min(at, 1.0 - at) / vec2(edge, edge * cells.x / cells.y);
    shade *= smoothstep(0.0, 1.0, min(1.0, near.x)) * smoothstep(0.0, 1.0, min(1.0, near.y));
  }
  colour = vec4(shade, 1.0);
}`;

/** Draws the map from lib/wall/sheet as a lit wall, or says it cannot here. */
export function createLight(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) {
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  }
  const at = (name: string) => gl.getUniformLocation(program, name);
  const where = { cells: at("cells"), toLamp: at("toLamp"), wall: at("wall"), light: at("light"), edge: at("edge"), dot: at("dot_") };
  gl.uniform3f(where.toLamp, ...LAMP);

  return {
    draw(map: Float32Array, w: number, h: number, look: Look, dot: number) {
      if (gl.isContextLost()) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, map);
      gl.uniform2f(where.cells, w, h);
      gl.uniform3f(where.wall, ...look.wall);
      gl.uniform4f(where.light, look.ambient, look.lamp, look.corners, look.open);
      gl.uniform1f(where.edge, look.edge);
      gl.uniform1f(where.dot, dot);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    /** Hands the graphics memory back at once instead of whenever. */
    stop: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
