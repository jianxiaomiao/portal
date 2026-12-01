// src/codeville/scene/shadows.ts
import {
  Color,
  DoubleSide,
  Matrix4,
  MeshDepthMaterial,
  NearestFilter,
  OrthographicCamera,
  RGBADepthPacking,
  ShaderMaterial,
  Vector3,
  WebGLRenderTarget
} from "three";
var vertex = "varying vec4 cvLightPosition; uniform mat4 cvLightMatrix;";
var fragment = `
 uniform sampler2D cvShadowMap;
 uniform sampler2D cvStreetMap;
 uniform float cvShadowOn;
 varying vec4 cvLightPosition;
 float cvShade(){
  if(cvShadowOn<0.5)return 0.0;
  vec3 q=cvLightPosition.xyz/cvLightPosition.w*0.5+0.5;
  if(any(lessThan(q,vec3(0.0)))||any(greaterThan(q,vec3(1.0))))return 0.0;
  float amount=0.0;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
    vec4 packedDepth=texture2D(cvShadowMap,q.xy+vec2(float(x),float(y))*(1.72/2048.0));
    float depth=min(unpackRGBAToDepth(packedDepth),unpackRGBAToDepth(texture2D(cvStreetMap,q.xy+vec2(float(x),float(y))*(1.72/2048.0))));
    amount+=step(depth+0.00075,q.z);
  }
  return amount/9.0;
 }`;
var TownShadows = class {
  calls = 0;
  triangles = 0;
  enabled = true;
  dirty = true;
  target = new WebGLRenderTarget(2048, 2048, {
    minFilter: NearestFilter,
    magFilter: NearestFilter
  });
  streets = this.target.clone();
  streetBakes = 0;
  depth = new MeshDepthMaterial({
    depthPacking: RGBADepthPacking,
    side: DoubleSide
  });
  camera = new OrthographicCamera(-32, 32, 24, -24, 0.1, 85);
  matrix = new Matrix4();
  uniforms = {
    cvLightMatrix: { value: this.matrix },
    cvStreetMap: { value: this.streets.texture },
    cvShadowMap: { value: this.target.texture },
    cvShadowOn: { value: 1 }
  };
  excluded = [];
  ground = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: this.uniforms,
    vertexShader: vertex + "void main(){cvLightPosition=cvLightMatrix*modelMatrix*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "#include <packing>\n" + fragment + "void main(){gl_FragColor=vec4(0.19,0.23,0.18,cvShade()*0.24);\n#include <colorspace_fragment>\n}"
  });
  constructor() {
    this.camera.position.set(-18, 30, 20);
    this.camera.lookAt(new Vector3());
    this.camera.updateMatrixWorld();
    this.matrix.multiplyMatrices(
      this.camera.projectionMatrix,
      this.camera.matrixWorldInverse
    );
  }
  attach(meshes) {
    const materials = /* @__PURE__ */ new Set();
    for (const mesh of meshes) {
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      let moving = false;
      for (let p = mesh; p; p = p.parent) {
        const id = p.userData.codeville_id;
        if (typeof id === "string" && /^(VAN\.|ENV\.Control\.Orbit|NX\.Array\.Dish|ST\.Move\.|FO\.(Roller|Joint|Move)\.)/.test(id)) {
          moving = true;
          break;
        }
      }
      if (!moving) mesh.layers.set(2);
      if (list.every((m) => m.transparent)) this.excluded.push(mesh);
      for (const m of list)
        if (m.isMeshStandardMaterial)
          materials.add(m);
    }
    for (const m of materials) {
      m.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, this.uniforms);
        shader.vertexShader = vertex + "\n" + shader.vertexShader.replace(
          "#include <project_vertex>",
          "#include <project_vertex>\ncvLightPosition=cvLightMatrix*modelMatrix*vec4(transformed,1.0);"
        );
        shader.fragmentShader = shader.fragmentShader.replace("#include <packing>", "#include <packing>\n" + fragment).replace(
          "#include <lights_fragment_end>",
          "#include <lights_fragment_end>\nfloat cvOccluded=cvShade();reflectedLight.directDiffuse*=1.0-cvOccluded*0.72;reflectedLight.directSpecular*=1.0-cvOccluded*0.72;reflectedLight.indirectDiffuse*=1.0-cvOccluded*0.20;"
        );
        if (m.name === "MAT.clear")
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            "float cvRim=pow(1.0-abs(dot(normalize(normal),normalize(vViewPosition))),3.0);diffuseColor.a=min(0.65,diffuseColor.a+cvRim*0.46);outgoingLight=mix(outgoingLight,vec3(0.68,0.89,0.91),cvRim*0.8);\n#include <opaque_fragment>"
          );
      };
      m.customProgramCacheKey = () => m.name === "MAT.clear" ? "codeville-glass-1" : "codeville-shadow-1";
      m.needsUpdate = true;
    }
  }
  render(renderer, scene, floor) {
    this.uniforms.cvShadowOn.value = this.enabled ? 1 : 0;
    this.calls = 0;
    this.triangles = 0;
    floor.visible = this.enabled;
    if (!this.enabled || !this.dirty) return;
    const background = scene.background, override = scene.overrideMaterial, previous = renderer.getRenderTarget();
    const visible = this.excluded.filter((m) => m.visible);
    try {
      for (const m of visible) m.visible = false;
      floor.visible = false;
      scene.background = new Color(16777215);
      scene.overrideMaterial = this.depth;
      if (this.streetBakes === 0) {
        this.camera.layers.set(2);
        renderer.setRenderTarget(this.streets);
        renderer.render(scene, this.camera);
        this.streetBakes++;
      }
      this.camera.layers.set(0);
      renderer.setRenderTarget(this.target);
      renderer.render(scene, this.camera);
      this.calls = renderer.info.render.calls;
      this.triangles = renderer.info.render.triangles;
      this.dirty = false;
    } finally {
      this.camera.layers.set(0);
      renderer.setRenderTarget(previous);
      scene.background = background;
      scene.overrideMaterial = override;
      floor.visible = true;
      for (const m of visible) m.visible = true;
    }
  }
  dispose() {
    this.depth.dispose();
    this.ground.dispose();
    this.streets.dispose();
    this.target.dispose();
  }
};

// src/codeville/scene/neighborhood.ts
import {
  Color as Color2,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4 as Matrix42,
  MeshStandardMaterial,
  Object3D,
  Path,
  SphereGeometry,
  Vector2
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
function lane(x, z, half, radius, eastWest) {
  const path = new Path();
  path.moveTo(radius, -half);
  path.lineTo(radius, half);
  path.absarc(0, half, radius, 0, Math.PI, false);
  path.lineTo(-radius, -half);
  path.absarc(0, -half, radius, Math.PI, 2 * Math.PI, false);
  return { x, z, eastWest, path };
}
var lanes = [lane(-9.5, -15, 6.6, 0.65, true), lane(19.62, 1, 5.2, 0.68, false)];
var residents = [
  [24.55, -2.78, 0.15, Math.PI, "stock", "#a46c48"],
  [24.1, 3.31, 0.15, Math.PI, "wave", "#637e70"],
  [-18.64, 4.7, 0.13, 0, "walk", "#c08e57"],
  [-25.12, 3.45, 0.16, Math.PI / 2, "sit", "#678b99"],
  [-8.4, -17.07, 0.145, Math.PI / 2, "walk", "#897991"],
  [22.28, -8.7, 0.14, 0.2, "talk", "#b57b65"],
  [22.5, -7.82, 0.14, Math.PI + 0.2, "talk", "#728875"]
];
var Neighborhood = class {
  group = new Group();
  boxes = new InstancedMesh(
    new RoundedBoxGeometry(1, 1, 1, 1, 0.13),
    new MeshStandardMaterial({ roughness: 0.82 }),
    80
  );
  rounds = new InstancedMesh(new SphereGeometry(0.5, 8, 4), this.boxes.material, 112);
  body = new Object3D();
  part = new Object3D();
  matrix = new Matrix42();
  color = new Color2();
  point = new Vector2();
  direction = new Vector2();
  boxIndex = 0;
  roundIndex = 0;
  painted = false;
  elapsed = 0;
  pending = 0;
  constructor() {
    this.group.name = "Neighborhood";
    for (const mesh of [this.boxes, this.rounds]) {
      mesh.layers.set(1);
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      this.group.add(mesh);
    }
    this.pose();
  }
  update(dt, active) {
    if (!this.group.visible || !active) return;
    this.pending += Math.min(dt, 0.1);
    if (this.pending < 1 / 15) return;
    this.elapsed += this.pending;
    this.pending = 0;
    this.pose();
  }
  anchor(x, y, z, yaw) {
    this.body.position.set(x, y, z);
    this.body.rotation.y = yaw;
    this.body.updateMatrix();
  }
  shape(round, x, y, z, w, h, d, paint, tilt = 0, lean = 0) {
    const mesh = round ? this.rounds : this.boxes;
    const index = round ? this.roundIndex++ : this.boxIndex++;
    this.part.position.set(x, y, z);
    this.part.scale.set(w, h, d);
    this.part.rotation.set(tilt, 0, lean);
    this.part.updateMatrix();
    mesh.setMatrixAt(index, this.matrix.multiplyMatrices(this.body.matrix, this.part.matrix));
    if (!this.painted) mesh.setColorAt(index, this.color.set(paint));
  }
  vehicle(i) {
    const truck = i === 1, road = lanes[i];
    const phase = (this.elapsed + (truck ? 11 : 6)) % (truck ? 34 : 42);
    const u = Math.min(1, phase / (truck ? 28 : 39));
    const distance = u - Math.sin(2 * Math.PI * u) / (2 * Math.PI);
    const p = road.path.getPointAt(distance, this.point);
    const t = road.path.getTangentAt(distance, this.direction);
    const yaw = Math.atan2(t.x, t.y);
    this.anchor(
      road.x + (road.eastWest ? p.y : p.x),
      0.083,
      road.z + (road.eastWest ? -p.x : p.y),
      yaw + (road.eastWest ? Math.PI / 2 : 0)
    );
    const paint = truck ? "#ac7554" : "#789c92";
    this.shape(false, 0, 0.3, 0, 0.88, 0.32, 1.78, paint);
    this.shape(false, 0, 0.54, truck ? 0.49 : -0.08, 0.76, 0.37, truck ? 0.63 : 0.96, "#465f64");
    this.shape(false, 0, 0.74, truck ? 0.49 : -0.08, 0.77, 0.09, truck ? 0.66 : 0.98, truck ? "#e7cfac" : "#dedac1");
    if (truck) {
      this.shape(false, 0, 0.59, -0.31, 0.87, 0.59, 0.88, "#cbb78d");
      this.shape(false, 0, 0.62, -0.31, 0.88, 0.075, 0.87, "#7f9178");
    } else this.shape(false, 0, 0.57, -0.05, 0.77, 0.33, 0.07, paint);
    for (const side of [-1, 1]) {
      for (const axle of [-0.55, 0.55]) this.shape(true, side * 0.423, 0.16, axle, 0.14, 0.32, 0.32, "#3d4947");
      this.shape(false, side * 0.28, 0.36, 0.89, 0.17, 0.08, 0.04, "#f1d3a2");
    }
  }
  resident(i) {
    const [x, z, y, heading, pose, coat] = residents[i];
    const t = this.elapsed + i * 2.7;
    const walking = pose === "walk", seated = pose === "sit";
    const phase = t * 0.28;
    const travel = walking ? Math.max(-1, Math.min(1, Math.sin(phase) * 1.13)) : 0;
    const pace = walking ? Math.min(1, 5 * (1 - Math.abs(travel))) : 0;
    const turn = walking ? Math.PI * 0.5 * (1 - Math.tanh(6 * Math.cos(phase))) : 0;
    const yaw = heading + turn + (pose === "talk" ? 0.08 * Math.sin(t * 0.9) : 0);
    const rise = seated ? Math.max(0, Math.min(1, 3 * Math.sin(t * 0.22))) : 0;
    const offset = travel + 0.29 * rise;
    this.anchor(x + Math.sin(heading) * offset, y, z + Math.cos(heading) * offset, yaw);
    const stride = Math.sin(t * 4) * pace;
    const bend = seated ? 1 - rise : 0;
    const hip = 0.57 - 0.1 * bend;
    const lift = walking ? 0.018 * Math.abs(stride) : 0.011 * Math.sin(t * 1.6);
    const skin = i % 2 ? "#b88968" : "#cfa481";
    this.shape(true, 0, hip + 0.2 + lift, 0, 0.4, 0.55, 0.29, coat);
    this.shape(true, 0, hip + 0.6 + lift, 0.012, 0.265, 0.32, 0.25, skin);
    this.shape(true, 0, hip + 0.7 + lift, -0.018, 0.28, 0.18, 0.26, i % 2 ? "#554c42" : "#705c4a");
    if (pose === "stock" || walking) this.shape(true, 0, hip + 0.72 + lift, 0.013, 0.34, 0.065, 0.32, "#baa175");
    for (const side of [-1, 1]) {
      const swing = side * stride;
      this.shape(
        true,
        side * 0.093,
        0.35 + 0.09 * bend,
        0.13 * bend + swing * 0.076,
        0.14,
        0.46 - 0.16 * bend,
        0.15,
        "#53615e",
        1.24 * bend + swing * 0.38
      );
      this.shape(true, side * 0.096, 0.15 + 0.08 * bend, 0.26 * bend + swing * 0.15, 0.12, 0.32, 0.13, "#53615e");
      this.shape(true, side * 0.096, 0.063, 0.05 + 0.25 * bend + swing * 0.15, 0.14, 0.105, 0.2, "#514a42");
      const greeting = pose === "wave" && side === 1 ? Math.pow(0.5 + 0.5 * Math.sin(t * 0.74), 2) : 0;
      const reach = pose === "stock" ? 0.5 + 0.5 * Math.sin(t * 1.7 + side) : 0;
      const gest = pose === "talk" ? 0.08 * (1 + Math.sin(t * 1.5 + side)) : 0;
      const handY = hip + 0.08 + lift + 0.45 * greeting + 0.17 * reach + gest;
      const handZ = 0.11 - swing * 0.1 + 0.15 * reach + (seated ? 0.08 : 0);
      const handX = side * (0.21 + 0.12 * greeting);
      const dx = handX - side * 0.15, dy = handY - (hip + 0.35 + lift);
      const len = Math.hypot(dx, dy, handZ);
      this.shape(
        true,
        (handX + side * 0.15) / 2,
        handY - dy / 2,
        handZ / 2,
        0.12,
        len,
        0.12,
        coat,
        Math.atan2(handZ, dy),
        -Math.asin(dx / len)
      );
      this.shape(true, handX, handY, handZ, 0.1, 0.11, 0.1, skin);
    }
    if (pose === "stock") this.shape(false, 0, hip + 0.19 + lift, 0.24, 0.27, 0.18, 0.22, "#a78a59");
  }
  pose() {
    this.boxIndex = 0;
    this.roundIndex = 0;
    lanes.forEach((_, i) => this.vehicle(i));
    residents.forEach((_, i) => this.resident(i));
    this.boxes.count = this.boxIndex;
    this.rounds.count = this.roundIndex;
    this.boxes.instanceMatrix.needsUpdate = true;
    this.rounds.instanceMatrix.needsUpdate = true;
    this.painted = true;
  }
  dispose() {
    this.group.removeFromParent();
    for (const mesh of [this.boxes, this.rounds]) {
      mesh.dispose();
      mesh.geometry.dispose();
    }
    this.boxes.material.dispose();
  }
};

// src/codeville/scene/atmosphere.ts
var Atmosphere = class {
  constructor(scene, sky, sun, renderer) {
    this.scene = scene;
    this.sky = sky;
    this.sun = sun;
    this.renderer = renderer;
  }
  night = { value: 0 };
  time = { value: 0 };
  theme = "day";
  apply(theme) {
    this.theme = theme;
    const night = theme === "night";
    this.night.value = night ? 1 : 0;
    const background = this.scene.background;
    background.set(night ? "#192b3c" : "#e9e7dc");
    this.sky.color.set(night ? "#a9c3ee" : "#fffbef");
    this.sky.groundColor.set(night ? "#596d7a" : "#9b9883");
    this.sky.intensity = night ? 0.5 : 0.82;
    this.sun.color.set(night ? "#bad2ff" : "#ffedcf");
    this.sun.intensity = night ? 0.52 : 2.85;
    this.scene.environmentIntensity = night ? 0.1 : 0.34;
    this.renderer.toneMappingExposure = night ? 0.81 : 0.91;
  }
  finish(index) {
    const materials = /* @__PURE__ */ new Set();
    for (const mesh of index.surfaces)
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material])
        if ("isMeshStandardMaterial" in material) materials.add(material);
    const roughness = {
      "MAT.wood": 0.69,
      "MAT.walnut": 0.57,
      "MAT.chalk": 0.84,
      "MAT.road": 0.94,
      "MAT.zinc": 0.32,
      "MAT.glass": 0.24,
      "MAT.paleglass": 0.28
    };
    for (const material of materials) {
      if (roughness[material.name]) material.roughness = roughness[material.name];
      const garden = material.name === "Garden \u2022 painted enamel and foliage";
      const pane = ["MAT.glass", "MAT.paleglass", "MAT.clear", "MAT.windowlit"].includes(material.name);
      if (!garden && !pane && !["MAT.wood", "MAT.walnut", "MAT.chalk", "MAT.lamp", "MAT.steel", "MAT.paper", "MAT.pavement", "MAT.brass", "MAT.post", "MAT.zinc"].includes(material.name)) continue;
      const base = material.onBeforeCompile;
      const key = material.customProgramCacheKey();
      const { night, time } = this;
      material.customProgramCacheKey = () => key + "-atmosphere-" + (garden ? "garden" : pane ? "pane" : "surface");
      material.onBeforeCompile = function(shader, renderer) {
        base.call(this, shader, renderer);
        Object.assign(shader.uniforms, { cvNight: night, cvTime: time });
        shader.vertexShader = "varying vec3 cvWorld; uniform float cvTime;\n" + shader.vertexShader.replace("#include <project_vertex>", `
          cvWorld=(modelMatrix*vec4(transformed,1.)).xyz;
          ${garden ? `if(cvWorld.x < -15. && cvWorld.y > 1.1 && color.g > 1.12*color.r && color.g > 1.45*color.b) {
            transformed.x+=.022*smoothstep(1.1,3.1,cvWorld.y)*sin(cvTime*.81+cvWorld.z*.72);
          }` : ""}
          #include <project_vertex>`);
        shader.fragmentShader = "varying vec3 cvWorld; uniform float cvNight; uniform float cvTime;\n" + shader.fragmentShader.replace("#include <opaque_fragment>", `
          ${garden ? `
            if(cvWorld.x < -18. && cvWorld.x > -24.1 && abs(cvWorld.y+.22)<.016) {
              float streak=pow(.5+.5*sin(cvWorld.z*9.+1.4*sin(cvWorld.x*3.+cvTime*.36)+cvTime*.65),15.);
              streak*=smoothstep(-.16,.83,sin(cvWorld.z*2.4-cvWorld.x*2.+cvTime*.22))*.60;
              outgoingLight=mix(outgoingLight,vec3(.04,.16,.16),.20)+vec3(.032,.063,.066)*streak;
              float reflection=exp(-.6*abs(cvWorld.z+7.14)-.28*abs(cvWorld.x+18.54));
              outgoingLight+=cvNight*streak*reflection*vec3(.55,.26,.066);
            }
            if(cvNight>.5) {
            if(cvWorld.z < -17.9 && cvWorld.z > -18.3 && cvWorld.y>.78 && cvWorld.y<1.61 && distance(vColor.rgb,vec3(.133,.205,.202))<.013){
              float lit=.55+.35*cos(floor(cvWorld.x*1.1)*2.);
              outgoingLight+=cvNight*lit*vec3(1.1,.55,.17);
            }
            if(cvWorld.y>1.84 && cvWorld.y<2.26 && distance(vColor.rgb,vec3(.776,.578,.283))<.018)
              outgoingLight+=cvNight*vec3(1.35,.71,.24);
            float pool=exp(-.70*distance(cvWorld.xz,vec2(24.72,-3.46)))+exp(-.70*distance(cvWorld.xz,vec2(24.34,2.64)))+
              exp(-1.1*distance(cvWorld.xz,vec2(-18.54,-7.14)))+exp(-1.1*distance(cvWorld.xz,vec2(21.86,5.90)))+
              exp(-1.1*distance(cvWorld.xz,vec2(5.07,-17.02)));
            outgoingLight+=pool*diffuseColor.rgb*vec3(.95,.45,.14);
            }
          ` : `
            // The interior pools follow actual studio, post office and workshop locations.
            if(cvNight>.5) {
            float interior=exp(-.24*dot(cvWorld.xz-vec2(11.3,5.7),cvWorld.xz-vec2(11.3,5.7)))+
              exp(-.18*dot(cvWorld.xz-vec2(10.5,-6.4),cvWorld.xz-vec2(10.5,-6.4)))+
              exp(-.31*dot(cvWorld.xz-vec2(-10.6,7.45),cvWorld.xz-vec2(-10.6,7.45)));
            outgoingLight+=cvNight*interior*diffuseColor.rgb*vec3(1.08,.49,.15);
            if(cvWorld.y>5.85 && distance(cvWorld.xz,vec2(-13.42,4.75))<.25)
              outgoingLight+=cvNight*vec3(.12,.54,.65);
            ${pane ? `if(abs(cvWorld.x)>5. && abs(cvWorld.x)<18. && cvWorld.y>.75 && cvWorld.y<5.) {
              outgoingLight+=cvNight*mix(vec3(.96,.49,.17),vec3(.32,.20,.09),smoothstep(3.35,4.8,cvWorld.y));
              diffuseColor.a=mix(diffuseColor.a,max(diffuseColor.a,.46),cvNight);
            }` : ""}
            }
          `}
          #include <opaque_fragment>`);
      };
      material.needsUpdate = true;
    }
  }
  step(seconds, active) {
    if (active) this.time.value += Math.min(seconds, 0.06);
  }
};

// src/codeville/scene/motion/ambient.ts
import {
  Mesh as Mesh3,
  MeshBasicMaterial,
  BufferGeometry,
  RingGeometry,
  DoubleSide as DoubleSide2,
  Vector3 as Vector33
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// src/codeville/scene/motion/bindings.ts
import {
  Mesh as Mesh2,
  MeshStandardMaterial as MeshStandardMaterial2,
  Quaternion,
  Vector3 as Vector32
} from "three";
var up = new Vector32(0, 1, 0);
var forward = new Vector32(0, 0, 1);
var tau = 2 * Math.PI;
var RestPose = class {
  constructor(node) {
    this.node = node;
    this.position = node.position.clone();
    this.rotation = node.quaternion.clone();
    this.scale = node.scale.clone();
    this.visible = node.visible;
  }
  position;
  rotation;
  scale;
  visible;
  delta = new Quaternion();
  turn(axis, angle, local = false) {
    this.delta.setFromAxisAngle(axis, angle);
    this.node.quaternion.copy(this.rotation);
    if (local) this.node.quaternion.multiply(this.delta);
    else this.node.quaternion.premultiply(this.delta);
  }
  reset() {
    this.node.position.copy(this.position);
    this.node.quaternion.copy(this.rotation);
    this.node.scale.copy(this.scale);
    this.node.visible = this.visible;
  }
};
var LocalMaterials = class {
  entries = [];
  take(root, name, accept = () => true) {
    const found = [];
    root.traverse((o) => {
      if (o instanceof Mesh2 && o.material instanceof MeshStandardMaterial2 && o.material.name === name && accept(o)) {
        const source = o.material, copy = source.clone();
        o.material = copy;
        found.push(copy);
        this.entries.push({ mesh: o, source, copy });
      }
    });
    if (!found.length) throw Error("\u7F3A\u5C11\u6750\u8D28 " + root.name + " / " + name);
    return found;
  }
  reset() {
    for (const e of this.entries)
      e.copy.emissiveIntensity = e.source.emissiveIntensity;
  }
  dispose() {
    for (const e of this.entries) {
      e.mesh.material = e.source;
      e.copy.dispose();
    }
    this.entries.length = 0;
  }
};

// src/codeville/scene/motion/ambient.ts
var Plaza = class {
  rings;
  lights = new LocalMaterials();
  core;
  inlays;
  hover = false;
  goldAxis = new Vector33(Math.sin(1.66), 0, Math.cos(1.66));
  constructor(index) {
    this.rings = ["Teal", "Gold"].map(
      (k) => new RestPose(index.get("ENV.Control.Orbit" + k))
    );
    this.inlays = ["Teal", "Gold"].map((k, i) => {
      const o = index.get("ENV.Glow." + k);
      if (o.parent !== this.rings[i].node) throw Error("\u9576\u6BB5\u5C42\u7EA7\u5F02\u5E38");
      return this.lights.take(o, "MAT.Orbit" + k + "Light")[0];
    });
    this.core = this.lights.take(index.get("ENV.Glow.Core"), "MAT.CoreLight")[0];
  }
  apply(t) {
    this.rings[0].turn(up, t * tau / 28);
    this.rings[1].turn(this.goldAxis, -t * tau / 22);
    this.core.emissiveIntensity = 1.38 + 0.32 * Math.sin(t * tau / 4) + (this.hover ? 0.42 : 0);
    this.inlays.forEach(
      (m, i) => m.emissiveIntensity = (i ? 1.5 : 1) * (this.hover ? 1.35 : 1)
    );
  }
  reset() {
    this.rings.forEach((p) => p.reset());
    this.lights.reset();
  }
  dispose() {
    this.reset();
    this.lights.dispose();
  }
};
export {
  Atmosphere,
  Neighborhood,
  Plaza,
  TownShadows
};
