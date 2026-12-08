import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { BuildingCount } from '../campus'
import campus from '../data/campus.json'
import { prefersReducedMotion } from '../hooks/motion'

// Truman's campus in 3D, built from OpenStreetMap footprints (src/data/campus.json,
// metres: x east, z south). Heights are estimated from floor counts.
// One directional light casts every shadow; the hemisphere term only lifts the shadow side.

type Pt = number[]
type CampusData = {
  campus: Pt[]
  buildings: { h: number; p: Pt[]; n?: string; c?: number }[]
  roads: { w: number; p: Pt[] }[]
  fields: { k: string; n?: string | null; p: Pt[] }[]
}
const DATA = campus as CampusData

const COLOR = {
  sky: 0x0d1b3d, ground: 0x0f2048, lawn: 0x142a5b, road: 0x2a4179, path: 0x1d3368, field: 0x183b63,
  bldg: 0xe8ecf6, bldgOff: 0x2f4277, hot: 0xd9c9f5, found: 0x5fe3a1, lost: 0x93b5ff,
}

const shapeOf = (p: Pt[]) => {
  const s = new THREE.Shape()
  p.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)))
  return s
}

// Turns a 2D outline (lawn, parking lot) into a flat 3D shape lying at height y.
function flat(p: Pt[], y: number) {
  const g = new THREE.ShapeGeometry(shapeOf(p))
  g.rotateX(-Math.PI / 2)
  g.translate(0, y, 0)
  return g
}

// Builds one mesh of flat strips (roads and paths) of width w along each polyline, at height y.
function ribbons(lines: { w: number; p: Pt[] }[], y: number) {
  const pos: number[] = []
  const idx: number[] = []
  for (const { w, p } of lines) {
    for (let i = 0; i < p.length - 1; i++) {
      const [x1, z1] = p[i]
      const [x2, z2] = p[i + 1]
      const l = Math.hypot(x2 - x1, z2 - z1) || 1
      const nx = (-(z2 - z1) / l) * (w / 2)
      const nz = ((x2 - x1) / l) * (w / 2)
      const b = pos.length / 3
      pos.push(x1 + nx, y, z1 + nz, x1 - nx, y, z1 - nz, x2 + nx, y, z2 + nz, x2 - nx, y, z2 - nz)
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

const centroid = (p: Pt[]) => {
  let x = 0, z = 0
  for (const q of p) { x += q[0]; z += q[1] }
  return [x / p.length, z / p.length]
}
const area = (p: Pt[]) => Math.abs(p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1] }, 0) / 2)

/** Where a building's pin stands: centre of its largest footprint, just above the roof. */
function anchorFor(osm: string): THREE.Vector3 | null {
  const parts = DATA.buildings.filter((b) => b.n === osm)
  if (parts.length) {
    const big = parts.reduce((a, b) => (area(b.p) > area(a.p) ? b : a))
    const [x, z] = centroid(big.p)
    return new THREE.Vector3(x, big.h, z)
  }
  const field = DATA.fields.find((f) => f.n === osm)
  if (field) { const [x, z] = centroid(field.p); return new THREE.Vector3(x, 0, z) }
  return null
}

type Props = {
  counts: BuildingCount[]
  mode: 'hero' | 'map'
  /** Shifts the projection centre, as a fraction of the canvas: [right, down]. */
  shift?: [number, number]
  className?: string
}

// The three.js scene: Truman's real buildings from OpenStreetMap, with a pin on each building
// that has open tickets. Falls back to nothing if the browser has no WebGL.
export default function Campus3D({ counts, mode, shift = [0, 0], className }: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const key = counts.map((c) => `${c.building.osm}:${c.found}:${c.lost}`).join('|')

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' })
    } catch {
      host.classList.add('is-unavailable')
      return
    }
    const reduce = prefersReducedMotion()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.domElement.setAttribute('aria-hidden', 'true')
    host.prepend(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(COLOR.sky)
    scene.fog = mode === 'hero' ? new THREE.Fog(COLOR.sky, 900, 2500) : new THREE.Fog(COLOR.sky, 1300, 3300)

    const [cx, cz] = centroid(DATA.campus)
    const center = new THREE.Vector3(cx, 0, cz)
    const disposables: { dispose(): void }[] = []
    const mat = (color: number, basic = false) => {
      const m = basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0 })
      disposables.push(m)
      return m
    }
    const add = (g: THREE.BufferGeometry, m: THREE.Material, cast = false) => {
      disposables.push(g)
      const mesh = new THREE.Mesh(g, m)
      mesh.receiveShadow = true
      mesh.castShadow = cast
      scene.add(mesh)
      return mesh
    }

    // ground, lawn, fields, streets
    const ground = new THREE.PlaneGeometry(8000, 8000)
    ground.rotateX(-Math.PI / 2)
    ground.translate(cx, 0, cz)
    add(ground, mat(COLOR.ground))
    add(flat(DATA.campus, 0.2), mat(COLOR.lawn))
    if (DATA.fields.length) add(mergeGeometries(DATA.fields.map((f) => flat(f.p, 0.4))), mat(COLOR.field))
    add(ribbons(DATA.roads.filter((r) => r.w < 4), 0.5), mat(COLOR.path))
    add(ribbons(DATA.roads.filter((r) => r.w >= 4), 0.7), mat(COLOR.road))

    // buildings: on campus, on campus with open items, and the town around it
    const hot = new Set(counts.map((c) => c.building.osm))
    const groups: Record<'on' | 'hot' | 'off', THREE.BufferGeometry[]> = { on: [], hot: [], off: [] }
    for (const b of DATA.buildings) {
      const g = new THREE.ExtrudeGeometry(shapeOf(b.p), { depth: b.h, bevelEnabled: false })
      g.rotateX(-Math.PI / 2)
      groups[b.n && hot.has(b.n) ? 'hot' : b.c ? 'on' : 'off'].push(g)
    }
    ;(['on', 'hot', 'off'] as const).forEach((k) => {
      if (!groups[k].length) return
      const merged = mergeGeometries(groups[k])
      groups[k].forEach((g) => g.dispose())
      add(merged, mat(k === 'hot' ? COLOR.hot : k === 'on' ? COLOR.bldg : COLOR.bldgOff), true)
    })

    // pins: a thin beam with one head per kind of open item
    const pins: { head: THREE.Mesh; base: number; phase: number }[] = []
    const anchors: { el: HTMLElement; at: THREE.Vector3; width?: number }[] = []
    const beamGeo = new THREE.CylinderGeometry(1.3, 1.3, 1, 8)
    const headGeo = new THREE.SphereGeometry(7.5, 20, 14)
    disposables.push(beamGeo, headGeo)
    const foundMat = mat(COLOR.found, true)
    const lostMat = mat(COLOR.lost, true)
    const beamMat = mat(0xffffff, true)
    const labels = mode === 'map' ? document.createElement('div') : null
    if (labels) { labels.className = 'map3d-labels'; labels.setAttribute('aria-hidden', 'true'); host.append(labels) }
    counts.forEach((c, i) => {
      const at = anchorFor(c.building.osm)
      if (!at) return
      const top = at.y + 38
      const beam = new THREE.Mesh(beamGeo, beamMat)
      beam.scale.y = top - at.y
      beam.position.set(at.x, at.y + (top - at.y) / 2, at.z)
      scene.add(beam)
      const kinds = [c.found && foundMat, c.lost && lostMat].filter(Boolean) as THREE.Material[]
      kinds.forEach((m, k) => {
        const head = new THREE.Mesh(headGeo, m)
        const y = top + k * 17
        head.position.set(at.x, y, at.z)
        scene.add(head)
        pins.push({ head, base: y, phase: i * 0.9 + k * 0.4 })
      })
      if (labels) {
        const el = document.createElement('div')
        el.className = 'map3d-label'
        el.innerHTML = `<b></b>${c.found ? `<span class="n-found">${c.found}</span>` : ''}${c.lost ? `<span class="n-lost">${c.lost}</span>` : ''}`
        el.querySelector('b')!.textContent = c.building.short
        labels.append(el)
        anchors.push({ el, at: new THREE.Vector3(at.x, top + kinds.length * 17 + 6, at.z) })
      }
    })

    // the one light
    const sun = new THREE.DirectionalLight(0xffffff, 2.7)
    sun.position.set(cx - 520, 760, cz - 380)
    sun.target.position.copy(center)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -1100, right: 1100, top: 1100, bottom: -1100, near: 50, far: 2600 })
    sun.shadow.bias = -0.0004
    sun.shadow.normalBias = 0.6
    scene.add(sun, sun.target)
    scene.add(new THREE.HemisphereLight(0xa9b8e6, COLOR.sky, 0.55))

    // camera
    const camera = new THREE.PerspectiveCamera(mode === 'hero' ? 30 : 34, 1, 10, 6000)
    const radius = mode === 'hero' ? 1080 : 980
    const height = mode === 'hero' ? 520 : 760
    const startAngle = -0.55
    camera.position.set(cx + Math.sin(startAngle) * radius, height, cz + Math.cos(startAngle) * radius)
    camera.lookAt(center)

    let controls: OrbitControls | null = null
    if (mode === 'map') {
      controls = new OrbitControls(camera, renderer.domElement)
      controls.target.copy(center)
      controls.enableZoom = false
      controls.enablePan = false
      controls.enableDamping = true
      controls.minPolarAngle = 0.35
      controls.maxPolarAngle = 1.2
      controls.autoRotate = !reduce
      controls.autoRotateSpeed = 0.5
      controls.touches = { ONE: null as unknown as THREE.TOUCH, TWO: THREE.TOUCH.DOLLY_ROTATE }
      controls.addEventListener('start', () => { if (controls) controls.autoRotate = false })
      controls.update()
    }

    let w = 0, h = 0
    const resize = () => {
      w = host.clientWidth
      h = host.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      if (shift[0] || shift[1]) camera.setViewOffset(w, h, -shift[0] * w, -shift[1] * h, w, h)
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(() => { resize(); if (!running) draw(performance.now()) })
    ro.observe(host)

    const v = new THREE.Vector3()
    const draw = (now: number) => {
      const t = now / 1000
      if (mode === 'hero' && !reduce) {
        const a = startAngle + t * 0.035
        camera.position.set(cx + Math.sin(a) * radius, height, cz + Math.cos(a) * radius)
        camera.lookAt(center)
      }
      controls?.update()
      if (!reduce) for (const p of pins) p.head.position.y = p.base + Math.sin(t * 2.2 + p.phase) * 2.5
      renderer.render(scene, camera)
      // labels: nearest first; one that would overlap a label already placed waits its turn
      const placed: number[][] = []
      const order = anchors.map((a) => { v.copy(a.at).project(camera); return { a, x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, z: v.z } })
        .sort((p, q) => p.z - q.z)
      for (const { a, x, y, z } of order) {
        const lw = (a.width ||= a.el.offsetWidth), lh = 28
        const r = [x - lw / 2, y - lh, x + lw / 2, y]
        const free = z < 1 && r[0] > 4 && r[2] < w - 4 && r[1] > 34 && r[3] < h - 24 && !placed.some((o) => r[0] < o[2] + 4 && r[2] > o[0] - 4 && r[1] < o[3] + 3 && r[3] > o[1] - 3)
        if (free) placed.push(r)
        a.el.style.opacity = free ? '1' : '0'
        a.el.style.transform = `translate(${x - lw / 2}px, ${y - lh}px)`
      }
      host.classList.add('is-ready')
    }

    // animate only while on screen
    let raf = 0
    let running = false
    const loop = (now: number) => { draw(now); raf = requestAnimationFrame(loop) }
    const start = () => { if (!running) { running = true; raf = requestAnimationFrame(loop) } }
    const stop = () => { running = false; cancelAnimationFrame(raf) }
    const animated = !reduce || mode === 'map'
    let onScreen = true
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting
      if (onScreen && animated && !document.hidden) start(); else stop()
    })
    io.observe(host)
    const onVisibility = () => { if (document.hidden) stop(); else if (onScreen && animated) start() }
    document.addEventListener('visibilitychange', onVisibility)
    draw(performance.now())
    if (animated) start()

    return () => {
      stop()
      io.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      controls?.dispose()
      disposables.forEach((d) => d.dispose())
      renderer.dispose()
      renderer.domElement.remove()
      labels?.remove()
      host.classList.remove('is-ready')
    }
    // `key` stands in for `counts`; shift is fixed per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, mode])

  return <div ref={hostRef} className={`campus3d campus3d-${mode}${className ? ` ${className}` : ''}`} />
}
