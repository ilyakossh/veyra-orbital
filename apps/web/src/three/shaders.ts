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
varying vec3 vWorldNormal;
varying vec3 vViewDir;
void main(){
  vLocal = normalize(position);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const earthFragment = /* glsl */ `
uniform vec3 uSun;
uniform float uTime;
varying vec3 vLocal;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
${noise}
void main(){
  vec3 p = vLocal;
  float lat = abs(p.y);

  float land = fbm(p * 1.6 + vec3(3.1, 0.0, 1.7));
  float detail = fbm(p * 7.0);
  float h = land + detail * 0.12;
  float isLand = smoothstep(0.1, 0.14, h);
  float ice = smoothstep(0.82, 0.9, lat + detail * 0.06);

  vec3 deep = vec3(0.012, 0.035, 0.085);
  vec3 shallow = vec3(0.03, 0.11, 0.2);
  vec3 ocean = mix(deep, shallow, smoothstep(-0.25, 0.06, h));
  vec3 lowland = vec3(0.09, 0.13, 0.07);
  vec3 desert = vec3(0.34, 0.27, 0.17);
  vec3 highland = vec3(0.2, 0.18, 0.15);
  float arid = smoothstep(0.1, 0.45, fbm(p * 2.3 + 11.0)) * (1.0 - smoothstep(0.35, 0.6, lat));
  vec3 ground = mix(lowland, desert, arid);
  ground = mix(ground, highland, smoothstep(0.28, 0.5, h));
  vec3 surface = mix(ocean, ground, isLand);
  surface = mix(surface, vec3(0.7, 0.75, 0.8), ice);

  // Clouds drift slowly in their own frame.
  vec3 cp = p * 2.4 + vec3(uTime * 0.012, 0.0, uTime * 0.006);
  float clouds = smoothstep(0.18, 0.75, fbm(cp) + 0.3 * fbm(cp * 3.0)) * 0.9;

  vec3 n = normalize(vWorldNormal);
  float sunDot = dot(n, normalize(uSun));
  float day = smoothstep(-0.12, 0.22, sunDot);
  float diffuse = clamp(sunDot, 0.0, 1.0);

  vec3 dayColor = surface * (0.08 + 1.05 * diffuse);
  dayColor = mix(dayColor, vec3(0.86, 0.88, 0.9) * (0.04 + 0.95 * diffuse), clouds * 0.8);

  // Ocean glint
  vec3 r = reflect(-normalize(uSun), n);
  float spec = pow(max(dot(r, normalize(vViewDir)), 0.0), 40.0) * (1.0 - isLand) * (1.0 - clouds);
  dayColor += vec3(1.0, 0.86, 0.66) * spec * 0.7;

  // City lights on the night side, on land, clustered.
  // Regions where cities cluster × fine-grained points = towns, not blobs.
  float region = smoothstep(0.0, 0.4, fbm(p * 5.0 + 4.0));
  float towns = smoothstep(0.55, 0.85, snoise(p * 90.0)) + 0.35 * smoothstep(0.4, 0.9, snoise(p * 34.0));
  float cityMask = region * towns * isLand * (1.0 - ice) * (1.0 - arid * 0.7);
  vec3 nightColor = vec3(1.0, 0.72, 0.4) * cityMask * 1.4 * (1.0 - clouds * 0.75) + surface * 0.025;

  vec3 color = mix(nightColor, dayColor, day);

  // Warm band along the terminator
  float band = exp(-pow((sunDot - 0.02) * 14.0, 2.0));
  color += vec3(1.0, 0.45, 0.2) * band * 0.035;

  // Rim haze
  float fres = pow(1.0 - max(dot(n, normalize(vViewDir)), 0.0), 3.0);
  color += vec3(0.3, 0.55, 1.0) * fres * day * 0.55;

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
