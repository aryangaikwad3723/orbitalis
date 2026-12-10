// Custom GLSL shaders for planets, atmospheres, Earth day/night,
// Jupiter storm shear, Saturn real analytical ring & planet shadows, and comet plumes.

export const atmosphereVertexShader = /* glsl */ `
varying vec3 vNormalWorld;
varying vec3 vWorldPos;

void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  vNormalWorld = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const atmosphereFragmentShader = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uSunPos;
uniform float uIntensity;
uniform float uPower;

varying vec3 vNormalWorld;
varying vec3 vWorldPos;

void main() {
  vec3 N = normalize(vNormalWorld);
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  vec3 sunDir = normalize(uSunPos - vWorldPos);

  // BackSide outer shell (~1.09R): dot(N, viewDir) is 0 at vacuum edge and ~-0.41 tangent to planet limb.
  // Smooth bell decays strictly to 0 at the outer boundary, eliminating any hard ring edge.
  float limbT = clamp(-dot(N, viewDir) / 0.42, 0.0, 1.0);
  float scatter = pow(limbT, uPower);

  float sunFactor = smoothstep(-0.28, 0.65, dot(N, sunDir));
  float alpha = scatter * uIntensity * (0.18 + 0.82 * sunFactor);

  gl_FragColor = vec4(uColor * (0.75 + 0.55 * sunFactor), clamp(alpha, 0.0, 0.9));
}
`;

export const earthVertexShader = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalWorld;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  vNormalWorld = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const earthFragmentShader = /* glsl */ `
uniform sampler2D uDayMap;
uniform sampler2D uNightMap;
uniform sampler2D uCloudsMap;
uniform float uHasClouds;
uniform float uCloudOffset;
uniform vec3 uSunPos;
uniform float uSpectral;
uniform float uSpectrumBand;

varying vec2 vUv;
varying vec3 vNormalWorld;
varying vec3 vWorldPos;

void main() {
  vec3 N = normalize(vNormalWorld);
  vec3 L = normalize(uSunPos - vWorldPos);
  vec3 V = normalize(cameraPosition - vWorldPos);

  float rawDot = dot(N, L);
  float dayMix = smoothstep(-0.14, 0.16, rawDot);

  vec3 albedoDay = texture2D(uDayMap, vUv).rgb;
  // Mask ocean specular highlights strictly to water (blue > land/deserts)
  float oceanMask = smoothstep(0.015, 0.11, albedoDay.b - max(albedoDay.r, albedoDay.g) * 0.88);

  // Subtle continental relief along the day-night terminator
  float landMask = 1.0 - oceanMask;
  float termWeight = mix(0.15, 1.0, smoothstep(0.55, 0.0, rawDot)) * landMask;
  if (termWeight > 0.02) {
    float luma = dot(albedoDay, vec3(0.299, 0.587, 0.114));
    vec3 dPosX = dFdx(vWorldPos);
    vec3 dPosY = dFdy(vWorldPos);
    vec3 r1 = cross(dPosY, N);
    vec3 r2 = cross(N, dPosX);
    float det = dot(dPosX, r1);
    if (abs(det) > 0.000001) {
      vec3 surfGrad = sign(det) * (dFdx(luma) * r1 + dFdy(luma) * r2);
      N = normalize(abs(det) * N - (0.14 * termWeight) * surfGrad);
    }
  }

  float ndotl = dot(N, L);
  // Real-time cloud shadow projection onto Earth's surface
  float cloudShadow = 1.0;
  if (uHasClouds > 0.5 && rawDot > -0.05) {
    vec2 shadowUv = vec2(fract(vUv.x - uCloudOffset + 0.0035), clamp(vUv.y + 0.0018, 0.0, 1.0));
    float cloudDensity = texture2D(uCloudsMap, shadowUv).r;
    cloudShadow = 1.0 - smoothstep(0.25, 0.85, cloudDensity) * 0.34 * smoothstep(-0.05, 0.35, rawDot);
  }

  vec3 dayColor = albedoDay * (0.02 + 1.08 * max(ndotl, 0.0) * cloudShadow);
  vec3 nightColor = texture2D(uNightMap, vUv).rgb * (1.55 + uSpectral * 1.15);

  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), 48.0) * 0.28 * oceanMask * max(ndotl, 0.0) * cloudShadow;
  dayColor += vec3(0.88, 0.94, 1.0) * spec;

  if (uSpectral > 0.01) {
    vec3 thermalDay = mix(dayColor * 0.6, vec3(0.18, 0.55, 0.95) * oceanMask + vec3(0.95, 0.55, 0.18) * (1.0 - oceanMask), 0.55);
    dayColor = mix(dayColor, thermalDay * (0.35 + max(ndotl, 0.0)), uSpectral);
  }

  // Rayleigh twilight band along terminator
  float twilight = smoothstep(-0.22, 0.0, rawDot) * (1.0 - smoothstep(0.0, 0.22, rawDot));
  vec3 color = mix(nightColor, dayColor, dayMix);
  color += vec3(0.95, 0.45, 0.15) * twilight * (0.12 + uSpectral * 0.14);

  // Atmospheric rim
  float rim = pow(1.0 - max(dot(normalize(vNormalWorld), V), 0.0), 3.6);
  color += vec3(0.32, 0.62, 1.0) * rim * (0.18 + 0.55 * dayMix + uSpectral * 0.35);

  // Global Observatory Wavelength Bands (1=IR JWST, 2=X-Ray, 3=Radio)
  if (uSpectrumBand > 0.5 && uSpectrumBand < 1.5) {
    float heat = clamp(0.35 + (1.0 - oceanMask) * 0.45 + (1.0 - dayMix) * 0.15, 0.0, 1.0);
    color = mix(vec3(0.12, 0.05, 0.22), vec3(1.0, 0.48, 0.12), heat) * (0.45 + 0.7 * dayMix);
  } else if (uSpectrumBand >= 1.5 && uSpectrumBand < 2.5) {
    float auroraEdge = pow(rim, 1.4);
    color = vec3(0.05, 0.14, 0.32) * (0.2 + 0.5 * dayMix) + vec3(0.22, 0.85, 1.0) * auroraEdge * 1.4;
  } else if (uSpectrumBand >= 2.5) {
    float grid = abs(sin(vUv.x * 62.8)) < 0.06 || abs(sin(vUv.y * 31.4)) < 0.06 ? 1.0 : 0.0;
    color = vec3(0.04, 0.12, 0.2) + vec3(0.14, 0.82, 0.92) * (rim * 0.85 + grid * 0.22);
  }

  gl_FragColor = vec4(color, 1.0);
}
`;

export const jupiterVertexShader = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalWorld;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  vNormalWorld = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const jupiterFragmentShader = /* glsl */ `
uniform sampler2D uMap;
uniform float uTime;
uniform vec3 uSunPos;
uniform float uSpectral;
uniform float uSpectrumBand;
uniform vec4 uMoonShadows[3];

varying vec2 vUv;
varying vec3 vNormalWorld;
varying vec3 vWorldPos;

float moonEclipseShadow(vec3 pWorld, vec3 toSun, vec4 moonSphere) {
  if (moonSphere.w <= 0.001) return 1.0;
  vec3 toMoon = moonSphere.xyz - pWorld;
  float proj = dot(toMoon, toSun);
  if (proj <= 0.0) return 1.0;
  float perpSq = max(0.0, dot(toMoon, toMoon) - proj * proj);
  float dist = sqrt(perpSq);
  float r = moonSphere.w * 1.08;
  return smoothstep(r * 0.58, r * 1.32, dist);
}

void main() {
  // Differential zonal jet-stream shear by latitude
  float lat = (vUv.y - 0.5) * 3.14159;
  float bandSpeed = sin(lat * 7.0) * 0.012 + cos(lat * 3.0) * 0.004;
  vec2 uv = vec2(fract(vUv.x + uTime * bandSpeed), vUv.y);

  // Subtle vortex swirl near the Great Red Spot region (~lat -22 deg)
  vec2 grsCenter = vec2(0.54, 0.37);
  vec2 delta = uv - grsCenter;
  delta.x *= 1.8;
  float dist = length(delta);
  if (dist < 0.09) {
    float swirl = (1.0 - dist / 0.09) * 0.55;
    float a = swirl * sin(uTime * 0.35 + dist * 40.0) * 0.18;
    float cs = cos(a);
    float sn = sin(a);
    uv = grsCenter + vec2(delta.x * cs - delta.y * sn, delta.x * sn + delta.y * cs) / vec2(1.8, 1.0);
  }

  vec3 albedo = texture2D(uMap, uv).rgb;
  vec3 N = normalize(vNormalWorld);
  vec3 L = normalize(uSunPos - vWorldPos);
  vec3 V = normalize(cameraPosition - vWorldPos);

  float ndotl = max(dot(N, L), 0.0);
  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);

  // Real-time Galilean moon eclipse umbra/penumbra transits
  float eclipse = 1.0;
  if (ndotl > 0.0) {
    eclipse *= moonEclipseShadow(vWorldPos, L, uMoonShadows[0]);
    eclipse *= moonEclipseShadow(vWorldPos, L, uMoonShadows[1]);
    eclipse *= moonEclipseShadow(vWorldPos, L, uMoonShadows[2]);
  }

  if (uSpectral > 0.01) {
    float bandHeat = dot(albedo, vec3(0.45, 0.35, 0.2));
    vec3 falseUv = mix(vec3(0.08, 0.18, 0.58), vec3(1.0, 0.45, 0.12), smoothstep(0.25, 0.8, bandHeat));
    albedo = mix(albedo, falseUv, uSpectral);
  }

  vec3 color = albedo * (0.02 + (1.08 + uSpectral * 0.35) * ndotl * eclipse)
    + vec3(0.85, 0.65, 0.42) * rim * (0.04 + 0.3 * ndotl);

  if (uSpectrumBand > 0.5 && uSpectrumBand < 1.5) {
    float glow = dot(albedo, vec3(0.5, 0.35, 0.15));
    color = mix(vec3(0.14, 0.05, 0.24), vec3(1.0, 0.52, 0.14), smoothstep(0.2, 0.78, glow)) * (0.65 + 0.55 * ndotl);
  } else if (uSpectrumBand >= 1.5 && uSpectrumBand < 2.5) {
    float polarX = pow(abs(N.y), 4.0);
    color = vec3(0.06, 0.1, 0.24) * (0.2 + 0.5 * ndotl) + vec3(0.55, 0.32, 1.0) * (polarX * 1.2 + rim * 0.6);
  } else if (uSpectrumBand >= 2.5) {
    float belt = exp(-pow(N.y * 3.5, 2.0));
    color = vec3(0.03, 0.1, 0.18) + vec3(0.18, 0.86, 0.96) * (belt * 0.42 + rim * 0.75);
  }

  gl_FragColor = vec4(color, 1.0);
}
`;

export const saturnBodyVertexShader = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalWorld;
varying vec3 vWorldPos;
varying vec3 vLocalPos;

void main() {
  vUv = uv;
  vLocalPos = position;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  vNormalWorld = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const saturnBodyFragmentShader = /* glsl */ `
uniform sampler2D uMap;
uniform sampler2D uRingMap;
uniform vec3 uSunPos;
uniform vec3 uRingNormalWorld;
uniform vec3 uPlanetCenterWorld;
uniform float uRingInnerRadius;
uniform float uRingOuterRadius;
uniform float uSpectral;
uniform float uSpectrumBand;
uniform vec4 uMoonShadows[3];

varying vec2 vUv;
varying vec3 vNormalWorld;
varying vec3 vWorldPos;
varying vec3 vLocalPos;

void main() {
  vec3 albedo = texture2D(uMap, vUv).rgb;
  if (uSpectral > 0.01) {
    float polarHex = smoothstep(0.7, 0.96, abs(normalize(vLocalPos).y));
    float l = dot(albedo, vec3(0.3, 0.5, 0.2));
    vec3 falseCol = mix(vec3(0.12, 0.24, 0.62), vec3(0.98, 0.72, 0.24), smoothstep(0.25, 0.78, l));
    falseCol = mix(falseCol, vec3(0.45, 0.95, 0.88), polarHex * 0.65);
    albedo = mix(albedo, falseCol, uSpectral);
  }
  vec3 N = normalize(vNormalWorld);
  vec3 L = normalize(uSunPos - vWorldPos);
  vec3 V = normalize(cameraPosition - vWorldPos);

  float ndotl = max(dot(N, L), 0.0);

  // Analytical ray-plane intersection from planet point toward Sun onto the ring plane
  float ringShadow = 1.0;
  float denom = dot(L, uRingNormalWorld);
  if (abs(denom) > 0.0001 && ndotl > 0.0) {
    float t = dot(uPlanetCenterWorld - vWorldPos, uRingNormalWorld) / denom;
    if (t > 0.0) {
      vec3 hit = vWorldPos + L * t;
      float r = length(hit - uPlanetCenterWorld);
      if (r >= uRingInnerRadius && r <= uRingOuterRadius) {
        float u = (r - uRingInnerRadius) / (uRingOuterRadius - uRingInnerRadius);
        float ringAlpha = texture2D(uRingMap, vec2(u, 0.5)).a;
        ringShadow = 1.0 - clamp(ringAlpha * 0.85, 0.0, 0.85);
      }
    }
  }

  float moonShadow = 1.0;
  if (ndotl > 0.0) {
    for (int i = 0; i < 3; i++) {
      vec4 ms = uMoonShadows[i];
      if (ms.w > 0.001) {
        vec3 toM = ms.xyz - vWorldPos;
        float pr = dot(toM, L);
        if (pr > 0.0) {
          float d = sqrt(max(0.0, dot(toM, toM) - pr * pr));
          float mr = ms.w * 1.1;
          moonShadow *= smoothstep(mr * 0.6, mr * 1.35, d);
        }
      }
    }
  }

  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.4);
  vec3 color = albedo * (0.018 + 1.08 * ndotl * ringShadow * moonShadow)
    + vec3(0.9, 0.82, 0.58) * rim * (0.03 + 0.26 * ndotl);

  if (uSpectrumBand > 0.5 && uSpectrumBand < 1.5) {
    float heat = dot(albedo, vec3(0.4, 0.4, 0.2));
    color = mix(vec3(0.14, 0.06, 0.24), vec3(1.0, 0.62, 0.18), smoothstep(0.2, 0.78, heat)) * (0.55 + 0.5 * ndotl * ringShadow);
  } else if (uSpectrumBand >= 1.5 && uSpectrumBand < 2.5) {
    color = vec3(0.06, 0.1, 0.22) * (0.25 + 0.5 * ndotl) + vec3(0.4, 0.8, 1.0) * rim * 0.9;
  } else if (uSpectrumBand >= 2.5) {
    color = vec3(0.03, 0.1, 0.18) + vec3(0.18, 0.84, 0.95) * (rim * 0.85 + 0.15 * ndotl);
  }

  gl_FragColor = vec4(color, 1.0);
}
`;

export const saturnRingVertexShader = /* glsl */ `
varying vec3 vWorldPos;
varying vec3 vLocalPos;

void main() {
  vLocalPos = position;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const saturnRingFragmentShader = /* glsl */ `
uniform sampler2D uRingMap;
uniform vec3 uSunPos;
uniform vec3 uPlanetCenterWorld;
uniform float uPlanetRadius;
uniform float uInnerRadius;
uniform float uOuterRadius;

varying vec3 vWorldPos;
varying vec3 vLocalPos;

void main() {
  float r = length(vLocalPos.xy);
  if (r < uInnerRadius || r > uOuterRadius) discard;

  float u = (r - uInnerRadius) / (uOuterRadius - uInnerRadius);
  vec4 tex = texture2D(uRingMap, vec2(u, 0.5));
  if (tex.a < 0.03) discard;

  // Analytical ray-sphere intersection to cast Saturn's shadow onto the rings
  vec3 toSun = normalize(uSunPos - vWorldPos);
  vec3 oc = vWorldPos - uPlanetCenterWorld;
  float b = dot(oc, toSun);
  float c = dot(oc, oc) - uPlanetRadius * uPlanetRadius;
  float h = b * b - c;

  float planetShadow = 1.0;
  // b < 0 means planet is between this ring point and the Sun
  if (h > 0.0 && b < 0.0) {
    float edgeDist = sqrt(h) / uPlanetRadius;
    planetShadow = mix(0.05, 1.0, smoothstep(0.06, 0.0, edgeDist));
  }

  // Forward scattering when looking toward the Sun (Cassini backlit effect)
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  float backScatter = pow(max(dot(-viewDir, toSun), 0.0), 4.0) * 0.45;

  vec3 lit = tex.rgb * (0.12 + 1.05 * planetShadow + backScatter * planetShadow);
  gl_FragColor = vec4(lit, tex.a * 0.94);
}
`;

export const texturedBodyVertexShader = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalWorld;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  vNormalWorld = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const texturedBodyFragmentShader = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uSunPos;
uniform vec3 uTint;
uniform float uBumpStrength;
uniform float uWrap;
uniform vec3 uRimColor;
uniform float uSpectral;
uniform float uSpectrumBand;

varying vec2 vUv;
varying vec3 vNormalWorld;
varying vec3 vWorldPos;

void main() {
  vec3 albedo = texture2D(uMap, vUv).rgb * uTint;
  if (uSpectral > 0.01) {
    float elev = dot(albedo, vec3(0.34, 0.50, 0.16));
    vec3 lowCol = vec3(0.09, 0.22, 0.68);
    vec3 midCol = vec3(0.14, 0.76, 0.58);
    vec3 highCol = vec3(0.98, 0.36, 0.12);
    vec3 mola = elev < 0.48
      ? mix(lowCol, midCol, smoothstep(0.18, 0.48, elev))
      : mix(midCol, highCol, smoothstep(0.48, 0.78, elev));
    albedo = mix(albedo, mola, uSpectral);
  }
  vec3 N = normalize(vNormalWorld);
  vec3 L = normalize(uSunPos - vWorldPos);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float rawDot = dot(N, L);

  // Terminator-weighted screen-space micro-bump avoids noisy grain in bright noon regions
  if (uBumpStrength > 0.001) {
    float termWeight = mix(0.22, 1.32, smoothstep(0.58, -0.04, rawDot));
    float luma = dot(albedo, vec3(0.299, 0.587, 0.114));
    vec3 dPosX = dFdx(vWorldPos);
    vec3 dPosY = dFdy(vWorldPos);
    vec3 r1 = cross(dPosY, N);
    vec3 r2 = cross(N, dPosX);
    float det = dot(dPosX, r1);
    float dHdx = dFdx(luma);
    float dHdy = dFdy(luma);
    if (abs(det) > 0.000001) {
      vec3 surfGrad = sign(det) * (dHdx * r1 + dHdy * r2);
      N = normalize(abs(det) * N - (uBumpStrength * termWeight) * surfGrad);
    }
  }

  float diff = clamp((dot(N, L) + uWrap) / (1.0 + uWrap), 0.0, 1.0);
  diff = pow(diff, 1.08);

  // Near-zero space night floor for real deep shadow contrast + subtle mineral silicate glint
  vec3 H = normalize(L + V);
  float regolithGlint = pow(max(dot(N, H), 0.0), 18.0) * 0.06 * uBumpStrength * max(rawDot, 0.0);
  vec3 color = albedo * (0.015 + 1.15 * diff) + vec3(1.0, 0.94, 0.86) * regolithGlint;

  // Grazing thin atmospheric limb on sunlit crescent
  float rim = pow(1.0 - max(dot(normalize(vNormalWorld), V), 0.0), 4.0);
  float sunLimb = smoothstep(-0.2, 0.5, rawDot);
  color += uRimColor * rim * sunLimb * 0.45;

  if (uSpectrumBand > 0.5 && uSpectrumBand < 1.5) {
    float l = dot(albedo, vec3(0.35, 0.45, 0.2));
    color = mix(vec3(0.16, 0.06, 0.26), vec3(1.0, 0.5, 0.14), smoothstep(0.18, 0.78, l)) * (0.5 + 0.65 * diff);
  } else if (uSpectrumBand >= 1.5 && uSpectrumBand < 2.5) {
    color = vec3(0.05, 0.1, 0.22) * (0.2 + 0.5 * diff) + vec3(0.42, 0.86, 1.0) * rim * 0.9;
  } else if (uSpectrumBand >= 2.5) {
    float grid = abs(sin(vUv.x * 56.5)) < 0.06 || abs(sin(vUv.y * 28.2)) < 0.06 ? 1.0 : 0.0;
    color = vec3(0.03, 0.09, 0.16) + vec3(0.16, 0.82, 0.92) * (rim * 0.8 + grid * 0.2);
  }

  gl_FragColor = vec4(color, 1.0);
}
`;

export const auroraVertexShader = /* glsl */ `
varying vec3 vLocalPos;
varying vec3 vNormalWorld;
varying vec3 vWorldPos;

void main() {
  vLocalPos = normalize(position);
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  vNormalWorld = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const auroraFragmentShader = /* glsl */ `
uniform vec3 uSunPos;
uniform float uTime;
uniform float uKp;

varying vec3 vLocalPos;
varying vec3 vNormalWorld;
varying vec3 vWorldPos;

void main() {
  // Polar geomagnetic auroral ovals centered around +/- 69 deg latitude
  float latAbs = abs(vLocalPos.y);
  float ovalCenter = mix(0.942, 0.885, clamp(uKp / 9.0, 0.0, 1.0));
  float ovalWidth = mix(0.022, 0.048, clamp(uKp / 9.0, 0.0, 1.0));
  float ring = exp(-pow((latAbs - ovalCenter) / ovalWidth, 2.0));
  if (ring < 0.01) discard;

  float lon = atan(vLocalPos.z, vLocalPos.x);
  float curtain = 0.55
    + 0.25 * sin(lon * 7.0 + uTime * 0.85 + vLocalPos.y * 12.0)
    + 0.20 * sin(lon * 13.0 - uTime * 1.25 + sin(lon * 3.0) * 2.5);
  curtain = pow(clamp(curtain, 0.0, 1.0), 1.4);

  // Brightest along night-side & dusk terminator where aurora stays visible from orbit
  vec3 N = normalize(vNormalWorld);
  vec3 L = normalize(uSunPos - vWorldPos);
  float nightBoost = smoothstep(0.28, -0.35, dot(N, L));

  vec3 emerald = vec3(0.18, 0.96, 0.62);
  vec3 violet = vec3(0.56, 0.34, 0.95);
  vec3 col = mix(emerald, violet, smoothstep(ovalCenter - ovalWidth, ovalCenter + ovalWidth, latAbs));

  float intensity = (0.22 + clamp(uKp, 0.0, 9.0) * 0.095) * ring * curtain * (0.22 + 0.78 * nightBoost);
  gl_FragColor = vec4(col, clamp(intensity, 0.0, 0.78));
}
`;
