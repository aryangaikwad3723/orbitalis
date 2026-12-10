// Sun shaders as TypeScript strings — avoids GLSL loader configuration issues

export const sunVertexShader = /* glsl */ `
uniform float uTime;
uniform float uNoiseScale;
uniform float uDisplacement;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vPosition;
varying float vDisplacement;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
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

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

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
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

void main() {
  vUv = uv;
  vNormal = normalize(normalMatrix * normal);

  float slowTime = uTime * 0.15;
  vec3 noisePos = position * uNoiseScale + slowTime;

  float noise = snoise(noisePos) * 0.5
              + snoise(noisePos * 2.0) * 0.25
              + snoise(noisePos * 4.0) * 0.125;

  vDisplacement = noise;

  vec3 displaced = position + normal * noise * uDisplacement;
  vPosition = displaced;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
}
`;

export const sunFragmentShader = /* glsl */ `
uniform float uTime;
uniform vec3 uColorCore;
uniform vec3 uColorMid;
uniform vec3 uColorEdge;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vPosition;
varying float vDisplacement;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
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

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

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
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

void main() {
  float viewDot = clamp(abs(dot(vNormal, vec3(0.0, 0.0, 1.0))), 0.0, 1.0);
  float limb = 1.0 - viewDot;
  float limbDark = pow(viewDot, 0.55);

  float slowTime = uTime * 0.09;
  vec3 p = vPosition * 3.0;

  // True smooth organic plasma granulation (no contour ridges or vector rings)
  float g1 = snoise(p + vec3(slowTime, -slowTime * 0.4, 0.0)) * 0.5 + 0.5;
  float g2 = snoise(p * 2.7 - vec3(0.0, slowTime * 0.8, slowTime * 0.3)) * 0.5 + 0.5;
  float g3 = snoise(p * 6.5 + vec3(slowTime * 1.1, 0.0, -slowTime * 0.7)) * 0.5 + 0.5;
  float g4 = snoise(p * 14.0 - slowTime * 0.6) * 0.5 + 0.5;

  float plasma = pow(g1 * 0.42 + g2 * 0.30 + g3 * 0.18 + g4 * 0.10, 1.15);
  float hotCell = smoothstep(0.58, 0.92, plasma);
  float sunspots = smoothstep(0.32, 0.12, g1 * 0.75 + g2 * 0.25);

  vec3 spotCol = vec3(0.32, 0.05, 0.0);
  vec3 col = mix(uColorMid * 0.88, uColorCore, plasma);
  col = mix(col, uColorEdge * 0.9, smoothstep(0.25, 0.95, pow(limb, 1.35)));
  col = mix(col, spotCol, sunspots * 0.55 * limbDark);

  // Subtle HDR active chromosphere brightness on center face + glowing solar limb
  col += vec3(1.15, 0.88, 0.52) * hotCell * 0.36 * limbDark;
  col += uColorMid * pow(limb, 2.8) * 0.75;

  float pulse = 0.98 + 0.02 * sin(uTime * 0.6);
  gl_FragColor = vec4(col * pulse, 1.0);
}
`;

export const sunCoronaVertexShader = /* glsl */ `
varying vec3 vNormal;
varying vec3 vViewDir;

void main() {
  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vViewDir = normalize(-mvPos.xyz);
  gl_Position = projectionMatrix * mvPos;
}
`;

export const sunCoronaFragmentShader = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uTime;

varying vec3 vNormal;
varying vec3 vViewDir;

void main() {
  // BackSide sphere: dot approaches 0 at silhouette, smooth radial + rayed coronal glow
  float facing = clamp(abs(dot(normalize(vNormal), normalize(vViewDir))), 0.0, 1.0);
  float angle = atan(vNormal.y, vNormal.x);
  float rays = 0.85 + 0.15 * sin(angle * 7.0 + uTime * 0.35) * cos(angle * 11.0 - uTime * 0.22);
  float intensity = pow(facing, 4.2) * rays;
  gl_FragColor = vec4(uColor * (0.9 + 0.3 * facing), intensity * uOpacity);
}
`;

export const sunFlareVertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  // Billboard quad facing camera in view space, scaling from object origin
  vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vec3 scaleVec = vec3(
    length(modelMatrix[0].xyz),
    length(modelMatrix[1].xyz),
    1.0
  );
  mvCenter.xy += position.xy * scaleVec.xy;
  gl_Position = projectionMatrix * mvCenter;
}
`;

export const sunFlareFragmentShader = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
uniform float uOcclusion;

varying vec2 vUv;

void main() {
  vec2 d = (vUv - 0.5) * 2.0;
  float r = length(d);
  if (r > 1.0) discard;

  float a = atan(d.y, d.x);
  float smoothEdge = smoothstep(1.0, 0.35, r);
  float radial = exp(-r * 6.2) * 0.5;
  float anamorphic = exp(-abs(d.y) * 28.0) * exp(-abs(d.x) * 2.8) * 0.32;
  float spikes = pow(abs(cos(a * 3.0 + uTime * 0.02)), 24.0) * exp(-r * 4.2) * 0.2;

  float alpha = clamp((radial + anamorphic + spikes) * smoothEdge * uOcclusion, 0.0, 0.85);
  gl_FragColor = vec4(uColor * 1.12, alpha);
}
`;
