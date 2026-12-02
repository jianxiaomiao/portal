// Texture coordinates and lens positions use the same top-left pixel space.
export interface Optics {
  draw(x: number, y: number, stretch: number): void
  dispose(): void
}
const vertex = 'attribute vec2 pos;void main(){gl_Position=vec4(pos,0.,1.);}'
const fragment = `
precision mediump float;
uniform sampler2D scene;
uniform vec2 size, center;
uniform float stretch;
void main(){
  vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);
  vec2 delta=p-center;
  vec2 disk=delta/vec2(70.*(1.+stretch),70./(1.+stretch));
  float r=length(disk);
  vec3 color=texture2D(scene,p/size).rgb;
  if(r<1.){
    float sag=sqrt(max(0.,1.-r*r));
    vec2 sampleAt=center+delta*(1.-.52*sag);
    vec2 fringe=disk*4.*pow(r,3.);
    color=vec3(texture2D(scene,(sampleAt-fringe)/size).r,
               texture2D(scene,sampleAt/size).g,texture2D(scene,(sampleAt+fringe)/size).b);
    color+=vec3(.44,.52,.55)*pow(r,14.);
    color+=.6*exp(-length((disk-vec2(-.36,-.61))*vec2(5.,13.)));
  }
  gl_FragColor=vec4(color,1.);
}`
export function gpuLens(
  canvas: HTMLCanvasElement,
  source: HTMLCanvasElement,
): Optics | null {
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
  })
  if (!gl) return null
  const program = gl.createProgram()!,
    buffer = gl.createBuffer(),
    texture = gl.createTexture()
  const shaders: WebGLShader[] = []
  const dispose = () => {
    gl.deleteTexture(texture)
    gl.deleteBuffer(buffer)
    gl.deleteProgram(program)
    shaders.forEach((s) => gl.deleteShader(s))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!
    shaders.push(shader)
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      dispose()
      return null
    }
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    dispose()
    return null
  }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  )
  const pos = gl.getAttribLocation(program, 'pos')
  gl.enableVertexAttribArray(pos)
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE)
  for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
  const center = gl.getUniformLocation(program, 'center'),
    stretch = gl.getUniformLocation(program, 'stretch')
  gl.uniform2f(
    gl.getUniformLocation(program, 'size'),
    canvas.width,
    canvas.height,
  )
  return {
    draw(x, y, s) {
      gl.uniform2f(center, x, y)
      gl.uniform1f(stretch, s)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose,
  }
}
export function cpuLens(
  canvas: HTMLCanvasElement,
  source: HTMLCanvasElement,
): Optics {
  const ctx = canvas.getContext('2d')!,
    w = canvas.width,
    h = canvas.height
  const input = source.getContext('2d')!.getImageData(0, 0, w, h).data,
    patch = ctx.createImageData(172, 172)
  return {
    draw(cx, cy, s) {
      ctx.drawImage(source, 0, 0)
      const left = Math.floor(cx - 86),
        top = Math.floor(cy - 86)
      for (let y = 0; y < 172; y++)
        for (let x = 0; x < 172; x++) {
          const px = left + x,
            py = top + y,
            dx = px - cx,
            dy = py - cy
          const nx = dx / (70 * (1 + s)),
            ny = dy / (70 / (1 + s)),
            r = Math.hypot(nx, ny)
          const k = r < 1 ? 1 - 0.52 * Math.sqrt(1 - r * r) : 1
          const fringe = r < 1 ? 4 * r ** 3 : 0,
            edge = r < 1 ? 110 * r ** 14 : 0
          const at = (y * 172 + x) * 4
          for (let c = 0; c < 3; c++) {
            const sx = Math.min(
              w - 1,
              Math.max(0, Math.round(cx + dx * k + (c - 1) * nx * fringe)),
            )
            const sy = Math.min(
              h - 1,
              Math.max(0, Math.round(cy + dy * k + (c - 1) * ny * fringe)),
            )
            patch.data[at + c] = input[(sy * w + sx) * 4 + c] + edge
          }
          patch.data[at + 3] = 255
        }
      ctx.putImageData(patch, left, top)
    },
    dispose() {
      canvas.width = 1
    },
  }
}
