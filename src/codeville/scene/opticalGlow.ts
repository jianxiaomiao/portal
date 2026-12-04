import { AdditiveBlending, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, ShaderMaterial } from 'three'

/** Camera-facing optical scatter, drawn only at authored emitters, with scene depth testing. */
export class OpticalGlow extends InstancedMesh<PlaneGeometry, ShaderMaterial> {
  private poseMatrix = new Matrix4()
  private gain: InstancedBufferAttribute
  constructor(capacity: number) {
    const geometry = new PlaneGeometry(1,1)
    const gain = new InstancedBufferAttribute(new Float32Array(capacity),1)
    geometry.setAttribute('haloGain',gain)
    super(geometry,new ShaderMaterial({
      transparent:true,depthWrite:false,blending:AdditiveBlending,toneMapped:false,
      uniforms:{strength:{value:0}, reveal:{value:1}},
      vertexShader:`attribute float haloGain; varying vec2 at; varying float power;
        uniform float reveal; void main(){
        vec4 center=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
        center.xy+=position.xy*instanceMatrix[0][0];
        center.z+=.085;
        at=uv*2.-1.; power=haloGain*smoothstep(0.,.26,reveal-clamp(instanceMatrix[3].y/8.,0.,.68));
        gl_Position=projectionMatrix*center;}`,
      fragmentShader:`uniform float strength; varying vec2 at; varying float power;
        void main(){float r=dot(at,at);float envelope=max(0.,1.-r);
        float scatter=exp(-4.8*r)*envelope*envelope;
        gl_FragColor=vec4(mix(vec3(1.,.40,.105),vec3(1.,.77,.42),exp(-9.*r)),power*strength*scatter);}`,
    }),capacity)
    this.gain=gain
    this.count=0; this.frustumCulled=false; this.layers.set(1); this.renderOrder=5
  }
  put(i:number,x:number,y:number,z:number,diameter:number,power:number) {
    this.poseMatrix.makeScale(diameter,1,1).setPosition(x,y,z)
    this.setMatrixAt(i,this.poseMatrix)
    this.power(i,power)
    this.count=Math.max(this.count,i+1)
    this.instanceMatrix.needsUpdate=true
  }
  power(i:number,value:number) {
    const gain=Math.fround(value)
    if(this.gain.getX(i)===gain)return
    this.gain.setX(i,gain);this.gain.needsUpdate=true
  }
  strength(value:number,reveal=1) {
    this.visible=value>.001 && this.count>0
    this.material.uniforms.strength.value=value; this.material.uniforms.reveal.value=reveal
  }
  release() { this.dispose();this.geometry.dispose();this.material.dispose();this.removeFromParent() }
}
