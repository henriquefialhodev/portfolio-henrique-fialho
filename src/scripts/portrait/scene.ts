import profileGlowUrl from "../../assets/images/about/about-glow.webp?url";
import profileUrl from "../../assets/images/about/about-profile.webp?url";
import ballUrl from "../../assets/images/portrait/portrait-ball.webp?url";
import faceUrl from "../../assets/images/portrait/portrait-face.webp?url";
import glareUrl from "../../assets/images/portrait/portrait-glare.webp?url";
import glassesUrl from "../../assets/images/portrait/portrait-glasses.webp?url";
import glowUrl from "../../assets/images/portrait/portrait-glow.webp?url";
import modelUrl from "../../assets/images/portrait/portrait-model.json?url";
import personUrl from "../../assets/images/portrait/portrait-person.webp?url";
import {
  CAMERA_DISTANCE,
  FRAGMENT_SHADERS,
  VERTEX_SHADER,
  type ShaderName,
} from "./shaders";
import {
  createOffscreenView,
  createProgram,
  createRectangle,
  createShape,
  createSphere,
  loadTexture,
  type Program,
  type Shape,
} from "./webgl";

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Places {
  photo: Box;
  profile: Box;
}

type PartName = "person" | "shell" | "glasses" | "lens";

// Where each list starts in the data (p, u, n, i) and how many items it has (nv, ni).
interface PartData {
  nv: number;
  ni: number;
  p: number;
  u: number;
  n: number;
  i: number;
}

interface Model extends Record<PartName, PartData> {
  ball: [x: number, y: number, radius: number];
  data: string;
}

interface Layer {
  shader: ShaderName;
  shape: Shape;
  map: WebGLTexture;
  detail?: WebGLTexture;
  scale: number;
  position?: [x: number, y: number, z: number];
  isBackdrop?: boolean;
  isFlat?: boolean;
  writesDepth?: boolean;
  isLight?: boolean;
}

const PHOTO_WIDTH = 3840;
const PHOTO_HEIGHT = 2160;
const PROFILE_WIDTH = 1920;
const MODEL_SCALE = 0.25;
const BACKDROP_DEPTH = -1650;
// The backdrop is larger than the photo, so its edges never show.
const BACKDROP_SIZE = 2.4;

// Parts of the way from the hero to About me.
const DARK_END = 0.34;
const FOCUS_END = 0.7;
const POINTER_END = 0.2;
// The same moment as the text of the hero in passage.css.
const TEXT_LEAVES = [0.02, 0.16] as const;

const SCROLL_TURN = 7;
const POINTER_YAW = 5;
const POINTER_PITCH = 3.5;
const POINTER_DRIFT = 45;
const POINTER_SPEED = 4;
const SCROLL_SPEED = 10;
// Part of the width of the profile photo.
const LARGEST_BLUR = 0.043;

// Where the head lands on the profile photo, and how wide the front photo is there.
const LANDING = { x: 0.5215, y: 0.6167, width: 1.1611 };

const MAX_PIXELS = 3840 * 2160;
const SLOW_FRAME = 30;
const SLOW_FRAMES_ALLOWED = 10;

const RADIANS = Math.PI / 180;

function clamp(value: number, from = 0, to = 1) {
  return Math.min(to, Math.max(from, value));
}

function smooth(value: number) {
  return value * value * (3 - 2 * value);
}

function smoother(value: number) {
  return value ** 3 * (value * (6 * value - 15) + 10);
}

function mix(from: number, to: number, amount: number) {
  return from + (to - from) * amount;
}

async function loadModel() {
  const response = await fetch(modelUrl);
  const model = (await response.json()) as Model;
  const { buffer } = Uint8Array.from(atob(model.data), (character) =>
    character.charCodeAt(0),
  );
  return { model, buffer };
}

async function loadLayers(gl: WebGL2RenderingContext) {
  const [
    { model, buffer },
    person,
    face,
    glasses,
    glare,
    ball,
    glow,
    profile,
    profileGlow,
  ] = await Promise.all([
    loadModel(),
    loadTexture(gl, personUrl),
    loadTexture(gl, faceUrl),
    loadTexture(gl, glassesUrl),
    loadTexture(gl, glareUrl),
    loadTexture(gl, ballUrl),
    loadTexture(gl, glowUrl),
    loadTexture(gl, profileUrl),
    loadTexture(gl, profileGlowUrl),
  ]);

  const createPart = (name: PartName) => {
    const { nv, ni, p, u, n, i } = model[name];
    return createShape(gl, {
      positions: new Int16Array(buffer, p, nv * 3),
      uvs: new Uint16Array(buffer, u, nv * 2),
      normals: new Int8Array(buffer, n, nv * 3),
      indexes: new Uint16Array(buffer, i, ni),
    });
  };

  // What is further away has to be larger to look the same size.
  const farther = (CAMERA_DISTANCE - BACKDROP_DEPTH) / CAMERA_DISTANCE;
  const [ballX, ballY, ballRadius] = model.ball;
  const bust = createPart("person");
  const screen = createRectangle(gl, CAMERA_DISTANCE, CAMERA_DISTANCE);

  const layers: Layer[] = [
    {
      shader: "glow",
      shape: createRectangle(
        gl,
        (PHOTO_WIDTH * farther * BACKDROP_SIZE) / 2,
        (PHOTO_HEIGHT * farther * BACKDROP_SIZE) / 2,
      ),
      map: glow,
      scale: 1,
      position: [0, 0, BACKDROP_DEPTH],
      isBackdrop: true,
    },
    {
      shader: "profileGlow",
      shape: screen,
      map: profileGlow,
      scale: 1,
      isBackdrop: true,
      isFlat: true,
    },
    {
      shader: "ball",
      shape: createSphere(
        gl,
        ((CAMERA_DISTANCE - BACKDROP_DEPTH) * ballRadius) /
          Math.hypot(ballRadius, CAMERA_DISTANCE),
      ),
      map: ball,
      scale: 1,
      position: [
        (ballX - PHOTO_WIDTH / 2) * farther,
        (PHOTO_HEIGHT / 2 - ballY) * farther,
        BACKDROP_DEPTH,
      ],
      isBackdrop: true,
    },
    {
      shader: "shell",
      shape: createPart("shell"),
      map: person,
      scale: MODEL_SCALE,
      writesDepth: true,
    },
    {
      shader: "bust",
      shape: bust,
      map: person,
      detail: face,
      scale: MODEL_SCALE,
      writesDepth: true,
    },
    {
      shader: "bustEdges",
      shape: bust,
      map: person,
      detail: face,
      scale: MODEL_SCALE,
    },
    {
      shader: "glasses",
      shape: createPart("glasses"),
      map: glasses,
      scale: MODEL_SCALE,
      writesDepth: true,
    },
    {
      shader: "lens",
      shape: createPart("lens"),
      map: glare,
      scale: MODEL_SCALE,
      isLight: true,
    },
    {
      shader: "shade",
      shape: screen,
      map: glow,
      scale: 1,
      isBackdrop: true,
      isFlat: true,
    },
  ];

  return { layers, screen, profile };
}

/**
 * The portrait in 3D. The bust turns towards the pointer. With the scroll it
 * becomes a blue silhouette, goes out of focus, moves to the centre and comes
 * back in profile. The two pictures only meet while both are out of focus.
 */
export async function createPortrait(
  canvas: HTMLCanvasElement,
  measure: () => Places,
) {
  // Without a real graphics card the photo is the better choice.
  const context = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    failIfMajorPerformanceCaveat: true,
  });
  if (!context) return null;
  const gl = context;

  const programs = Object.fromEntries(
    Object.entries(FRAGMENT_SHADERS).map(([name, source]) => [
      name,
      createProgram(gl, VERTEX_SHADER, source),
    ]),
  ) as Record<ShaderName, Program>;
  const { layers, screen, profile } = await loadLayers(gl);
  const offscreen = createOffscreenView(gl);

  const pointer = { x: 0, y: 0 };
  const pointerGoal = { x: 0, y: 0 };
  let progress = 0;
  let progressGoal = 0;
  let places = measure();
  let quality = 1;
  let slowFrames = 0;
  let frame = 0;
  let lastTime = 0;

  function getPart(from: number, to: number) {
    return clamp((progress - from) / (to - from));
  }

  // The portrait only moves to the centre while it is out of focus.
  function getTravel() {
    return smoother(clamp((getPart(DARK_END, FOCUS_END) - 0.12) / 0.76));
  }

  // The place of the centre of the front photo, in the hero and where it lands.
  function getCentres() {
    const { photo, profile: side } = places;
    return {
      start: {
        x: photo.left + photo.width / 2,
        y: photo.top + photo.height / 2,
        width: photo.width,
      },
      end: {
        x: side.left + side.width * LANDING.x,
        y: side.top + side.height * LANDING.y,
        width: side.width * LANDING.width,
      },
    };
  }

  function setPlaces({ uniform }: Program) {
    const { photo, profile: side } = places;
    const { clientWidth: width, clientHeight: height } = canvas;
    const { start, end } = getCentres();
    const left = 1 - getTravel();

    gl.uniform2f(uniform("stage"), width, height);
    gl.uniform4f(
      uniform("photo"),
      photo.left,
      photo.top,
      photo.width,
      photo.height,
    );
    gl.uniform4f(
      uniform("profile"),
      side.left,
      side.top,
      side.width,
      side.height,
    );
    gl.uniform2f(
      uniform("pan"),
      ((start.x - end.x) / width) * left,
      ((start.y - end.y) / height) * left,
    );
  }

  function setPictures(
    { uniform }: Program,
    map: WebGLTexture,
    detail: WebGLTexture,
  ) {
    [map, detail].forEach((texture, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(uniform(unit === 0 ? "map" : "detail"), unit);
    });
  }

  function setLens({ uniform }: Program, isFlat: boolean) {
    if (isFlat) {
      gl.uniform2f(uniform("lensScale"), 1, 1);
      gl.uniform2f(uniform("lensShift"), 0, 0);
      return;
    }

    const { clientWidth: width, clientHeight: height } = canvas;
    const { start, end } = getCentres();
    const travel = getTravel();
    const zoom =
      (2 * CAMERA_DISTANCE * mix(start.width, end.width, travel)) / PHOTO_WIDTH;

    gl.uniform2f(uniform("lensScale"), zoom / width, zoom / height);
    gl.uniform2f(
      uniform("lensShift"),
      (2 * mix(start.x, end.x, travel)) / width - 1,
      1 - (2 * mix(start.y, end.y, travel)) / height,
    );
  }

  function drawShape({ vertexArray, count }: Shape) {
    gl.bindVertexArray(vertexArray);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
  }

  function drawFront() {
    const isPointerFree = 1 - smooth(getPart(0, POINTER_END));
    const x = pointer.x * isPointerFree;
    const y = pointer.y * isPointerFree;
    const turn = SCROLL_TURN * smooth(getPart(0.04, DARK_END + 0.04));
    const bustDark = smooth(getPart(0.08, DARK_END));
    const backdropDark = smooth(getPart(0.1, DARK_END));
    const fades: Partial<Record<ShaderName, number>> = {
      profileGlow: backdropDark,
      shade: 1 - getPart(...TEXT_LEAVES),
    };

    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);

    for (const layer of layers) {
      const program = programs[layer.shader];
      const { uniform } = program;
      const isBackdrop = layer.isBackdrop ?? false;
      const isFlat = layer.isFlat ?? false;
      const [left, top, depth] = layer.position ?? [0, 0, 0];
      const growth = layer.shader === "ball" ? 1 + backdropDark * 0.35 : 1;
      const drift = isFlat ? 0 : POINTER_DRIFT;

      gl.useProgram(program.program);
      setPlaces(program);
      setLens(program, isFlat);
      setPictures(program, layer.map, layer.detail ?? layer.map);

      gl.uniform1f(uniform("scale"), layer.scale * growth);
      gl.uniform1f(uniform("dark"), isBackdrop ? backdropDark : bustDark);
      gl.uniform1f(uniform("fade"), fades[layer.shader] ?? 1 - backdropDark);
      gl.uniform2f(uniform("slide"), x * 0.0205, y * 0.03);

      if (isBackdrop) {
        gl.uniform1f(uniform("yaw"), 0);
        gl.uniform1f(uniform("pitch"), 0);
        gl.uniform3f(uniform("pivot"), 0, 0, 0);
        gl.uniform3f(
          uniform("offset"),
          left - x * drift,
          top + y * drift * 0.6,
          depth,
        );
      } else {
        gl.uniform1f(uniform("yaw"), (x * POINTER_YAW - turn) * RADIANS);
        gl.uniform1f(uniform("pitch"), y * POINTER_PITCH * RADIANS);
        gl.uniform3f(uniform("pivot"), 0, -150, -1000);
        gl.uniform3f(uniform("offset"), left, top, depth);
      }

      gl.depthMask(layer.writesDepth ?? false);
      if (isFlat) gl.disable(gl.DEPTH_TEST);
      else gl.enable(gl.DEPTH_TEST);
      if (layer.isLight) gl.blendFunc(gl.ONE, gl.ONE);
      else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      drawShape(layer.shape);
    }
  }

  function drawFocus(time: number) {
    const program = programs.focus;
    const { uniform } = program;
    const travel = getTravel();
    const side = places.profile;

    gl.useProgram(program.program);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    setPlaces(program);
    setLens(program, true);
    setPictures(program, time < 1 ? offscreen.texture : profile, profile);

    gl.uniform1f(uniform("scale"), 1);
    gl.uniform1f(
      uniform("blur"),
      side.width * LARGEST_BLUR * Math.sin(Math.PI * time) ** 0.9,
    );
    gl.uniform1f(uniform("blend"), smooth(clamp((time - 0.2) / 0.6)));
    gl.uniform2f(
      uniform("density"),
      canvas.width / canvas.clientWidth,
      PROFILE_WIDTH / side.width,
    );
    gl.uniform2f(uniform("zoom"), 1 + 0.14 * travel, 0.9 + 0.1 * travel);

    drawShape(screen);
  }

  function draw() {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth === 0 || clientHeight === 0) return;

    // Drawn larger and scaled down, so skin and hair stay crisp.
    const density = Math.min(
      clamp(window.devicePixelRatio, 2, 2.5),
      Math.sqrt(MAX_PIXELS / (clientWidth * clientHeight)),
    );
    const width = Math.round(clientWidth * density * quality);
    const height = Math.round(clientHeight * density * quality);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const time = getPart(DARK_END, FOCUS_END);
    const isFocusChanging = time > 0 && time < 1;

    if (isFocusChanging) offscreen.drawInto(width, height);
    else gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    gl.viewport(0, 0, width, height);
    gl.depthMask(true);
    gl.clearColor(0.039, 0.039, 0.039, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    if (time < 1) drawFront();
    if (isFocusChanging) offscreen.finish();
    if (time > 0) drawFocus(time);
  }

  // On a slow graphics card, smooth movement matters more than fine detail.
  function watchSpeed(elapsed: number) {
    slowFrames = elapsed > SLOW_FRAME ? slowFrames + 1 : 0;
    if (slowFrames < SLOW_FRAMES_ALLOWED) return;
    slowFrames = 0;
    quality = Math.max(0.4, quality * 0.75);
  }

  function tick(time: number) {
    const elapsed = time - lastTime;
    const seconds = Math.min(elapsed / 1000, 0.25);
    const pointerStep = 1 - Math.exp(-seconds * POINTER_SPEED);
    const scrollStep = 1 - Math.exp(-seconds * SCROLL_SPEED);
    lastTime = time;

    pointer.x = mix(pointer.x, pointerGoal.x, pointerStep);
    pointer.y = mix(pointer.y, pointerGoal.y, pointerStep);
    progress = mix(progress, progressGoal, scrollStep);
    if (Math.abs(progressGoal - progress) < 0.0005) progress = progressGoal;

    watchSpeed(elapsed);
    draw();

    const isPointerMoving =
      progress < POINTER_END &&
      Math.abs(pointerGoal.x - pointer.x) +
        Math.abs(pointerGoal.y - pointer.y) >
        0.0008;
    const isMoving = isPointerMoving || progress !== progressGoal;
    frame = isMoving ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    if (frame) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  }

  return {
    draw() {
      places = measure();
      draw();
    },
    setPointer(x: number, y: number) {
      pointerGoal.x = clamp(x, -1);
      pointerGoal.y = clamp(y, -1);
      if (progress < POINTER_END) wake();
    },
    setProgress(value: number, isInstant = false) {
      progressGoal = clamp(value);
      if (isInstant) progress = progressGoal;
      if (progress !== progressGoal) wake();
    },
  };
}
