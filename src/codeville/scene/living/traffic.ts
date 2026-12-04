import {
  AdditiveBlending,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  MathUtils,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
} from 'three'

export function crossingPace(distance: number) {
  return 0.72 + 0.28 * MathUtils.smoothstep(distance, 0.45, 2.9)
}
export function vanPace(van: Object3D) {
  const { x, z } = van.position
  return crossingPace(Math.min(Math.hypot(Math.abs(x) - 5.4, z), Math.hypot(x, Math.abs(z) - 9.6)))
}

export class TrafficLights {
  readonly group = new Group()
  private lenses = new InstancedMesh(new SphereGeometry(0.5, 8, 4), new MeshBasicMaterial({transparent:true, depthWrite:false}), 12)
  private pools = new InstancedMesh(
    new PlaneGeometry(1, 1),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { strength: { value: 1 } },
      vertexShader: `varying vec2 at; varying vec3 tint; void main(){
      at=uv*2.-1.;tint=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 at; varying vec3 tint; uniform float strength; void main(){
      float glow=pow(max(0.,1.-dot(at,at)),2.);gl_FragColor=vec4(tint,strength*.29*glow);}`,
    }),
    12,
  )
  private local = new Object3D()
  constructor() {
    this.group.name = 'Street.TrafficLights'
    for (const mesh of [this.lenses, this.pools]) {
      mesh.layers.set(1)
      mesh.frustumCulled = false
      mesh.instanceMatrix.setUsage(DynamicDrawUsage)
      for (let i = 0; i < 12; i++) mesh.setColorAt(i, new Color(i % 4 < 2 ? '#ffedcf' : '#bc6552'))
      this.group.add(mesh)
    }
  }
  setNight(level: number) {
    this.group.visible = level > .001
    this.lenses.material.opacity = Math.min(1,level*1.5)
    this.pools.material.uniforms.strength.value = level
    this.lenses.material.color.setScalar(0.7 + 0.65 * level)
  }
  place(car: number, body: Object3D, front: number, halfWidth: number, length: number, ground: number) {
    for (let i = 0; i < 4; i++) {
      const index = 4 * car + i,
        direction = i < 2 ? front : -front
      const x = halfWidth * (i % 2 ? 1 : -1),
        z = direction * length
      const p = this.local
      p.position.set(x, car === 2 ? 0.34 : 0.36, z)
      p.rotation.set(0, 0, 0)
      p.scale.set(0.145, 0.082, 0.095)
      p.updateMatrix()
      p.matrix.premultiply(body.matrix)
      this.lenses.setMatrixAt(index, p.matrix)
      p.position.set(x, ground - body.position.y, z + direction * (i < 2 ? 0.51 : 0.2))
      p.rotation.x = -Math.PI / 2
      p.scale.set(i < 2 ? 0.85 : 0.43, i < 2 ? 1.55 : 0.62, 1)
      p.updateMatrix()
      p.matrix.premultiply(body.matrix)
      this.pools.setMatrixAt(index, p.matrix)
    }
    this.lenses.instanceMatrix.needsUpdate = this.pools.instanceMatrix.needsUpdate = true
  }
  dispose() {
    for (const mesh of [this.lenses, this.pools]) {
      mesh.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    this.group.removeFromParent()
  }
}
