(() => {
"use strict";

const art = {
  "station": "station/station.webp",
  "tunnel": "station/tunnel.webp",
  "train": "station/train.webp",
  "pp21Section": "station/metro.webp",
  "pp18Concourse": "station/pp18_concourse.webp",
  "pp21Platform": "station/pp21_platform.webp",
  "vs01Entry": "station/vs01_entry.webp",
  "coordination": "station/coordination.webp",
  "urban": "station/urban.webp",
  "north": "station/north.webp",
  "nile": "station/nile.webp",
  "community": "station/community.webp",
  "skylines": "station/skylines.webp",
  "daylight": "station/daylight.webp",
  "mobile": "station/mobile.webp",
  "inside": "station/inside.webp",
  "northStudio": "station/northStudio.webp",
  "communityDeck": "station/communityDeck.webp",
  "entrySection": "station/entrySection.webp",
  "nilePlan": "station/nilePlan.webp"
};

const point = { x: .5, y: .575 };
const portrait = window.matchMedia("(max-aspect-ratio: 4/5)");
const train = document.querySelector("#train");
const led = document.querySelector("#train-display");
const marquee = led.querySelector(".train-display-track");
const scene = document.querySelector("#scene");
const canvas = document.querySelector("#station");
const shade = document.querySelector(".shade");
const reflection = document.querySelector("#reflection");
const shadow = document.querySelector("#train-shadow");
const headline = document.querySelector("#headline");
const cue = document.querySelector("#cue");
const journey = document.querySelector(".journey");
const chapter = document.querySelector("#chapter");
const projects = document.querySelector("#projects");

const stops = ["Professional work", "Academic work"];
const pause = document.querySelector("#pause");
const exhibits = [
  ["pp18", "Bangkok MRT · PP18", "2022–2023", "Bangkok, Thailand", "Si Yan Station"],
  ["coordination", "VS01", "2022–2023", "Bangkok, Thailand", "Ventilation shaft · Revit coordination"],
  ["urban", "The Urban Playground", "2026 · S2", "Heidelberg West, Melbourne", "Public landscape + recreation"],
  ["north", "Reinvent RMIT North Precinct", "2025 · S2", "Carlton, Melbourne", "Learning spaces + gardens"],
  ["nile", "Nile Zero", "Year 3 · S1", "Rhoda Island, Cairo", "Collective housing"],
  ["community", "Ruay Ruengrung Community", "Year 3 · S2", "Bangkok, Thailand", "Riverside community + public realm"],
  ["pp21", "Bangkok MRT · PP21", "2022–2023", "Bangkok, Thailand", "Purple Line station"],
];

// Each pair of screens shares a platform, with independent ad reels.
const reels = [
  [[0,"entrySection"], [6,"pp21Platform"], [0,"pp18Concourse"], [6,"pp21Section"]],
  [[1,"vs01Entry"], [1,"coordination"], [1,"inside"]],
  [[2,"urban"], [4,"nile"], [2,"urban"], [4,"nilePlan"]],
  [[3,"north"], [5,"community"], [3,"northStudio"], [5,"communityDeck"]]
];
const frames = reels.flat();
const initialSlots = reels.map((_, i) => reels.slice(0,i).flat().length);
let transition = null;
function setCaption(display, slide) {
  const [project, imageKey] = display.reel[slide];
  const [key, label, date, location, program] = exhibits[project];
  display.label = label;
  display.link.setAttribute("aria-label", label + " — " + program + ", " + location + ", " + date);
  display.link.href = "project-" + key + ".html";
  display.link.firstElementChild.textContent = label;
  display.panel.setAttribute("aria-label", "Next image on " + (display.right ? "right" : "left") + " screen. Showing " + label);
  if (scene.classList.contains("still-mode")) {
    display.panel.style.setProperty("--poster-art", 'url("' + art[imageKey] + '")');
  }
}
const displays = reels.map((reel, index) => {
  const panel = document.createElement("button");
  const link = document.createElement("a");
  panel.className = "screen";
  panel.type = "button";
  panel.title = "Next image";
  panel.hidden = link.hidden = true;
  link.className = "project";
  link.append(document.createElement("span"));
  projects.append(panel, link);
  const item = { panel, link, reel, index, slide: 0, pair: Math.floor(index / 2), right: index % 2 === 1 };
  setCaption(item, 0);
  return item;
});

function mix(start, end, p) { return start + (end - start) * p; }
function clamp(value) { return Math.min(1, Math.max(0, value)); }
function smooth(start, end, value) {
  const p = clamp((value - start) / (end - start));
  return p * p * (3 - 2 * p);
}

// The same track coordinates drive the camera, light, display cases and LED.
// Two stations and a single short, four-arch tunnel.
const bayLength = .71;
const tunnelStart = 3.70;
const tunnelEnd = tunnelStart + 4 * bayLength;
const academicZ = tunnelEnd - .495;
const exhibitPositions = [0, academicZ];
const departureEnd = .253;
const platformWidth = .211;
const cruiseWidth = .118;

// Cubic interpolation between scroll stops, with matched tangents.
const route = [
  [departureEnd, 0, 0],
  [.398, .76, 11.5],
  [.526, 2.99, 26],
  [.572, 4.2, 26],
  [.704, academicZ, .19],
  [1, academicZ + .023, 0]
];

function cameraPosition(progress) {
  if (progress <= departureEnd) return 0;
  const end = route.findIndex(([position]) => progress <= position);
  const [p0, z0, v0] = route[end - 1];
  const [p1, z1, v1] = route[end];
  const span = p1 - p0;
  const t = (progress - p0) / span;
  const tangent = v0 * (1 - t) - v1 * t;
  return mix(z0, z1, t * t * (3 - 2 * t)) + span * t * (1 - t) * tangent;
}

function motion(progress) {
  const distance = cameraPosition(progress);
  const inTunnel = smooth(tunnelStart - 2.55, tunnelStart - .35, distance)
    * (1 - smooth(tunnelEnd - 2.80, tunnelEnd - .75, distance));
  const stop = Number(distance > (tunnelStart + tunnelEnd) / 2);
  const width = 1 / mix(1 / platformWidth, 1 / cruiseWidth, smooth(0, departureEnd, progress));
  // Use the actual projected width so the fade follows the same curve
  // in either direction, including a pause halfway through departure.
  const departure = clamp((platformWidth - width) / (platformWidth - cruiseWidth));
  const opacity = mix(.95, .8, departure);
  return { distance, inTunnel, stop, width, opacity };
}

function imageFrom(uri) {
  const source = new Image();
  source.src = uri;
  return source.decode().then(() => source);
}

// The two stations share a single atlas for all fifteen project views.
function galleryTexture(images) {
  const sheet = document.createElement("canvas");
  sheet.width = 2048;
  sheet.height = 2048;
  const brush = sheet.getContext("2d");
  brush.imageSmoothingQuality = "high";
  frames.forEach(([,key], index) => {
    const image = images[key];
    const aspect = image.naturalWidth / image.naturalHeight;
    const target = 1.86;
    const width = image.naturalWidth * Math.min(1, target / aspect);
    const height = image.naturalHeight * Math.min(1, aspect / target);
    const x = (image.naturalWidth - width) / 2;
    const y = (image.naturalHeight - height) / 2;
    const col = index % 3;
    const row = Math.floor(index / 3);
    brush.drawImage(image, x, y, width, height, col * 2048/3, row * 409.6, 683, 410);
  });
  return sheet;
}

function noiseTexture() {
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 128;
  const brush = sheet.getContext("2d");
  const pixels = brush.createImageData(128, 128);
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data[i] = Math.random() * 255;
    pixels.data[i + 1] = Math.random() * 255;
    pixels.data[i + 3] = 255;
  }
  brush.putImageData(pixels, 0, 0);
  return sheet;
}

function makeRenderer(images) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return null;

  function shader(kind, source) {
    const item = gl.createShader(kind);
    gl.shaderSource(item, source);
    gl.compileShader(item);
    if (!gl.getShaderParameter(item, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(item));
    return item;
  }

  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, `
    attribute vec2 vertex;
    varying vec2 uv;
    void main() {
      gl_Position = vec4(vertex, 0., 1.);
      uv = vec2(vertex.x * .5 + .5, .5 - vertex.y * .5);
    }
  `));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
precision highp float;
varying vec2 uv;
uniform sampler2D station, mobile, skylines, daylight, tunnel, gallery, vapour, lightMap;
uniform bool portrait;
uniform float cameraZ, time;
const vec2 vp = vec2(.5, .575);
const float entry = ${tunnelStart};
const float exitZ = ${tunnelEnd};
const float bay = ${bayLength};
const float academicZ = ${academicZ};
uniform vec4 slides;
uniform vec3 change; // screen index, target atlas slot, elapsed fraction

vec3 tint(float stop) {
  return stop < .5 ? vec3(.91,.72,.62) : vec3(.41,.435,.47);
}
vec3 ambient(float distance) {
  return mix(tint(0.),tint(1.),smoothstep(entry-.75,exitZ-.55,distance));
}

vec2 registration(vec2 p) {
  if (portrait) return vec2(p.x, .575 + (p.y - vp.y) / 3.1);
  p.y = .617 + (p.y - vp.y) * (p.y < vp.y ? 1.073 : .907);
  return p;
}

float luma(vec3 c) { return dot(c, vec3(.275,.62,.105)); }

// All stops use exactly the same bronze shell. Separate the warm specular
// reflections from the neutral stone, so the light sources can change colour.
vec3 stationColor(vec2 p, float stop) {
  vec3 base = portrait ? texture2D(mobile,p).rgb : texture2D(station, p).rgb;
  float grey = luma(base);
  float blue = max(0., base.b - base.r);
  float warmth = max(0., base.r - base.b);
  float white = smoothstep(.5,.94,grey);
  if (stop < .5) {
    vec3 bronze = mix(vec3(grey), base, .69) * vec3(.98,.99,1.);
    vec3 reflected = grey * vec3(1.16, .984, .94);
    bronze = mix(bronze, reflected, smoothstep(.005,.095,blue));
    float scarlet = smoothstep(.12,.45, base.r - base.g) * (1. - smoothstep(.04,.23,base.g - base.b));
    vec3 trim = mix(vec3(grey * 1.14),vec3(1.,.60,.45) * base.r, .48);
    bronze = mix(bronze, trim, scarlet * .9);
    return mix(bronze, vec3(1., .91, .81), white * .71);
  }
  float black = grey * (.66 + .45 * smoothstep(.25,.88, grey)) + .085 * warmth;
  return black * vec3(.97,.99,1.03);
}

// The two footbridges belong to the station. The distant environment only
// shows through the voids above, between and below the girders.
float gap(float y, float lo, float hi) {
  return smoothstep(lo,lo+.005,y) * (1.-smoothstep(hi-.005,hi,y));
}

vec3 roofView(vec2 p, vec2 farUV, float stop) {
  vec3 frame = stationColor(p, stop);
  float y = p.y;
  if (portrait) {
    // The phone plate has a tall elliptical oculus and two narrow bridges.
    if (stop < .5) return frame;
    vec2 arch = (p - vec2(.499,.258)) / vec2(.353,.206);
    float opening = 1. - smoothstep(.94,1.01,length(arch));
    float panes = gap(y,.05,.415) + gap(y,.437,.481);
    float lower = 1.-smoothstep(.142,.172,abs(p.x-.5));
    float skyMask = clamp(opening * panes + lower * gap(y,.437,.482),0.,1.);
    vec2 skyUV = clamp((farUV - vec2(.5,.278)) * vec2(1.52,2.12) + .5, .004,.996);
    skyUV.x = (skyUV.x + 1.) * .5;
    vec3 city = texture2D(skylines,skyUV).rgb;
    city *= 1.38;
    // Preserve the glass balustrades while attenuating the daytime light.
    float bridge = gap(y,.412,.437) + gap(y,.479,.50) + smoothstep(.498,.552,y);
    float central = 1. - smoothstep(.07,.32, abs(p.x-.5));
    frame *= 1. - .67 * bridge * central;
    return mix(frame,city,skyMask);
  }
  float curve = max(.17 - y, 0.);
  float radius = .20 - 2.44 * curve * curve - max(0., y-.177) * .501;
  float opening = 1. - smoothstep(radius-.014, radius+.002, abs(p.x-.5));
  float windows = gap(y,-.1,.198) + gap(y,.231,.375) + gap(y,.395,.582);
  float visibility = opening * windows;
  if (visibility < .001) return frame;
  vec3 city;
  if (stop < .5) {
    // Show a full band of pre-sunset sky and the tops of the glass towers.
    vec2 view = vec2((farUV.x-.5)*2.75 + .5, farUV.y*1.61 + .212);
    city = texture2D(daylight, clamp(view,.005,.995)).rgb;
    city *= vec3(1.04,.98,.96);
  } else {
    vec2 farSky = clamp((farUV - vec2(.5,.15)) * vec2(2.56,1.67) + vec2(.5,.56), .006,.994);
    farSky.x = (farSky.x + 1.) * .5;
    city = texture2D(skylines, farSky).rgb;
    city *= 1.22;
  }
  float balustrade = gap(y,.159,.207) + gap(y,.339,.38);
  float bar = abs(fract((p.x-.5) * 43. + .31)-.5);
  city *= 1.-balustrade * (.13 + .54 * (1.-smoothstep(.013,.044,bar)));
  city *= 1. - .6 * (gap(y,.158,.167) + gap(y,.338,.347));
  vec3 mist = stop < .5 ? vec3(.75, .54, .46) : tint(stop) * .52;
  city = mix(city, mist, smoothstep(.315,.52,y));
  return mix(frame, city, visibility);
}

// A low-resolution copy of each project supplies local light, sampled
// inside its own atlas tile so a neighbouring project cannot bleed in.
vec3 screenLight(float slot, vec2 crop) {
  vec2 cell = vec2(mod(slot,3.),floor(slot/3.));
  vec2 extent = vec2(12.,8.);
  vec2 pos = (cell*extent + .5 + clamp(crop,0.,1.) * (extent-1.)) / vec2(36.,40.);
  return texture2D(lightMap,pos).rgb;
}

vec3 displayColor(vec3 c, float stop) {
  vec3 tone = stop < .5 ? vec3(1.,.926,.841) : vec3(.98,.98,.994);
  return clamp((c - .38) * 1.06 + .403,0.,1.) * tone;
}

float roundedDisplay(vec2 local, float aspect, float radius) {
  vec2 d = (abs(local-.5)-.5) * vec2(aspect,1.) + radius;
  return length(max(d,0.)) + min(max(d.x,d.y),0.) - radius;
}

vec3 poster(float slot, vec2 p) {
  vec2 cell = vec2(mod(slot,3.),floor(slot/3.));
  return texture2D(gallery, (cell + clamp(p,.009,.991))/vec2(3.,5.), -.45).rgb;
}

// A narrow sweep travels across the glass, with one brief local dip in
// the overhead lamps. Both effects are registered in wall coordinates.
vec3 picture(vec2 p, vec3 surface, float stop) {
  bool right = p.x > .5;
  float x = right ? 1. - p.x : p.x;
  float screen = stop*2. + (right ? 1. : 0.);
  bool activePanel = abs(screen-change.x) < .1;
  if (activePanel) {
    float lampY = portrait ? .451 + x*.228 : .217 + .73*x;
    float mask = 1.-smoothstep(.37,1.,abs(p.y-lampY)/(portrait ? .011 : .03));
    mask *= gap(x,.065,.341);
    float blink = smoothstep(.0,.16,change.z)*(1.-smoothstep(.19,.41,change.z));
    surface *= 1. - mask * blink * .94;
    surface += mask * .115 * gap(change.z,.417,.52);
  }
  vec2 range = vec2(.042, .326);
  vec2 upper = vec2(.313,.484);
  vec2 lower = vec2(.705,.653);
  if (portrait) {
    range = vec2(.045, .312);
    upper = vec2(.479,.533);
    lower = vec2(.590,.575);
  }
  float t = (x-range.x) / (range.y-range.x);
  if (t < -.19 || t > 1.12) return surface;
  float top = mix(upper.x,upper.y,t);
  float bottom = mix(lower.x,lower.y,t);
  float h = bottom - top;
  float y = (p.y - top) / h;
  if (y < -.31 || y > 1.85) return surface;
  float plinth = portrait ? mix(.628,.596,t) : mix(.798,.698,t);
  if (portrait && t >= 0. && t <= 1. && y >= 1. && p.y < plinth) {
    float edgeLight = 1. - smoothstep(.0005,.0019,p.y-bottom);
    vec3 metal = vec3(.095,.086,.08) + surface * .105;
    surface = mix(metal, vec3(.80) * (.67 + .34*tint(stop)),edgeLight);
  }

  // Distances are in local panel heights. The far corners shrink in
  // perspective and stay attached to the sloping upper and lower edges.
  float aspect = (range.y-range.x)*(portrait ? .46154 : 1.64)/h;
  float d = roundedDisplay(vec2(t,y),aspect,portrait ? .098 : .078);
  float softness = portrait ? .008 : .004;
  float floorY = (p.y - plinth) / h;
  float floorMask = smoothstep(-.035,.055,floorY) * (1.-smoothstep(.06,.48,floorY))
                  * smoothstep(-.095,.13,t) * (1.-smoothstep(.85,1.05,t));
  if (d > .275 && floorMask < .001) return surface;
  float u = t * (.5 - range.y) / (.5 - x);
  vec2 crop = clamp(vec2(right ? 1.-u : u,y),.009,.991);
  if (portrait && (stop < .5 || right)) crop.x = .5 + (crop.x - .5) * .69;
  float slot = stop < .5 ? (right ? slides.y : slides.x) : (right ? slides.w : slides.z);
  float axis = right ? crop.x : 1.-crop.x;
  float wipe = smoothstep(.10,1.,change.z) * 1.44 - .22;
  float amount = activePanel ? smoothstep(-.205,.205,wipe-axis) : 0.;
  vec3 spill = screenLight(slot,crop);
  if (activePanel) spill = mix(spill,screenLight(change.y,crop),amount);
  spill = displayColor(spill,stop);
  spill = clamp(mix(vec3(luma(spill)),spill,1.65),0.,1.);
  float pulse = activePanel ? exp(-abs(wipe-axis)*12.) : 0.;
  spill *= 1. + pulse * .32;

  // Layer the edge halo, brushed metal lip and a short floor reflection.
  // Leave the plinth dark enough for project names to remain clear.
  float falloff = max(0.,d);
  float halo = .58*exp(-falloff*27.) + .25*exp(-falloff*11.);
  halo *= (1.-smoothstep(.15,.275,d)) * (1.-.76*smoothstep(1.018,1.10,y));
  float bounce = floorMask * (.19 + .40*luma(surface));
  vec3 wall = surface + (1.-surface) * spill * (halo + bounce);
  vec3 trim = vec3(.035,.032,.03) + spill*.14;
  wall = mix(wall,trim,1.-smoothstep(.012-softness,.012+softness,d));
  wall += (.22*spill + .024) * (1.-smoothstep(.001,.006,abs(d-.012)));
  if (d > softness) return wall;

  vec3 print = poster(slot,crop);
  if (activePanel) print = mix(print,poster(change.y,crop),amount);
  print = displayColor(print,stop);
  // Slender LED module joints and light catching the glass perimeter.
  float seam = abs(fract(u*4.+.5)-.5);
  float join = (1.-smoothstep(.002,portrait ? .022 : .011,seam))
              * smoothstep(.05,.1,u) * (1.-smoothstep(.90,.95,u));
  print *= 1.-join*(portrait ? .12 : .20);
  print += .085*pulse + vec3(.027,.024,.022) * (1.-y);
  print += (.06 + .23*spill) * exp(-abs(d)*115.);
  return mix(wall,print,1.-smoothstep(-softness,softness,d));
}

// The upper opening has much less parallax than the flanking exhibition
// walls. The lower surfaces meet along the longitudinal edges of the deck.
vec3 stationView(vec2 ray, float stop) {
  float start = stop * academicZ;
  float travel = max(0., cameraZ - start);
  float approach = max(0., start - cameraZ);


  // Project the gallery walls and deck independently. Both exhibit bays
  // share the same city backdrop through the opening in the roof.
  // The last section of the vault ends just beyond the first camera mark.
  // Ease to full frame inside the arch so no texture edge is stretched.
  float setback = max(0., approach - .25);
  ray *= 1. + setback * setback / (.98 * (setback + .24));
  float side = abs(ray.x) / .43;
  float floorPlane = ray.y / .181;
  float z = 1. / max(.001, max(side, floorPlane));
  float position = z + travel;
  float elevation = -ray.y / max(.0001, abs(ray.x));
  float overhead = portrait ? smoothstep(.92, 1.34, elevation) : smoothstep(.52, .96, elevation);
  vec2 p = registration(vp + ray * z / position);
  vec3 color = picture(p, stationColor(p, stop), stop);
  if (overhead > 0.) {
    // The skyline lies well behind the structure. A single deep projection
    // keeps the outer silhouettes upright throughout the forward move.
    vec2 sky = registration(vp + ray / (1. + travel * (portrait ? .11 : .26)));
    vec2 farSky = registration(vp + ray / (1. + travel * .105));
    color = mix(color, roofView(sky, farSky, stop), overhead);
  }
  float distanceFog = smoothstep(.05, 3.8, approach);
  return mix(color, tint(stop) * .65, distanceFog * .82);
}

// Cross-section of the extruded vault. Smooth the two upper corners where
// the sloping walls meet the ceiling. A hit at x/y projects to depth 1/r.
float vaultRadius(vec2 ray) {
  float side = (abs(ray.x) - .185 * min(ray.y, .082)) / .36;
  float roof = -ray.y / .469;
  float roundCorner = max(0., .18 * max(side, roof) - abs(side - roof));
  float shoulder = max(side, roof) + roundCorner * roundCorner / max(.0001, .72 * max(side, roof));
  return max(shoulder, ray.y / .175);
}

// Each panel spans a fixed distance along the track. Overlap the dark
// joints, keeping continuous overhead lighting as each steel rib passes.
vec3 vaultMaterial(vec2 crossSection, float axial) {
  vec2 origin = vec2(.5, .594);
  float along = mod(axial, bay);
  float z = .86 + along;
  vec3 steel = texture2D(tunnel, origin + crossSection / z).rgb;
  if (along < .107) {
    vec3 previous = texture2D(tunnel, origin + crossSection / (z + bay)).rgb;
    steel = mix(previous, steel, smoothstep(.0, .107, along));
  }
  return steel;
}

vec3 tunnelView(vec2 ray, float depth, float localHit) {
  vec3 steel = vaultMaterial(ray * depth, localHit - entry);
  vec3 haze = ambient(cameraZ + depth) * .53;
  float fade = smoothstep(1.45, 6., depth);
  return mix(steel, haze, fade * .78);
}

// The gauge is fixed in angular coordinates, so every steel edge converges
// on the vanishing point independently of scroll position. Only the ties,
// wet paving and reflected pools of light translate in world space.
uniform vec2 framePixel;
uniform float travelPerFrame;

float band(float x, float center, float radius, float feather) {
  return 1. - smoothstep(max(0.,radius-feather),radius+feather,abs(x-center));
}

vec3 trackBed(vec2 ray, float slope) {
  float y = max(.001, portrait ? ray.y / 3.1 : ray.y);
  float depth = .27 / y;
  float side = ray.x / ray.y;
  float across = abs(side);
  float z = depth + cameraZ * .32;
  float pixel = max(.0003, (.66 * framePixel.x + slope * framePixel.y) / y);
  float pitch = .088;
  float footprint = (depth * framePixel.y / y + travelPerFrame * .32) / pitch;
  float detail = 1. - smoothstep(.15,.88,footprint);
  float aa = .015 + min(.23,footprint * .39);
  float cycle = fract(z / pitch + .13);
  float joint = abs(cycle - .5);
  float panel = abs(fract(cycle * 2.) - .5);
  float light = .5 + .5 * cos((z - .09) * 9.5);
  float silver = smoothstep(entry-.3, exitZ-.45, cameraZ);
  vec3 glow = mix(vec3(1.,.685,.46),vec3(.89,.91,.96),silver);

  // Wet ballast and concrete. The sheen stays parallel to the rails.
  // The two noise scales only supply surface grain, never rail position.
  vec2 plane = vec2(side,z);
  vec2 grain = texture2D(vapour,plane * vec2(2.55,3.25)).rg - .5;
  vec2 wet = texture2D(vapour,plane * vec2(.36,.59)).rg - .5;
  float grit = (grain.x * .072 + wet.x * .033) * detail;
  float sheen = (.11 + .9 * light) * (.7 + detail * (.68 * wet.y + .57 * grain.y));
  float streaks = .44 * band(across,.104,.012,.024)
                + .085 * band(across,.104,.055,.054)
                + .17 * band(across,.0,.008,.012)
                + .43 * band(across,.489,.016,.032)
                + .19 * band(across,.451,.013,.014);
  vec3 bed = vec3(.111,.105,.112) + grit + glow * streaks * sheen;
  bed *= 1. - .42 * smoothstep(.18,.25,across) * (1.-smoothstep(.37,.43,across));
  bed *= 1. - .45 * band(across,0.,.0018,pixel);
  // Smooth periodic joints. Average the fine grooves when their spacing
  // falls below a pixel or the camera passes several in one frame.
  float lip = band(panel,.415,.026,aa);
  float seam = smoothstep(.43-aa,.48+aa,panel);
  bed += glow * lip * .07 * detail;
  bed *= 1. - .72 * seam * detail;
  float seat = band(across,.321,.092,pixel);
  float block = band(joint,0.,.325,aa);
  float bracket = band(across,.323,.071,pixel);
  vec3 tie = vec3(.046,.043,.045) + grit * .6;
  tie += glow * (.065 + .042 * wet.y) * smoothstep(.10,.18,cycle);
  tie += glow * .12 * band(cycle,.22,.024,aa);
  tie *= 1. - .68 * bracket * band(joint,0.,.21,aa);
  float bolt = length(vec2((abs(across-.323)-.052) * 72., (cycle-.49)*10.));
  tie += glow * (.26 * band(bolt,.64,.16,.2) + .065) * (1.-smoothstep(.7,1.,bolt));
  bed = mix(bed, mix(vec3(.068),tie,detail),seat * mix(.69,block,detail));

  // Continuous, raised steel section. Ties and bolts pass underneath.
  float r = across - .323;
  vec3 rail = vec3(.042,.038,.041) + glow * (.035 + .035 * light);
  rail += glow * (.12 + .12 * light) * smoothstep(-.026,-.001,r);
  rail *= 1. - .65 * band(r,-.016,.009,pixel);
  rail += glow * (.24 + .26 * light) * band(r,.006,.009,pixel);
  rail += glow * .52 * band(r,.013,.0017,pixel);
  rail += glow * .25 * band(r,-.029,.0016,pixel);
  rail *= 1. - .55 * smoothstep(.017,.025,r);
  bed = mix(bed,rail,band(r,0.,.031,pixel));

  // Keep the photographed platform lip registered to its own perspective.
  // Its material has no repeated image boundary as the camera advances.
  if (across > .49) {
    vec3 edge;
    if (portrait) {
      vec2 p = vp + vec2(ray.x,y);
      edge = mix(stationColor(p,0.),stationColor(p,1.),silver);
    } else {
      vec2 p = vec2(.5,.583) + vec2(side,1.) * y * .965;
      edge = texture2D(tunnel,p).rgb;
      edge = mix(edge,vec3(luma(edge))*.84,silver);
      edge *= 1. - .52 * smoothstep(1.14,1.23,slope);
    }
    edge *= .86 + .12 * light + grit;
    bed = mix(bed,edge,smoothstep(.49,.57,across));
  }
  return mix(bed,ambient(cameraZ)*.28,smoothstep(2.,9.,depth));
}

// Soft shafts widen with distance from the uplights. The drifting mist
// samples two layers at different heights and speeds for subtle parallax.
vec3 atmosphere(vec3 color, vec2 ray, float depth, float lining) {
  vec3 light = ambient(cameraZ + min(2., depth) * .6);
  vec2 flow = vec2(.003 * time, -.001 * time);
  vec2 wind = ray * vec2(.10,.06) + cameraZ * .002;
  float mist = texture2D(vapour, wind + flow).r * .7
             + texture2D(vapour, wind * 2.6 - flow).g * .3;
  float horizon = exp(-dot(ray * vec2(5.0,5.4), ray * vec2(5.0,5.4)));
  float height = clamp(.59 - uv.y, 0., .62);
  float spread = .008 + .135 * height;
  float shaft = (abs(ray.x) - (.091 + .206 * height)) / spread;
  float beam = exp(-shaft * shaft) * smoothstep(.02,.15, height) *
               (1. - smoothstep(.34,.62,height));
  float scattering = (beam * .36 + horizon * .32) * (.42 + .95 * mist);
  scattering *= 1. - .45 * lining;
  vec3 mistLight = light * .60 + .22;
  mistLight = mix(mistLight, vec3(1.,.78,.65), .8 * (1.-smoothstep(0.,entry,cameraZ)));
  return color + (1. - color) * mistLight * scattering;
}

void main() {
  vec2 ray = uv - vp;
  if (portrait) ray.y *= 3.1;
  vec2 vaultRay = portrait ? ray * vec2(.91,.55) : ray;
  float depth = 1. / max(vaultRadius(vaultRay), .001);
  float hit = cameraZ + depth;
  float localHit = hit;
  // Keep the underside of the exit sill behind the platform edge.
  float sill = .135 * smoothstep(.18,.42,ray.y) * smoothstep(exitZ-.9,exitZ,localHit);
  localHit += sill;
  hit += sill;
  // Let the vault develop across the field of view as daylight falls off.
  // The exit retains its depth so the next platform opens up ahead.
  float lining = smoothstep(1.28,2.50,cameraZ)
               * (1. - smoothstep(exitZ - .065, exitZ + .065, localHit));
  float stop = step(exitZ - .065, hit) * step(2.49,cameraZ);
  float slope = abs(ray.x) / max(ray.y, .0001);
  vec3 color = vec3(0.);
  if (ray.y <= .0001 || slope > 1.17) {
    if (lining < 1.) color = stationView(ray, stop);
    if (lining > 0.) color = mix(color, tunnelView(vaultRay, depth, localHit), lining);
  }
  if (ray.y > .0001 && slope < 1.35) {
    color = mix(trackBed(ray, slope), color, smoothstep(1.17, 1.35, slope));
  }
  color = atmosphere(color, ray, depth, lining);
  // Relight the steel, track and airborne mist in the same world space.
  // Only the highest highlights hold a little extra light for navigation.
  float localZ = cameraZ;
  float inside = smoothstep(entry-1.38,entry-.10,localZ)
               * (1.-smoothstep(exitZ-1.67,exitZ-.28,localZ));
  float exposed = max(lining,inside * .89);
  float highlights = smoothstep(.52,1.,luma(color));
  color *= mix(1.,.18 + .22 * highlights,exposed);
  gl_FragColor = vec4(color, 1.);
}
  `));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);

  const geometry = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, geometry);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const attr = gl.getAttribLocation(program, "vertex");
  gl.enableVertexAttribArray(attr);
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);

  // Average each project down once. The shader reuses the result for
  // the wall and platform throughout the ride, including display wipes.
  const gallery = galleryTexture(images);
  const lightMap = document.createElement("canvas");
  lightMap.width = 36;
  lightMap.height = 40;
  const lightBrush = lightMap.getContext("2d");
  lightBrush.imageSmoothingQuality = "high";
  frames.forEach((_, slot) => {
    const x = slot % 3;
    const y = Math.floor(slot/3);
    lightBrush.drawImage(gallery,x*2048/3,y*409.6,2048/3,409.6,x*12,y*8,12,8);
  });
  const textures = {
    station: images.station,
    mobile: images.mobile,
    skylines: images.skylines,
    daylight: images.daylight,
    tunnel: images.tunnel,
    gallery,
    lightMap,
    vapour: noiseTexture()
  };
  Object.entries(textures).forEach(([name, source], index) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + index);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    const wrap = name === "vapour" ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (name === "gallery" || name === "vapour") {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    gl.uniform1i(gl.getUniformLocation(program, name), index);
  });
  const slideUniform = gl.getUniformLocation(program, "slides");
  const changeUniform = gl.getUniformLocation(program, "change");
  const isPortrait = gl.getUniformLocation(program, "portrait");
  const phase = gl.getUniformLocation(program, "time");
  const camera = gl.getUniformLocation(program, "cameraZ");
  const framePixel = gl.getUniformLocation(program, "framePixel");
  const travel = gl.getUniformLocation(program, "travelPerFrame");
  let previousDistance;
  let exposure = 0;
  return (state, time) => {
    const phone = portrait.matches;
    const ratio = phone ? Math.min(3,Math.max(2,window.devicePixelRatio))
                        : Math.min(window.devicePixelRatio,1.75);
    const width = Math.min(phone ? 1440 : 1920, Math.round(canvas.clientWidth * ratio));
    const height = Math.round(width * (phone ? 13 / 6 : 9 / 16));
    gl.uniform1i(isPortrait,phone ? 1 : 0);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    gl.uniform4fv(slideUniform,displays.map((item,i)=>initialSlots[i]+item.slide));
    if (transition) gl.uniform3f(changeUniform,transition.item.index,transition.target,transition.phase);
    else gl.uniform3f(changeUniform,-1,0,0);
    gl.uniform2f(framePixel,1 / width,1 / height);
    const movement = previousDistance == null ? 0 : Math.abs(state.distance - previousDistance);
    previousDistance = state.distance;
    exposure = movement === 0 ? 0 : .62 * exposure + .38 * Math.min(.25, movement);
    gl.uniform1f(travel,exposure);
    gl.uniform1f(camera, state.distance);
    gl.uniform1f(phase, time);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

// Keep the DOM labels on the same gallery planes as the illuminated windows.
function placeLabels(state) {
  for (const { pair, right, link, panel } of displays) {
    const travel = state.distance - exhibitPositions[pair];
    const near = portrait.matches ? .181 : .183;
    const position = .5 - near;
    const setback = Math.max(0, -travel - .25);
    const entering = travel < 0 && pair === 1;
    const scale = entering
      ? 1 / (1 + setback * setback / (.98 * (setback + .24)))
      : 1 / Math.max(.1, 1 - travel * position / .43);
    const margin = .5 - scale * position;
    const opacity = smooth(-.32, -.05, travel) * smooth(.038, .14, margin);
    panel.disabled = Math.abs(travel) >= .125;
    link.hidden = panel.hidden = opacity <= 0;
    if (link.hidden) continue;
    const left = (right ? 1 - margin : margin) * 100 + "%";
    link.style.left = left;
    link.style.opacity = opacity;
    link.style.top = ((point.y + (portrait.matches ? .022 : .109) * scale) * 100) + "%";
    link.style.setProperty("--wall-scale", scale);
    const phone = portrait.matches;
    panel.style.left = left;
    panel.style.top = (point.y - (phone ? .040 : .097) * scale) * 100 + "%";
    panel.style.setProperty("--panel-scale",scale);
    panel.style.opacity = opacity;
  }
}

function placeTrain(state, sceneWidth) {
  const { inTunnel } = state;
  const phone = portrait.matches;
  const width = state.width * (phone ? 1.49 : 1);
  const ground = point.y + (phone ? .32 : .93) * width;
  const height = width * 2.20 / .89 * (phone ? 6 / 13 * 9 / 16 : 1);
  // Scale about the horizon without rounding the train to layout pixels.
  const scale = state.width / platformWidth;
  scene.style.setProperty("--train-opacity",state.opacity.toFixed(5));
  const y = (ground - point.y) / height - .937;
  train.style.transform = "translate3d(-50%," + y * scale * 100 + "%,0) scale(" + scale + ")";
  const silver = smooth(academicZ - 3, academicZ - .2, state.distance);
  train.style.filter = "brightness(" + mix(.9, .46, inTunnel) + ") contrast(1.05) saturate(" + (1 - .46 * silver) + ")";
  led.style.left = "50%";
  led.style.top = ((ground + height * (.185 + .063 - 1)) * 100) + "%";
  led.style.width = (width * 64) + "%";
  led.style.fontSize = Math.max(phone ? 6 : 5, sceneWidth * width * (phone ? .059 : .053)) + "px";
  reflection.style.left = shadow.style.left = "50%";
  reflection.style.top = shadow.style.top = (ground * 100) + "%";
  reflection.style.width = shadow.style.width = (width * 112) + "%";
}

function updateDestination(state) {
  const next = state.inTunnel > .25;
  const pair = next ? 1 : state.stop;
  const names = displays.slice(pair * 2,pair * 2 + 2).map(item=>item.label);
  if (pair && displays[3].slide === displays[2].slide && displays[3].slide !== 0) names.reverse();
  const destination = names.join("  •  ");
  const message = (next ? "NEXT  /  " : "") + destination.toUpperCase();
  if (led.getAttribute("aria-label") === message && led.dataset.mode === String(portrait.matches)) return;
  led.dataset.mode = portrait.matches;
  led.setAttribute("aria-label", message);
  const text = (pair === 0 ? (portrait.matches ? "  " : "   ") : "") + message.replaceAll("  •  ", "    •    ");
  for (const item of marquee.children) item.textContent = text + "    •  ";
  marquee.getAnimations().forEach((animation) => { animation.currentTime = 0; });
}

async function start() {
  train.src = reflection.firstElementChild.src = art.train;
  const keys = Object.keys(art).filter((name) => name !== "train");
  let draw;
  try {
    const images = Object.fromEntries(await Promise.all(keys.map(async (key) => [key, await imageFrom(art[key])])));
    draw = makeRenderer(images);
  }
  catch (error) { console.warn("Using stills for the station",error); }
  if (!draw) {
    canvas.hidden = true;
    scene.classList.add("still-mode");
    for (const item of displays) {
      const glow = document.createElement("span");
      glow.className = "spill";
      glow.setAttribute("aria-hidden","true");
      item.panel.append(glow);
      setCaption(item,0);
    }
  }

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let range = 1;
  let sceneWidth = 1;
  let progress = 0;
  let target = 0;
  let lastFrame = 0;
  let lastPaint = 0;
  let state;
  let pending = false;
  let paused = reduced.matches;
  let timer;
  let side = 0;
  let visiblePair = -1;
  let offscreen = false;

  function scheduleChange(delay = 3900) {
    clearTimeout(timer);
    if (paused || document.hidden || offscreen || visiblePair < 0) return;
    timer = setTimeout(() => advance(displays[2 * visiblePair + side]), delay);
  }

  function finishChange() {
    if (!transition) return;
    const {item, to} = transition;
    item.slide = to;
    setCaption(item,to);
    item.panel.classList.remove("switching");
    transition = null;
    updateDestination(state);
  }

  function advance(item) {
    if (transition || !item || item.pair !== visiblePair) return;
    const to = (item.slide + 1) % item.reel.length;
    side = item.right ? 0 : 1;
    transition = {item,to,start:performance.now(),phase:0,target:initialSlots[item.index]+to};
    if (reduced.matches) {
      finishChange();
      paint(performance.now());
    } else {
      item.panel.classList.add("switching");
      requestFrame();
    }
    scheduleChange();
  }

  function updateControls() {
    pause.setAttribute("aria-pressed", String(paused));
    pause.title = paused ? "Play project screens" : "Pause project screens";
    pause.setAttribute("aria-label",pause.title);
    marquee.style.animationPlayState = paused ? "paused" : "running";
    scheduleChange();
  }
  for (const item of displays) item.panel.addEventListener("click",()=>advance(item));
  pause.addEventListener("click",()=>{
    paused = !paused;
    updateControls();
    requestFrame();
  });
  updateControls();

  // Blackout is tied to distance, including when the visitor reverses.
  function exposeEntrance(z) {
    const dark = smooth(.32,2.48,z) * (1 - smooth(2.5,3.47,z));
    shade.style.opacity = dark;
  }

  function paint(time) {
    state = motion(progress);
    exposeEntrance(state.distance);
    window.stationAudio?.setTunnel(state.inTunnel);
    const viewPair = Math.abs(state.distance - exhibitPositions[state.stop]) < .125 ? state.stop : -1;
    if (viewPair !== visiblePair) {
      finishChange();
      visiblePair = viewPair;
      side = 0;
      scheduleChange(4700);
    }
    if (transition) {
      transition.phase = clamp((time-transition.start)/760);
      if (transition.phase >= .54 && !transition.caption) {
        setCaption(transition.item,transition.to);
        transition.caption = true;
      }
      if (transition.phase === 1 || reduced.matches) finishChange();
    }
    if (draw) {
      draw(state, reduced.matches ? 0 : time * .001);
      placeLabels(state);
    } else {
      // Browsers without WebGL use the same three camera
      // views, with the train and destination display kept independent.
      const tunnel = state.distance >= 2.50 && state.inTunnel > .35;
      const view = (portrait.matches ? "phone-" : "") + (tunnel ? "tunnel" : "gallery-" + state.stop);
      if (scene.dataset.view !== view) {
        scene.style.backgroundImage = 'url("station/stills/' + view + '.webp")';
        scene.dataset.view = view;
      }
      const nearStation = 1 - smooth(.10,.58,Math.abs(state.distance - exhibitPositions[state.stop]));
      projects.style.opacity = nearStation;
      projects.inert = nearStation < .25;
      placeLabels({ distance: tunnel ? tunnelStart : exhibitPositions[state.stop] });
    }
    placeTrain(state, sceneWidth);
    updateDestination(state);
    const intro = 1 - smooth(.025, departureEnd, progress);
    headline.style.opacity = cue.style.opacity = intro;
    cue.disabled = intro < .15;
    if (chapter.textContent !== stops[state.stop]) chapter.textContent = stops[state.stop];
    if (scene.dataset.stop !== String(state.stop)) scene.dataset.stop = state.stop;
    chapter.style.opacity = state.stop === 0
      ? 1 - smooth(.55,1.88,state.distance)
      : smooth(-.62,-.02,state.distance-academicZ);
    lastPaint = time;
  }

  function frame(time) {
    pending = false;
    // Gentle wheel damping with a speed limit even on a page-sized scroll.
    const elapsed = Math.min(34, Math.max(1, time - lastFrame));
    lastFrame = time;
    if (target !== progress) {
      const gap = target - progress;
      const speed = .00075 - .00044 * smooth(.30,.35,progress) * (1-smooth(.53,.57,progress));
      const step = elapsed * speed * Math.tanh(Math.abs(gap) * (1 - Math.exp(-elapsed / 90)) / (elapsed * speed));
      progress += Math.sign(gap) * step;
      if (reduced.matches || Math.abs(target - progress) < .00002) progress = target;
      paint(time);
    } else if (transition) {
      paint(time);
    } else if (draw && !reduced.matches && !paused && time - lastPaint > 90) {
      // Only the air moves when the visitor stops scrolling.
      draw(state, time * .001);
      lastPaint = time;
    }
    if (target !== progress || transition || (!paused && !reduced.matches && draw)) requestFrame();
  }

  function requestFrame() {
    if (pending || document.hidden || offscreen) return;
    pending = true;
    requestAnimationFrame(frame);
  }

  function resize() {
    range = Math.max(1, journey.offsetHeight - window.innerHeight);
    sceneWidth = scene.clientWidth;
    target = clamp(window.scrollY / range);
    if (!state || reduced.matches) progress = target;
    paint(performance.now());
    requestFrame();
  }

  // Suspend motion and music whenever the scene is offscreen.
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (offscreen === !entry.isIntersecting) return;
      offscreen = !entry.isIntersecting;
      window.stationAudio?.setVisible(!offscreen);
      if (!offscreen) resize();
      scheduleChange();
    });
    observer.observe(journey);
  }
  window.addEventListener("scroll", () => {
    target = clamp(window.scrollY / range);
    requestFrame();
  }, { passive: true });
  window.addEventListener("resize", resize);
  reduced.addEventListener("change", () => { paused = reduced.matches; updateControls(); resize(); });
  portrait.addEventListener("change", resize);
  document.addEventListener("visibilitychange", () => {
    scheduleChange();
    requestFrame();
  });
  cue.addEventListener("click", () => window.scrollTo(0, range * departureEnd));
  resize();
  document.documentElement.dataset.ride = "ready";
}

start().catch((error) => {
  document.documentElement.dataset.ride = "error";
  console.error(error);
});

})();
