/**
 * Moves a still photo of Ajay. For every pixel on screen the shader works out where in the photo it
 * should come from: skin and hair are only ever shifted, never drawn, so he keeps his own features.
 * Coordinates are pixels in the head crop used by scripts/build-avatar.py, measured from his photo.
 */

export const PORTRAIT_ASPECT = 1340 / 1060

export const vertexShader = `
attribute vec2 a;
varying vec2 uv;
void main() {
  uv = vec2(a.x * 0.5 + 0.5, 0.5 - a.y * 0.5);
  gl_Position = vec4(a, 0.0, 1.0);
}`

export const fragmentShader = `
precision highp float;
varying vec2 uv;
uniform sampler2D photo;
uniform sampler2D lidPhoto;
uniform vec4 head;    // yaw, pitch, roll (radians), lean
uniform vec3 face;    // smile, brows, quizzical
uniform vec4 eyes;    // gaze x, gaze y, lids left, lids right
uniform float breath;
// The expression picture in use: its cell in the sheets, and how far the mouth and the eyes and
// brows have moved towards it.
uniform sampler2D faces;
uniform sampler2D maps;
uniform vec2 cell;
uniform vec2 say;

const vec2 CROP = vec2(1340.0, 1060.0);
const vec2 ORIGIN = vec2(230.0, 0.0);

vec4 at(vec2 p) { return texture2D(photo, (p + ORIGIN) / CROP); }

// His closed eyelids; the area is LIDS_AREA in scripts/build-avatar.py.
vec4 lidAt(vec2 p) {
  vec2 at_ = (p - vec2(190.0, 335.0)) / vec2(320.0, 80.0);
  vec4 lid = texture2D(lidPhoto, at_);
  return all(greaterThan(at_, vec2(0.0))) && all(lessThan(at_, vec2(1.0))) ? lid : vec4(lid.rgb, 0.0);
}

// FACE_AREA and MAP_RANGE in scripts/build-avatar.py.
const vec2 AREA = vec2(150.0, 200.0);
const vec2 AREA_SIZE = vec2(400.0, 560.0);

vec2 inSheet(vec2 p) { return (cell + clamp((p - AREA) / AREA_SIZE, 0.004, 0.996)) / vec2(2.0, 3.0); }

// How far a point of the expression picture is from its place in the portrait; z is where to use it.
vec3 mapAt(vec2 p) {
  vec3 m = texture2D(maps, inSheet(p)).xyz;
  return vec3((m.xy - 0.5) * 128.0, m.z);
}

float blob(vec2 p, vec2 c, vec2 r) {
  vec2 d = (p - c) / r;
  return exp(-dot(d, d));
}

// One eye: corners, how far each lid arches from the line between them, and how closed it is.
vec4 eye(vec4 color, vec2 q, vec2 inner, vec2 outer, float arch, float sag, float lids, float busy) {
  float half_ = (outer.x - inner.x) * 0.5;
  float t = (q.x - inner.x) / half_ - 1.0;
  float span = 1.0 - smoothstep(0.8, 1.15, abs(t));
  if (abs(t) > 1.35) return color;
  float line = mix(inner.y, outer.y, t * 0.5 + 0.5);
  float curve = max(0.0, 1.0 - t * t);
  float top = line - arch * curve;
  float bottom = line + sag * curve;

  // Iris and whites slide inside the opening.
  vec2 look = vec2(eyes.x * 8.0, eyes.y * 4.5);
  float open = smoothstep(top + 1.0, top + 5.0, q.y) * (1.0 - smoothstep(bottom - 5.0, bottom - 1.0, q.y));
  open *= 1.0 - smoothstep(0.55, 0.9, abs(t));
  color = mix(color, at(q - look), open * (1.0 - busy));

  if (lids > 0.01) {
    // The upper lid comes down. It is his own closed eyelid, from another photo of him, fitted to
    // this one by scripts/build-avatar.py, and slides with the lash line until the eye is shut.
    float shut = line + 2.0 + 4.5 * curve;
    float edge = mix(top + 1.0, shut, lids);
    vec4 closed = lidAt(q);
    vec4 lid = lidAt(vec2(q.x, max(q.y + shut - edge, top + 1.0)));
    float cover = smoothstep(top - 8.0, top - 2.0, q.y) * (1.0 - smoothstep(edge + 2.0, edge + 9.0, q.y));
    cover *= (1.0 - smoothstep(0.85, 1.12, abs(t))) * smoothstep(0.0, 0.16, lids);
    float settled = smoothstep(0.7, 1.0, lids);
    color.rgb = mix(color.rgb, mix(lid.rgb, closed.rgb, settled), mix(cover, closed.a, settled));
  }
  return color;
}

void main() {
  vec2 p = uv * CROP - ORIGIN;

  // Breathing lifts the shoulders and chest, and the head rides on top.
  p.y += breath * 3.2 * smoothstep(1060.0, 760.0, p.y);
  p.x += (p.x - 330.0) * breath * 0.004 * smoothstep(740.0, 900.0, p.y);

  // The head moves as one piece; the neck stretches between it and the collar.
  float whole = 1.0 - smoothstep(660.0, 860.0, p.y + (p.x - 330.0) * 0.12);
  vec2 pivot = vec2(335.0, 790.0);
  float c = cos(head.z), s = sin(head.z);
  vec2 q = p - pivot - vec2(head.x * 14.0, head.y * 15.0);
  q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y) / (1.0 + head.w * 0.035);
  p = mix(p, q + pivot, whole);

  // Turning: the middle of the face travels a little further than the ears and hairline.
  float dome = max(0.0, 1.0 - dot((p - vec2(372.0, 385.0)) / vec2(275.0, 365.0), (p - vec2(372.0, 385.0)) / vec2(275.0, 365.0)));
  // Kept slight, so his features never seem to slide over his face.
  p -= vec2(head.x * 9.0, head.y * 8.0) * sqrt(dome) * smoothstep(0.0, 0.5, dome);

  // Brows, with a slight stretch of the forehead above them.
  float left = blob(p, vec2(245.0, 326.0), vec2(84.0, 34.0));
  float right = blob(p, vec2(440.0, 338.0), vec2(88.0, 34.0));
  p.y += face.y * 13.0 * (left + right) + face.z * 12.0 * right - face.z * 3.0 * left;

  // A quiet closed-lip smile: the mouth widens a little and its corners lift. The cheeks and nose
  // stay as they are; a big smile comes from the picture of him laughing instead.
  float grin = max(face.x, 0.0);
  p.x -= grin * 0.15 * (p.x - 322.0) * blob(p, vec2(322.0, 556.0), vec2(96.0, 34.0));
  p.y += grin * 0.16 * (p.y - 558.0) * blob(p, vec2(322.0, 558.0), vec2(80.0, 34.0));
  p.y += face.x * 4.5 * (blob(p, vec2(252.0, 552.0), vec2(34.0, 26.0)) + blob(p, vec2(392.0, 561.0), vec2(34.0, 26.0)));

  // Eyes opened wide: the upper lids lift.
  float wide = max(-eyes.z, 0.0);
  p.y += wide * 7.0 * (blob(p, vec2(262.0, 360.0), vec2(36.0, 12.0)) + blob(p, vec2(427.0, 372.0), vec2(38.0, 12.0)));

  // Morph towards the expression picture. Every point travels along a straight line between its place
  // in the portrait and its place in the picture; find the one that is passing through here.
  float busy = 0.0;
  // Only what really moves comes from the picture: lips, moustache and chin, and for "oh" and a
  // laugh the eyes, brows and forehead. His nose and cheeks stay those of the portrait, except in a
  // full "oh!" (the first cell): there the whole face lifts, and a still nose would look stretched.
  float mouth = (1.0 - smoothstep(98.0, 138.0, abs(p.x - 326.0))) * smoothstep(510.0, 536.0, p.y);
  float above = 1.0 - smoothstep(398.0, 428.0, p.y);
  float amount = say.x * mouth + say.y * above;
  if (cell.x + cell.y < 0.5) amount += say.y * max(0.0, 1.0 - mouth - above);
  float way = amount * mapAt(p).z;
  vec4 color;
  if (way > 0.004) {
    vec2 there = p;
    for (int i = 0; i < 4; i++) {
      vec2 move = mapAt(there).xy;
      float slope = (mapAt(there + vec2(0.0, 3.0)).y - move.y) / 3.0;
      vec2 miss = there + (1.0 - way) * move - p;
      there -= vec2(miss.x, miss.y / max(1.0 + (1.0 - way) * slope, 0.2));
    }
    vec3 found = mapAt(there);
    busy = found.z * smoothstep(0.0, 0.4, amount);
    p = there + found.xy;
    vec4 rest = at(p);
    rest.rgb = mix(rest.rgb, texture2D(faces, inSheet(there)).rgb * rest.a, busy);
    color = rest;
  } else {
    color = at(p);
  }
  color = eye(color, p, vec2(226.0, 376.0), vec2(301.0, 388.0), 22.5, 7.0, max(eyes.z, 0.0), busy);
  color = eye(color, p, vec2(383.0, 392.0), vec2(468.0, 394.0), 21.0, 7.0, max(eyes.w, 0.0), busy);

  gl_FragColor = color;
}`
