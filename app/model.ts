import * as T from "three";
import { project } from "./data";
type Point = [number, number];
export type View = {
  floor: number;
  preview: number;
  unit: number;
  progress: number;
  angle: number;
  zoom: number;
  top: boolean;
  room: number;
};
const white = "#fff7e6",
  wood = "#855137",
  brick = "#aa5436",
  iron = "#343335",
  glass = "#456070",
  leaf = "#506434",
  sand = "#dcc7a3";
const mix = T.MathUtils.lerp;
export function createModel(
  canvas: HTMLCanvasElement,
  labels: HTMLElement[],
  view: View,
  fail: () => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 230),
    scene = new T.Scene();
  const sun = new T.DirectionalLight(0xffe4c7, 2.15);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 2048);
  Object.assign(sun.shadow.camera, {
    left: -23,
    right: 23,
    top: 23,
    bottom: -23,
    near: 1,
    far: 90,
  });
  sun.shadow.normalBias = 0.025;
  scene.add(sun, sun.target, new T.HemisphereLight(0xe9f3ff, 0xb8a18c, 1.64));
  const rim = new T.DirectionalLight(0xffecd3, 1.15);
  rim.position.set(-20, 12, -14);
  scene.add(rim);
  const cube = new T.BoxGeometry(),
    round = new T.IcosahedronGeometry(0.56, 1);
  const meshes: T.InstancedMesh[] = [],
    mats: T.MeshStandardMaterial[] = [];
  function batch(exterior = false) {
    const group = new T.Group();
    const entries: { matrix: T.Matrix4; color: T.Color; ball: boolean }[] = [];
    function box(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: string,
      ball = false,
      angle = 0,
    ) {
      const obj = new T.Object3D();
      obj.position.set(x, y, z);
      obj.scale.set(w, h, d);
      obj.rotation.y = angle;
      obj.updateMatrix();
      entries.push({ matrix: obj.matrix, color: new T.Color(color), ball });
    }
    function plant(x: number, z: number, y = 0, s = 1) {
      box(x, y + 0.25 * s, z, 0.52 * s, 0.5 * s, 0.52 * s, "#bf8962");
      for (let i = 0; i < 7; i++)
        box(
          x + 0.22 * s * Math.cos(i),
          y + (0.7 + (i % 3) * 0.16) * s,
          z + 0.22 * s * Math.sin(i),
          0.31 * s,
          (0.42 + 0.25 * Math.cos(i)) * s,
          0.26 * s,
          i % 2 ? leaf : "#84925a",
          true,
        );
    }
    function finish() {
      const mat = new T.MeshStandardMaterial({ roughness: 0.74 });
      // Procedural local-space finishes stay attached to each moving storey.
      mat.onBeforeCompile = (shader) => {
        shader.vertexShader =
          "varying vec3 slab;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nslab=(instanceMatrix*vec4(position,1.)).xyz;",
          );
        shader.fragmentShader =
          "varying vec3 slab;\n" +
          shader.fragmentShader.replace(
            "#include <color_fragment>",
            `
          #include <color_fragment>
          vec3 tint = vColor.rgb;
          float grain=fract(sin(dot(floor(slab*75.),vec3(11.1,43.7,32.1)))*4893.);
          diffuseColor.rgb *= .95+.075*grain;
          if(tint.b>tint.r*1.4 && tint.b>0.1){
            float sky = smoothstep(.45,2.45,slab.y);
            float curtain = sin((slab.x+slab.z)*33.);
            diffuseColor.rgb*=.42+sky*1.2+curtain*.09;
            diffuseColor.rgb+=vec3(.075,.084,.10)*sky*sky;
          }
          if(tint.r>.31 && tint.g<.11 && tint.b<.052){
            vec2 uv=vec2((slab.x+slab.z)*2.35,slab.y*6.25);
            uv.x+=mod(floor(uv.y),2.)*.5;
            float joint=step(.964,fract(uv.x))+step(.925,fract(uv.y));
            diffuseColor.rgb*=.89+.21*fract(sin(dot(floor(uv),vec2(5.42,18.12)))*813.);
            diffuseColor.rgb+=joint*vec3(.065,.044,.03);
          }
          if(tint.r>.22 && tint.r>tint.b*2. && tint.g>.07){
            diffuseColor.rgb*=.95+.05*sin(slab.z*83.+2.*sin(slab.x*1.4));
          }
          ${exterior ? "diffuseColor.rgb*=.80+.20*smoothstep(.0,.54,3.-slab.y);" : "diffuseColor.rgb*=.82+.18*smoothstep(.0,.31,slab.y);"}
        `,
          );
      };
      mat.customProgramCacheKey = () => (exterior ? "facade" : "interior");
      mats.push(mat);
      for (const ball of [true, false]) {
        const list = entries.filter((e) => e.ball === ball);
        if (!list.length) continue;
        const mesh = new T.InstancedMesh(ball ? round : cube, mat, list.length);
        list.forEach((e, i) => {
          mesh.setMatrixAt(i, e.matrix);
          mesh.setColorAt(i, e.color);
        });
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
        meshes.push(mesh);
      }
      scene.add(group);
      return { group, mat };
    }
    return { box, plant, finish };
  }
  const count = project.floors;
  const layers = Array.from({ length: count + 2 }, (_, i) => {
    const { box, plant, finish } = batch(true);
    box(0, -0.13, 0, 24.2, 0.26, 12.2, white);
    if (i === count + 1) {
      box(-5, 1.5, 0, 5, 3, 5, white);
      for (const z of [-5.65, 5.65]) {
        box(0, 0.4, z, 23.7, 0.82, 0.52, white);
        for (let x = -11; x <= 11; x += 1.2)
          plant(x, z, 0.64, 0.6 + 0.42 * Math.abs(Math.sin(x)));
      }
      for (const x of [-11.6, 11.6]) box(x, 0.4, 0, 0.54, 0.82, 11, white);
      box(-5, 3.07, 0, 5.6, 0.22, 5.5, iron);
      for (let z = -4; z <= 4; z += 1) plant(11.38, z, 0.58, 0.78);
      for (const x of [5, 11])
        for (const z of [-4, 4]) box(x, 1.6, z, 0.17, 3.2, 0.17, iron);
      for (let x = 4; x < 12; x += 0.45) box(x, 3.2, 0, 0.18, 0.18, 9, wood);
    } else if (i === 0) {
      box(0, 1.45, 0, 23, 2.9, 11, "#776659");
      box(11.6, 1.3, 0, 0.2, 2.6, 7, iron);
      for (let z = -3; z < 3; z += 0.3)
        box(11.73, 1.3, z, 0.12, 2.6, 0.2, wood);
      box(0, -0.4, 0, 31, 0.4, 18, "#b9b3a2");
      for (let x = -13; x <= 12; x += 1.1)
        plant(x, 7, 0, 0.7 + Math.abs(Math.sin(x)));
      box(0, 0.18, 7, 26, 0.4, 1.15, "#72604e");
      box(12.1, 2.75, 0, 2.3, 0.16, 10.9, iron);
      box(12.1, 2.62, 0, 2.2, 0.095, 10.6, "#ffdfa3");
      for (const z of [-4.65, 4.65]) {
        box(11.95, 1.36, z, 0.86, 2.72, 1.8, brick);
        box(12.4, 1.54, z, 0.09, 0.68, 0.18, "#ffdf95");
      }
      for (let x = 12; x < 15.5; x += 0.5)
        box(x, 0.01, 0, 0.47, 0.04, 7.4, "#817566");
    } else {
      for (const side of [-1, 1]) {
        box(0, 1.4, side * 5.84, 23.6, 2.85, 0.14, white);
        box(side * 11.74, 1.4, 0, 0.12, 2.85, 11.65, white);
      }
      for (const s of [-1, 1]) {
        for (const x of [-11, 0, 2, 11])
          box(x, 1.4, s * 5.94, 2, 2.82, 0.15, brick);

        for (const x of [-8.4, -5.7, -0.4, 2.2, 6, 8.7]) {
          const w = x === 2.2 ? 1 : 1.85;
          box(x, 1.51, s * 6, w, 1.85, 0.19, iron);
          box(
            x,
            1.51,
            s * 6.11,
            w - 0.2,
            1.61,
            0.055,
            Math.sin(x * 13 + i * 7) > 0.47 ? "#f2c792" : glass,
          );
          box(x, 0.56, s * 6.115, w + 0.18, 0.085, 0.32, iron);
          box(x, 2.47, s * 6.115, w + 0.18, 0.085, 0.32, iron);
          box(x, 1.51, s * 6.16, 0.07, 1.66, 0.07, iron);
        }
        for (const z of [-5.35, 5.35])
          box(s * 11.9, 1.4, z, 0.34, 2.85, 1.31, brick);
        for (const z of [-3.2, 0, 3.2]) {
          box(s * 11.84, 1.45, z, 0.16, 2.28, 2.45, iron);
          box(
            s * 11.96,
            1.45,
            z,
            0.12,
            2.1,
            2.19,
            Math.sin(i * 8 + z * 3) > 0.25 ? "#eec08b" : glass,
          );
          box(s * 12.06, 1.45, z, 0.1, 2.1, 0.09, iron);
          if (z !== 0) {
            box(s * 12.38, 0.04, z, 1.3, 0.21, 2.92, white);
            box(s * 13, 0.31, z, 0.14, 0.54, 2.92, white);
            for (let dz = -1.4; dz <= 1.42; dz += 0.4)
              box(s * 13, 0.75, z + dz, 0.043, 0.52, 0.042, iron);
            for (const j of [-1, 1])
              box(s * 12.46, 1, z + j * 1.43, 1.16, 0.07, 0.06, iron);
            box(s * 13, 1, z, 0.1, 0.09, 2.92, iron);
            plant(s * 12.82, z + 0.48, 0.44, 0.86 + 0.28 * Math.sin(i + z));
            plant(s * 12.82, z - 0.44, 0.44, 0.88);
            for (let j = 0; j < 5; j++)
              box(
                s * 13.12,
                0.61 + 0.17 * Math.sin(j + i),
                z + 0.45 + j * 0.12,
                0.22,
                0.63,
                0.24,
                leaf,
                true,
              );
          }
        }
      }
    }
    const layer = finish();
    layer.mat.clippingPlanes = [new T.Plane(new T.Vector3(0, -1, 0), 100)];
    layer.mat.clipShadows = true;
    layer.group.userData.level = i;
    return layer;
  });
  // Warm brass reveals on the two horizontal edges of the active floor.
  const trim = batch();
  for (const y of [0.025, 2.71]) {
    for (const s of [-1, 1]) {
      trim.box(0, y, s * 6.14, 24.4, 0.085, 0.095, "#fddb95");
      trim.box(s * 12.18, y, 0, 0.095, 0.085, 12.3, "#fddb95");
    }
  }
  const band = trim.finish();
  band.mat.emissive.set("#c88939");
  band.group.children.forEach((m) => (m.castShadow = false));
  // Slab-local coordinates. Mirror the two homes facing the street.
  const homes = [
    [-8, 0, 8, 12],
    [4, 3, 16, 6],
    [4, -3, 16, 6],
  ].map(([cx, cz, w, d], u) => {
    const { box, plant, finish } = batch();
    const points: Point[] =
      u === 0
        ? [
            [0.3, 4],
            [0, 0],
            [-0.2, -4],
            [2.55, -2.5],
            [-2.6, -2.45],
            [2.1, -5],
            [3.35, -5],
            [2.6, 1.1],
          ]
        : [
            [-6.25, 1.56],
            [-2.38, 0.88],
            [-2, -1.98],
            [5.75, 0.4],
            [1.65, -0.7],
            [4.85, -2.15],
            [7.25, 1.67],
            [-6.15, -1.35],
          ];
    box(0, -0.19, 0, w, 0.38, d, "#967859");
    for (let j = 0; j < d * 6; j++)
      box(
        0,
        -0.024,
        -d / 2 + (j + 0.5) / 6,
        w,
        0.048,
        0.162,
        ["#cdac85", "#c8a581", "#cdab88", "#dbb793"][j % 4],
      );
    for (let j = 0; j < d * 6; j++)
      for (let k = 0; k < w / 2; k++) {
        const x = -w / 2 + ((j * 1.37) % 2) + k * 2;
        box(x, 0.003, -d / 2 + (j + 0.5) / 6, 0.009, 0.003, 0.16, "#ac8767");
      }
    function partition(
      x: number,
      z: number,
      len: number,
      vertical = false,
      h = 1.25,
    ) {
      box(x, h / 2, z, vertical ? 0.14 : len, h, vertical ? len : 0.14, white);
      box(
        x,
        h + 0.015,
        z,
        vertical ? 0.15 : len,
        0.03,
        vertical ? len : 0.15,
        "#b89e83",
      );
    }
    for (const sign of [-1, 1]) {
      if (sign === (u ? -1 : 1)) {
        const door = u ? 1.58 : 0;
        partition(
          (sign * w) / 2,
          (-d / 2 + door - 0.5) / 2,
          d / 2 + door - 0.5,
          true,
        );
        partition(
          (sign * w) / 2,
          (d / 2 + door + 0.5) / 2,
          d / 2 - door - 0.5,
          true,
        );
        box(
          sign * (w / 2 - 0.36),
          0.57,
          door - 0.19,
          0.08,
          1.14,
          0.99,
          wood,
          false,
          -sign * 0.87,
        );
      } else partition((sign * w) / 2, 0, d, true);
      for (let k = 0; k < w; k += 4) {
        const x = k - w / 2 + 2,
          z = (sign * d) / 2;
        partition(x - 1.5, z, 1);
        partition(x + 1.5, z, 1);
        partition(x, z, 2, false, 0.33);
        for (const offset of [-1, 0, 1])
          box(x + offset, 0.8, z, 0.06, 1, 0.09, iron);
        box(x, 1.28, z, 2, 0.07, 0.09, iron);
      }
    }
    if (u) {
      for (const x of [-4.45, 0.05, 3.46]) partition(x, -0.6, 4.8, true);
      partition(-6.73, 0.16, 2.55);
      partition(-2, -1.04, 2.5);
      partition(1.25, 1.44, 2.5);
      partition(6.27, -1.35, 3.46);
      partition(6.6, 2, 2, true);
      for (const x of [-3.36, 5.86]) partition(x, -2.08, 1.83, true);
    } else {
      partition(-1.35, -3.5, 5, true);
      partition(1.18, -3.55, 4.9, true);
      partition(1.16, 1.5, 1.8, true);
      partition(2.95, 2.65, 2.1);
      partition(-3, 0, 2);
      partition(-1.05, 3.55, 4.9, true);
      partition(2.6, -4.12, 2.8);
      partition(-3, -4.3, 2);
      partition(-0.42, -2.82, 1.82);
      partition(3.03, -5.1, 1.8, true);
      partition(-2.5, 3, 3);
      partition(-2.5, 4.4, 3);
      for (let i = 0; i < 10; i++)
        box(-3.79 + i * 0.28, 0.05 + i * 0.05, 3.7, 0.28, 0.1, 1.23, "#ae9277");
      box(-2.54, 0.26, 1.53, 2.43, 0.5, 2.54, iron);
      box(-2.54, 0.55, 1.53, 2.19, 0.14, 2.35, "#968f7d");
      for (const a of [-3.65, -1.44]) partition(a, 1.56, 2.24, true, 0.92);
      for (let j = 0; j < 2; j++)
        box(-3.08 + j * 1.08, 0.63, 2.64, 1.07, 1.24, 0.09, "#9d9e99");
      box(-2.54, 0.91, 1.42, 0.92, 0.04, 0.97, "#d2c8b4");
    }
    for (const [x, z] of u
      ? [
          [-4.45, 1.92],
          [0.05, 1.92],
          [3.46, 1.92],
        ]
      : [
          [-1.35, -0.75],
          [1.18, -0.77],
          [1.16, 2.63],
        ])
      box(x + 0.3, 0.54, z, 0.08, 1.08, 0.86, wood, false, 0.92);
    function table(x: number, z: number, y: number, a: number, b: number) {
      box(x, y, z, a, 0.12, b, wood);
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          box(x + i * a * 0.39, y / 2, z + j * b * 0.39, 0.07, y, 0.07, iron);
    }
    points.forEach(([x, z], i) => {
      if ([3, 4, 7].includes(i)) {
        box(x, 0.018, z, 2.28, 0.035, 2.4, "#b29a86");
        box(x, 0.24, z, 1.67, 0.4, 2.06, wood);
        box(x, 0.58, z - 0.99, 1.72, 1.16, 0.14, wood);
        for (let j = -7; j <= 7; j++)
          box(x + j * 0.108, 0.87, z - 0.909, 0.09, 0.52, 0.035, "#a46f4d");
        box(x, 0.53, z, 1.65, 0.27, 1.94, white);
        box(x, 0.68, z + 0.32, 1.72, 0.12, 1.29, i === 3 ? sand : "#9da18a");
        for (const j of [-1, 1]) {
          box(x + j * 0.42, 0.76, z - 0.64, 0.78, 0.26, 0.5, white, true);
          box(x + j * 1.09, 0.65, z - 0.7, 0.06, 0.33, 0.06, wood);
          box(
            x,
            0.77,
            z + 0.71,
            1.73,
            0.075,
            0.37,
            i === 4 ? "#dfc9aa" : "#8c6854",
          );
          box(x, 0.76, z - 0.27, 1.69, 0.07, 0.12, "#fff6ea");
          table(x + j * 1.09, z - 0.7, 0.48, 0.41, 0.44);
          box(x + j * 1.09, 0.78, z - 0.7, 0.29, 0.35, 0.29, "#ffe2a4", true);
        }
      } else if (i === 0) {
        box(x, 0.04, z, 2.54, 0.07, 2.41, "#eae1d0");
        box(x, 0.49, z + 0.85, 2.52, 0.93, 0.26, sand);
        for (let j = -1; j <= 1; j++) {
          box(x + j * 0.8, 0.26, z + 0.47, 0.79, 0.49, 0.77, "#f4e4cb");
          box(x + j * 0.78, 0.71, z + 0.59, 0.55, 0.46, 0.18, j ? leaf : wood);
        }
        table(x, z - 0.4, 0.36, 1.24, 0.6);
        plant(x + 1.42, z - 0.65, 0, 0.73);
        for (const side of [-1, 1])
          box(x + 1.18 * side, 0.37, z + 0.43, 0.19, 0.74, 0.87, sand);
        box(x - 0.32, 0.465, z - 0.39, 0.34, 0.05, 0.29, iron);
        box(x - 0.32, 0.502, z - 0.39, 0.31, 0.022, 0.26, white);
        plant(x + 0.29, z - 0.36, 0.43, 0.25);
      } else if (i === 1) {
        table(x, z, 0.72, 1.1, 1.9);
        for (const j of [-1, 1])
          for (const k of [-1, 0, 1]) {
            for (const side of [-1, 1])
              box(
                x + j * 0.84,
                0.19,
                z + k * 0.65 + side * 0.15,
                0.26,
                0.38,
                0.045,
                wood,
              );
            box(x + j * 0.84, 0.4, z + k * 0.65, 0.43, 0.13, 0.46, wood);
            box(x + j * 1.03, 0.5, z + k * 0.65, 0.08, 1, 0.48, wood);
            box(
              x + j * 0.34,
              0.8,
              z + k * 0.63,
              0.29,
              0.045,
              0.29,
              white,
              true,
            );
          }
        plant(x, z, 0.79, 0.38);
      } else if (i === 2) {
        for (let j = -1; j <= 1; j++) {
          box(x + j * 0.65, 0.45, z - 0.47, 0.63, 0.9, 0.66, wood);
          box(x + j * 0.65, 0.75, z - 0.13, 0.28, 0.04, 0.06, iron);
        }
        box(x, 0.94, z - 0.47, 2, 0.09, 0.73, white);
        box(x, 0.99, z - 0.47, 0.64, 0.04, 0.43, glass);
        box(x - 0.72, 0.47, z + 0.05, 0.59, 0.94, 1, wood);
        box(x - 0.72, 0.97, z + 0.16, 0.62, 0.07, 0.78, white);
        box(x - 0.72, 1.02, z + 0.16, 0.48, 0.04, 0.59, iron);
        for (const j of [-1, 1])
          box(
            x - 0.72,
            1.045,
            z + 0.16 + j * 0.14,
            0.21,
            0.03,
            0.21,
            "#89837d",
            true,
          );
        box(x, 1.15, z - 0.71, 0.04, 0.31, 0.04, iron);
        box(x, 1.31, z - 0.6, 0.04, 0.04, 0.24, iron);
        plant(x + 0.78, z - 0.55, 0.99, 0.35);
      } else if (i === 5) {
        for (const [a, b] of u
          ? [
              [x, z],
              [-3.91, z],
              [6.91, z],
            ]
          : [
              [x, z],
              [-2.9, -5],
              [-2.2, 5.18],
            ]) {
          box(a, 0.04, b, 1.26, 0.08, 1.49, "#c4c5c2");
          box(a, 0.32, b, 0.51, 0.58, 0.76, white, true);
          box(a, 0.52, b, 0.48, 0.06, 0.6, white, true);
          box(a, 0.555, b, 0.31, 0.02, 0.41, "#93b0b5", true);
          box(a, 0.59, b - 0.4, 0.52, 1.05, 0.2, white);
        }
      } else {
        plant(x, z);
        plant(x, z - 0.73, 0, 0.6);
      }
    });
    const home = finish();
    if (u === 1) home.group.scale.z = -1;
    return { ...home, cx, cz, points, w, d };
  });

  let width = 1,
    height = 1;
  let last = 0,
    raf = 0,
    progress = 0,
    angle = 0,
    zoom = 1,
    top = 0,
    entry = 0,
    room = 0,
    visible = false,
    dirty = true;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  function draw(now: number) {
    raf = 0;
    if (!visible || document.hidden) return;
    const a = motion.matches
      ? 1
      : 1 - Math.exp(-Math.min(100, now - last) / 100);
    last = now;
    function approach(x: number, y: number) {
      if (Math.abs(y - x) < 0.0005) return y;
      dirty = true;
      return mix(x, y, a);
    }
    dirty = false;
    progress = approach(progress, view.progress);
    angle = approach(angle, view.angle);
    zoom = approach(zoom, view.zoom);
    top = approach(top, +view.top);
    entry = approach(entry, view.room < 0 ? 0 : 1);
    if (view.room >= 0) room = view.room;
    const ease = (l: number, h: number) =>
      T.MathUtils.smoothstep(progress, l, h);
    const lift = ease(0.04, 0.72),
      cut = ease(0.29, 0.66),
      focus = ease(0.61, 1);
    const home = homes[view.unit],
      y = view.floor * 3 + lift * 9;
    const target = new T.Vector3(
      home.cx * focus,
      mix(15, y, lift),
      home.cz * focus,
    );
    const [rx, rz] = home.points[room];
    target.x += rx * entry;
    target.z += rz * home.group.scale.z * entry;
    target.y += entry * 1.15;
    // Keep the plan above the orbit toolbar, including on small phones.
    camera.setViewOffset(
      canvas.width,
      canvas.height,
      0,
      focus * canvas.height * 0.048,
      canvas.width,
      canvas.height,
    );
    sun.target.position.copy(target);
    sun.position.copy(target).add(new T.Vector3(22, 46, 14));
    const active = progress < 0.01 && view.preview ? view.preview : view.floor;
    band.group.position.y = active * 3 + lift * 9;
    band.group.visible = cut < 0.04;
    layers.forEach(({ group, mat }, i) => {
      const selected = i === view.floor;
      group.position.y =
        i * 3 + (selected ? 9 : i > view.floor ? 47 : -32) * lift;
      group.visible = selected ? cut < 1 : lift < 0.97;
      group.children.forEach(
        (m) => (m.castShadow = i <= view.floor || lift < 0.08),
      );
      mat.color.set(i === active ? "#ffe2ae" : "#ffffff");
      mat.emissive.set(i === active ? "#673b16" : "#000000");
      mat.clippingPlanes![0].constant = selected ? y + 3.05 - cut * 3.42 : 100;
    });
    homes.forEach(({ group, cx, cz }, i) => {
      group.visible = lift > 0.02 && (i === view.unit || focus < 1);
      group.position.set(cx, y + 0.025, cz);
      group.scale.y = 1;
      if (i !== view.unit) group.position.y -= 34 * focus;
    });
    const az = mix(0.83, 0.33 * (1 - top) + angle, focus),
      pitch =
        mix(0.16, mix(0.92, 1.53, top), lift) * (1 - entry) + 0.23 * entry;
    const aspect = camera.aspect;
    const fitHeight =
      (view.unit ? 36 : 34) +
      Math.max(
        0,
        Math.abs(Math.sin(az)) * home.w + Math.abs(Math.cos(az)) * home.d - 12,
      ) *
        1.35;
    const dist = mix(
      mix(Math.max(83, 68 / aspect), Math.max(50, 57 / aspect), lift),
      Math.max(fitHeight, (view.unit ? 36 : 31) / aspect) / zoom,
      focus,
    );
    camera.position
      .set(
        Math.sin(az) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(az) * Math.cos(pitch),
      )
      .multiplyScalar(mix(dist, 2.85, entry))
      .add(target);
    camera.lookAt(target);
    renderer.render(scene, camera);
    canvas.parentElement?.style.setProperty("--rise", String(lift));
    // Project anchors into CSS pixels and separate neighbouring touch targets.
    const placed: Point[] = [];
    labels.forEach((el, i) => {
      // Freeze screen anchors while the camera enters a room. A focused
      // marker should never follow a point behind the near plane.
      if (entry > 0.005) {
        el.style.opacity = String(Math.max(0, 1 - entry * 3));
        el.style.pointerEvents = "none";
        return;
      }
      el.style.pointerEvents = "";
      const [x, z] = home.points[i];
      const v = new T.Vector3(
        x + home.cx,
        y + 0.84,
        home.cz + z * home.group.scale.z,
      ).project(camera);
      let px = ((v.x + 1) * width) / 2,
        py = ((1 - v.y) * height) / 2;
      const gap = width < 850 ? 31 : 35;
      for (let pass = 0; pass < 6; pass++) {
        px = T.MathUtils.clamp(px, 17, width - 17);
        py = T.MathUtils.clamp(py, 17, height - 68);
        for (const [x0, y0] of placed) {
          const dx = px - x0,
            dy = py - y0,
            distance = Math.hypot(dx, dy);
          if (distance < gap) {
            const theta = Math.atan2(dy, dx);
            px = x0 + gap * Math.cos(theta);
            py = y0 + gap * Math.sin(theta);
          }
        }
      }
      placed.push([px, py]);
      el.style.left = px + "px";
      el.style.top = py + "px";
      el.style.opacity = String(focus * (1 - entry));
    });
    if (dirty) wake();
  }
  function wake() {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(draw);
  }
  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    width = w;
    height = h;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 600 ? 1.35 : 1.7));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    wake();
  });
  resize.observe(canvas);
  const observer = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    wake();
  });
  observer.observe(canvas);
  document.addEventListener("visibilitychange", wake);
  canvas.addEventListener("webglcontextlost", fail);
  function pick(x: number, y: number) {
    const b = canvas.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        ((x - b.left) * 2) / b.width - 1,
        1 - ((y - b.top) * 2) / b.height,
      ),
      camera,
    );
    const level = ray.intersectObjects(layers.map((l) => l.group))[0]?.object
      .parent?.userData.level;
    return level > 0 && level <= count ? Number(level) : 0;
  }
  return {
    wake,
    pick,
    dispose() {
      cancelAnimationFrame(raf);
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", wake);
      canvas.removeEventListener("webglcontextlost", fail);
      meshes.forEach((m) => m.dispose());
      mats.forEach((m) => m.dispose());
      cube.dispose();
      round.dispose();
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
