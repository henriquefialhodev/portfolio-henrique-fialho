export interface Program {
  program: WebGLProgram;
  uniform: (name: string) => WebGLUniformLocation | null;
}

export interface Shape {
  vertexArray: WebGLVertexArrayObject;
  count: number;
}

interface ShapeData {
  positions: Int16Array | Float32Array;
  uvs: Uint16Array | Float32Array;
  normals: Int8Array | Float32Array;
  indexes: Uint16Array;
}

const ATTRIBUTES = ["position", "uv", "normal"];

function compileShader(
  gl: WebGL2RenderingContext,
  type: GLenum,
  source: string,
) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

export function createProgram(
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string,
): Program {
  const program = gl.createProgram();
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);

  gl.attachShader(program, compileShader(gl, gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, fragment);
  ATTRIBUTES.forEach((name, index) =>
    gl.bindAttribLocation(program, index, name),
  );
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(
      gl.getShaderInfoLog(fragment) || gl.getProgramInfoLog(program) || "",
    );
  }

  const locations = new Map<string, WebGLUniformLocation | null>();

  return {
    program,
    uniform(name) {
      if (!locations.has(name)) {
        locations.set(name, gl.getUniformLocation(program, name));
      }
      return locations.get(name) ?? null;
    },
  };
}

function getNumberType(gl: WebGL2RenderingContext, data: ArrayBufferView) {
  if (data instanceof Int16Array) return gl.SHORT;
  if (data instanceof Uint16Array) return gl.UNSIGNED_SHORT;
  if (data instanceof Int8Array) return gl.BYTE;
  return gl.FLOAT;
}

export function createShape(
  gl: WebGL2RenderingContext,
  { positions, uvs, normals, indexes }: ShapeData,
): Shape {
  const vertexArray = gl.createVertexArray();
  gl.bindVertexArray(vertexArray);

  const attributes = [
    { data: positions, size: 3, isFraction: false },
    { data: uvs, size: 2, isFraction: true },
    { data: normals, size: 3, isFraction: true },
  ];

  attributes.forEach(({ data, size, isFraction }, index) => {
    const type = getNumberType(gl, data);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(
      index,
      size,
      type,
      isFraction && type !== gl.FLOAT,
      0,
      0,
    );
  });

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indexes, gl.STATIC_DRAW);

  return { vertexArray, count: indexes.length };
}

export function createRectangle(
  gl: WebGL2RenderingContext,
  halfWidth: number,
  halfHeight: number,
) {
  const [x, y] = [halfWidth, halfHeight];

  return createShape(gl, {
    positions: new Float32Array([-x, -y, 0, x, -y, 0, x, y, 0, -x, y, 0]),
    uvs: new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]),
    normals: new Float32Array(12),
    indexes: new Uint16Array([0, 1, 2, 0, 2, 3]),
  });
}

export function createSphere(gl: WebGL2RenderingContext, radius: number) {
  const columns = 96;
  const rows = 64;
  const points: number[] = [];
  const indexes: number[] = [];

  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const around = (column / columns) * Math.PI * 2;
      const down = (row / rows) * Math.PI;
      points.push(
        Math.sin(down) * Math.cos(around),
        Math.cos(down),
        Math.sin(down) * Math.sin(around),
      );

      if (column === columns || row === rows) continue;
      const index = row * (columns + 1) + column;
      const below = index + columns + 1;
      indexes.push(index, index + 1, below, index + 1, below + 1, below);
    }
  }

  const normals = new Float32Array(points);

  return createShape(gl, {
    positions: normals.map((value) => value * radius),
    uvs: new Float32Array((points.length / 3) * 2),
    normals,
    indexes: new Uint16Array(indexes),
  });
}

function smoothTexture(gl: WebGL2RenderingContext) {
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

export async function loadTexture(gl: WebGL2RenderingContext, url: string) {
  const response = await fetch(url);
  const image = await createImageBitmap(await response.blob(), {
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
  });

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  smoothTexture(gl);
  image.close();

  // Keeps the sides of the face crisp when they turn away.
  const anisotropy = gl.getExtension("EXT_texture_filter_anisotropic");
  if (anisotropy) {
    gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }

  return texture;
}

export interface OffscreenView {
  texture: WebGLTexture;
  drawInto: (width: number, height: number) => void;
  finish: () => void;
}

// Holds the front view while it goes out of focus, with the same smooth edges as on screen.
export function createOffscreenView(gl: WebGL2RenderingContext): OffscreenView {
  const drawBuffer = gl.createFramebuffer();
  const readBuffer = gl.createFramebuffer();
  const color = gl.createRenderbuffer();
  const depth = gl.createRenderbuffer();
  const texture = gl.createTexture();
  const samples = Math.min(2, gl.getParameter(gl.MAX_SAMPLES) as number);
  let width = 0;
  let height = 0;

  function resize(newWidth: number, newHeight: number) {
    if (width === newWidth && height === newHeight) return;
    [width, height] = [newWidth, newHeight];

    gl.bindFramebuffer(gl.FRAMEBUFFER, drawBuffer);
    const buffers = [
      [color, gl.RGBA8, gl.COLOR_ATTACHMENT0],
      [depth, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT],
    ] as const;
    for (const [buffer, format, attachment] of buffers) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(
        gl.RENDERBUFFER,
        samples,
        format,
        width,
        height,
      );
      gl.framebufferRenderbuffer(
        gl.FRAMEBUFFER,
        attachment,
        gl.RENDERBUFFER,
        buffer,
      );
    }

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA8,
      width,
      height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    smoothTexture(gl);
    gl.bindFramebuffer(gl.FRAMEBUFFER, readBuffer);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0,
    );
  }

  return {
    texture,
    drawInto(newWidth, newHeight) {
      resize(newWidth, newHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, drawBuffer);
    },
    finish() {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, drawBuffer);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, readBuffer);
      gl.blitFramebuffer(
        0,
        0,
        width,
        height,
        0,
        0,
        width,
        height,
        gl.COLOR_BUFFER_BIT,
        gl.NEAREST,
      );
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
  };
}
