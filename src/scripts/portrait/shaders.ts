/*
 * One unit of the scene is one pixel of the original 3840 x 2160 photo.
 * `stage` is the size of the canvas and `photo` and `profile` are the places of
 * the two photos on it (left, top, width, height), all in CSS pixels.
 */
export const CAMERA_DISTANCE = 7600;

export const VERTEX_SHADER = /* glsl */ `
  attribute vec3 position;
  attribute vec2 uv;
  attribute vec3 normal;
  uniform float yaw, pitch, scale;
  uniform vec3 pivot, offset;
  uniform vec2 lensScale, lensShift;
  varying vec2 vUv, vStage;
  varying vec3 vNormal, vStillNormal, vView;

  mat3 turn() {
    float a = cos(yaw), b = sin(yaw), c = cos(pitch), d = sin(pitch);
    return mat3(a, 0., -b, b * d, c, a * d, b * c, -d, a * c);
  }

  void main() {
    mat3 rotation = turn();
    vec3 point = rotation * (position * scale - pivot) + pivot + offset;
    float depth = ${CAMERA_DISTANCE}. - point.z;
    float near = 2000., far = 14000.;
    vec2 clip = point.xy * lensScale + lensShift * depth;

    vUv = uv;
    vStillNormal = normal;
    vNormal = rotation * normal;
    vView = vec3(-point.xy, depth);
    vStage = vec2(clip.x / depth * .5 + .5, .5 - clip.y / depth * .5);
    gl_Position = vec4(
      clip,
      (depth * (far + near) - 2. * far * near) / (far - near),
      depth
    );
  }
`;

const COMMON = /* glsl */ `
  precision highp float;
  varying vec2 vUv, vStage;
  varying vec3 vNormal, vStillNormal, vView;
  uniform sampler2D map, detail;
  uniform vec2 stage, pan, slide;
  uniform vec4 photo, profile;
  uniform float dark, fade;

  const vec3 KEY_LIGHT = vec3(-.5506, .4205, .7208);
  const vec3 GROUND = vec3(.039);

  float shade(vec3 n) {
    return .62 + .6 * max(dot(n, KEY_LIGHT), 0.);
  }

  float rim(vec3 n) {
    return pow(1. - clamp(n.z, 0., 1.), 2.5);
  }

  // The photo already holds its own light, so only the change made by the turn is applied.
  vec3 relight(vec3 color, vec3 n, vec3 still, float amount) {
    color *= mix(1., clamp(shade(n) / shade(still), .7, 1.3), amount);
    return color + vec3(.02, .24, .72) * max(rim(n) - rim(still), 0.) * .55 * amount;
  }

  // The tones of the profile photo: navy inside, blue where the light grazes the edge.
  vec3 night(vec3 color, vec3 n) {
    float light = dot(color, vec3(.3, .59, .11));
    float edge = pow(1. - clamp(abs(n.z), 0., 1.), 2.) * .5;
    vec3 navy = vec3(.016, .034, .096) + vec3(.022, .06, .17) * light + vec3(.02, .08, .32) * edge;
    vec3 blue = color * mix(vec3(1.), vec3(.2, .42, .95), min(dark * 1.6, 1.));
    return mix(blue, navy, smoothstep(.25, 1., dark));
  }

  // The silhouette ends where the light of the profile photo ends.
  float lowFade() {
    return dark * smoothstep(.63, .895, (vStage.y * stage.y - profile.y) / profile.w);
  }

  // The sides of the profile photo melt into the background, more when it is narrower than the screen.
  float profileSides(float x) {
    float inner = min(.26, max(stage.x - profile.z, 0.) * 4. / profile.z);
    return smoothstep(-.17 + .65 * inner, .04 + inner, x)
      * (1. - smoothstep(1. - inner, 1.21 - .8 * inner, x));
  }

  // Breaks the bands that dark gradients show on screen.
  float grain() {
    return (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200.;
  }
`;

function createBustShader(isSolid: boolean) {
  return /* glsl */ `${COMMON}
    void main() {
      vec2 pixel = vec2(900. + vUv.x * 2040., vUv.y * 2160.);
      vec4 color = texture2D(map, vUv);
      vec2 face = (pixel - vec2(1500., 420.)) / vec2(900., 840.);
      vec2 blend = smoothstep(0., .06, face) * smoothstep(0., .06, 1. - face);
      vec3 n = normalize(vNormal);

      color.rgb = mix(color.rgb, texture2D(detail, face).rgb, blend.x * blend.y);
      if (color.a < ${isSolid ? ".92" : ".02"}) discard;
      color.rgb = night(relight(color.rgb, n, normalize(vStillNormal), 1.), n);
      color.rgb = mix(color.rgb, GROUND, max(smoothstep(1880., 2110., pixel.y), lowFade()));
      gl_FragColor = vec4(color.rgb, ${isSolid ? "1." : "color.a"});
    }
  `;
}

export const FRAGMENT_SHADERS = {
  glow: /* glsl */ `${COMMON}
    void main() {
      float x = (vStage.x * stage.x - photo.x) / photo.z;
      float side = x < .1
        ? .35 * clamp(x / .1, 0., 1.)
        : mix(.35, 1., clamp((x - .1) / .16, 0., 1.));
      vec2 spot = clamp((vUv - .5) * 2.4 + .5, .002, .998);
      gl_FragColor = vec4(texture2D(map, spot).rgb + grain(), side * fade);
    }
  `,

  profileGlow: /* glsl */ `${COMMON}
    void main() {
      vec2 spot = ((vUv - pan) * stage - profile.xy) / profile.zw;
      float inside = step(0., spot.y) * step(spot.y, 1.) * profileSides(spot.x);
      spot.x = clamp(spot.x, .002, .998);
      gl_FragColor = vec4(mix(GROUND, texture2D(map, spot).rgb + grain(), inside), fade);
    }
  `,

  ball: /* glsl */ `${COMMON}
    void main() {
      vec3 n = normalize(vStillNormal);
      vec3 color = texture2D(map, vec2(.5 + .4925 * n.x, .5 - .4925 * n.y)).rgb;
      float edge = smoothstep(0., mix(.16, 1.1, dark), dot(n, normalize(vView)));
      gl_FragColor = vec4(mix(color, color * vec3(.35, .75, 1.), dark), edge * fade);
    }
  `,

  shell: /* glsl */ `${COMMON}
    void main() {
      vec3 color = texture2D(map, vUv).rgb;
      color *= mix(1., .6, smoothstep(.1, -.8, .2 - abs(vNormal.z)));
      color = night(color, normalize(vNormal));
      gl_FragColor = vec4(mix(color, GROUND, max(smoothstep(.87, .977, vUv.y), lowFade())), 1.);
    }
  `,

  bust: createBustShader(true),
  bustEdges: createBustShader(false),

  glasses: /* glsl */ `${COMMON}
    float gloss(vec3 n) {
      return pow(max(reflect(-KEY_LIGHT, n).z, 0.), 18.);
    }

    void main() {
      vec2 pixel = vec2(900. + vUv.x * 2040., vUv.y * 2160.);
      vec3 color = texture2D(map, (pixel - vec2(1560., 600.)) / vec2(780., 300.)).rgb;
      vec3 n = normalize(vNormal), still = normalize(vStillNormal);
      float side = 1. - smoothstep(.2, .8, still.z);
      vec3 temple = vec3(.035, .045, .07) + vec3(.048, .08, .152) * pow(1. - abs(n.x), 3.);

      color = mix(relight(color, n, still, .6), temple, side * .75);
      color = max(color + vec3(.175, .21, .28) * (gloss(n) - gloss(still)), 0.);
      vec3 navy = vec3(.01, .02, .062) + dot(color, vec3(.33)) * vec3(.05, .09, .2);
      gl_FragColor = vec4(mix(color, navy, dark), 1.);
    }
  `,

  lens: /* glsl */ `${COMMON}
    void main() {
      gl_FragColor = vec4(texture2D(map, vUv - slide).rgb * .5 * (1. - dark * .85), 1.);
    }
  `,

  // The lower fade of the photo in the page, so the title stays readable over the ball.
  shade: /* glsl */ `${COMMON}
    void main() {
      float y = (vStage.y * stage.y - photo.y) / photo.w;
      float visible = 1. - .7 * clamp((y - .7) / .12, 0., 1.) - .3 * clamp((y - .82) / .08, 0., 1.);
      gl_FragColor = vec4(GROUND, (1. - visible) * fade);
    }
  `,

  // The change of focus between the front silhouette (map) and the profile photo (detail).
  focus: /* glsl */ `${COMMON}
    uniform float blur, blend;
    uniform vec2 density, zoom;

    vec3 soften(sampler2D picture, vec2 spot, float pixels, vec2 onePixel) {
      vec3 sum = vec3(0.);
      float level = max(0., log2(max(blur * pixels * .42, 1.)));
      for (int i = 0; i < 28; i++) {
        float ring = sqrt((float(i) + .5) / 28.), angle = float(i) * 2.39996;
        sum += texture2D(picture, spot + ring * blur * vec2(cos(angle), sin(angle)) * onePixel, level).rgb;
      }
      return sum / 28.;
    }

    void main() {
      vec2 head = (profile.xy + vec2(.49, .406) * profile.zw) / stage + pan;
      vec2 frontSpot = (vUv - head) / zoom.x + head;
      vec2 sideSpot = (vUv - head) / zoom.y + head - pan;
      vec3 front = vec3(0.), side = vec3(0.);

      if (blend < 1.) {
        front = soften(map, vec2(frontSpot.x, 1. - frontSpot.y), density.x, 1. / stage);
      }
      if (blend > 0.) {
        sideSpot = (sideSpot * stage - profile.xy) / profile.zw;
        side = soften(detail, sideSpot, density.y, 1. / profile.zw);
        side = mix(GROUND, side, profileSides(sideSpot.x));
      }
      gl_FragColor = vec4(mix(front, side, blend) + grain() * min(blur, 1.), 1.);
    }
  `,
};

export type ShaderName = keyof typeof FRAGMENT_SHADERS;
