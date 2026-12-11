var e=[`uRes`,`uTime`,`uDay`,`uDive`,`uDepth`,`uScroll`,`uPointer`,`uLight`,`uHorizon`,`uBodyScale`,`uBodyAlpha`],t=1e6,n=14,r=37297;function i(e,t,n){let r=e.createShader(t);return r?(e.shaderSource(r,n),e.compileShader(r),r):null}async function a(e){let t=e.getExtension(`KHR_parallel_shader_compile`),n=i(e,e.VERTEX_SHADER,`
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`),a=i(e,e.FRAGMENT_SHADER,`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uRes;       // drawing-buffer size in px
uniform float uTime;     // seconds
uniform float uDay;      // 0 = night (moon), 1 = day (sun)
uniform float uDive;     // 0 = above water, 1 = under
uniform float uDepth;    // 0..1 progress through the rest of the page
uniform float uScroll;   // scroll offset in viewport heights (for particle parallax)
uniform vec2 uPointer;   // -1..1, smoothed
uniform vec2 uLight;     // resting screen position of the sun/moon (y in -1..1, x scaled by aspect)
uniform float uHorizon;  // resting screen y of the horizon
uniform float uBodyScale; // sun/moon size (smaller on phones)
uniform float uBodyAlpha; // sun/moon visibility; fades out as the page scrolls so it never sits behind text

// Each body only shows near the end of a theme switch, so it never crosses the text while moving.
float sunShow() { return smoothstep(0.65, 1.0, uDay) * uBodyAlpha; }
float moonShow() { return smoothstep(0.65, 1.0, 1.0 - uDay) * uBodyAlpha; }

#define FOCAL 1.6

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}

// Ocean: a sum of sharpened directional sines (exp(sin x - 1) gives peaky crests, wide troughs).
#define WAVE_AMP 0.72
#define WAVE_FREQ 0.21
#define WAVE_MAX 1.4
#define WAVE_MEAN 0.42

// Height only, first 4 swells: the geometry we trace rays against.
float swell(vec2 p, float t) {
  float h = 0.0;
  float amp = WAVE_AMP;
  float freq = WAVE_FREQ;
  float speed = 0.62;
  vec2 dir = vec2(0.96, 0.28);
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    h += amp * exp(sin(dot(dir, p) * freq + t * speed) - 1.0);
    dir = rot * dir;
    freq *= 1.72;
    amp *= 0.52;
    speed *= 1.2;
  }
  return h;
}

// Same swells plus finer chop, with the analytic gradient for lighting. x = height, yz = gradient.
// 'dist' fades out small waves far away so the horizon doesn't shimmer.
vec3 waves(vec2 p, float t, float dist) {
  float h = 0.0;
  vec2 g = vec2(0.0);
  float amp = WAVE_AMP;
  float freq = WAVE_FREQ;
  float speed = 0.62;
  vec2 dir = vec2(0.96, 0.28);
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 8; i++) {
    float x = dot(dir, p) * freq + t * speed;
    float e = exp(sin(x) - 1.0);
    float lod = exp(-dist * freq * 0.008);
    h += amp * e;
    g += amp * e * cos(x) * freq * dir * lod;
    dir = rot * dir;
    freq *= 1.72;
    amp *= 0.52;
    speed *= 1.2;
  }
  return vec3(h, g);
}

// March the ray between the crest and trough planes, then refine: real wave silhouettes.
float traceSea(vec3 ro, vec3 rd) {
  float t0 = max((ro.y - WAVE_MAX) / -rd.y, 0.0);
  float t1 = min(ro.y / -rd.y, 400.0);
  float dt = (t1 - t0) / 16.0;
  float lo = t0;
  float hi = t1;
  for (int i = 1; i <= 16; i++) {
    float t = t0 + dt * float(i);
    vec3 p = ro + rd * t;
    if (p.y < swell(p.xz, uTime)) {
      hi = t;
      break;
    }
    lo = t;
  }
  for (int i = 0; i < 6; i++) {
    float mid = 0.5 * (lo + hi);
    vec3 p = ro + rd * mid;
    if (p.y < swell(p.xz, uTime)) hi = mid;
    else lo = mid;
  }
  return hi;
}

vec3 skyGradient(vec3 rd, vec3 sunDir, vec3 moonDir) {
  float y = max(rd.y, 0.0);
  vec3 day = mix(vec3(0.50, 0.76, 0.92), vec3(0.91, 0.96, 0.98), pow(1.0 - y, 4.0));
  vec3 night = mix(vec3(0.008, 0.024, 0.06), vec3(0.045, 0.11, 0.2), pow(1.0 - y, 3.0));
  float sd = max(dot(rd, sunDir), 0.0);
  float halo = 1.0 / (uBodyScale * uBodyScale);
  day += vec3(1.0, 0.8, 0.55) * (pow(sd, 8.0 * halo) * 0.1 + pow(sd, 260.0 * halo) * 0.28) * sunShow();
  float md = max(dot(rd, moonDir), 0.0);
  night += vec3(0.35, 0.5, 0.75) * (pow(md, 10.0 * halo) * 0.12 + pow(md, 120.0 * halo) * 0.3) * moonShow();
  vec3 col = mix(night, day, uDay);
  // Warm band along the horizon while the sun sets / rises during a theme switch.
  float dusk = 4.0 * uDay * (1.0 - uDay);
  col += dusk * vec3(0.9, 0.42, 0.22) * pow(1.0 - y, 8.0) * 0.6;
  return col;
}

vec3 sky(vec3 rd, vec3 sunDir, vec3 moonDir) {
  vec3 col = skyGradient(rd, sunDir, moonDir);

  // Stars
  float night = 1.0 - uDay;
  if (night > 0.01) {
    vec3 sp = rd * 260.0;
    vec3 cell = floor(sp);
    float h = hash13(cell);
    float star = step(0.985, h) * smoothstep(0.42, 0.0, length(fract(sp) - 0.5));
    star *= 0.55 + 0.45 * sin(uTime * (1.0 + h * 3.0) + h * 80.0);
    col += star * night * smoothstep(0.02, 0.2, rd.y) * vec3(0.85, 0.9, 1.0);
  }

  // Soft clouds
  if (rd.y > 0.01) {
    vec2 cp = rd.xz / rd.y * 0.55 + vec2(uTime * 0.012, 0.0);
    float c = noise(cp) * 0.55 + noise(cp * 2.2) * 0.3 + noise(cp * 4.7) * 0.15;
    c = smoothstep(0.52, 0.86, c) * smoothstep(0.02, 0.3, rd.y);
    vec3 cloud = mix(vec3(0.09, 0.14, 0.24), vec3(0.98, 0.98, 1.0), uDay);
    col = mix(col, cloud, c * mix(0.45, 0.55, uDay));
  }

  // Sun disc
  float sunCos = dot(rd, sunDir);
  float sunR = 0.0436 * uBodyScale;
  col = mix(col, vec3(1.0, 0.96, 0.82), smoothstep(cos(sunR), cos(sunR * 0.86), sunCos) * step(0.0, rd.y) * sunShow());

  // Moon disc with soft crater shading
  float moonCos = dot(rd, moonDir);
  float moonR = 0.05 * uBodyScale;
  if (moonCos > cos(moonR * 1.2) && moonShow() > 0.001) {
    vec3 mx = normalize(cross(moonDir, vec3(0.0, 1.0, 0.0)));
    vec3 my = cross(mx, moonDir);
    vec2 m = vec2(dot(rd, mx), dot(rd, my)) / moonR;
    float r = length(m);
    float disc = smoothstep(1.0, 0.94, r);
    float craters = noise(m * 2.5 + 4.0) * 0.7 + noise(m * 5.0) * 0.3;
    vec3 moonCol = vec3(0.93, 0.95, 1.0) * (0.72 + 0.28 * craters) * (0.75 + 0.25 * sqrt(max(1.0 - r * r, 0.0)));
    col = mix(col, moonCol * 1.2, disc * step(0.0, rd.y) * moonShow());
  }
  return col;
}

vec3 aboveWater(vec3 ro, vec3 rd, vec3 sunDir, vec3 moonDir) {
  if (rd.y >= 0.0) return sky(rd, sunDir, moonDir);

  float t = traceSea(ro, rd);
  vec3 p = ro + rd * t;
  vec3 w = waves(p.xz, uTime, t);
  vec3 n = normalize(vec3(-w.y, 1.0, -w.z));
  float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, -rd), 0.0), 5.0);
  vec3 rr = reflect(rd, n);
  rr.y = abs(rr.y);

  vec3 refl = skyGradient(rr, sunDir, moonDir);
  vec3 deep = mix(vec3(0.008, 0.035, 0.075), vec3(0.06, 0.33, 0.45), uDay);
  vec3 crest = mix(vec3(0.02, 0.07, 0.12), vec3(0.2, 0.6, 0.65), uDay);
  float height = w.x / WAVE_MAX;
  vec3 water = mix(deep, crest, smoothstep(0.25, 0.85, height) * 0.7);

  vec3 col = mix(water, refl, fres);

  // Foam on the tallest, steepest crests, broken up so it reads as spray, not paint.
  float foam = smoothstep(0.62, 0.86, height) * smoothstep(0.3, 0.75, noise(p.xz * 1.7 + uTime * 0.4));
  foam *= exp(-t * 0.025);
  col = mix(col, mix(vec3(0.32, 0.42, 0.55), vec3(0.97, 0.99, 1.0), uDay), foam * mix(0.35, 0.75, uDay));

  // Glitter path under the sun / moon
  float sunVis = smoothstep(0.65, 1.0, uDay);
  float moonVis = smoothstep(0.65, 1.0, 1.0 - uDay);
  float s1 = max(dot(rr, sunDir), 0.0);
  float s2 = max(dot(rr, moonDir), 0.0);
  col += vec3(1.0, 0.9, 0.7) * (pow(s1, 320.0) * 7.0 + pow(s1, 40.0) * 0.45) * sunVis;
  col += vec3(0.75, 0.85, 1.0) * (pow(s2, 380.0) * 4.5 + pow(s2, 45.0) * 0.2) * moonVis;

  // Haze toward the horizon
  vec3 haze = skyGradient(vec3(rd.x, 0.0, rd.z), sunDir, moonDir);
  col = mix(col, haze, 1.0 - exp(-t * 0.018));
  return col;
}

vec3 underWater(vec3 ro, vec3 rd, vec2 uv) {
  float d = clamp(uDepth, 0.0, 1.0);
  // Day stays a pale lagoon and night a deep navy, so page text keeps its contrast.
  vec3 dayCol = mix(vec3(0.86, 0.95, 0.97), vec3(0.76, 0.9, 0.93), d);
  vec3 nightCol = mix(vec3(0.018, 0.06, 0.11), vec3(0.006, 0.02, 0.045), d);
  vec3 col = mix(nightCol, dayCol, uDay);
  col *= mix(0.82, 0.97, uDay) + mix(0.3, 0.05, uDay) * clamp(rd.y * 0.5 + 0.5, 0.0, 1.0);

  // The surface seen from below, rippling, fading with distance.
  if (rd.y > 0.0) {
    float t = (WAVE_MEAN - ro.y) / rd.y;
    vec3 p = ro + rd * t;
    vec3 w = waves(p.xz, uTime, t * 2.0);
    float ripple = smoothstep(0.25, 0.8, w.x / WAVE_MAX + length(w.yz) * 0.15);
    vec3 surf = mix(vec3(0.08, 0.2, 0.32), vec3(0.97, 1.0, 1.0), uDay);
    float fade = exp(-t * 0.28);
    col = mix(col, surf, fade * (0.35 + 0.4 * ripple) * mix(0.8, 0.5, uDay));
  }

  // Light shafts fanning down from above
  vec2 o = vec2(uLight.x * 0.6, 2.4);
  vec2 dv = uv - o;
  float a = atan(dv.x, -dv.y);
  float shafts = noise(vec2(a * 16.0 + uTime * 0.12, uTime * 0.05)) * noise(vec2(a * 37.0 - uTime * 0.09, 2.3));
  shafts = pow(shafts, 1.6) * smoothstep(-1.4, 1.0, uv.y) * (1.0 - d * 0.7);
  col += shafts * mix(vec3(0.12, 0.3, 0.38), vec3(0.14, 0.12, 0.08), uDay) * mix(0.9, 0.55, uDay);

  // Floating particles in three parallax layers: plankton glow at night, bubbles by day.
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float scale = 6.0 + fi * 5.0;
    vec2 q = uv * scale;
    q.y -= uScroll * (0.25 + fi * 0.3) * scale;
    q.y -= uTime * mix(0.03, 0.12 + fi * 0.04, uDay) * scale * 0.2;
    q.x += sin(q.y * 0.4 + fi * 2.0 + uTime * 0.3) * 0.2 + fi * 13.7;
    vec2 cell = floor(q);
    float h = hash12(cell + fi * 17.0);
    vec2 off = vec2(hash12(cell + 3.1), hash12(cell + 7.7)) - 0.5;
    float r = length(fract(q) - 0.5 - off * 0.6);
    float size = 0.025 + 0.02 * fi;
    float dotMask = step(0.8, h) * smoothstep(size, size * 0.2, r);
    float tw = 0.5 + 0.5 * sin(uTime * (1.5 + h * 2.0) + h * 40.0);
    vec3 glow = mix(vec3(0.35, 0.95, 0.85) * (0.4 + 0.6 * tw), vec3(1.0) * 0.55, uDay);
    col += dotMask * glow * (0.35 + 0.15 * fi) * mix(1.0, 0.7, uDay);
  }
  return col;
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;

  // Camera: horizon pinned to uHorizon at rest; pointer adds a little look-around.
  float restPitch = atan(-uHorizon / FOCAL);
  float pitch = restPitch + uPointer.y * 0.035 + uDive * 0.08;
  float yaw = uPointer.x * 0.06;
  vec3 fwd = vec3(sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch));
  vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, fwd);
  vec3 rd = normalize(uv.x * right + uv.y * up + FOCAL * fwd);

  float dive = smoothstep(0.0, 1.0, uDive);
  vec3 ro = vec3(0.0, mix(2.5, -1.4, dive) - uDepth * 5.0, 0.0);

  // Sun and moon live where uLight puts them on screen; the sun sets as night falls and vice versa.
  vec3 f0 = vec3(0.0, sin(restPitch), -cos(restPitch));
  vec3 r0 = vec3(1.0, 0.0, 0.0);
  vec3 u0 = cross(r0, f0);
  vec2 sunS = uLight - vec2(0.0, 0.25) * (1.0 - uDay);
  vec2 moonS = uLight - vec2(0.0, 0.25) * uDay;
  vec3 sunDir = normalize(sunS.x * r0 + sunS.y * u0 + FOCAL * f0);
  vec3 moonDir = normalize(moonS.x * r0 + moonS.y * u0 + FOCAL * f0);

  vec3 col;
  if (ro.y > WAVE_MAX + 0.1) {
    col = aboveWater(ro, rd, sunDir, moonDir);
  } else if (ro.y < -0.1) {
    col = underWater(ro, rd, uv);
  } else {
    // Crossing the surface: split the frame along a moving waterline.
    vec3 np = ro + rd * 0.6;
    float wl = swell(np.xz, uTime);
    float under = smoothstep(-0.015, 0.015, wl - np.y);
    vec3 a = aboveWater(ro, rd, sunDir, moonDir);
    vec3 b = underWater(ro, rd, uv);
    col = mix(a, b, under);
    col += (1.0 - abs(under * 2.0 - 1.0)) * mix(0.15, 0.35, uDay);
  }

  // Gentle vignette at night, then dither to avoid banding in dark gradients.
  col *= mix(1.0 - 0.28 * dot(uv * 0.5, uv * 0.5), 1.0, uDay);
  col = clamp(col, 0.0, 1.0);
  col += (hash12(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`),o=e.createProgram();if(!n||!a||!o)return null;if(e.attachShader(o,n),e.attachShader(o,a),e.linkProgram(o),t){for(;!e.getProgramParameter(o,r);)if(await new Promise(e=>setTimeout(e,40)),e.isContextLost())return null}let s=e.getProgramParameter(o,e.LINK_STATUS);return s||console.warn(`Ocean shader failed to build:`,e.getShaderInfoLog(a)||e.getProgramInfoLog(o)),e.deleteShader(n),e.deleteShader(a),s?o:null}function o(e){return e>=1.1?{light:[e*.5,.45],horizon:-.3,bodyScale:1,fade:[.15,.6]}:e>=.7?{light:[e*.56,.72],horizon:-.5,bodyScale:.8,fade:[.04,.28]}:{light:[e*.66,.8],horizon:-.62,bodyScale:.58,fade:[.02,.18]}}var s=e=>Math.min(1,Math.max(0,e));async function c(r,i){let c=r.getContext(`webgl`,{alpha:!1,antialias:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!1,powerPreference:`default`,failIfMajorPerformanceCaveat:!0});if(!c)return null;let l=null,u={},d=async()=>{let t=await a(c);if(!t)return!1;l=t,c.useProgram(t);let n=c.createBuffer();c.bindBuffer(c.ARRAY_BUFFER,n),c.bufferData(c.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),c.STATIC_DRAW);let r=c.getAttribLocation(t,`aPos`);c.enableVertexAttribArray(r),c.vertexAttribPointer(r,2,c.FLOAT,!1,0,0);for(let n of e)u[n]=c.getUniformLocation(t,n);return!0};if(!await d())return null;let f=i.reducedMotion,p=.6,m=0,h=0,g=document.documentElement.scrollHeight,_=+!!i.day,v=_,y={x:0,y:0,tx:0,ty:0},b=0,x=!1,S=!1,C=performance.now(),w=0,T=16,E=0,D=-1/0,O=!0,k=()=>{},A=()=>{let e=r.clientWidth||window.innerWidth,n=r.clientHeight||window.innerHeight,i=p*Math.min(window.devicePixelRatio||1,2),a=e*n*i*i;a>t&&(i*=Math.sqrt(t/a));let o=Math.max(1,Math.round(e*i)),s=Math.max(1,Math.round(n*i));(o!==m||s!==h)&&(m=o,h=s,r.width=o,r.height=s,c.viewport(0,0,o,s),k()),g=document.documentElement.scrollHeight,O=!0};k=()=>{if(!l)return;let e=window.innerHeight,t=window.scrollY,r=e*1.05,a=f?+(t>e*.6):s((t-e*.3)/(e*.75)),d=s((t-r)/Math.max(g-e-r,1)),{light:p,horizon:_,bodyScale:b,fade:x}=o(m/h),C=1-s((t/e-x[0])/(x[1]-x[0]));c.uniform2f(u.uRes,m,h),c.uniform1f(u.uTime,f?n:w),c.uniform1f(u.uDay,v),c.uniform1f(u.uDive,a),c.uniform1f(u.uDepth,d),c.uniform1f(u.uScroll,f?0:t/e),c.uniform2f(u.uPointer,y.x,y.y),c.uniform2f(u.uLight,p[0],p[1]),c.uniform1f(u.uHorizon,_),c.uniform1f(u.uBodyScale,b),c.uniform1f(u.uBodyAlpha,C*C*(3-2*C)),c.drawArrays(c.TRIANGLES,0,3),S||(S=!0,i.onReady?.())};let j=(e,t)=>{T+=(t-T)*.05,e-E<2500||(T>26&&p>.34?(p=Math.max(.34,p*.82),E=e,D=e,A()):T<12&&p<.75&&e-D>15e3&&(p=Math.min(.75,p*1.08),E=e,A()))},M=e=>{let t=Math.min(e-C,100);C=e,w+=t/1e3,v+=(_-v)*(1-Math.exp(-t/450)),Math.abs(_-v)<.001&&(v=_),y.x+=(y.tx-y.x)*(1-Math.exp(-t/400)),y.y+=(y.ty-y.y)*(1-Math.exp(-t/400)),j(e,t),k(),b=requestAnimationFrame(M)},N=()=>{x||f||document.hidden||(x=!0,C=performance.now(),b=requestAnimationFrame(M))},P=()=>{x=!1,cancelAnimationFrame(b)},F=()=>{f&&(O=!0,cancelAnimationFrame(b),b=requestAnimationFrame(()=>{O&&k(),O=!1}))},I=()=>F(),L=()=>document.hidden?P():N(),R=e=>{e.pointerType===`mouse`&&(y.tx=e.clientX/window.innerWidth*2-1,y.ty=-(e.clientY/window.innerHeight*2-1))},z=e=>{e.preventDefault(),P()},B=()=>{d().then(e=>{e&&(A(),f?F():N())})},V=new ResizeObserver(()=>{A(),F()});return V.observe(r),V.observe(document.body),window.addEventListener(`scroll`,I,{passive:!0}),document.addEventListener(`visibilitychange`,L),f||window.addEventListener(`pointermove`,R,{passive:!0}),r.addEventListener(`webglcontextlost`,z),r.addEventListener(`webglcontextrestored`,B),A(),f?F():N(),{setDay(e){_=+!!e,f&&(v=_,F())},destroy(){P(),V.disconnect(),window.removeEventListener(`scroll`,I),document.removeEventListener(`visibilitychange`,L),window.removeEventListener(`pointermove`,R),r.removeEventListener(`webglcontextlost`,z),r.removeEventListener(`webglcontextrestored`,B),l&&c.deleteProgram(l)}}}export{c as createOcean};