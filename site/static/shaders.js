// The shaders of the 3D view. Lengths are in CSS pixels, y points down.

export const VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1), 0, 1);
}`;

const COMMON = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 view;     // the window
uniform vec2 pixels;   // the canvas
uniform mat3 plane;    // from the window to the tilted page: the inverse of its CSS transform
uniform vec2 sheet;    // the page
uniform float scroll;
uniform float top;     // where the sheet begins; above it is the wall
uniform float stripe;  // where the lower paint of the wall begins
uniform float pitch;   // the pitch of the dots
uniform float bandTop; // the part of the page in the mask, in dots
uniform vec2 bandSize;
uniform float bare;    // 1 without a wall and tape: the paper has no end
uniform float relief;  // how strongly the lamp shows the surface
uniform float fine;    // groups of phosphor for each dot, on the CRT
uniform float lines;   // and lines of the beam
uniform float curve;   // how much its glass bulges
uniform sampler2D mask;

// While the page is being printed: a head goes over it row by row, 16 dots high.
uniform float clock;    // in seconds, or negative when everything is printed
uniform float pace;     // of the head, in dots for each second
uniform int firstRow;
uniform vec3 rows[128]; // for each half of a row: when the head starts, from where, and how far it goes
uniform sampler2D before; // what was there: another mask, if hasBefore is 1
uniform float hasBefore;
uniform float beforeTop;
uniform vec2 beforeSize;
out vec4 color;

float hash(vec2 p) {
  uvec2 q = uvec2(ivec2(floor(p))) * uvec2(1597334673u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334673u;
  n ^= n >> 15;
  return float(n * 2246822519u >> 8) / 16777216.0;
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

// The text at a place on the page, in dots.
float text(vec2 p, float level) {
  float now = textureLod(mask, (p - vec2(0, bandTop)) / bandSize, level).r;
  if (clock < 0.0) return now;
  vec2 cell = floor(p);
  int i = int(floor(cell.y / 8.0)) - firstRow * 2;
  if (i < 0 || i >= 128) return now;
  // One dot at a time: a line of dots from left to right, and then the line of dots below it.
  float way = cell.x - rows[i].y + mod(cell.y, 16.0) * rows[i].z;
  if (level > 2.0) way += exp2(level - 2.0) * rows[i].z; // a blurred sample holds dots below it too
  if (rows[i].x + way / pace <= clock) return now;
  return hasBefore * textureLod(before, (p - vec2(0, beforeTop)) / beforeSize, level).r;
}

float selected(vec2 p, float level) {
  return textureLod(mask, (p - vec2(0, bandTop)) / bandSize, level).g;
}

// The place on the page, in CSS pixels, that this pixel of the canvas shows.
vec2 toPlane(vec2 at) {
  vec3 p = plane * vec3(vec2(at.x, pixels.y - at.y) * view / pixels, 1);
  return p.xy / p.z;
}

// Distance to a rectangle, negative inside.
float box(vec2 p, vec2 low, vec2 high) {
  vec2 d = max(low - p, p - high);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

vec3 toScreen(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
`;

export const PAPER = `${COMMON}
// The wall, the sheet and the tape are one surface. Each adds to its height and its color,
// and then everything is lit once, by the same lamp. Lengths are in dots of the font.

const mat2 TURN = mat2(0.80, 0.60, -0.60, 0.80); // so the noise does not show its grid

// One lamp, near the upper left of the window: the direction away from it, and its brightness.
vec3 lamp(vec2 p) {
  float far = max(view.y, sheet.x) * 0.95;
  vec2 way = p - vec2(sheet.x * 0.08, scroll - view.y * 0.22);
  float d = dot(way, way) / (far * far);
  return vec3(way / far / sqrt(1.0 + d), 1.06 / (1.0 + d * 0.17));
}

float sheetEdge(vec2 q) {
  if (bare > 0.5) return -1000.0;
  return box(q, vec2(0, top / pitch), sheet / pitch);
}

// A strip of tape around a point: along, across, and the distance to its rim.
vec3 strip(vec2 q, vec2 at, float angle) {
  vec2 d = q - at;
  float c = cos(angle), n = sin(angle);
  vec2 t = vec2(c * d.x + n * d.y, c * d.y - n * d.x);
  float teeth = abs(fract(t.y * 1.1 + at.x) - 0.5) * 0.7;
  return vec3(t, max(abs(t.x) - 16.0 + teeth, abs(t.y) - 5.5));
}

vec3 tape(vec2 q) {
  if (bare > 0.5) return vec3(0, 0, 1000);
  float y = top / pitch, right = sheet.x / pitch;
  return q.x < right * 0.5 ? strip(q, vec2(2.0, y + 2.5), -0.74) : strip(q, vec2(right - 2.5, y + 2.0), 0.83);
}

// How high the surface is. The wall is uneven, the paper lies on it and follows it, and the
// tape is pressed onto both.
float height(vec2 q) {
  vec2 r = TURN * q, u = TURN * r;
  float broad = noise(r * 0.035) * 2.2 + noise(u * 0.11 + 7.0) * 0.45;
  float roller = noise(r * 0.46) * 0.27 + noise(u * 1.0 + 17.0) * 0.14;
  float fiber = noise(r * vec2(0.9, 2.1) + 40.0) * 0.12 + noise(u * vec2(2.6, 1.2) + 90.0) * 0.08;

  float edge = sheetEdge(q);
  float on = smoothstep(0.35, -0.35, edge);
  float wall = broad + roller + fiber * 0.35;
  float paper = broad * 0.8 + roller * 0.25 + fiber + 0.34;
  if (on > 0.0) paper -= text(q, 1.5) * 0.20; // pushed in by the pins
  float h = mix(wall, paper, on);

  vec3 t = tape(q);
  if (t.z < 0.5) {
    // The film bridges the small bumps, and slopes down from the edge of the paper.
    float slope = smoothstep(1.3, -0.35, edge);
    float film = broad * mix(1.0, 0.85, slope) + roller * mix(0.6, 0.2, slope) + 0.34 * slope + 0.16
               + noise(t.xy * vec2(0.12, 0.7) + 3.0) * 0.12;
    h = mix(h, film, smoothstep(0.25, -0.25, t.z));
  }
  return h;
}

// Years of sun, hands and smoke. They passed over the wall and everything on it.
vec3 age(vec2 q) {
  vec2 r = TURN * q;
  float a = noise(r * 0.013 + 2.0) * 0.55 + noise(TURN * r * 0.037 + 8.0) * 0.30 + noise(r * 0.11 + 5.0) * 0.15;
  return 1.0 - vec3(0.045, 0.058, 0.095) * a;
}

// The wall of a Korean office in the 1980s: ivory above, jade oil paint below, and a painted
// stripe between them.
vec3 wallColor(vec2 q, float pixel) {
  float y = q.y - stripe / pitch + (noise(vec2(q.x * 0.04, 3.0)) - 0.5) * 0.45; // painted by hand
  float soft = max(0.25, pixel);
  float lower = smoothstep(-soft, soft, y);
  vec3 paint = mix(vec3(0.915, 0.888, 0.815), vec3(0.655, 0.750, 0.680), lower);
  return mix(paint, vec3(0.345, 0.450, 0.400), lower * smoothstep(soft, -soft, y - 4.5));
}

// The paper with its ink and marker, before any light.
vec3 paperColor(vec2 q, vec2 away, float width) {
  vec3 paper = vec3(0.965, 0.957, 0.930);

  // Selected text: a highlighter, with wet edges and streaks along the line.
  vec2 shaky = (vec2(noise(q * 0.65 + 11.0), noise(q * vec2(0.1, 0.8) + 31.0)) - 0.5) * 1.1;
  float marker = smoothstep(0.3, 0.7, selected(q + shaky, 0.5));
  if (marker > 0.0) {
    float rim = 1.0 - smoothstep(0.55, 1.0, selected(q + shaky, 3.0));
    float streak = noise(vec2(q.x * 0.04, q.y * 1.7) + 70.0);
    paper *= mix(vec3(1), vec3(1.0, 0.925, 0.26), marker * (0.82 + 0.12 * streak + 0.06 * rim));
  }

  float amount = text(q, 0.0);
  if (amount < 0.01) return paper;

  // The center of the dot: on the grid, or half a dot beside it.
  vec2 center = floor(q) + 0.5;
  float side = q.x < center.x ? -0.5 : 0.5;
  if (text(center + vec2(side, 0), 1.0) > text(center, 1.0) + 0.2) center.x += side;
  vec2 from = (q - center) * 2.0;

  float bleed = (noise(TURN * q * vec2(2.6, 4.2) + 7.0) - 0.5) * 0.4;
  float inked = smoothstep(0.5 - width, 0.5 + width, amount + bleed);

  // Each pin leaves a small bowl of ink, pressed with its own strength.
  float bowl = clamp(dot(from, from), 0.0, 1.0);
  float shine = max(0.0, dot(from, away) * 1.5) * bowl;
  float strength = 0.90 + 0.10 * hash(center * 2.0) - 0.10 * noise(q * vec2(0.03, 0.9));
  vec3 black = vec3(0.080, 0.076, 0.086) + 0.09 * min(shine, 1.0) + 0.03 * bowl;
  return mix(paper, black, inked * strength);
}

void main() {
  vec2 p = toPlane(gl_FragCoord.xy) + vec2(0, scroll);
  vec2 q = p / pitch;
  vec2 dx = dFdx(q), dy = dFdy(q);
  float pixel = max(length(dx), length(dy));
  vec3 light = lamp(p);
  vec2 away = light.xy;

  // The colors.
  float edge = sheetEdge(q);
  float on = clamp(0.5 - edge / pixel, 0.0, 1.0);
  vec3 surface = vec3(0);
  if (on < 1.0) surface = wallColor(q, pixel);
  if (on > 0.0) {
    // Four samples for each pixel.
    float width = clamp(0.7 * pixel, 0.12, 0.5);
    vec3 sum = paperColor(q + dx * 0.125 + dy * 0.375, away, width)
             + paperColor(q - dx * 0.375 + dy * 0.125, away, width)
             + paperColor(q + dx * 0.375 - dy * 0.125, away, width)
             + paperColor(q - dx * 0.125 - dy * 0.375, away, width);
    surface = mix(surface, sum / 4.0, on);
  }
  vec3 t = tape(q);
  float film = clamp(0.5 - t.z / pixel, 0.0, 1.0);
  if (film > 0.0) {
    float cloud = noise(t.xy * vec2(0.16, 0.30)) * 0.65 + noise(t.xy * vec2(0.07, 1.5) + 9.0) * 0.35;
    surface *= mix(vec3(1), mix(vec3(0.985, 0.950, 0.845), vec3(0.950, 0.885, 0.720), cloud), film);
  }
  surface *= age(q);

  // The light. Slopes that face the lamp are brighter, and those behind them darker.
  float e = max(0.35, pixel * 0.75);
  vec2 slope = vec2(height(q + vec2(e, 0)) - height(q - vec2(e, 0)),
                    height(q + vec2(0, e)) - height(q - vec2(0, e))) / (2.0 * e);
  float facing = dot(slope, away);
  float shade = light.z * (1.0 + 0.36 * relief * facing / (1.0 + abs(facing) * 0.8));

  // The sheet keeps some light from the wall right beside it, mostly on the far side.
  float beside = (1.0 - on) * (1.0 - 0.5 * film);
  float thrown = smoothstep(0.5, -0.5, sheetEdge(q - away * 0.9));
  shade *= 1.0 - beside * (0.24 * thrown + 0.09 * exp(-max(edge, 0.0) / 1.6));

  // Glossy where there is film or oil paint: a soft reflection of the lamp.
  float oil = (1.0 - on) * smoothstep(-0.5, 0.5, q.y - stripe / pitch);
  float gloss = max(film * 0.05, oil * 0.035) * smoothstep(0.0, 0.5, facing + 0.12);

  // Bright parts are rounded off, as on film, so they keep their color.
  vec3 result = (surface * shade + gloss) * vec3(1.0, 0.988, 0.957);
  result = mix(result, 1.0 - 0.14 * exp(-(result - 0.86) / 0.14), step(0.86, result));
  color = vec4(result, 1);
}`;

export const CRT = `${COMMON}
// How much of the bar from a to b, repeated in every cell, is in a window around x.
float bars(float x, float a, float b, float window) {
  float low = x - window * 0.5, high = x + window * 0.5;
  float first = floor(low) * (b - a) + clamp(fract(low) - a, 0.0, b - a);
  float last = floor(high) * (b - a) + clamp(fract(high) - a, 0.0, b - a);
  return (last - first) / window;
}

// How strong the beam is at a place on its line.
float beam(vec2 q, float level) {
  float lit = smoothstep(0.25, 0.75, text(q, level));
  float inverted = step(0.5, selected(q, level));
  return mix(lit, (1.0 - lit) * 0.8, inverted); // selected text, as in a terminal
}

// The glass bulges, so straight lines bend a little toward the edges.
vec2 bulge(vec2 at) {
  vec2 n = at / pixels * 2.0 - 1.0;
  n *= 1.0 + curve * vec2(0.034, 0.050) * n.yx * n.yx;
  return (n * 0.5 + 0.5) * pixels;
}

void main() {
  vec2 q = toPlane(bulge(gl_FragCoord.xy)) / pitch; // the screen has no end: it fills the window
  vec2 part = max(abs(dFdx(q)) + abs(dFdy(q)), 0.001);

  // The lines and the phosphor stay where they are, and the page scrolls by whole lines.
  float row = floor(scroll / pitch * lines + 0.5) / lines;
  vec2 from = gl_FragCoord.xy / pixels * 2.0 - 1.0;

  // The letters keep the round dots of the font. The lines of the beam are finer than that.
  // The three beams do not meet exactly, least of all at the sides.
  vec2 t = q + vec2(0, row);
  float miss = 0.03 + 0.07 * from.x * from.x;
  float level = max(0.0, log2(part.x * 4.0) - 0.3);
  vec3 power = vec3(beam(t - vec2(miss, 0), level), beam(t, level), beam(t + vec2(miss, 0), level));

  // Each line is brightest in its middle, and a bright one is wider.
  float y = fract(q.y * lines) - 0.5;
  vec3 width = 0.24 + 0.07 * power;
  vec3 blurred = sqrt(width * width + part.y * part.y * lines * lines / 12.0); // by the size of a pixel
  vec3 shape = vec3(0);
  for (int i = -1; i <= 1; i++) {
    float away = y - float(i);
    shape += exp(-0.5 * away * away / (blurred * blurred)) * width / blurred;
  }
  vec3 drawn = power * shape;
  float raster = shape.g; // the lines show even where the screen is black

  // The phosphor: slots of red, green and blue, and every other group is half a slot lower.
  vec2 c = q * fine;
  vec2 window = part * fine;
  float shift = mod(floor(c.x), 2.0) * 0.5;
  vec3 slot = vec3(bars(c.x, 0.03, 0.31, window.x),
                   bars(c.x, 0.36, 0.64, window.x),
                   bars(c.x, 0.69, 0.97, window.x)) / 0.28;
  // Too small to show three colors, as on a narrow window: white instead of a rainbow.
  slot = mix(slot, vec3(dot(slot, vec3(1.0 / 3.0))), smoothstep(0.28, 0.44, window.x));
  slot *= bars(c.y * 0.6 + shift, 0.07, 0.93, window.y * 0.6) / 0.86;

  // Light spreads in the thick glass, wider and bluer with the distance.
  float near = 0.0, far = 0.0;
  for (int i = 0; i < 8; i++) {
    float angle = float(i) * 0.7854 + 0.4;
    vec2 way = vec2(cos(angle), sin(angle));
    near += text(t + way * 1.5, 3.0) / 8.0;
    far += max(text(t + way * 6.0, 5.0), selected(t + way * 6.0, 5.0) * 0.6) / 8.0;
  }
  vec3 glow = near * vec3(0.060, 0.080, 0.100) + far * vec3(0.060, 0.105, 0.165);

  vec3 white = vec3(0.90, 1.0, 1.10); // the cold white of an old monitor
  vec3 light = drawn * white * (slot * 0.92 + 0.22) * 1.45;
  light += raster * vec3(0.0050, 0.0070, 0.0080) * slot;
  light += glow * (slot * 0.5 + 0.5);

  // The gray glass is never black, and its curve catches some light of the room at the top.
  vec2 bow = vec2(from.x * 0.8 + 0.35, from.y - 0.75 + 0.16 * from.x * from.x);
  float sheen = exp(-dot(bow * bow, vec2(1.6, 14.0)));
  light += vec3(0.0016, 0.0020, 0.0022) + vec3(0.0080, 0.0100, 0.0115) * sheen;

  // The picture ends in round corners, just at the edge of the window.
  vec2 rim = pow(abs(from), vec2(7.0));
  light *= 1.0 - 0.9 * smoothstep(0.93, 1.09, pow(rim.x + rim.y, 1.0 / 7.0));

  vec3 result = toScreen(light);
  color = vec4(result + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1);
}`;

// The picture through a camera: sharp in the middle, soft and dark at the edges of the window.
export const LENS = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D picture;
uniform vec2 center;    // the middle of the sharp part, from -1 to 1
uniform float sharp;    // where the blur begins: 0 in the middle, 1 at a side
uniform float blur;     // its radius in a corner, in pixels
uniform float split;    // how far red and blue are apart from green there, in pixels
uniform float dim;
uniform float grain;    // how strong the noise is
uniform mat3 ground;    // from the window to where the noise lies: the page, or the picture itself
uniform float scroll;
uniform float ratio;    // pixels for each CSS pixel
uniform float page;     // the width of the page, as a part of the window
uniform float menu;     // 1 at the top of the page
uniform float footer;   // 1 at the end of the page
uniform float keyboard; // 1 with an on-screen keyboard
out vec4 color;

// Three random numbers around 0 for each grain, one for each color.
vec3 grain3(ivec2 p) {
  uvec3 v = uvec3(uvec2(p + 4096), 7u) * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return vec3(v >> 8u) / 8388608.0 - 1.0;
}

// The grains run into each other a little, so they are not squares.
vec3 grains(vec2 p) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(grain3(i), grain3(i + ivec2(1, 0)), f.x),
             mix(grain3(i + ivec2(0, 1)), grain3(i + ivec2(1, 1)), f.x), f.y);
}

void main() {
  vec2 size = vec2(textureSize(picture, 0));
  vec2 at = gl_FragCoord.xy / size;
  vec2 from = abs(at * 2.0 - 1.0);

  // 1 in the middle of a side, 1.26 in a corner.
  float edge = pow(dot(from * from, from), 1.0 / 3.0);
  // About a third of the window is soft. The text is kept out of it at the sides, at the menu
  // and the footer, and above an on-screen keyboard.
  vec2 focus = abs(at * 2.0 - 1.0 - center);
  focus.x *= 1.0 - 0.2 * smoothstep(0.6, 0.9, page);
  float ends = at.y > 0.5 ? menu : footer;
  focus.y *= 1.0 - 0.5 * ends * smoothstep(1.0, 0.93, from.y);
  if (at.y < 0.5) focus.y *= 1.0 - keyboard;
  float soft = smoothstep(sharp, sharp + 0.6, pow(dot(focus * focus, focus), 1.0 / 3.0));
  float radius = blur * pow(soft, 1.5);

  // A simple lens bends each color a little differently, so away from the middle they part.
  vec2 apart = normalize((at - 0.5) * size + 0.001) * split * soft / size;

  vec3 sum = texelFetch(picture, ivec2(gl_FragCoord.xy), 0).rgb;
  if (radius > 0.4 || split * soft > 0.2) {
    // A disk of samples, like the opening of a lens. Squares are close to linear light.
    float level = max(0.0, log2(max(radius, 1.0) / 2.5));
    sum = vec3(0);
    for (int i = 0; i < 48; i++) {
      float angle = float(i) * 2.39996;
      vec2 way = at + vec2(cos(angle), sin(angle)) * sqrt((float(i) + 0.5) / 48.0) * radius / size;
      vec3 one = vec3(textureLod(picture, way + apart, level).r,
                      textureLod(picture, way, level).g,
                      textureLod(picture, way - apart, level).b);
      sum += one * one;
    }
    sum = sqrt(sum / 48.0);
  }

  float light = 1.0 - dim * smoothstep(0.45, 1.3, edge);
  vec3 result = sum * light;
  // The noise lies over everything alike, shows most in the darker parts, and scrolls with the page.
  vec3 place = ground * vec3(vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / ratio, 1);
  vec2 g = (place.xy / place.z + vec2(0, scroll)) / 1.25;
  vec3 noise = grains(g) * 0.65 + grains(g * 0.47 + 31.7) * 0.55;
  noise = mix(vec3(dot(noise, vec3(1.0 / 3.0)) * 1.6), noise, 0.4); // mostly gray, with some color
  float bright = dot(result, vec3(0.3, 0.6, 0.1));
  color = vec4(result + noise * grain * (1.0 - 0.45 * bright), 1);
}`;
