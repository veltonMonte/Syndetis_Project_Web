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
 * The photograph itself, set flowing. Every frame is the picture; the motion comes from inside it:
 * 1. Surges travel up the river's diagonal and push the metal along its own folds. The fold direction
 *    comes from a small, soft copy of the photograph (u_soft), so the push follows the big currents and
 *    never scratches the detail. A travelling wave, not an advection loop: nothing ghosts or smears.
 * 2. The photograph's brightness is read as relief, and a slow light slides its highlights over those
 *    real folds, which is what gives the metal its depth.
 */
const FRAGMENT = `
precision mediump float;
uniform sampler2D u_image;
uniform sampler2D u_soft;
uniform vec2 u_canvas;
uniform vec2 u_image_size;
uniform float u_time;
varying vec2 v_uv;

float soft(vec2 uv) {
  return dot(texture2D(u_soft, uv).rgb, vec3(0.299, 0.587, 0.114));
}

float luma(vec2 uv) {
  return dot(texture2D(u_image, uv).rgb, vec3(0.299, 0.587, 0.114));
}

void main() {
  float canvasAspect = u_canvas.x / u_canvas.y;
  float imageAspect = u_image_size.x / u_image_size.y;
  vec2 cover = canvasAspect > imageAspect
    ? vec2(1.0, imageAspect / canvasAspect)
    : vec2(canvasAspect / imageAspect, 1.0);
  vec2 uv = (v_uv - 0.5) * cover * 0.94 + 0.5;
  float t = u_time;

  // Across and along the folds, from the soft copy.
  float e = 0.012;
  vec2 slope = vec2(
    soft(uv + vec2(e, 0.0)) - soft(uv - vec2(e, 0.0)),
    soft(uv + vec2(0.0, e)) - soft(uv - vec2(0.0, e))
  );
  vec2 across = slope / (length(slope) + 0.04);
  vec2 along = vec2(-across.y, across.x);
  vec2 river = normalize(vec2(1.0, 0.55));
  along *= sign(dot(along, river) + 0.0001);

  // Surges running up the river: the metal bunches and stretches along its folds as they pass.
  float phase = dot(uv, river) * 16.0 - t * 1.5;
  float surge = sin(phase) + 0.45 * sin(phase * 0.57 + 1.3 - t * 0.35);
  float swell = sin(phase * 0.8 + 2.1 + t * 0.4);
  uv += along * surge * 0.0068 + across * swell * 0.0028;

  vec3 color = texture2D(u_image, uv).rgb;

  // Highlights sliding over the photograph's own relief.
  vec2 px = 1.6 / u_image_size;
  vec2 relief = vec2(
    luma(uv + vec2(px.x, 0.0)) - luma(uv - vec2(px.x, 0.0)),
    luma(uv + vec2(0.0, px.y)) - luma(uv - vec2(0.0, px.y))
  );
  vec3 normal = normalize(vec3(-relief * 9.0, 1.0));
  vec3 light = normalize(vec3(cos(t * 0.33) * 0.65, sin(t * 0.26) * 0.55 + 0.15, 0.75));
  float glint = pow(max(dot(reflect(-light, normal), vec3(0.0, 0.0, 1.0)), 0.0), 24.0);
  color += glint * (0.1 + 0.3 * dot(color, vec3(0.333)));

  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null
}

function upload(gl: WebGLRenderingContext, unit: number, source: TexImageSource) {
  gl.activeTexture(gl.TEXTURE0 + unit)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
}

/** Shrinks the photograph to a few dozen pixels and back up: a soft copy that holds only its big folds. */
function softCopy(image: HTMLImageElement) {
  const ratio = image.naturalHeight / image.naturalWidth
  const tiny = document.createElement('canvas')
  tiny.width = 40
  tiny.height = Math.max(1, Math.round(40 * ratio))
  const soft = document.createElement('canvas')
  soft.width = 200
  soft.height = Math.max(1, Math.round(200 * ratio))
  const tinyContext = tiny.getContext('2d')
  const softContext = soft.getContext('2d')
  if (!tinyContext || !softContext) return image
  tinyContext.imageSmoothingQuality = 'high'
  tinyContext.drawImage(image, 0, 0, tiny.width, tiny.height)
  softContext.imageSmoothingQuality = 'high'
  softContext.drawImage(tiny, 0, 0, soft.width, soft.height)
  return soft
}

/**
 * A full-bleed backdrop of flowing liquid metal. The still photograph is the CSS background
 * underneath, so it shows at once, without WebGL, and for people who ask for reduced motion;
 * the moving canvas fades in over it once its first frame is drawn.
 */
export function LiquidBackdrop({ src }: { src: string }) {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (still.matches) return
    // Each run draws on a canvas of its own. Releasing a context makes its canvas unusable for good,
    // so a canvas kept across runs (as React's development remount does) would never draw again.
    const canvas = document.createElement('canvas')
    canvas.className = 'liquid-backdrop__canvas'
    host.appendChild(canvas)
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false })
    const vertex = gl && compile(gl, gl.VERTEX_SHADER, VERTEX)
    const fragment = gl && compile(gl, gl.FRAGMENT_SHADER, FRAGMENT)
    const program = gl?.createProgram()
    if (!gl || !vertex || !fragment || !program) {
      canvas.remove()
      return
    }
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      canvas.remove()
      return
    }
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
    gl.uniform1i(gl.getUniformLocation(program, 'u_image'), 0)
    gl.uniform1i(gl.getUniformLocation(program, 'u_soft'), 1)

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
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      upload(gl, 0, image)
      upload(gl, 1, softCopy(image))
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
      canvas.remove()
    }
  }, [src])

  return <div ref={hostRef} className="liquid-backdrop" aria-hidden="true" style={{ backgroundImage: `url('${src}')` }} />
}
