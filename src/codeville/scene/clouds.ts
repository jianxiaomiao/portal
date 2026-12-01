import { BufferGeometry, DataTexture, Float32BufferAttribute, Group, LinearFilter, Mesh, MirroredRepeatWrapping, PlaneGeometry, RedFormat, ShaderMaterial, Texture, Vector3 } from 'three'
import cloudLight from './cloud-light.webp?url'
import type { Theme } from './atmosphere'

// Footprint in world X/Z, including the recess between the allotment and the terrace.
const rim = [
  [-22.9, -13.5], [-22.9, -16.5], [-21.1, -16.5], [-21.1, -20.3],
  [-13.7, -22], [4.2, -22], [6.1, -20.75], [6.1, -16.52], [7.35, -16.52], [7.35, -20.55], [10.2, -21.6], [19.8, -22.1],
  [22.7, -20.1], [23.38, -15.95], [25.04, -12.21],
  [25.55, -7.47], [27.35, -4.98], [27.35, 5.22], [25.63, 6.9],
  [21.26, 6.9], [21.26, 16.43], [3.1, 16.22], [-3.7, 16.14], [-8.8, 14.68], [-17.17, 14.68],
  [-18, 14.35], [-21.55, 14.35], [-24, 11], [-26, 9.8], [-28.4, 4.8],
  [-28, -3.3], [-25, -7.6], [-24, -9.3],
]

// Encode the signed distance once. A metre of shore is about two mask texels.
function shoreDistance() {
  const side = 144, data = new Uint8Array(side * side)
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
    const x = (i + .5) * 72 / side - 36, z = (j + .5) * 72 / side - 36
    let nearest = Infinity, inside = false
    for (let k = 0; k < rim.length; k++) {
      const [a, b] = rim[k], [c, d] = rim[(k + 1) % rim.length]
      const dx = c - a, dz = d - b
      const f = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
      nearest = Math.min(nearest, (x - a - dx * f) ** 2 + (z - b - dz * f) ** 2)
      if ((b > z) !== (d > z) && x < a + dx * (z - b) / dz) inside = !inside
    }
    const signed = Math.sqrt(nearest) * (inside ? -1 : 1)
    data[j * side + i] = Math.round(255 * Math.max(0, Math.min(1, .5 + signed / 16)))
  }
  const map = new DataTexture(data, side, side, RedFormat)
  map.minFilter = map.magFilter = LinearFilter
  map.needsUpdate = true
  return map
}

// Both layers sample the same world field. An orthographic ray has the same direction
// across the frame but a different origin at each pixel.
const field = `
  uniform sampler2D atlas, coast;
  uniform float time, night, detail, painted;
  uniform vec3 sunDirection;
  float extent(){return detail < .5 ? 46. : detail < 1.5 ? 66. : 79.;}
  float signedShore(vec2 p) { return (texture2D(coast, p/72. + .5).r - .5) * 16.; }
  vec2 wind(vec2 p) {
    return p + vec2(1.7*sin(.043*p.y+.0017*time)+.65*sin(.113*p.x),
                    1.4*sin(.053*p.x-.002*time)) + time * vec2(.029,-.014);
  }
  float noise2(vec2 p) {
    vec2 cell=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    vec2 k=mod(cell,293.);
    vec4 h=vec4(dot(k,vec2(37.,17.)),dot(mod(cell+vec2(1,0),293.),vec2(37.,17.)),
                dot(mod(cell+vec2(0,1),293.),vec2(37.,17.)),dot(mod(cell+vec2(1),293.),vec2(37.,17.)));
    h=fract(sin(h)*1573.73);
    return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
  }
  // Each lattice point owns a crop inside the atlas. Overlapping crops meet continuously,
  // without a reflected tile seam or a repeated row of identical cloud tops.
  vec3 cloudCrop(vec2 cell, vec2 offset) {
    vec2 rand=fract(sin(vec2(dot(cell,vec2(127.,53.)),dot(cell,vec2(71.,211.))))*1453.719);
    float angle=(rand.y-.5)*.85;
    mat2 rot=mat2(cos(angle),-sin(angle),sin(angle),cos(angle));
    // The crop index changes at lattice edges. Explicit LOD prevents a spurious
    // coarse mip on 2x2 pixel quads which straddle two cells.
    return textureLod(atlas,.5+(rand-.5)*.16+rot*offset*.29,1.1).rgb;
  }
  vec3 pattern(vec2 q, float radius) {
    vec2 uv=q/78.+vec2(.46,.53);
    vec3 main=texture2D(atlas,uv).rgb;
    float farAway=smoothstep(28.,68.,radius);
    if (farAway > .001) {
      // Larger cloud systems appear offshore. Coordinates stay anchored during zoom and orbit.
      vec2 grid=(q+vec2(6.*sin(q.y*.022),7.*sin(q.x*.018)))/42.+time*vec2(-.0007,.0003);
      vec2 cell=floor(grid), f=fract(grid), w=smoothstep(.06,.94,f);
      vec3 north=mix(cloudCrop(cell,f),cloudCrop(cell+vec2(1,0),f-vec2(1,0)),w.x);
      vec3 south=mix(cloudCrop(cell+vec2(0,1),f-vec2(0,1)),cloudCrop(cell+vec2(1),f-vec2(1)),w.x);
      main=mix(main,mix(north,south,w.y),farAway);
    }
    return main;
  }
  float relief(vec2 p) {
    vec2 q = wind(p);
    float h = .52*noise2(q*.13)+.30*noise2(q*.28)+.18*noise2(q*.61);
    if (painted > .5) {
      float tex = texture2D(atlas, q / 78. + vec2(.46,.53)).r;
      h = mix(h, tex, .71);
    }
    return h;
  }
  vec3 paint(vec2 p) {
    vec2 q=wind(p);
    vec3 pic=vec3(0.);
    float h;
    if (painted > .5) {
      pic=pattern(q,length(p));
      h = dot(pic,vec3(.43,.46,.11));
    } else {
      float a=relief(p), b=relief(p+vec2(-.67,.74));
      h=clamp(.29+.64*a+2.9*(a-b)+.09*noise2(q*.7),.08,1.);
      pic=mix(vec3(.48,.59,.74),vec3(1.,.97,.86),h);
    }
    float aerial=smoothstep(32.,245.,length(p));
    vec3 day=mix(pic,vec3(.91,.94,.96),.20+.26*aerial);
    float moon=smoothstep(.47,.99,h);
    vec3 dark=mix(vec3(.13,.20,.34),vec3(.43,.52,.72),moon);
    dark+=vec3(.115,.12,.13)*smoothstep(.89,1.,h);
    return mix(day,mix(dark,vec3(.35,.43,.62),.23*aerial),night);
  }
`
const farVertex = `
  varying vec2 ground;
  void main(){
    vec4 eye=inverse(projectionMatrix)*vec4(position.xy,-1.,1.);
    vec3 start=(inverse(viewMatrix)*vec4(eye.xyz/eye.w,1.)).xyz;
    vec3 dir=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
    ground=start.xz+dir.xz*((-3.8-start.y)/min(-.001,dir.y));
    gl_Position=vec4(position.xy,.999999,1.);
  }`
const farFragment = field + `varying vec2 ground;
  void main(){gl_FragColor=vec4(paint(ground),1.);}`
const seaVertex = field + `
  varying vec2 world;
  varying float sunFacing;
  void main(){
    world=position.xz;
    float d=signedShore(world), h=relief(world);
    float bank=smoothstep(-.5,7.5,d);
    float shore=.42+.71*h;
    float swell=mix(shore, -1.36+h*4.0 + 1.43*sin(.12*world.x+.064*world.y),bank);
    swell=mix(swell,-3.8,smoothstep(.73*extent(),.995*extent(),max(abs(world.x),abs(world.y))));
    vec2 toward=normalize(sunDirection.xz)*.9;
    float slope=(relief(world+toward)-h)*mix(.71,4.,bank)/.9;
    slope+=bank*1.43*cos(.12*world.x+.064*world.y)*dot(toward,vec2(.12,.064))/.9;
    sunFacing=clamp((sunDirection.y-length(sunDirection.xz)*slope)*inversesqrt(1.+slope*slope),0.,1.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(world.x,swell,world.y,1.);
  }`
const seaFragment = field + `
  varying vec2 world;
  varying float sunFacing;
  void main(){
    float d=signedShore(world);
    if(d < -5.3) discard;
    float curl=noise2(wind(world)*.57)+.55*noise2(world*1.37+time*.006);
    float whorl=curl*1.75-.95+.63*sin(world.y*.31+world.x*.23);
    float edge=max(.94*smoothstep(-.9,.15,d),smoothstep(-3.1,.3,d+whorl));
    float outer=1.-smoothstep(.73*extent(),.995*extent(),max(abs(world.x),abs(world.y)));
    float alpha=edge*outer*mix(.998,.97,night);
    if(alpha < .004) discard;
    vec3 light=paint(world);
    // Broad directional light from the town sun; the atlas carries the small-scale scattering.
    light*=.948+.063*sunFacing;
    gl_FragColor=vec4(light,alpha);
  }`

export class CloudSea {
  readonly group = new Group()
  private targetNight: number
  private detail = -1
  private readonly atlas = new Texture()
  private readonly loading = new AbortController()
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  private bitmap?: ImageBitmap
  private readonly mask = shoreDistance()
  private readonly uniforms = {
    atlas: {value: this.atlas}, coast: {value: this.mask}, sunDirection: {value: new Vector3()}, painted: {value: 0},
    time: {value: 0}, night: {value: 0}, detail: {value: 1},
  }
  private readonly far: Mesh<BufferGeometry, ShaderMaterial>
  private readonly sea: Mesh<PlaneGeometry, ShaderMaterial>
  constructor(theme: Theme, light: Vector3) {
    this.uniforms.sunDirection.value.copy(light).normalize()
    this.targetNight = this.uniforms.night.value = Number(theme === 'night')
    void this.loadAtlas()
    this.atlas.wrapS = this.atlas.wrapT = MirroredRepeatWrapping
    const triangle = new BufferGeometry()
    triangle.setAttribute('position',new Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
    this.far = new Mesh(triangle, new ShaderMaterial({
      vertexShader: farVertex, fragmentShader: farFragment, uniforms: this.uniforms,
      depthWrite: false, toneMapped: false,
    }))
    this.far.renderOrder = 10
    this.sea = new Mesh(new PlaneGeometry(), new ShaderMaterial({
      vertexShader: seaVertex, fragmentShader: seaFragment, uniforms: this.uniforms,
      transparent: true, depthWrite: true, toneMapped: false,
    }))
    this.sea.renderOrder = -2
    this.far.name = 'CloudSea.Distance'
    this.sea.name = 'CloudSea.Shoals'
    this.group.name = 'CloudSea'
    for (const mesh of [this.far,this.sea]) {
      mesh.layers.set(1)
      mesh.frustumCulled=false
      this.group.add(mesh)
    }
  }

  private async loadAtlas() {
    // The procedural field covers the canvas during download, after a failed request, or on cancellation.
    try {
      const response = await fetch(cloudLight, { signal: this.loading.signal })
      if (!response.ok) return
      const image = await createImageBitmap(await response.blob())
      if (this.loading.signal.aborted) { image.close(); return }
      this.bitmap = image
      this.atlas.image = image
      this.atlas.needsUpdate = true
      this.uniforms.painted.value = 1
    } catch { /* The texture is optional to the procedural cloud sea. */ }
  }
  setDetail(level: number) {
    if (level === this.detail) return
    this.detail = this.uniforms.detail.value = level
    const divisions = [44,72,110][level]
    const width = [92,132,158][level]
    this.sea.geometry.dispose()
    this.sea.geometry = new PlaneGeometry(width,width,divisions,divisions).rotateX(-Math.PI / 2)
  }
  setTheme(theme: Theme) { this.targetNight = Number(theme === 'night') }
  step(dt: number, active: boolean) {
    if (document.hidden) return
    const delta = Math.min(.08,dt)
    const u=this.uniforms
    if (active) u.time.value += delta
    const k = this.reducedMotion.matches ? 1 : 1-Math.exp(-delta*4.5)
    u.night.value += (this.targetNight-u.night.value)*k
  }
  dispose() {
    this.group.removeFromParent()
    this.loading.abort()
    this.atlas.dispose()
    this.bitmap?.close()
    this.mask.dispose()
    for (const mesh of [this.far,this.sea]) { mesh.geometry.dispose(); mesh.material.dispose() }
  }
}
