// Topographic "contour map" background.
// Simplex noise is split into bands with fract(), and thin lines are drawn
// where the bands meet. The lines bulge around the cursor, and a warm glow
// sits behind the floating dishes like a heat lamp over the pass.

varying vec2 vUv;

uniform float uTime;
uniform float uAspect;
uniform vec2  uMouse;       // -1..1, already smoothed in JS
uniform float uSpeed;       // how fast the pointer is moving 0..1
uniform vec2  uGlowCenter;  // 0..1 screen position of the dishes
uniform vec3  uColorBg;
uniform vec3  uColorLine;
uniform vec3  uColorGlow;

// 3D simplex noise - Ashima Arts / Stefan Gustavson (MIT licence)
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g  = step(x0.yzx, x0.xyz);
  vec3 l  = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j  = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x  = x_ * ns.x + ns.yyyy;
  vec4 y  = y_ * ns.x + ns.yyyy;
  vec4 h  = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

void main() {
  vec2 uv = vUv;
  uv.x *= uAspect;

  // Cursor bulge - stronger while the mouse is moving
  vec2 mouse = uMouse * 0.5 + 0.5;
  mouse.x *= uAspect;
  float cursor = clamp(1.0 - distance(mouse, uv) * 2.2, 0.0, 1.0) * (0.25 + uSpeed);

  // Slowly warp the noise so the lines drift
  float warp = snoise(vec3(uv * 0.6, uTime * 0.02)) * 0.5 + 0.5;
  vec2 p = (uv + cursor * 0.18 + warp * 0.35) * 1.6;
  float n = (snoise(vec3(p, uTime * 0.05)) * 0.5 + 0.5) * 9.0;

  // Anti-aliased iso-lines where n crosses a whole number
  float bands = fract(n);
  float d = min(bands, 1.0 - bands);
  float line = 1.0 - smoothstep(0.0, fwidth(n) * 1.2, d);

  // Warm glow behind the dishes
  vec2 glowPos = uGlowCenter;
  glowPos.x *= uAspect;
  float glow = smoothstep(0.75, 0.0, distance(uv, glowPos));

  vec3 lineColor = mix(uColorLine, uColorGlow, glow * 0.45 + cursor * 0.35);
  vec3 color = mix(uColorBg, lineColor, line * (0.55 + glow * 0.45));
  color += uColorGlow * glow * glow * 0.12;

  // Darken the edges a little so the content stands out
  float vignette = smoothstep(1.25, 0.35, distance(vUv, vec2(0.5)));
  color *= 0.7 + 0.3 * vignette;

  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
