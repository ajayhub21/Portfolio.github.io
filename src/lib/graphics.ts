/** Longest anything waits for the sea, which never starts on devices without a graphics card. */
const PATIENCE = 4000

let announce: () => void

/**
 * Resolves once the 3D sea is on screen. Starting the graphics card for the first time can hold a
 * page up for most of a second, so everything else that draws with it waits its turn.
 */
export const graphicsReady = new Promise<void>((resolve) => {
  announce = resolve
  setTimeout(resolve, PATIENCE)
})

export const announceGraphics = () => announce()

/** Links a program without making the page wait for it. Null when the device can't run it. */
export async function linkProgram(gl: WebGLRenderingContext, vertex: string, fragment: string): Promise<WebGLProgram | null> {
  const background = gl.getExtension('KHR_parallel_shader_compile')
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  // Asking for the result before it is there would freeze the page until it is.
  while (background && !gl.isContextLost() && !gl.getProgramParameter(program, background.COMPLETION_STATUS_KHR))
    await new Promise((resolve) => setTimeout(resolve, 30))
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null
}
