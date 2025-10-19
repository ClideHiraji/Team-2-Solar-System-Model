import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import GUI from 'lil-gui'

// Canvas & Scene
const canvas = document.querySelector('canvas.webgl')
const scene = new THREE.Scene()

// Camera
const sizes = { width: window.innerWidth, height: window.innerHeight }
const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 1000)
camera.position.set(30, 20, 30)
scene.add(camera)

// Renderer
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

// Controls
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.dampingFactor = 0.05
controls.minDistance = 5
controls.maxDistance = 100

// Lights
scene.add(new THREE.AmbientLight(0xffffff, 0.2))

const sunLight = new THREE.PointLight(0xffffff, 2, 200)
sunLight.position.set(0, 0, 0)
scene.add(sunLight)

// Texture Loader
const textureLoader = new THREE.TextureLoader()

const applyTextureFilter = (texture) => {
  texture.minFilter = THREE.NearestFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = false
  return texture
}

const gui = new GUI()
const settings = {
  showOrbits: true,
  speed: 1
}

gui.add(settings, 'showOrbits').onChange((value) => {
  scene.children.forEach(child => {
    if (child.type === 'Line') {
      child.visible = value
    }
  })
})
 
gui.add(settings, 'speed').min(0.01).max(10).step(0.01).onChange((value) => {
  celestialBodies.forEach(body => {
    body.orbitSpeed *=  value
    body.rotationSpeed =  value
  })
  settings.speed = value
})


// Load all textures with filtering
const textures = {
  sun: applyTextureFilter(textureLoader.load('textures/sun/sunmap.jpg')),
  mercury: applyTextureFilter(textureLoader.load('textures/mercury/mercurymap.jpg')),
  mercuryBump: applyTextureFilter(textureLoader.load('textures/mercury/mercurybump.jpg')),
  venus: applyTextureFilter(textureLoader.load('textures/venus/venusmap.jpg')),
  venusBump: applyTextureFilter(textureLoader.load('textures/venus/venusbump.jpg')),
  earth: applyTextureFilter(textureLoader.load('textures/earth/earthmap1k.jpg')),
  earthBump: applyTextureFilter(textureLoader.load('textures/earth/earthbump1k.jpg')),
  earthSpec: applyTextureFilter(textureLoader.load('textures/earth/earthspec1k.jpg')),
  earthLights: applyTextureFilter(textureLoader.load('textures/earth/earthlights1k.jpg')),
  earthClouds: applyTextureFilter(textureLoader.load('textures/earth/earthcloudmaptrans.jpg')),
  mars: applyTextureFilter(textureLoader.load('textures/mars/mars_1k_color.jpg')),
  marsTopo: applyTextureFilter(textureLoader.load('textures/mars/mars_1k_topo.jpg')),
  marsNormal: applyTextureFilter(textureLoader.load('textures/mars/mars_1k_normal.jpg')),
  jupiter: applyTextureFilter(textureLoader.load('textures/jupiter/jupitermap.jpg')),
  saturn: applyTextureFilter(textureLoader.load('textures/saturn/saturnmap.jpg')),
  saturnRing: applyTextureFilter(textureLoader.load('textures/saturn/saturnringpattern.jpg')),
  saturnRingColor: applyTextureFilter(textureLoader.load('textures/saturn/saturnringcolor.jpg')),
  uranus: applyTextureFilter(textureLoader.load('textures/uranus/uranusmap.jpg')),
  uranusRing: applyTextureFilter(textureLoader.load('textures/uranus/uranusringcolour.jpg')),
  uranusRingTrans: applyTextureFilter(textureLoader.load('textures/uranus/uranusringtrans.jpg')),
  neptune: applyTextureFilter(textureLoader.load('textures/neptune/neptunemap.jpg')),
  pluto: applyTextureFilter(textureLoader.load('textures/pluto/plutomap1k.jpg')),
  plutoBump: applyTextureFilter(textureLoader.load('textures/pluto/plutobump1k.jpg')),
  moon: applyTextureFilter(textureLoader.load('textures/moon/moonmap1k.jpg')),
  moonBump: applyTextureFilter(textureLoader.load('textures/moon/moonbump1k.jpg'))
}

// Store all celestial bodies
const celestialBodies = []

// Function to create a planet
function createPlanet(name, size, distance, textures, config = {}) {
  const geometry = new THREE.SphereGeometry(size, 64, 64)
  
  let material
  if (config.isEmissive) {
    // For the Sun
    material = new THREE.MeshBasicMaterial({
      map: textures.map,
      emissive: 0xffffaa,
      emissiveIntensity: 1
    })
  } else if (textures.specular) {
    // For Earth with specular highlights
    material = new THREE.MeshPhongMaterial({
      map: textures.map,
      bumpMap: textures.bump,
      bumpScale: config.bumpScale || 0.05,
      specularMap: textures.specular,
      specular: new THREE.Color(0x333333),
      shininess: 15
    })
  } else if (textures.normal) {
    // Planets with normal maps (Mars)
    material = new THREE.MeshStandardMaterial({
      map: textures.map,
      normalMap: textures.normal,
      displacementMap: textures.displacement,
      displacementScale: config.displacementScale || 0.1,
      roughness: 0.8,
      metalness: 0.1
    })
  } else if (textures.bump) {
    // Planets with bump maps
    material = new THREE.MeshStandardMaterial({
      map: textures.map,
      bumpMap: textures.bump,
      bumpScale: config.bumpScale || 0.02,
      roughness: 0.8,
      metalness: 0.1
    })
  } else {
    // Simple planets
    material = new THREE.MeshStandardMaterial({
      map: textures.map,
      roughness: 0.7,
      metalness: 0.1
    })
  }
  
  const mesh = new THREE.Mesh(geometry, material)
  
  // Create orbit container
  const orbitContainer = new THREE.Object3D()
  mesh.position.x = distance
  orbitContainer.add(mesh)
  scene.add(orbitContainer)
  
  const body = {
    name,
    mesh,
    orbitContainer,
    distance,
    size,
    orbitSpeed: config.orbitSpeed || 0.01,
    rotationSpeed: config.rotationSpeed || 0.01,
    extras: []
  }
  
  // Add clouds for Earth
  if (textures.clouds) {
    const cloudMaterial = new THREE.MeshLambertMaterial({
      map: textures.clouds,
      transparent: true,
      opacity: 0.4
    })
    const cloudMesh = new THREE.Mesh(geometry, cloudMaterial)
    cloudMesh.scale.set(1.01, 1.01, 1.01)
    mesh.add(cloudMesh)
    body.extras.push({ mesh: cloudMesh, rotationSpeed: 0.008 })
  }
  
  // Add night lights for Earth
  if (textures.lights) {
    const nightMaterial = new THREE.MeshBasicMaterial({
      map: textures.lights,
      blending: THREE.AdditiveBlending,
      transparent: true
    })
    const nightMesh = new THREE.Mesh(geometry, nightMaterial)
    mesh.add(nightMesh)
  }
  
  // Add rings with enhanced visibility
  if (textures.ring || textures.ringColor) {
    const innerR = size * 1.3;
    const outerR = size * 2.5;
    const ringGeo = new THREE.RingGeometry(innerR, outerR, 128, 32);
    const pos = ringGeo.attributes.position;
    const uv = ringGeo.attributes.uv;

    for (let i = 0; i < uv.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const dist = Math.sqrt(x*x + y*y);
      const t = (dist - innerR) / (outerR - innerR);
      uv.setXY(i, t, 0.5);
    }

    const ringMat = new THREE.MeshBasicMaterial({
      map: textures.ringColor || textures.ring,
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide,
      alphaTest: 0.1,
      opacity: 0.5
    });

    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.rotation.z = config.ringTilt || 1;
    mesh.add(ringMesh);

    console.log(`${name} ring added:`, ringMesh);
  }
  
  celestialBodies.push(body)
  return body
}

// Create the Sun
createPlanet('Sun', 3, 0, { map: textures.sun }, { 
  isEmissive: true, 
  rotationSpeed: 0.004,
  orbitSpeed: 0 
})

// Create all planets with realistic relative distances (scaled down)
createPlanet('Mercury', 0.4, 6, { 
  map: textures.mercury, 
  bump: textures.mercuryBump 
}, { 
  bumpScale: 0.02, 
  rotationSpeed: 0.004, 
  orbitSpeed: 0.04 
})

createPlanet('Venus', 0.9, 9, { 
  map: textures.venus, 
  bump: textures.venusBump 
}, { 
  bumpScale: 0.03, 
  rotationSpeed: -0.002, 
  orbitSpeed: 0.015 
})

const earth = createPlanet('Earth', 1, 13, { 
  map: textures.earth, 
  bump: textures.earthBump,
  specular: textures.earthSpec,
  clouds: textures.earthClouds,
  lights: textures.earthLights
}, { 
  bumpScale: 0.05, 
  rotationSpeed: 0.01, 
  orbitSpeed: 0.01 
})

// Add Moon to Earth
const moonGeometry = new THREE.SphereGeometry(0.27, 32, 32)
const moonMaterial = new THREE.MeshStandardMaterial({
  map: textures.moon,
  bumpMap: textures.moonBump,
  bumpScale: 0.02
})
const moonMesh = new THREE.Mesh(moonGeometry, moonMaterial)
const moonOrbitContainer = new THREE.Object3D()
moonMesh.position.x = 2
moonOrbitContainer.add(moonMesh)
earth.mesh.add(moonOrbitContainer)
earth.extras.push({ 
  mesh: moonMesh, 
  orbitContainer: moonOrbitContainer, 
  rotationSpeed: 0.02,
  orbitSpeed: 0.1
})

createPlanet('Mars', 0.5, 18, { 
  map: textures.mars, 
  normal: textures.marsNormal,
  displacement: textures.marsTopo
}, { 
  displacementScale: 0.05, 
  rotationSpeed: 0.01, 
  orbitSpeed: 0.008 
})

createPlanet('Jupiter', 2.5, 28, { 
  map: textures.jupiter 
}, { 
  rotationSpeed: 0.02, 
  orbitSpeed: 0.002 
})

createPlanet('Saturn', 2.1, 38, { 
  map: textures.saturn,
  ring: textures.saturnRing,
  ringColor: textures.saturnRingColor
}, { 
  rotationSpeed: 0.018, 
  orbitSpeed: 0.0009,
  ringOpacity: 0.9,
  ringTilt: 0.3
})

createPlanet('Uranus', 1.5, 48, { 
  map: textures.uranus,
  ring: textures.uranusRing,
  ringTrans: textures.uranusRingTrans
}, { 
  rotationSpeed: 0.012, 
  orbitSpeed: 0.0004,
  ringOpacity: 2,
  ringTilt: Math.PI / 2
})

createPlanet('Neptune', 1.5, 56, { 
  map: textures.neptune 
}, { 
  rotationSpeed: 0.011, 
  orbitSpeed: 0.0001 
})

createPlanet('Pluto', 0.3, 64, { 
  map: textures.pluto, 
  bump: textures.plutoBump 
}, { 
  bumpScale: 0.02, 
  rotationSpeed: 0.008, 
  orbitSpeed: 0.00007 
})

// Add orbital paths
celestialBodies.forEach(body => {
  if (body.distance > 0) {
    const curve = new THREE.EllipseCurve(
      0, 0,
      body.distance, body.distance,
      0, 2 * Math.PI,
      false,
      0
    )
    const points = curve.getPoints(100)
    const geometry = new THREE.BufferGeometry().setFromPoints(points)
    const material = new THREE.LineBasicMaterial({ 
      color: 'white',
      transparent: true,
      opacity: 0.3
    })
    const ellipse = new THREE.Line(geometry, material)
    ellipse.rotation.x = Math.PI / 2
    scene.add(ellipse)
  }
})

// Add starfield background
const starsGeometry = new THREE.BufferGeometry()
const starsMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.7 })
const starsVertices = []
for (let i = 0; i < 10000; i++) {
  const x = (Math.random() - 0.5) * 2000
  const y = (Math.random() - 0.5) * 2000
  const z = (Math.random() - 0.5) * 2000
  starsVertices.push(x, y, z)
}
starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starsVertices, 3))
const stars = new THREE.Points(starsGeometry, starsMaterial)
scene.add(stars)

// Resize Handling
window.addEventListener('resize', () => {
  sizes.width = window.innerWidth
  sizes.height = window.innerHeight
  camera.aspect = sizes.width / sizes.height
  camera.updateProjectionMatrix()
  renderer.setSize(sizes.width, sizes.height)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

// Animation Loop
const clock = new THREE.Clock()

const tick = () => {
  const elapsedTime = clock.getElapsedTime()
  
  // Animate each celestial body
  celestialBodies.forEach(body => {
    // Orbit around the sun
    body.orbitContainer.rotation.y = elapsedTime * body.orbitSpeed
    
    // Rotate the planet itself
    body.mesh.rotation.y = elapsedTime * body.rotationSpeed
    
    // Animate extras (clouds, moons, etc.)
    body.extras.forEach(extra => {
      if (extra.orbitContainer) {
        // For moons orbiting planets
        extra.orbitContainer.rotation.y = elapsedTime * extra.orbitSpeed
      }
      if (extra.rotationSpeed) {
        extra.mesh.rotation.y = elapsedTime * extra.rotationSpeed
      }
    })
  })
  
  controls.update()
  renderer.render(scene, camera)
  requestAnimationFrame(tick)
}

tick()

// Debug console output
console.log('Solar system initialized with', celestialBodies.length, 'bodies')
