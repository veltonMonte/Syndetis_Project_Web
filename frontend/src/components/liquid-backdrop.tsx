import { useEffect, useRef } from 'react'
import './liquid-backdrop.css'

const VERTEX = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`

/*
 * The photograph is read through a slowly drifting flow field, so the metal seems to roll and
 * stretch instead of sliding. Displacement stays small (about 1% of the frame) so the
 * reflections keep their shape; the image is zoomed a little so the edges never show.
 */
const FRAGMENT = `
precision mediump float;
uniform sampler2D u_image;
uniform vec2 u_canvas;
uniform vec2 u_image_size;
uniform float u_time;
varying vec2 v_uv;
void main() {
  float canvasAspect = u_canvas.x / u_canvas.y;
  float imageAspect = u_image_size.x / u_image_size.y;
  vec2 cover = canvasAspect > imageAspect
    ? vec2(1.0, imageAspect / canvasAspect)
    : vec2(canvasAspect / imageAspect, 1.0);
  vec2 uv = (v_uv - 0.5) * cover * 0.9 + 0.5;
  float t = u_time;
  vec2 p = uv * 3.2;
  vec2 flow = vec2(
    sin(p.y * 1.7 + t * 0.34) + 0.6 * sin(p.y * 0.9 - p.x * 1.3 + t * 0.21),
    cos(p.x * 1.5 - t * 0.29) + 0.6 * sin(p.x * 0.7 + p.y * 1.1 + t * 0.17)
  );
  vec2 swell = vec2(sin(p.x * 2.6 + p.y * 0.8 - t * 0.47), cos(p.y * 2.3 - p.x * 0.6 + t * 0.41));
  uv += flow * 0.0095 + swell * 0.0035;
  uv += vec2(sin(t * 0.045), cos(t * 0.037)) * 0.018;
  gl_FragColor = texture2D(u_image, uv);
}`

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null
}

/**
 * A full-bleed backdrop of moving liquid metal. The still photograph is the CSS background
 * underneath, so it shows at once, without WebGL, and for people who ask for reduced motion;
 * the moving canvas fades in over it once its first frame is drawn.
 */
export function LiquidBackdrop({ src }: { src: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (still.matches) return
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false })
    if (!gl) return

    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX)
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT)
    const program = gl.createProgram()
    if (!vertex || !fragment || !program) return
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const position = gl.getAttribLocation(program, 'a_pos')
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
    const uCanvas = gl.getUniformLocation(program, 'u_canvas')
    const uImage = gl.getUniformLocation(program, 'u_image_size')
    const uTime = gl.getUniformLocation(program, 'u_time')

    let frame = 0
    let disposed = false
    let ready = false
    const started = performance.now()

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio))
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        gl.viewport(0, 0, width, height)
      }
      gl.uniform2f(uCanvas, width, height)
    }
    const draw = (now: number) => {
      frame = 0
      if (disposed || !ready) return
      gl.uniform1f(uTime, (now - started) / 1000)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      canvas.dataset.live = ''
      if (!document.hidden) frame = requestAnimationFrame(draw)
    }
    const play = () => {
      if (!frame && !document.hidden && ready) frame = requestAnimationFrame(draw)
    }
    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }
    const onVisibility = () => (document.hidden ? stop() : play())
    const onMotion = () => {
      if (still.matches) {
        stop()
        delete canvas.dataset.live
      } else play()
    }
    const onLost = (event: Event) => {
      event.preventDefault()
      stop()
      ready = false
      delete canvas.dataset.live
    }

    const image = new Image()
    image.decoding = 'async'
    image.onload = () => {
      if (disposed) return
      const texture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.uniform2f(uImage, image.naturalWidth, image.naturalHeight)
      ready = true
      resize()
      play()
    }
    image.src = src

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    document.addEventListener('visibilitychange', onVisibility)
    still.addEventListener('change', onMotion)
    canvas.addEventListener('webglcontextlost', onLost)
    return () => {
      disposed = true
      stop()
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      still.removeEventListener('change', onMotion)
      canvas.removeEventListener('webglcontextlost', onLost)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [src])

  return (
    <div className="liquid-backdrop" aria-hidden="true" style={{ backgroundImage: `url('${src}')` }}>
      <canvas ref={canvasRef} className="liquid-backdrop__canvas" />
    </div>
  )
}
