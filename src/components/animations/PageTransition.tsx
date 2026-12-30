
import {
  useLayoutEffect,
  useRef,
  useState
} from 'react'

import type { ReactNode } from 'react'

import { useLocation } from 'react-router-dom'

import * as THREE from 'three'
import html2canvas from 'html2canvas'

import './page-turn.css'

interface Props {
  children: ReactNode
}

const pageOrder = [
  '/',
  '/rooms',
  '/facilities',
  '/about',
  '/contact'
]

/* =====================================
   SCREENPLAY PAPER TEXTURE
   ===================================== */

function createPaperTexture() {
  const canvas = document.createElement('canvas')

  canvas.width = 2048
  canvas.height = 2048

  const ctx = canvas.getContext('2d')!

  const gradient = ctx.createLinearGradient(
    0, 0, 2048, 2048
  )

  gradient.addColorStop(0, '#E7D5B0')
  gradient.addColorStop(0.5, '#F8EED8')
  gradient.addColorStop(1, '#DCC59A')

  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 2048, 2048)

  // Fine paper grain

  for (let i = 0; i < 35000; i++) {
    const x = Math.random() * 2048
    const y = Math.random() * 2048

    ctx.fillStyle =
      `rgba(100,75,40,${Math.random() * 0.035})`

    ctx.fillRect(x, y, 2, 2)
  }

  // Screenplay heading

  ctx.textAlign = 'center'
  ctx.fillStyle = '#493722'

  ctx.font = 'bold 82px Courier New'
  ctx.fillText('ACT ONE', 1024, 260)

  ctx.font = '34px Courier New'
  ctx.fillText(
    'WHERE STORIES COME TO LIFE',
    1024,
    330
  )

  ctx.strokeStyle = '#987D50'
  ctx.lineWidth = 2

  ctx.beginPath()
  ctx.moveTo(220, 390)
  ctx.lineTo(1828, 390)
  ctx.stroke()

  // Screenplay content

  ctx.textAlign = 'left'
  ctx.font = '36px Courier New'
  ctx.fillStyle = '#65513A'

  const lines = [
    'FADE IN:',
    '',
    'INT. ACT ONE HOTEL — NIGHT',
    '',
    'The curtains slowly rise.',
    '',
    'A world of elegance awaits.',
    '',
    'Every guest has a story.',
    'Every room holds a memory.',
    '',
    'The next chapter begins.',
    '',
    '                 ACT ONE',
    '',
    '       Where stories come to life.',
    '',
    '',
    '                              FADE OUT.'
  ]

  lines.forEach((line, index) => {
    ctx.fillText(
      line,
      220,
      520 + index * 62
    )
  })

  ctx.textAlign = 'center'
  ctx.font = '28px Courier New'

  ctx.fillText(
    '— ACT ONE SCREENPLAY —',
    1024,
    1900
  )

  const texture = new THREE.CanvasTexture(canvas)

  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter

  return texture
}

/* =====================================
   THREE.JS FLEXIBLE PAPER ENGINE
   ===================================== */

function animatePage(
  container: HTMLDivElement,
  snapshot: HTMLCanvasElement,
  backward: boolean,
  onFinish: () => void
) {
  const width = container.clientWidth
  const height = container.clientHeight

  if (!width || !height) {
    onFinish()
    return () => {}
  }

  const scene = new THREE.Scene()

  const camera = new THREE.OrthographicCamera(
    -width / 2,
    width / 2,
    height / 2,
    -height / 2,
    0.1,
    width * 10
  )

  camera.position.set(0, 0, width * 3)
  camera.lookAt(0, 0, 0)

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance'
  })

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, 2)
  )

  renderer.setSize(width, height)

  renderer.setClearColor(0x000000, 0)

  renderer.outputColorSpace =
    THREE.SRGBColorSpace

  container.replaceChildren(
    renderer.domElement
  )

  /* Website texture */

  const websiteTexture =
    new THREE.CanvasTexture(snapshot)

  websiteTexture.colorSpace =
    THREE.SRGBColorSpace

  websiteTexture.minFilter =
    THREE.LinearMipmapLinearFilter

  websiteTexture.magFilter =
    THREE.LinearFilter

  websiteTexture.anisotropy = Math.min(
    16,
    renderer.capabilities.getMaxAnisotropy()
  )

  /* Reverse paper texture */

  const paperTexture = createPaperTexture()

  paperTexture.anisotropy = Math.min(
    16,
    renderer.capabilities.getMaxAnisotropy()
  )

  paperTexture.repeat.x = -1
  paperTexture.offset.x = 1

  /* Flexible connected paper mesh */

  const segmentsX = width < 768 ? 100 : 180
  const segmentsY = width < 768 ? 40 : 70

  const geometry = new THREE.PlaneGeometry(
    width,
    height,
    segmentsX,
    segmentsY
  )

  const positions =
    geometry.attributes.position

  const originalPositions =
    new Float32Array(positions.array)

  const colors = new Float32Array(
    positions.count * 3
  )

  colors.fill(1)

  geometry.setAttribute(
    'color',
    new THREE.BufferAttribute(colors, 3)
  )

  const colorAttribute =
    geometry.attributes.color

  /* Front and back materials */

  const frontMaterial =
    new THREE.MeshBasicMaterial({
      map: websiteTexture,
      side: THREE.FrontSide,
      vertexColors: true
    })

  const backMaterial =
    new THREE.MeshBasicMaterial({
      map: paperTexture,
      side: THREE.BackSide,
      vertexColors: true
    })

  const frontMesh = new THREE.Mesh(
    geometry,
    frontMaterial
  )

  const backMesh = new THREE.Mesh(
    geometry,
    backMaterial
  )

  frontMesh.frustumCulled = false
  backMesh.frustumCulled = false

  scene.add(frontMesh)
  scene.add(backMesh)

  /* Animation settings */

  const duration = 1850

  const radius = Math.max(
    width * 0.13,
    45
  )

  let animationFrame = 0
  let startTime: number | null = null
  let disposed = false

  function cleanup() {
    if (disposed) return

    disposed = true

    cancelAnimationFrame(animationFrame)

    geometry.dispose()

    frontMaterial.dispose()
    backMaterial.dispose()

    websiteTexture.dispose()
    paperTexture.dispose()

    renderer.dispose()

    renderer.domElement.remove()

    container.style.removeProperty(
      '--paper-shadow'
    )

    container.style.removeProperty(
      '--shadow-opacity'
    )
  }

  function render(time: number) {
    if (disposed) return

    if (startTime === null) {
      startTime = time
    }

    const progress = Math.min(
      (time - startTime) / duration,
      1
    )

    const eased =
      progress * progress *
      (3 - 2 * progress)

    const endFold =
      -Math.PI * radius / 2 -
      width * 0.12

    const foldPosition =
      width +
      (endFold - width) * eased

    const diagonalStrength =
      width *
      0.18 *
      Math.sin(progress * Math.PI)

    for (
      let i = 0;
      i < positions.count;
      i++
    ) {
      const originalX =
        originalPositions[i * 3]

      const originalY =
        originalPositions[i * 3 + 1]

      const x = backward
        ? width / 2 - originalX
        : originalX + width / 2

      const verticalProgress =
        (height / 2 - originalY) / height

      // Bottom corner curls before the top

      const localFold =
        foldPosition -
        verticalProgress * diagonalStrength

      let newX = x
      let newY = originalY
      let newZ = 0
      let shade = 1

      const distance = x - localFold

      if (distance > 0) {
        const angle = Math.min(
          distance / radius,
          Math.PI
        )

        const remaining = Math.max(
          0,
          distance - Math.PI * radius
        )

        // Cylindrical paper curvature

        newX =
          localFold +
          radius * Math.sin(angle) -
          remaining

        newZ =
          radius * (1 - Math.cos(angle))

        // Subtle vertical paper deformation

        newY =
          originalY +
          Math.sin(angle) *
          diagonalStrength *
          0.10

        // Lighting follows the curved surface

        shade =
          1 -
          Math.sin(angle) * 0.38
      }

      const finalX = backward
        ? width / 2 - newX
        : newX - width / 2

      positions.setXYZ(
        i,
        finalX,
        newY,
        newZ
      )

      colorAttribute.setXYZ(
        i,
        shade,
        shade,
        shade
      )
    }

    positions.needsUpdate = true
    colorAttribute.needsUpdate = true

    // Moving shadow on the incoming page

    const shadowX = backward
      ? width - foldPosition
      : foldPosition

    container.style.setProperty(
      '--paper-shadow',
      `${shadowX}px`
    )

    container.style.setProperty(
      '--shadow-opacity',
      `${Math.sin(progress * Math.PI) * 0.65}`
    )

    renderer.render(scene, camera)

    if (progress < 1) {
      animationFrame =
        requestAnimationFrame(render)
    } else {
      cleanup()
      onFinish()
    }
  }

  // Render the original page before starting

  renderer.render(scene, camera)

  animationFrame =
    requestAnimationFrame(render)

  return cleanup
}

/* =====================================
   REACT PAGE TRANSITION COMPONENT
   ===================================== */

export default function PageTransition({
  children
}: Props) {
  const location = useLocation()

  const pageRef =
    useRef<HTMLDivElement>(null)

  const overlayRef =
    useRef<HTMLDivElement>(null)

  const stopAnimation =
    useRef<(() => void) | null>(null)

  const [isTurning, setIsTurning] =
    useState(false)

  const [displayedPage, setDisplayedPage] =
    useState({
      location,
      content: children
    })

  useLayoutEffect(() => {
    if (
      location.key ===
      displayedPage.location.key
    ) {
      return
    }

    let cancelled = false

    const nextPage = {
      location,
      content: children
    }

    async function startTransition() {
      const page = pageRef.current
      const overlay = overlayRef.current

      if (!page || !overlay) {
        setDisplayedPage(nextPage)
        return
      }

      stopAnimation.current?.()

      const oldIndex = pageOrder.indexOf(
        displayedPage.location.pathname
      )

      const newIndex = pageOrder.indexOf(
        location.pathname
      )

      const backward = newIndex < oldIndex

      const width =
        document.documentElement.clientWidth

      const height = window.innerHeight

      const scrollOffset = Math.max(
        0,
        -page.getBoundingClientRect().top
      )

      // High-resolution screenshot with
      // a texture size limit for performance

      const scale = Math.min(
        Math.max(
          window.devicePixelRatio || 1,
          2
        ),
        3,
        4096 / Math.max(width, height)
      )

      try {
        const snapshot = await html2canvas(
          page,
          {
            backgroundColor: '#100D0D',
            scale,
            useCORS: true,
            allowTaint: false,
            logging: false,
            width,
            height,
            x: 0,
            y: scrollOffset,
            imageTimeout: 5000
          }
        )

        if (cancelled) return

        overlay.classList.add(
          'script-3d-active'
        )

        stopAnimation.current = animatePage(
          overlay,
          snapshot,
          backward,
          () => {
            overlay.classList.remove(
              'script-3d-active'
            )

            setIsTurning(false)

            stopAnimation.current = null
          }
        )

        setIsTurning(true)
        setDisplayedPage(nextPage)

        window.scrollTo({
          top: 0,
          left: 0,
          behavior: 'instant'
        })

      } catch (error) {
        if (cancelled) return

        console.error(
          '3D page transition failed:',
          error
        )

        stopAnimation.current?.()

        overlay.replaceChildren()

        overlay.classList.remove(
          'script-3d-active'
        )

        setDisplayedPage(nextPage)
        setIsTurning(false)

        window.scrollTo({
          top: 0,
          left: 0,
          behavior: 'instant'
        })
      }
    }

    void startTransition()

    return () => {
      cancelled = true
    }

  }, [location, displayedPage.location.key])

  /* Prevent scrolling during the turn */

  useLayoutEffect(() => {
    if (!isTurning) return

    const previousOverflow =
      document.body.style.overflow

    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow =
        previousOverflow
    }
  }, [isTurning])

  /* Clean up GPU resources */

  useLayoutEffect(() => {
    return () => {
      stopAnimation.current?.()
    }
  }, [])

  return (
    <div className="script-3d-website">

      <div
        ref={pageRef}
        className="script-3d-current"
        inert={isTurning}
      >
        {
          location.key ===
          displayedPage.location.key
            ? children
            : displayedPage.content
        }
      </div>

      <div
        ref={overlayRef}
        className="script-3d-overlay"
        aria-hidden="true"
      />

    </div>
  )
}
