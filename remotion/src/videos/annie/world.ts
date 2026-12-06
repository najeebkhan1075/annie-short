// The whole place as one three.js scene: Niagara — upper river and plateau,
// the Horseshoe Falls curtain, lower gorge, banks with crowds, Annie's oak
// barrel, rowboats, the roly-poly toy barrel, warning sign, mist, rainbow,
// clouds and the cast. update(id, f, camera) poses everything for shot `id`
// at frame f (pure function of id + f). Sky/light/post contracts unchanged
// from the bridge/molasses template (final look values).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, Kit, Ray, kitClone, prop, house } from "./build";
import { beam, ctex, stoneHD, cobbleHD, grassHD, cloudHD, planksHD } from "./paint";
import { Pen, fxSignAnnie } from "./toon";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, splashFx, quakeDustFx, snapFx, SIGN_AT, SU_SWING } from "./cast";
import { FPS, D0, UP, SHOTS, PARK, BANK, BARREL_BANK, camAt, bridgeState, V3, smooth, barrelPose, toyRock, FOREGROUND, ShotDef, LUCKILY, PUMP0, LID0 } from "./story";

// ---------------- assets ----------------
const KENNEY = ["tree_oak", "tree_default", "tree_detailed", "tree_fat", "tree-high-round", "tree", "plant_bushLarge", "plant_bushDetailed",
  "plant_bush", "hedge", "flower_redA", "flower_yellowA", "flower_purpleA", "grass_large", "grass", "lily_large", "lantern", "cart", "stall-red",
  "stall-green", "stall-bench", "banner-red", "banner-green", "windmill", "canoe"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};

const beamBetween = (a: THREE.Vector3, b: THREE.Vector3, th: number) => {
  const g = new THREE.BoxGeometry(th, a.distanceTo(b), th);
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5),
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1));
  return g.applyMatrix4(m);
};
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
/** per-shot sun override: front-light the falls/banks from the camera side */
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {
  1: { az: 150 }, 2: { az: 160 }, 3: { az: 165 }, 4: { az: 160 }, 5: { az: 150 },
  6: { az: 155 }, 7: { az: -30, el: 18 }, 8: { az: 165 }, 9: { az: -60, el: 10 }, 10: { az: -60, el: 10 },
};

/** falling-water streak texture for the falls curtain (scrolls downward) */
const fallsTex = () => {
  const t = ctex("fallsCurtain", 512, 512, (g, r) => {
    g.fillStyle = "#a9d9f2"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 150; i++) {
      const x = r() * 512, w = 3 + r() * 14, y = r() * 512, h = 90 + r() * 330;
      g.fillStyle = r() < 0.55 ? "rgba(240,250,255,0.75)" : "rgba(70,150,205,0.55)";
      g.fillRect(x, y, w, h); g.fillRect(x, y - 512, w, h);
    }
    for (let i = 0; i < 500; i++) { g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(r() * 512, r() * 512, 3, 9); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 2);
  return t;
};
/** oak staves for the barrel */
const staveTex = () => {
  const t = ctex("barrelStaves", 512, 512, (g, r) => {
    const cols = ["#b07c46", "#a8744a", "#ba8750", "#9c6c40"];
    for (let i = 0; i < 14; i++) {
      g.fillStyle = cols[i % 4]; g.fillRect((i * 512) / 14, 0, 512 / 14 + 1, 512);
      g.fillStyle = "rgba(60,36,16,0.85)"; g.fillRect((i * 512) / 14, 0, 4, 512);
      for (let k = 0; k < 7; k++) { g.fillStyle = "rgba(90,55,25,0.35)"; g.fillRect((i * 512) / 14 + 6 + r() * 22, r() * 512, 3, 40 + r() * 90); }
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
};

const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 8; f < s.b + 8; f += 2) {
    const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = fw.length();
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};
void sightLines;

type Mats = Record<string, THREE.Material>;

/** Annie's barrel: oak staves bulging at the middle, iron hoops, separate lid */
const makeBarrel = (r = 0.56, h = 1.42, toyPaint = false) => {
  const g = new THREE.Group();
  const bodyM = toyPaint
    ? new THREE.MeshPhongMaterial({ color: "#d8554a", specular: "#e8a090", shininess: 50, emissive: "#401512" })
    : new THREE.MeshPhongMaterial({ map: staveTex(), specular: "#c8a878", shininess: 35 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r * 0.88, h, 22, 1), bodyM);
  body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const belly = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h * 0.42, 22, 1, true), bodyM);
  belly.position.y = h / 2; belly.castShadow = true; g.add(belly);
  const iron = twoTone(new THREE.MeshPhongMaterial({ color: "#3d414c", specular: "#8a8a8a", shininess: 60 }), 0.15);
  for (const y of [0.16, h / 2, h - 0.16]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(r * (y === h / 2 ? 1.01 : 0.92), 0.035, 8, 26), iron);
    hoop.rotation.x = Math.PI / 2; hoop.position.y = y; hoop.castShadow = true; g.add(hoop);
  }
  if (toyPaint) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.005, r * 1.005, h * 0.2, 22, 1, true),
      new THREE.MeshPhongMaterial({ color: "#f7ecd2", specular: "#ffffff", shininess: 40, emissive: "#3a3220" }));
    band.position.y = h * 0.68; g.add(band);
    const base = new THREE.Mesh(new THREE.SphereGeometry(r * 0.95, 22, 12), iron); // the heavy base
    base.scale.y = 0.42; base.position.y = 0.02; base.castShadow = true; g.add(base);
  }
  const lid = new THREE.Group();
  const lidDisc = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.08, 22),
    new THREE.MeshPhongMaterial({ map: staveTex(), specular: "#c8a878", shininess: 30 }));
  lidDisc.castShadow = true; lid.add(lidDisc);
  const lidHoop = new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, 0.03, 8, 26), iron);
  lidHoop.rotation.x = Math.PI / 2; lid.add(lidHoop);
  lid.position.y = h + 0.04;
  g.add(lid);
  g.traverse((o) => { o.frustumCulled = false; });
  return { group: g, lid, h };
};

/** simple wooden rowboat */
const makeBoat = () => {
  const g = new THREE.Group();
  const wood = lam("boatWood", () => ({ map: planksHD() }));
  const hull = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.75, 1.9), wood);
  hull.position.y = 0.35; hull.castShadow = true; hull.receiveShadow = true; g.add(hull);
  for (const s of [-1, 1]) {
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.7, 4), wood);
    bow.rotation.set(0, Math.PI / 4, s * Math.PI / 2); bow.scale.set(1, 1, 0.42);
    bow.position.set(s * 3.1, 0.35, 0); bow.castShadow = true; g.add(bow);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 1.7), wood);
    bench.position.set(s * 1.6, 0.78, 0); g.add(bench);
  }
  const rim = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.1, 2.05), lam("boatRim", () => ({ color: "#7a4f33" })));
  rim.position.y = 0.76; g.add(rim);
  g.traverse((o) => { o.frustumCulled = false; });
  return g;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private swing: Actor;
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private barrel = makeBarrel();
  private toyBarrel = makeBarrel(0.62, 1.55, true);
  private boat = makeBoat();
  private rescueBoat = makeBoat();
  private cart: THREE.Object3D | null = null;
  private fallsMat: THREE.MeshPhongMaterial;
  private upperWater: THREE.Texture; private lowerWater: THREE.Texture;
  private foam: THREE.Mesh;
  private rainbow = new THREE.Group();
  private pump = new THREE.Group();
  private pumpHandle: THREE.Mesh;
  private pillow = new THREE.Group();
  private designProps = new THREE.Group();
  private clouds: THREE.Mesh[] = [];
  private sign = new THREE.Group();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root, M: Mats = {};
    // ---- sky + light (template, unchanged) ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- Niagara geography (static batch) ----
    const b = new Batch();
    M.grass = lam("grassHD", () => ({ map: grassHD(), color: "#c9dcba" }));
    M.cobble = lam("cobbleHD", () => ({ map: cobbleHD() }));
    M.rock = lam("gorgeRock", () => ({ map: stoneHD("gorgeRock", ["#9a8a76", "#8a7a66", "#a89880", "#7d6e5c"], "#66584a") }));
    M.iron = twoTone(new THREE.MeshPhongMaterial({ color: "#3d414c", specular: "#8a8a8a", shininess: 60 }), 0.15);
    M.wood = lam("wood", () => ({ map: beam() }));
    // upper plateau banks (y=UP), either side of the upper river
    for (const s of [-1, 1]) {
      b.add(quadUpY(-320, 2, s < 0 ? -320 : 46, s < 0 ? -46 : 320, 80, 68, UP), M.grass);
      // lower gorge banks (y=0)
      b.add(quadUpY(-4, 340, s < 0 ? -320 : 34, s < 0 ? -34 : 320, 86, 71, D0), M.grass);
      // gorge wall down to the lower river
      b.add(boxGeo(V(-4, -3, s < 0 ? -36 : 33), V(340, 0.4, s < 0 ? -33 : 36), 6), M.rock);
      // cliff shoulders beside the falls
      b.add(boxGeo(V(-6, -2, s < 0 ? -170 : 42), V(7, UP, s < 0 ? -42 : 170), 7), M.rock);
    }
    // far upper meadow behind the river source
    b.add(quadUpY(-520, -218, -320, 320, 75, 160, UP), M.grass);
    // rock face behind the falls curtain
    b.add(boxGeo(V(-5, -2, -44), V(0.4, UP, 44), 7), M.rock);
    // cobbled viewpoint paths: upper bank + lower bank + park lawn edge
    b.add(quadUpY(-58, 0, -58, -46, 14.5, 3, UP + 0.02), M.cobble);
    b.add(quadUpY(18, 74, -46, -33.5, 14, 3.1, D0 + 0.02), M.cobble);
    const lawn = new THREE.CircleGeometry(13, 36); lawn.rotateX(-Math.PI / 2);
    b.add(lawn, M.grass, new THREE.Matrix4().makeTranslation(PARK[0], D0 + 0.03, PARK[2]));
    // railings: upper bank edge + lower viewpoint
    for (let x = -56; x <= -2; x += 4.5) b.add(beamBetween(V(x, UP, -46.4), V(x, UP + 1.05, -46.4), 0.09), M.iron);
    b.add(beamBetween(V(-56, UP + 1.05, -46.4), V(-2, UP + 1.05, -46.4), 0.09), M.iron);
    b.add(beamBetween(V(-56, UP + 0.55, -46.4), V(-2, UP + 0.55, -46.4), 0.07), M.iron);
    for (let x = 20; x <= 72; x += 4.5) b.add(beamBetween(V(x, D0, -33.8), V(x, D0 + 1.05, -33.8), 0.09), M.iron);
    b.add(beamBetween(V(20, D0 + 1.05, -33.8), V(72, D0 + 1.05, -33.8), 0.09), M.iron);
    // town on the upper south bank + a few houses on the lower far bank
    for (let i = 0; i < 7; i++) house(b, -92 + i * 13, -104 - (i % 2) * 9, 0, 9, 8, 7 + (i % 3) * 1.4, i, UP);
    for (let i = 0; i < 5; i++) house(b, 30 + i * 16, 112 + (i % 2) * 12, Math.PI, 9, 8, 7 + (i % 3) * 1.4, i + 3, D0);
    // trees: upper banks, lower banks, park ring
    const trees = ["tree_oak", "tree_default", "tree_detailed", "tree_fat", "tree-high-round", "tree"];
    let ti = 0;
    const tree = (x: number, y: number, z: number, h = 8) => prop(b, kit, trees[ti++ % trees.length], x, y, z, h, x * 1.7 + z);
    for (let x = -120; x <= -8; x += 13) { tree(x, UP, -66 - (ti % 3) * 7, 8.5); tree(x - 6, UP, 62 + (ti % 3) * 8, 9); }
    for (let x = 14; x <= 130; x += 15) { tree(x, D0, -58 - (ti % 3) * 9, 8.5); tree(x + 7, D0, 56 + (ti % 3) * 9, 9); }
    for (const [dx, dz] of [[-15, -8], [15, -9], [-14, 11], [16, 10], [0, 17], [-17, 1], [18, 0]] as const)
      tree(PARK[0] + dx, D0, PARK[2] + dz, 8.5);
    for (const [x, z] of [[-34, -60], [-12, -61], [26, -50], [58, -50], [84, 68], [97, 87]] as const)
      prop(b, kit, "lantern", x, z < -55 && x < 0 ? UP : D0, z, 2.9);
    prop(b, kit, "stall-red", -40, UP, -62, 3.2);
    prop(b, kit, "stall-green", 62, D0, -50, 3.2);
    prop(b, kit, "stall-bench", PARK[0] - 6, D0, PARK[2] + 5, 1.0);
    b.build(R);

    // ---- water: upper river, lower river, falls curtain, foam, rainbow ----
    const riverTex = (key: string) => {
      const t = ctex(key, 512, 512, (g, r) => {
        g.fillStyle = "#4aa3d8"; g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 90; i++) {
          g.fillStyle = r() < 0.5 ? "rgba(190,230,250,0.55)" : "rgba(40,110,175,0.5)";
          const y = r() * 512; g.fillRect(r() * 512, y, 40 + r() * 130, 4 + r() * 7);
        }
        for (let i = 0; i < 260; i++) { g.fillStyle = "rgba(255,255,255,0.75)"; g.fillRect(r() * 512, r() * 512, 14 + r() * 26, 3); }
      });
      t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
    };
    this.upperWater = riverTex("riverUpper"); this.upperWater.repeat.set(20, 8);
    this.lowerWater = riverTex("riverLower"); this.lowerWater.repeat.set(24, 7);
    const waterMat = (tex: THREE.Texture) => new THREE.MeshPhongMaterial({ map: tex, color: "#cfeeff", specular: "#e8f6ff", shininess: 120, emissive: "#1d4a66" });
    const upper = new THREE.Mesh(new THREE.PlaneGeometry(224, 92), waterMat(this.upperWater));
    upper.rotation.x = -Math.PI / 2; upper.position.set(-110, UP - 0.18, 0); upper.receiveShadow = true; R.add(upper);
    const lower = new THREE.Mesh(new THREE.PlaneGeometry(344, 68), waterMat(this.lowerWater));
    lower.rotation.x = -Math.PI / 2; lower.position.set(168, D0 - 0.18, 0); lower.receiveShadow = true; R.add(lower);
    this.fallsMat = new THREE.MeshPhongMaterial({ map: fallsTex(), color: "#eef9ff", emissive: "#33566e", specular: "#ffffff", shininess: 90, transparent: true, opacity: 0.97 });
    const falls = new THREE.Mesh(new THREE.PlaneGeometry(84, UP + 0.6, 24, 1), this.fallsMat);
    // gentle horseshoe bow: centre of the curtain pushes downstream
    const fp = falls.geometry.attributes.position;
    for (let i = 0; i < fp.count; i++) { const x = fp.getX(i); fp.setZ(i, 2.5 * Math.cos((x / 84) * Math.PI)); }
    falls.geometry.computeVertexNormals();
    falls.rotation.y = Math.PI / 2; falls.position.set(2.2, UP / 2 - 0.2, 0);
    falls.frustumCulled = false; R.add(falls);
    const foamG = new THREE.CircleGeometry(1, 36); foamG.rotateX(-Math.PI / 2);
    this.foam = new THREE.Mesh(foamG, new THREE.MeshPhongMaterial({ color: "#f4fbff", specular: "#ffffff", shininess: 60, transparent: true, opacity: 0.38 }));
    this.foam.position.set(10, D0 + 0.05, 0); this.foam.scale.set(10, 1, 30); this.foam.frustumCulled = false; R.add(this.foam);
    for (const [r, col] of [[23, "#e86a5a"], [21.8, "#e8b13a"], [20.6, "#5aa85a"], [19.4, "#4a7fc9"]] as const) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(r, 0.42, 8, 40, Math.PI),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.17, depthWrite: false, fog: false }));
      arc.rotation.y = Math.PI / 2; arc.position.set(24, 0, 0); arc.layers.set(NOINK); arc.frustumCulled = false;
      this.rainbow.add(arc);
    }
    R.add(this.rainbow);

    // ---- dynamic props ----
    R.add(this.barrel.group);
    this.toyBarrel.group.position.set(PARK[0], D0, PARK[2]);
    this.toyBarrel.lid.visible = false;
    R.add(this.toyBarrel.group);
    R.add(this.boat, this.rescueBoat);
    const cart = kitClone(kit, "cart", 1.05);
    if (cart) { cart.traverse((o) => { o.frustumCulled = false; }); R.add(cart); this.cart = cart; }
    // design props beside the barrel (shots 2-3): anvil, rolled mattress, straps
    {
      const iron = M.iron;
      const anvil = new THREE.Group();
      const aBody = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.34, 0.36), iron); aBody.position.y = 0.42; aBody.castShadow = true; anvil.add(aBody);
      const aBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.42), iron); aBase.position.y = 0.14; anvil.add(aBase);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.55, 12), iron);
      horn.rotation.z = -Math.PI / 2; horn.position.set(0.68, 0.44, 0); anvil.add(horn);
      anvil.position.set(BARREL_BANK[0] + 1.55, UP, BARREL_BANK[2] + 1.35); anvil.rotation.y = -0.5;
      this.designProps.add(anvil);
      const matt = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 1.35, 16),
        new THREE.MeshPhongMaterial({ color: "#e8e2d2", specular: "#ffffff", shininess: 20 }));
      matt.position.set(BARREL_BANK[0] - 1.45, UP + 0.68, BARREL_BANK[2] - 0.9); matt.rotation.z = 0.16; matt.castShadow = true;
      this.designProps.add(matt);
      for (const dy of [0.35, 0.8, 1.2]) {
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 20),
          new THREE.MeshPhongMaterial({ color: "#7a4a2a", shininess: 30 }));
        strap.rotation.x = Math.PI / 2; strap.position.set(BARREL_BANK[0] - 1.45 - dy * 0.16, UP + dy, BARREL_BANK[2] - 0.9);
        this.designProps.add(strap);
      }
      this.designProps.traverse((o) => { o.frustumCulled = false; });
      R.add(this.designProps);
    }
    // bicycle pump (shot 4): barrel tube + T handle that pumps
    {
      const iron = M.iron;
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.85, 12), iron);
      tube.position.y = 0.45; tube.castShadow = true; this.pump.add(tube);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.2), iron);
      foot.position.y = 0.03; this.pump.add(foot);
      this.pumpHandle = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 0.09),
        lam("pumpGrip", () => ({ color: "#8a5a3a" })));
      this.pumpHandle.position.y = 1.05; this.pump.add(this.pumpHandle);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 8), iron);
      rod.position.y = 0.88; this.pump.add(rod);
      this.pump.traverse((o) => { o.frustumCulled = false; });
      R.add(this.pump);
    }
    // lucky heart-shaped pillow (shot 4, before the lid closes)
    {
      const red = new THREE.MeshPhongMaterial({ color: "#c2354a", specular: "#e88a9a", shininess: 45 });
      for (const s of [-1, 1]) {
        const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), red);
        lobe.position.set(s * 0.14, 0.12, 0); lobe.scale.z = 0.55; this.pillow.add(lobe);
      }
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 14), red);
      tip.rotation.x = Math.PI; tip.position.y = -0.14; tip.scale.z = 0.55; this.pillow.add(tip);
      this.pillow.traverse((o) => { o.frustumCulled = false; });
      R.add(this.pillow);
    }
    // warning sign (shot 8): unlit painted face so the pictogram reads
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.04),
      new THREE.MeshBasicMaterial({ map: ctex("signAnnie", 700, 520, (g) => fxSignAnnie(new Pen(g))), alphaTest: 0.5, color: 0xe6e6e6 }));
    board.layers.set(NOINK);
    board.position.set(SIGN_AT[0], D0 + 1.62, SIGN_AT[2] - 0.04); board.rotation.y = Math.PI;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.46, 1.1, 0.06), M.wood);
    back.position.set(SIGN_AT[0], D0 + 1.62, SIGN_AT[2]);
    this.sign.add(board, back);
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.15, 0.12), M.wood);
      p.position.set(SIGN_AT[0] + s * 0.52, D0 + 1.07, SIGN_AT[2] + 0.07); this.sign.add(p);
    }
    this.sign.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
    R.add(this.sign);
    this.swing = new Actor(R, swingGeo);
    for (const fg of FOREGROUND) {
      const o = kitClone(kit, fg.kit, fg.s ?? 1);
      if (!o) continue;
      o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b }); R.add(o);
    }
    void BANK;
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const ss = s as ShotDef & { sunAz?: number; sunEl?: number };
    const az = THREE.MathUtils.degToRad(ss.sunAz ?? SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(ss.sunEl ?? SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;
    // ---- water motion (pure function of t: no frozen spans) ----
    if (this.fallsMat.map) this.fallsMat.map.offset.y = -(t * 0.55 % 1);
    this.upperWater.offset.x = -(t * 0.045 % 1);
    this.lowerWater.offset.x = -(t * 0.06 % 1);
    const pulse = 1 + 0.05 * Math.sin(t * 2.3);
    this.foam.scale.set(10 * pulse, 1, 30 * (1 + 0.03 * Math.sin(t * 1.7)));
    this.rainbow.visible = s.light === "day";
    // ---- barrel + props ----
    const bp = barrelPose(id, tau);
    this.barrel.group.visible = id !== 7;
    this.barrel.group.scale.setScalar(id === 1 || id === 5 ? 1.7 : id === 6 ? 1.3 : 1); // cartoon licence: barrel reads against the 34 m falls
    this.barrel.group.position.set(...bp.pos);
    this.barrel.group.rotation.set(bp.rotX, 0, bp.rotZ);
    const lidK = bp.lid;
    this.barrel.lid.position.set(0.95 * lidK, this.barrel.h + 0.04 - 0.85 * lidK, 0.25 * lidK);
    this.barrel.lid.rotation.z = 1.25 * lidK;
    this.toyBarrel.group.visible = id === 7;
    if (id === 7) this.toyBarrel.group.rotation.z = toyRock(tau);
    this.designProps.visible = id === 2 || id === 3;
    this.sign.visible = id === 8;
    // launch boat under the barrel in shot 4, then it rows back to the bank
    this.boat.visible = id === 4;
    if (id === 4) {
      const back = smooth((tau - (LID0 + 2.2)) / 2.0);
      this.boat.position.set(bp.pos[0] - back * 14, UP - 0.35 + 0.1 * Math.sin(tau * 2.0), bp.pos[2] - back * 16);
      this.boat.rotation.set(0.03 * Math.sin(tau * 1.8), back * 0.7, 0.04 * Math.sin(tau * 2.2));
    }
    this.rescueBoat.visible = id === 6;
    if (id === 6) {
      const rx = bp.pos[0] + 10 - smooth((tau - LUCKILY) / 4.5) * 6.5;
      this.rescueBoat.position.set(rx, -0.05 + 0.12 * Math.sin(tau * 2.1), 6.0);
      this.rescueBoat.rotation.set(0.03 * Math.sin(tau * 2.0), 0.25, 0.05 * Math.sin(tau * 2.4));
    }
    if (this.cart) {
      this.cart.visible = id === 9;
      if (id === 9) { this.cart.position.set(bp.pos[0] - 0.4, D0, bp.pos[2]); this.cart.rotation.y = Math.PI / 2; }
    }
    this.pump.visible = id === 4 && tau > LID0 - 0.4 && tau < PUMP0 + 1.6;
    if (this.pump.visible) {
      this.pump.position.set(bp.pos[0] - 0.25, bp.pos[1] - 0.1, bp.pos[2] - 1.35);
      const pumping = tau > PUMP0 - 0.9 ? Math.abs(Math.sin((tau - PUMP0) * 7)) : 0;
      this.pumpHandle.position.y = 1.05 - pumping * 0.34;
    }
    this.pillow.visible = id === 4 && tau < LID0 + 0.3;
    if (this.pillow.visible) {
      this.pillow.position.set(bp.pos[0] + 0.55, bp.pos[1] + 1.25, bp.pos[2] + 0.5);
      this.pillow.rotation.z = 0.25 * Math.sin(tau * 1.6);
    }
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, bridgeState(id, t), { pos: cam.position, right });
    if (id === 1 || id === 5) { splashFx(tau, st); snapFx(tau, [16, D0, 0], st); }
    quakeDustFx(tau, st); // falls mist, every shot
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (p.geo !== "swing" && !this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = p.geo === "swing" ? this.swing : this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = p.geo === "swing" ? true : L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    if (!used.includes(this.swing)) this.swing.mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}

const swingGeo = (() => { const g = new THREE.PlaneGeometry(700 * SU_SWING, 2300 * SU_SWING); g.translate(0, -(1150 - 20) * SU_SWING, 0); return g; })();
/** horizontal quad facing up at height y covering x0..x1, z0..z1 (z0 < z1) */
function quadUpY(x0: number, x1: number, z0: number, z1: number, u: number, v: number, y: number) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
