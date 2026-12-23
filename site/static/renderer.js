// Prints text into a mask and paints it as a thing: paper (light) or a CRT (dark), through
// a camera. The page (scene.js) and the cover maker (cover.html) both use it.
import { PAPER, CRT, LENS, VERTEX } from "./shaders.js";

export const TEXELS = 4; // per dot, in the mask of the text

/* Reading text from the page */

const range = document.createRange();

export function styleOf(element) {
  const style = getComputedStyle(element);
  const family = style.fontFamily;
  return {
    font: `${style.fontStyle} ${style.fontWeight} FONTSIZE ${family}`,
    italic: style.fontStyle === "italic",
    apart: style.fontVariantLigatures === "none",
    slashed: style.fontFeatureSettings.includes("zero"),
    preserved: style.whiteSpace.startsWith("pre"),
  };
}

// The frame around the type tester is made of lines that are too long, and cut.
function clipOf(element) {
  let clip = null;
  for (let e = element; e?.closest(".edges"); e = e.parentElement) {
    if (getComputedStyle(e).overflow !== "hidden") continue;
    const box = e.getBoundingClientRect();
    clip = clip
      ? {
          left: Math.max(clip.left, box.left),
          top: Math.max(clip.top, box.top),
          right: Math.min(clip.right, box.right),
          bottom: Math.min(clip.bottom, box.bottom),
        }
      : { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
  }
  return clip;
}

// Each line of a text node, with its place in the window.
export function readText(node, add) {
  const element = node.parentElement;
  const style = styleOf(element);
  const clip = clipOf(element);
  const text = node.data;
  let run = null;

  const finish = () => {
    if (run) add({ ...style, clip, text: run.text, left: run.left, top: run.top });
    run = null;
  };

  range.selectNodeContents(node);
  if (range.getClientRects().length === 0) return;

  let index = 0;
  for (const letter of text) {
    range.setStart(node, index);
    index += letter.length;
    range.setEnd(node, index);
    // At a line break there can be an empty rectangle first.
    const box = [...range.getClientRects()].findLast((rect) => rect.width > 0);
    if (!box || letter === "\n" && style.preserved) continue;
    if (clip && box.top > clip.bottom) break;
    if (!run || Math.abs(run.top - box.top) > 1) {
      finish();
      run = { text: "", left: box.left, top: box.top };
    }
    run.text += /\s/.test(letter) ? " " : letter;
  }
  finish();
}

/* Painting */

export function createRenderer(canvas) {
  const ink = document.createElement("canvas").getContext("2d", { alpha: false, willReadFrequently: true });
  let gl = null;
  let programs = {};
  let picture = null; // what the camera sees
  let framebuffer = null;
  let maxSize = 4096;
  let mask = null; // the text, and the one before it
  let oldMask = null;
  let oldBand = null;
  let band = { top: 0, width: 32, height: 32, texels: TEXELS };

  // The size of a mask for a number of dots.
  function fit(dots, texels = TEXELS) {
    return Math.min(maxSize, Math.ceil((dots * texels) / 32) * 32);
  }

  // Print the part of the text that is in the band: its top is in dots, its size in texels.
  function print(place, { runs, marks = [], caret = null }) {
    band = { texels: TEXELS, ...place };
    const { top, width, height, texels } = band;

    if (ink.canvas.width !== width || ink.canvas.height !== height) {
      ink.canvas.width = width;
      ink.canvas.height = height;
    }
    ink.setTransform(1, 0, 0, 1, 0, 0);
    ink.globalCompositeOperation = "source-over";
    ink.fillStyle = "#000";
    ink.fillRect(0, 0, width, height);
    ink.setTransform(texels, 0, 0, texels, 0, -top * texels);
    // Green is the selection and red the text. They are added, so they do not cover each other.
    ink.globalCompositeOperation = "lighten";
    ink.fillStyle = "#0f0";
    for (const mark of marks) ink.fillRect(...mark);
    ink.fillStyle = "#f00";
    if (caret) {
      for (let row = 0; row < 12; row++) printDot(caret.x, caret.y + row);
    }
    ink.textBaseline = "alphabetic";

    for (const run of runs) {
      if (run.y < top - 16 || run.y > top + height / texels + 16) continue;
      ink.save();
      if (run.clip) {
        ink.beginPath();
        ink.rect(run.clip.x, run.clip.y, run.clip.width, run.clip.height);
        ink.clip();
      }
      ink.font = run.font.replace("FONTSIZE", `${2048 / 204}px`);
      if (run.apart) {
        let x = run.x;
        for (const letter of run.text) {
          ink.fillText(letter, x, run.y);
          x += Math.round(ink.measureText(letter).width);
        }
      } else {
        ink.fillText(run.text, run.x, run.y);
      }
      if (run.slashed) printSlashes(run);
      ink.restore();
    }

    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, ink.canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  // Keep the text that is there, to print the next one over it.
  function keep() {
    [mask, oldMask] = [oldMask, mask];
    oldBand = band;
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, oldMask);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, mask);
  }

  function printDot(x, y) {
    ink.beginPath();
    ink.arc(x + 0.5, y + 0.5, 0.55, 0, Math.PI * 2);
    ink.fill();
  }

  // Canvas text has no font features. The slashed 0 of the font is its 0 plus two dots.
  function printSlashes(run) {
    const dots = run.italic ? [[1, 2], [3, 4]] : [[1.5, 2], [2.5, 4]];
    let x = run.x;
    for (const letter of run.text) {
      if (letter === "0") {
        for (const [column, row] of dots) {
          printDot(x + column, run.y - row - 1);
        }
      }
      x += Math.round(ink.measureText(letter).width);
    }
  }

  function compile(source) {
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, source]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
        throw new Error(gl.getShaderInfoLog(shader));
      }
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    const uniforms = {};
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(program, i);
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    return { program, uniforms };
  }

  function createTexture(unit) {
    const texture = gl.createTexture();
    gl.activeTexture(unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }

  // Without a graphics card this is slow, so only the cover maker allows it.
  function setUp({ software = false } = {}) {
    gl ??= canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      failIfMajorPerformanceCaveat: !software,
    });
    if (!gl) return false;
    // Not every browser heeds the option above, so ask for the name too.
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    if (!software && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)) return false;
    try {
      programs = { light: compile(PAPER), dark: compile(CRT), lens: compile(LENS) };
    } catch (error) {
      console.warn("The 3D view is off:", error);
      return false;
    }
    maxSize = Math.min(8192, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    // The mask is on unit 0, which stays active, the picture on unit 1 and the old mask on unit 2.
    oldMask = createTexture(gl.TEXTURE2);
    picture = createTexture(gl.TEXTURE1);
    framebuffer = gl.createFramebuffer();
    canvas.width = 0; // so that draw() makes room for the picture
    mask = createTexture(gl.TEXTURE0);
    return true;
  }

  // Everything in CSS pixels. `plane` is the CSS transform from the page to the window, and
  // the numbers of the camera are relative to the usual look, which is 1.
  function draw({
    theme,
    width,
    height,
    ratio = 1,
    plane,
    sheet,
    pitch,
    scroll = 0,
    top = 0,
    stripe = 0,
    head = null, // of the printer, while it prints: { clock, pace, firstRow, rows, shift }
    bare = false, // no wall and no tape: the paper has no end
    relief = 1,
    pixel = 3.2, // the width of a group of phosphor on the CRT, in pixels of the screen
    curve = 1,
    sharp = 0.66, // the part of the picture in focus
    focus = [0, 0], // the middle of that part: from -1 to 1, right and down
    blur = 1,
    split = 1,
    vignette = 1,
    grain = 1,
    menu = 0,
    footer = 0,
    keyboard = 0,
  }) {
    const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.viewport(0, 0, w, h);

    const { program, uniforms } = programs[theme];
    gl.useProgram(program);
    gl.uniform2f(uniforms.view, width, height);
    gl.uniform2f(uniforms.pixels, w, h);
    gl.uniformMatrix3fv(uniforms.plane, false, invert(plane));
    gl.uniform2f(uniforms.sheet, sheet.width, sheet.height);
    gl.uniform1f(uniforms.stripe, stripe);
    gl.uniform1f(uniforms.top, top);
    gl.uniform1f(uniforms.scroll, scroll);
    gl.uniform1f(uniforms.pitch, pitch);
    gl.uniform1f(uniforms.bandTop, band.top);
    gl.uniform2f(uniforms.bandSize, band.width / band.texels, band.height / band.texels);
    gl.uniform1f(uniforms.clock, head ? head.clock : -1);
    gl.uniform1i(uniforms.before, 2);
    if (head) {
      const over = oldBand && head.shift !== null;
      gl.uniform1f(uniforms.pace, head.pace);
      gl.uniform1i(uniforms.firstRow, head.firstRow);
      gl.uniform3fv(uniforms["rows[0]"], head.rows);
      gl.uniform1f(uniforms.hasBefore, over ? 1 : 0);
      gl.uniform1f(uniforms.beforeTop, over ? oldBand.top + head.shift : 0);
      gl.uniform2f(uniforms.beforeSize, ...(over ? [oldBand.width / oldBand.texels, oldBand.height / oldBand.texels] : [1, 1]));
    }
    gl.uniform1f(uniforms.bare, bare ? 1 : 0);
    gl.uniform1f(uniforms.relief, relief);
    // The phosphor and the lines of the CRT fit the dots of the font.
    gl.uniform1f(uniforms.fine, Math.max(1, Math.floor((2 * pitch * ratio) / pixel) / 2));
    gl.uniform1f(uniforms.lines, Math.max(2, Math.round((pitch * ratio) / pixel)));
    gl.uniform1f(uniforms.curve, curve);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Then the camera: blur, split colors and shadow at the edges.
    const { lens } = programs;
    gl.activeTexture(gl.TEXTURE1);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(lens.program);
    const light = theme === "light";
    gl.uniform1i(lens.uniforms.picture, 1);
    gl.uniform1f(lens.uniforms.page, sheet.width / width);
    gl.uniform1f(lens.uniforms.menu, menu);
    gl.uniform1f(lens.uniforms.footer, footer);
    gl.uniform1f(lens.uniforms.keyboard, keyboard);
    gl.uniform1f(lens.uniforms.sharp, sharp);
    gl.uniform2f(lens.uniforms.center, focus[0], -focus[1]);
    gl.uniform1f(lens.uniforms.blur, 36 * blur * ratio);
    gl.uniform1f(lens.uniforms.split, 14 * split * ratio);
    gl.uniform1f(lens.uniforms.grain, (light ? 0.065 : 0.0425) * grain);
    // On a cover the noise stays flat, or a strong tilt would stretch it.
    gl.uniformMatrix3fv(lens.uniforms.ground, false, bare ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : invert(plane));
    gl.uniform1f(lens.uniforms.scroll, scroll);
    gl.uniform1f(lens.uniforms.ratio, ratio);
    gl.uniform1f(lens.uniforms.dim, Math.min(1, (light ? 0.14 : 0.45) * vignette));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return { setUp, fit, print, keep, draw };
}

// From the window back to the page: the inverse of the transform, for points at z = 0.
export function invert({ m11, m12, m14, m21, m22, m24, m41, m42, m44 }) {
  const cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  const [x, y, w] = [[m11, m21, m41], [m12, m22, m42], [m14, m24, m44]];
  const columns = [cross(y, w), cross(w, x), cross(x, y)];
  const size = x[0] * columns[0][0] + x[1] * columns[0][1] + x[2] * columns[0][2];
  return columns.flat().map((value) => value / size);
}
