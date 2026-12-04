/**
 * Procedural Earth: no textures to download, so the 3D scene costs ~0 KB of imagery.
 * Continents, clouds and city lights come from 3D simplex fBm sampled on the sphere,
 * lit by a movable sun with a soft terminator.
 */

// Ashima Arts / Stefan Gustavson 3D simplex noise (MIT).
const noise = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){
  float a=0.5; float f=0.0;
  for(int i=0;i<5;i++){ f+=a*snoise(p); p=p*2.02+vec3(1.7,9.2,3.1); a*=0.5; }
  return f;
}
`;

export const earthVertex = /* glsl */ `
varying vec3 vLocal;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vTanU;
varying vec3 vTanV;
void main(){
  vLocal = normalize(position);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  mat3 m = mat3(modelMatrix);
  vWorldNormal = normalize(m * normal);
  // Local tangent frame on the sphere, for bump mapping the terrain detail.
  vec3 up = abs(vLocal.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 tu = normalize(cross(up, vLocal));
  vTanU = tu;
  vTanV = cross(vLocal, tu);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const earthFragment = /* glsl */ `
uniform vec3 uSun;
uniform float uTime;
uniform mat4 modelMatrix;
varying vec3 vLocal;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vTanU;
varying vec3 vTanV;
${noise}

float fbm3(vec3 p){
  float a=0.5; float f=0.0;
  for(int i=0;i<3;i++){ f+=a*snoise(p); p=p*2.03+vec3(4.1,1.3,7.7); a*=0.5; }
  return f;
}

// Extra octaves above f0, each one faded out as its features shrink below a pixel.
// Zooming in reveals more detail; zooming out never shimmers.
float detailNoise(vec3 p, float f0, float px){
  float sum = 0.0; float a = 0.5; float f = f0;
  for(int i=0;i<7;i++){
    float w = 1.0 - smoothstep(0.2, 0.5, f * px);
    if (w <= 0.0) break;
    sum += a * w * snoise(p * f + float(i) * 7.31);
    f *= 2.03; a *= 0.52;
  }
  return sum;
}

void main(){
  vec3 p = normalize(vLocal);
  // Size of one screen pixel on the unit sphere.
  float px = max(length(fwidth(vLocal)), 1e-5);
  float lat = abs(p.y);

  // Continents: domain-warped fBm gives bays, peninsulas and island chains instead of blobs.
  vec3 q = p * 1.5 + vec3(3.1, 0.0, 1.7);
  vec3 warp = vec3(fbm3(q + vec3(0.0, 1.3, 4.7)), fbm3(q + vec3(5.2, 8.1, 2.3)), fbm3(q + vec3(9.4, 3.6, 7.0)));
  float base = fbm(q + warp * 0.6);
  float fine = detailNoise(p, 6.0, px);
  float h = base + fine * 0.11;
  float coast = max(px * 5.0, 0.003);
  float isLand = smoothstep(0.05 - coast, 0.05 + coast, h);
  float elev = smoothstep(0.07, 0.55, h);

  // Biomes: wet tropics and temperate forest, a dry subtropical belt, rock and snow up high.
  float belt = smoothstep(0.1, 0.24, lat) * (1.0 - smoothstep(0.4, 0.58, lat));
  float arid = smoothstep(0.0, 0.42, fbm3(p * 2.3 + 11.0) + fine * 0.5 + belt * 0.25 - 0.18);
  vec3 forest = vec3(0.04, 0.08, 0.035);
  vec3 grass = vec3(0.1, 0.12, 0.06);
  vec3 sand = vec3(0.36, 0.28, 0.17);
  vec3 rock = vec3(0.16, 0.145, 0.13);
  vec3 ground = mix(forest, grass, smoothstep(0.15, 0.6, lat + fine * 0.7));
  ground = mix(ground, sand, arid);
  ground = mix(ground, rock, smoothstep(0.35, 0.75, elev + fine * 0.3));
  ground *= 0.82 + 0.36 * clamp(fine + 0.5, 0.0, 1.0);
  float snow = clamp(smoothstep(0.8, 0.93, lat + fine * 0.18) + smoothstep(1.05, 1.2, elev + lat * 0.4 + fine * 0.15) * isLand, 0.0, 1.0);

  float depth = smoothstep(-0.4, 0.1, h);
  vec3 ocean = mix(vec3(0.007, 0.026, 0.068), vec3(0.025, 0.1, 0.17), depth * depth);
  ocean = mix(ocean, vec3(0.045, 0.16, 0.19), smoothstep(-0.01, 0.05, h) * 0.55); // shelf seas
  vec3 surface = mix(ocean, ground, isLand);
  surface = mix(surface, vec3(0.7, 0.74, 0.79) * (0.82 + 0.3 * clamp(fine + 0.5, 0.0, 1.0)), snow);

  // Clouds: warped, drifting, with fine wisps that resolve on zoom.
  vec3 cp = p * 2.4 + vec3(uTime * 0.012, 0.0, uTime * 0.006);
  float cw = fbm3(cp * 0.7 + 2.0);
  float cl = fbm(cp + cw * 0.6) + 0.3 * detailNoise(cp, 3.0, px * 2.4);
  float clouds = smoothstep(0.14, 0.72, cl) * 0.92;

  vec3 n = normalize(vWorldNormal);
  vec3 L = normalize(uSun);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float sunDot = dot(n, L);
  float day = smoothstep(-0.12, 0.22, sunDot);

  // Terrain relief: finite-difference bump from the fine octaves, land only, lit side only.
  vec3 bn = n;
  if (isLand > 0.01 && sunDot > 0.0) {
    float e = px * 1.5;
    float hu = detailNoise(p + vTanU * e, 6.0, px);
    float hv = detailNoise(p + vTanV * e, 6.0, px);
    vec3 g = ((hu - fine) * vTanU + (hv - fine) * vTanV) / e;
    vec3 nl = normalize(p - g * 0.05 * isLand * (1.0 - snow * 0.3));
    bn = normalize(mat3(modelMatrix) * nl);
  }
  // Relief never lights terrain past the terminator.
  float diffuse = clamp(dot(bn, L), 0.0, 1.0) * smoothstep(0.0, 0.15, sunDot) + clamp(sunDot, 0.0, 1.0) * (1.0 - smoothstep(0.0, 0.15, sunDot));
  float cloudDiffuse = clamp(sunDot, 0.0, 1.0);

  vec3 dayColor = surface * (0.08 + 1.05 * diffuse);
  dayColor = mix(dayColor, vec3(0.86, 0.88, 0.9) * (0.04 + 0.95 * cloudDiffuse), clouds * 0.82);

  // Ocean glint
  vec3 r = reflect(-L, n);
  float spec = pow(max(dot(r, V), 0.0), 48.0) * (1.0 - isLand) * (1.0 - clouds);
  dayColor += vec3(1.0, 0.86, 0.66) * spec * 0.7;

  // City lights: region mask × towns × streets. Each layer fades to its mean once it is sub-pixel.
  float region = smoothstep(0.0, 0.4, fbm3(p * 5.0 + 4.0));
  float t1 = mix(smoothstep(0.5, 0.85, snoise(p * 90.0)), 0.03, smoothstep(0.2, 0.5, 90.0 * px));
  float t2 = mix(smoothstep(0.4, 0.9, snoise(p * 34.0)), 0.05, smoothstep(0.2, 0.5, 34.0 * px));
  float ws = 1.0 - smoothstep(0.2, 0.5, 300.0 * px);
  float streets = ws > 0.0 ? mix(1.0, 0.4 + 1.2 * smoothstep(0.2, 0.8, snoise(p * 300.0)), ws) : 1.0;
  float cityMask = region * (t1 + 0.35 * t2) * streets * isLand * (1.0 - snow) * (1.0 - arid * 0.7);
  vec3 nightColor = vec3(1.0, 0.72, 0.4) * cityMask * 1.4 * (1.0 - clouds * 0.75) + surface * 0.025;

  vec3 color = mix(nightColor, dayColor, day);

  // Warm band along the terminator
  float band = exp(-pow((sunDot - 0.02) * 14.0, 2.0));
  color += vec3(1.0, 0.45, 0.2) * band * 0.012 * (1.0 - clouds * 0.5);

  // Rim haze
  float fres = pow(1.0 - max(dot(n, V), 0.0), 4.0);
  color += vec3(0.3, 0.55, 1.0) * fres * day * 0.42;

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const atmosphereVertex = /* glsl */ `
varying vec3 vWorldNormal;
varying vec3 vViewDir;
void main(){
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const atmosphereFragment = /* glsl */ `
uniform vec3 uSun;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
void main(){
  vec3 n = normalize(vWorldNormal);
  float rim = pow(clamp(0.6 - dot(n, normalize(vViewDir)), 0.0, 1.0), 5.0) * 2.6;
  float lit = smoothstep(-0.35, 0.7, dot(n, normalize(uSun)));
  vec3 col = mix(vec3(0.36, 0.56, 1.0), vec3(1.0, 0.66, 0.42), pow(1.0 - lit, 4.0) * lit);
  gl_FragColor = vec4(col, clamp(rim, 0.0, 1.0) * (0.03 + 0.6 * lit));
}
`;
