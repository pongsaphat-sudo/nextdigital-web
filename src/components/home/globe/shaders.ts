/** GLSL for the home page globe. World space equals object space: the planet never moves, the camera does. */

export const groundVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vP;
  void main() {
    vUv = uv;
    vP = position;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }`;

export const surfaceFragment = /* glsl */ `
  uniform sampler2D tDay, tNight, tOcean, tCloud, tDetail, tGlow;
  uniform vec3 uSun; uniform vec4 uRegion;
  uniform float uTime, uClouds, uDetail, uDots, uMoon, uHasDetail;
  varying vec2 vUv; varying vec3 vP;

  // City lights redrawn as a dot matrix: dot size follows the real light data,
  // so it stays sharp at any zoom even though the source image does not.
  float dotMatrix(vec2 r) {
    vec2 grid = vec2(2600.0, 2200.0), g = r * grid, cell = floor(g), c = (cell + 0.5) / grid;
    float l = textureLod(tDetail, c, 0.0).r * (0.35 + 0.65 * textureLod(tGlow, c, 0.0).r);
    float radius = mix(0.09, 0.36, sqrt(l)), d = length(fract(g) - 0.5), aa = fwidth(g.x) * 0.9;
    return smoothstep(radius + aa, radius - aa, d) * (0.12 + 0.88 * l);
  }

  void main() {
    vec3 N = normalize(vP), V = normalize(cameraPosition - vP);
    float ndl = dot(N, uSun), ndv = max(dot(N, V), 0.0), cosLat = max(sqrt(1.0 - N.y * N.y), 0.05);
    vec3 E = normalize(vec3(N.z, 0.0, -N.x)), T = cross(N, E);

    vec3 day = texture2D(tDay, vUv).rgb;
    float ocean = texture2D(tOcean, vUv).r;
    // Bathymetry in the source is drawn very bright; calm it so water reads as water.
    day = mix(pow(day, vec3(0.92)) * 1.25, mix(vec3(dot(day, vec3(0.2, 0.5, 0.3))), day, 0.62) * vec3(0.34, 0.62, 0.70) + vec3(0.001, 0.007, 0.018), ocean);

    vec2 cuv = vUv + vec2(uTime * 0.00035, 0.0);
    float cloud = texture2D(tCloud, cuv).r * uClouds;
    vec2 toSun = vec2(dot(uSun, E) / (6.2832 * cosLat), dot(uSun, T) / 3.1416) * 0.012 / max(ndl, 0.25);
    float shade = 1.0 - 0.55 * texture2D(tCloud, cuv + toSun).r * uClouds;

    float light = smoothstep(-0.10, 0.70, ndl), dayAmt = smoothstep(-0.10, 0.16, ndl);
    vec3 sunCol = mix(vec3(1.0, 0.50, 0.24), vec3(1.0, 0.97, 0.92), smoothstep(0.0, 0.34, ndl));
    // Ease off where the sun is overhead, so noon keeps its colour instead of bleaching.
    vec3 col = day * light * shade * sunCol * mix(2.5, 2.15, light);

    // Sun glint, water only and hidden under cloud.
    vec3 H = normalize(uSun + V);
    float nh = max(dot(N, H), 0.0);
    col += sunCol * ocean * dayAmt * (pow(nh, 90.0) * 0.16 + pow(nh, 14.0) * 0.09) * (1.0 - cloud);

    col = mix(col, vec3(0.93, 0.96, 1.0) * sunCol * (light * mix(1.55, 0.95, light) + 0.004), cloud * 0.94);

    // Night side: moonlit land plus city lights with a cheap glow from a blurred mip.
    float nightAmt = 1.0 - smoothstep(-0.16, 0.10, ndl);
    vec3 moon = mix(day * vec3(0.10, 0.15, 0.27) + vec3(0.0025, 0.005, 0.012), vec3(0.0015, 0.0045, 0.013), ocean);
    col += mix(moon, vec3(0.016, 0.024, 0.044), cloud * 0.8) * uMoon * nightAmt;
    float lit = max(texture2D(tNight, vUv).r - 0.03, 0.0), halo = texture2D(tNight, vUv, 2.0).r;
    vec2 r = (vUv - uRegion.xy) * uRegion.zw;
    vec2 edge = smoothstep(vec2(0.0), vec2(0.12), r) * smoothstep(vec2(0.0), vec2(0.12), 1.0 - r);
    float inDetail = edge.x * edge.y * uDetail * uHasDetail;
    // Outside the detailed region the lights step back, so Thailand holds the focus.
    float away = 1.0 - 0.8 * max(uDetail * 2.0 - 1.0, 0.0) * uHasDetail;
    lit = mix(lit * away, max(texture2D(tDetail, r).r - 0.05, 0.0), inDetail);
    halo = mix(halo * away, texture2D(tGlow, r).r, inDetail);
    vec3 glow = vec3(1.0, 0.50, 0.15) * (lit * 0.95 + halo * halo * 0.55 + halo * 0.10) + vec3(1.0, 0.82, 0.55) * lit * lit * lit * 0.95;
    if (uDots > 0.001) {
      float d = dotMatrix(r);
      vec3 dots = mix(vec3(0.06, 0.34, 0.52), vec3(1.0, 0.50, 0.15), smoothstep(0.25, 0.95, halo)) * d * 0.85;
      glow = mix(glow, dots * (1.0 - 0.75 * ocean) + vec3(1.0, 0.42, 0.12) * halo * halo * 0.035, uDots);
    }
    col += glow * nightAmt * (1.0 - cloud * 0.85);

    // Haze thickens toward the limb and only where the sun reaches.
    float rim = pow(1.0 - ndv, 3.2), sunlit = smoothstep(-0.22, 0.45, ndl);
    vec3 haze = mix(vec3(0.95, 0.38, 0.16), vec3(0.20, 0.50, 1.0), smoothstep(-0.10, 0.24, ndl));
    col = mix(col, haze * 1.15, rim * sunlit * 0.85);
    col += vec3(0.02, 0.07, 0.16) * rim * (1.0 - sunlit) * 1.2;

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export const atmosphereFragment = /* glsl */ `
  uniform vec3 uSun; varying vec3 vP;
  void main() {
    // Brightness depends on how close the view ray passes to the ground, which
    // gives a soft physical-looking falloff at every camera distance.
    vec3 rd = normalize(vP - cameraPosition);
    vec3 p = cameraPosition + rd * max(-dot(cameraPosition, rd), 0.0);
    float d = length(p), h = max(d - 1.0, 0.0), s = dot(p / d, uSun);
    float g = exp(-h * 30.0) * 0.50 + exp(-h * 140.0) * 0.70;
    g *= smoothstep(0.17, 0.04, h);
    float sunlit = smoothstep(-0.32, 0.5, s);
    vec3 c = mix(vec3(1.0, 0.36, 0.14), vec3(0.22, 0.53, 1.0), smoothstep(-0.16, 0.2, s));
    vec3 col = c * g * sunlit + vec3(0.03, 0.10, 0.24) * g * (1.0 - sunlit) * 0.55;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // Alpha follows brightness, so the glow blends with the page behind the canvas.
    gl_FragColor.a = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
  }`;

export const starVertex = /* glsl */ `
  attribute float rnd;
  uniform float uTime, uRatio;
  varying float vAlpha, vTint;
  void main() {
    vTint = fract(rnd * 7.0);
    vAlpha = (0.42 + 0.58 * pow(rnd, 5.0)) * (0.8 + 0.2 * sin(uTime * (0.6 + rnd * 1.7) + rnd * 40.0));
    gl_PointSize = (1.5 + 2.2 * pow(rnd, 9.0)) * uRatio;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }`;

export const starFragment = /* glsl */ `
  varying float vAlpha, vTint;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(mix(vec3(0.7, 0.82, 1.0), vec3(1.0, 0.9, 0.78), vTint), vAlpha * smoothstep(0.5, 0.1, d));
  }`;

export const arcVertex = /* glsl */ `
  varying float vX;
  void main() {
    vX = uv.x;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }`;

/** A faint line with a bright head running along it; uShow draws the line out from Bangkok. */
export const arcFragment = /* glsl */ `
  uniform float uTime, uShow;
  varying float vX;
  void main() {
    float trail = exp(-fract(fract(uTime * 0.34) - vX) * 7.0);
    float a = (0.22 + trail * 1.3) * step(vX, uShow) * smoothstep(0.0, 0.04, vX);
    gl_FragColor = vec4(mix(vec3(0.16, 0.72, 0.95), vec3(0.85, 1.0, 0.97), trail), a);
  }`;

export const pulseVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

export const pulseFragment = /* glsl */ `
  uniform float uTime, uAlpha;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0, a = exp(-d * d * 26.0) * 0.5, w = fwidth(d) * 1.4 + 0.012;
    for (int i = 0; i < 2; i++) {
      float t = fract(uTime * 0.42 + float(i) * 0.5);
      a += smoothstep(w, 0.0, abs(d - t * 0.96)) * (1.0 - t) * 0.9;
    }
    gl_FragColor = vec4(vec3(0.24, 0.95, 0.88), a * uAlpha * smoothstep(1.0, 0.9, d));
  }`;
