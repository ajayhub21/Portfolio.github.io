import { useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import { Renderer, Camera, Transform, Program, Mesh, Plane } from 'ogl'
import styles from './HeroMesh.module.css'

const vertex = `
  attribute vec3 position;
  attribute vec2 uv;
  
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform float uTime;
  
  varying vec2 vUv;
  varying float vElevation;

  void main() {
    vUv = uv;
    vec3 pos = position;
    
    // Create organic waves
    float elevation = sin(pos.x * 2.0 + uTime * 0.5) * 
                     sin(pos.y * 1.5 + uTime * 0.3) * 0.2;
                     
    // Add secondary smaller waves
    elevation += sin(pos.x * 4.0 - uTime * 0.8) * 
                 sin(pos.y * 3.0 + uTime * 0.4) * 0.1;
                 
    pos.z += elevation;
    vElevation = elevation;
    
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

const fragment = `
  precision highp float;
  
  uniform vec3 uColorStart;
  uniform vec3 uColorEnd;
  
  varying vec2 vUv;
  varying float vElevation;
  
  void main() {
    // Map elevation (-0.3 to 0.3) to 0.0 - 1.0 for color mixing
    float mixStrength = (vElevation + 0.3) * 1.6;
    
    // Add subtle gradient across UV
    mixStrength += vUv.x * 0.3;
    
    vec3 color = mix(uColorStart, uColorEnd, mixStrength);
    
    // Add specular-like highlight based on elevation peaks
    float highlight = smoothstep(0.15, 0.3, vElevation) * 0.3;
    color += vec3(highlight);
    
    gl_FragColor = vec4(color, 1.0);
  }
`

const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? [
    parseInt(result[1], 16) / 255,
    parseInt(result[2], 16) / 255,
    parseInt(result[3], 16) / 255
  ] : [1, 1, 1];
}

const HeroMesh = () => {
  const containerRef = useRef(null)
  const theme = useSelector((state) => state.ui.theme)
  const isDark = theme === 'dark'
  
  // Keep refs for updates inside RAF
  const glData = useRef(null)

  useEffect(() => {
    if (!containerRef.current) return

    // 1. Setup OGL Renderer
    const renderer = new Renderer({
      alpha: true,
      antialias: true,
      dpr: Math.min(window.devicePixelRatio, 2) // Cap DPR for performance
    })
    
    const gl = renderer.gl
    containerRef.current.appendChild(gl.canvas)
    
    // 2. Setup Camera and Scene
    const camera = new Camera(gl, { fov: 45 })
    camera.position.set(0, 0, 5)
    
    const scene = new Transform()
    
    // 3. Create Geometry (Plane with many segments for smooth waves)
    const geometry = new Plane(gl, {
      width: 12,
      height: 8,
      widthSegments: 60,
      heightSegments: 40
    })
    
    // Default colors (will be updated by theme effect)
    const colorStart = hexToRgb(isDark ? '#06B6D4' : '#67E8F9')
    const colorEnd = hexToRgb(isDark ? '#0D9488' : '#2DD4BF')
    
    // 4. Create Program (Shaders)
    const program = new Program(gl, {
      vertex,
      fragment,
      uniforms: {
        uTime: { value: 0 },
        uColorStart: { value: colorStart },
        uColorEnd: { value: colorEnd }
      }
    })
    
    // 5. Create Mesh and add to scene
    const mesh = new Mesh(gl, { geometry, program })
    
    // Tilt the plane slightly
    mesh.rotation.x = -0.4
    mesh.rotation.y = 0.2
    
    mesh.setParent(scene)
    
    glData.current = { renderer, camera, scene, program }

    // Resize Handler
    const handleResize = () => {
      const width = containerRef.current.clientWidth
      const height = containerRef.current.clientHeight
      renderer.setSize(width, height)
      camera.perspective({ aspect: width / height })
    }
    
    window.addEventListener('resize', handleResize)
    handleResize()
    
    // Animation Loop
    let animationId
    const checkMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    
    const update = (t) => {
      animationId = requestAnimationFrame(update)
      
      if (checkMotion.matches) {
         // Pause animation if user prefers reduced motion
         renderer.render({ scene, camera })
         return;
      }
      
      program.uniforms.uTime.value = t * 0.001
      
      // Slowly rotate mesh over time
      mesh.rotation.z = Math.sin(t * 0.0002) * 0.1
      
      renderer.render({ scene, camera })
    }
    
    animationId = requestAnimationFrame(update)
    
    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize)
      cancelAnimationFrame(animationId)
      if (containerRef.current && gl.canvas.parentNode === containerRef.current) {
        containerRef.current.removeChild(gl.canvas)
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, []) // Empty dependency array, setup once
  
  // Effect to update colors when theme changes
  useEffect(() => {
    if (glData.current && glData.current.program) {
      const { program } = glData.current
      
      const newStart = hexToRgb(isDark ? '#0E1525' : '#7EC8E3')
      const newEnd = hexToRgb(isDark ? '#0D9488' : '#FFFFFF')
      
      // In a real app we might want to interpolate these values, 
      // but for simplicity we'll just set them directly.
      program.uniforms.uColorStart.value = newStart
      program.uniforms.uColorEnd.value = newEnd
    }
  }, [isDark])

  return <div ref={containerRef} className={styles.meshContainer} />
}

export default HeroMesh
