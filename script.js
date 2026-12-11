/**
 * Galaxy Love — visualisasi galaksi interaktif dengan Three.js.
 *
 * Alur singkat:
 *  1. Siapkan scene, kamera, renderer, dan kontrol.
 *  2. Bangun galaksi (partikel spiral), nebula, bintang, dan foto-foto hati.
 *  3. Buat planet pusat + cincin teks yang mengelilinginya.
 *  4. Klik planet -> animasi kamera masuk dan musik dimulai (lihat index.html).
 *
 * Catatan atribusi: proyek ini turunan dari "Galaxy-love" karya Miko-Ard.
 * Lihat README.md untuk detailnya.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ==========================================================================
 * KONFIGURASI — ubah bagian ini untuk personalisasi
 * ========================================================================== */

// Teks yang berputar di cincin sekeliling planet (satu item = satu cincin).
const RING_TEXTS = [
  'Galaxy of love From ...', // cincin 1: ganti "..." dengan namamu
  'I love you',              // cincin 2
  '♡Happy Girlfriend day♡',  // cincin 3
  '01/08/2025',              // cincin 4: tanggal spesial
  ...(window.dataCCD?.data?.ringTexts ?? []),
];

// Teks petunjuk yang melayang di atas planet sebelum diklik.
const HINT_TEXT = 'Happy Girlfriend Day!';

// Foto yang ditampilkan sebagai partikel hati (letakkan di folder images/).
const DEFAULT_HEART_IMAGES = ['images/img1.jpg', 'images/img2.jpg'];

const PLANET_RADIUS = 10;

const galaxyParameters = {
  count: 100000,
  arms: 6,
  radius: 100,
  spin: 0.5,
  randomness: 0.2,
  randomnessPower: 20,
  insideColor: new THREE.Color(0xd63ed6),
  outsideColor: new THREE.Color(0x48b8b8),
};

/* ==========================================================================
 * Scene, kamera, renderer, kontrol
 * ========================================================================== */

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x000000, 0.0015);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100000);
camera.position.set(0, 20, 30);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('container').appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.5;
controls.enabled = false; // baru aktif setelah animasi kamera selesai
controls.enablePan = false;
controls.minDistance = 15;
controls.maxDistance = 300;
controls.zoomSpeed = 0.3;
controls.rotateSpeed = 0.3;
controls.target.set(0, 0, 0);
controls.update();

/* ==========================================================================
 * Cahaya pendar (glow) & nebula
 * ========================================================================== */

/** Membuat sprite bercahaya dengan gradien radial. */
function createGlowSprite(color, size = 128, opacity = 0.55) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const material = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Sprite(material);
}

const centralGlow = createGlowSprite('rgba(255,255,255,0.8)', 156, 0.25);
centralGlow.scale.set(8, 8, 1);
centralGlow.name = 'main-glow';
scene.add(centralGlow);

// Awan nebula berwarna acak di sekitar galaksi.
for (let i = 0; i < 15; i++) {
  const hue = Math.random() * 360;
  const nebula = createGlowSprite(`hsla(${hue}, 80%, 50%, 0.6)`, 256);
  nebula.scale.set(100, 100, 1);
  nebula.position.set(
    (Math.random() - 0.5) * 175,
    (Math.random() - 0.5) * 175,
    (Math.random() - 0.5) * 175
  );
  scene.add(nebula);
}

/* ==========================================================================
 * Galaksi utama (partikel spiral)
 * ========================================================================== */

const heartImages = [
  ...(window.dataCCD?.data?.heartImages ?? []),
  ...DEFAULT_HEART_IMAGES,
];
const numGroups = heartImages.length;

// Semakin banyak foto, semakin sedikit partikel per foto agar tetap ringan.
const MAX_DENSITY = 50000;
const MIN_DENSITY = 2000;
const MAX_GROUPS_FOR_SCALE = 14;

let pointsPerGroup;
if (numGroups <= 1) {
  pointsPerGroup = MAX_DENSITY;
} else if (numGroups >= MAX_GROUPS_FOR_SCALE) {
  pointsPerGroup = MIN_DENSITY;
} else {
  const t = (numGroups - 1) / (MAX_GROUPS_FOR_SCALE - 1);
  pointsPerGroup = Math.floor(MAX_DENSITY * (1 - t) + MIN_DENSITY * t);
}
if (pointsPerGroup * numGroups > galaxyParameters.count) {
  pointsPerGroup = Math.floor(galaxyParameters.count / numGroups);
}

(function buildGalaxy() {
  const positions = new Float32Array(galaxyParameters.count * 3);
  const colors = new Float32Array(galaxyParameters.count * 3);
  const colorInner = new THREE.Color(0xff66ff);
  const colorOuter = new THREE.Color(0x66ffff);
  const mixed = new THREE.Color();
  let pointIdx = 0;

  for (let i = 0; i < galaxyParameters.count; i++) {
    const radius = Math.pow(Math.random(), galaxyParameters.randomnessPower) * galaxyParameters.radius;
    // Bagian tengah dikosongkan sebagian agar planet terlihat jelas.
    if (radius < 30 && Math.random() < 0.8) continue;

    const branchAngle = (i % galaxyParameters.arms) / galaxyParameters.arms * Math.PI * 2;
    const totalAngle = branchAngle + radius * galaxyParameters.spin;

    const randomX = (Math.random() - 0.5) * galaxyParameters.randomness * radius;
    const randomY = (Math.random() - 0.5) * galaxyParameters.randomness * radius * 1.2;
    const randomZ = (Math.random() - 0.5) * galaxyParameters.randomness * radius;

    const i3 = pointIdx * 3;
    positions[i3] = Math.cos(totalAngle) * radius + randomX;
    positions[i3 + 1] = randomY;
    positions[i3 + 2] = Math.sin(totalAngle) * radius + randomZ;

    mixed.copy(colorInner).lerp(colorOuter, radius / galaxyParameters.radius);
    mixed.multiplyScalar(0.7 + 0.3 * Math.random());
    colors[i3] = mixed.r;
    colors[i3 + 1] = mixed.g;
    colors[i3 + 2] = mixed.b;

    pointIdx++;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions.slice(0, pointIdx * 3), 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors.slice(0, pointIdx * 3), 3));

  // Shader kustom; `color` disuplai otomatis oleh three.js karena vertexColors: true.
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0.0 },
      uSize: { value: 50.0 * renderer.getPixelRatio() },
      uRippleTime: { value: -1.0 },
      uRippleSpeed: { value: 40.0 },
      uRippleWidth: { value: 20.0 },
    },
    vertexShader: `
      uniform float uSize;
      uniform float uTime;
      uniform float uRippleTime;
      uniform float uRippleSpeed;
      uniform float uRippleWidth;

      varying vec3 vColor;

      void main() {
        vColor = color;
        vec4 modelPosition = modelMatrix * vec4(position, 1.0);

        // Efek gelombang: partikel yang dilewati gelombang menjadi lebih terang.
        if (uRippleTime > 0.0) {
          float rippleRadius = (uTime - uRippleTime) * uRippleSpeed;
          float particleDist = length(modelPosition.xyz);
          float strength = 1.0 - smoothstep(rippleRadius - uRippleWidth, rippleRadius + uRippleWidth, particleDist);
          strength *= smoothstep(rippleRadius + uRippleWidth, rippleRadius - uRippleWidth, particleDist);
          if (strength > 0.0) {
            vColor += vec3(strength * 2.0);
          }
        }

        vec4 viewPosition = viewMatrix * modelPosition;
        gl_Position = projectionMatrix * viewPosition;
        // Partikel mengecil saat menjauh dari kamera.
        gl_PointSize = uSize / -viewPosition.z;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        // Bentuk partikel bulat, bukan kotak.
        float dist = length(gl_PointCoord - vec2(0.5));
        if (dist > 0.5) discard;
        gl_FragColor = vec4(vColor, 1.0);
      }
    `,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    vertexColors: true,
  });

  scene.add(new THREE.Points(geometry, material));
})();

/* ==========================================================================
 * Partikel foto (hati) — setiap foto menjadi satu kelompok partikel
 * ========================================================================== */

/** Membuat tekstur foto dengan sudut membulat di atas kanvas persegi. */
function createPhotoTexture(image, size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Pertahankan rasio aspek foto di dalam kanvas persegi.
  const aspectRatio = image.width / image.height;
  let drawWidth, drawHeight, offsetX, offsetY;
  if (aspectRatio > 1) {
    drawWidth = size;
    drawHeight = size / aspectRatio;
    offsetX = 0;
    offsetY = (size - drawHeight) / 2;
  } else {
    drawHeight = size;
    drawWidth = size * aspectRatio;
    offsetX = (size - drawWidth) / 2;
    offsetY = 0;
  }

  const r = size * 0.1; // radius sudut
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(offsetX + r, offsetY);
  ctx.lineTo(offsetX + drawWidth - r, offsetY);
  ctx.arcTo(offsetX + drawWidth, offsetY, offsetX + drawWidth, offsetY + r, r);
  ctx.lineTo(offsetX + drawWidth, offsetY + drawHeight - r);
  ctx.arcTo(offsetX + drawWidth, offsetY + drawHeight, offsetX + drawWidth - r, offsetY + drawHeight, r);
  ctx.lineTo(offsetX + r, offsetY + drawHeight);
  ctx.arcTo(offsetX, offsetY + drawHeight, offsetX, offsetY + drawHeight - r, r);
  ctx.lineTo(offsetX, offsetY + r);
  ctx.arcTo(offsetX, offsetY, offsetX + r, offsetY, r);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
  ctx.restore();

  return new THREE.CanvasTexture(canvas);
}

for (let group = 0; group < numGroups; group++) {
  const groupPositions = new Float32Array(pointsPerGroup * 3);
  const colorsNear = new Float32Array(pointsPerGroup * 3);
  const colorsFar = new Float32Array(pointsPerGroup * 3);
  let validPointCount = 0;

  for (let i = 0; i < pointsPerGroup; i++) {
    const radius = Math.pow(Math.random(), galaxyParameters.randomnessPower) * galaxyParameters.radius;
    if (radius < 30) continue; // lewati bagian tengah (area planet)

    const idx = validPointCount * 3;
    const globalIdx = group * pointsPerGroup + i;
    const branchAngle = (globalIdx % galaxyParameters.arms) / galaxyParameters.arms * Math.PI * 2;
    const totalAngle = branchAngle + radius * galaxyParameters.spin;

    const randomX = (Math.random() - 0.5) * galaxyParameters.randomness * radius;
    const randomY = (Math.random() - 0.5) * galaxyParameters.randomness * radius * 0.5;
    const randomZ = (Math.random() - 0.5) * galaxyParameters.randomness * radius;

    groupPositions[idx] = Math.cos(totalAngle) * radius + randomX;
    groupPositions[idx + 1] = randomY;
    groupPositions[idx + 2] = Math.sin(totalAngle) * radius + randomZ;

    // Dekat kamera: putih (foto tampil apa adanya). Jauh: gradasi ungu -> tosca.
    colorsNear[idx] = colorsNear[idx + 1] = colorsNear[idx + 2] = 1;

    const colorFar = galaxyParameters.insideColor.clone();
    colorFar.lerp(galaxyParameters.outsideColor, radius / galaxyParameters.radius);
    colorFar.multiplyScalar(0.7 + 0.3 * Math.random());
    colorsFar[idx] = colorFar.r;
    colorsFar[idx + 1] = colorFar.g;
    colorsFar[idx + 2] = colorFar.b;

    validPointCount++;
  }

  if (validPointCount === 0) continue;

  const makeGeometry = (colorArray) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(groupPositions.slice(0, validPointCount * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(colorArray.slice(0, validPointCount * 3), 3));
    return g;
  };
  const geometryNear = makeGeometry(colorsNear);
  const geometryFar = makeGeometry(colorsFar);

  // Pusatkan geometri pada titik tengah kelompok, lalu geser objek ke posisi aslinya.
  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < validPointCount; i++) {
    cx += groupPositions[i * 3];
    cy += groupPositions[i * 3 + 1];
    cz += groupPositions[i * 3 + 2];
  }
  cx /= validPointCount;
  cy /= validPointCount;
  cz /= validPointCount;
  geometryNear.translate(-cx, -cy, -cz);
  geometryFar.translate(-cx, -cy, -cz);
  geometryFar.computeBoundingSphere();

  const img = new window.Image();
  img.crossOrigin = 'Anonymous';
  img.onerror = () => console.warn(`Gagal memuat gambar: ${heartImages[group]}`);
  img.onload = () => {
    const texture = createPhotoTexture(img, 256);

    const materialNear = new THREE.PointsMaterial({
      size: 1.8,
      map: texture,
      transparent: false,
      alphaTest: 0.2,
      depthWrite: true,
      depthTest: true,
      blending: THREE.NormalBlending,
      vertexColors: true,
    });
    const materialFar = new THREE.PointsMaterial({
      size: 1.8,
      map: texture,
      transparent: true,
      alphaTest: 0.2,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
    });

    const points = new THREE.Points(geometryFar, materialFar);
    points.position.set(cx, cy, cz);
    // Disimpan agar bisa ditukar (dekat/jauh) di loop animasi.
    points.userData = { materialNear, geometryNear, materialFar, geometryFar };
    scene.add(points);
  };
  img.src = heartImages[group];
}

/* ==========================================================================
 * Bintang latar & bintang jatuh
 * ========================================================================== */

scene.add(new THREE.AmbientLight(0xffffff, 0.2));

const starCount = 20000;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starPositions.length; i++) {
  starPositions[i] = (Math.random() - 0.5) * 900;
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));

const starField = new THREE.Points(
  starGeometry,
  new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.7,
    transparent: false,
    depthWrite: false,
  })
);
starField.name = 'starfield';
starField.renderOrder = 999;
scene.add(starField);

// Sebelum diklik hanya 10% bintang yang tampil; sisanya muncul setelah intro.
starField.geometry.setDrawRange(0, Math.floor(starCount * 0.1));

const shootingStars = [];

/** Kurva bezier acak sebagai lintasan bintang jatuh. */
function createRandomCurve() {
  const start = new THREE.Vector3(-200 + Math.random() * 100, -100 + Math.random() * 200, -100 + Math.random() * 200);
  const end = new THREE.Vector3(600 + Math.random() * 200, start.y + (-100 + Math.random() * 200), start.z + (-100 + Math.random() * 200));
  const c1 = new THREE.Vector3(start.x + 200 + Math.random() * 100, start.y + (-50 + Math.random() * 100), start.z + (-50 + Math.random() * 100));
  const c2 = new THREE.Vector3(end.x - 200 + Math.random() * 100, end.y + (-50 + Math.random() * 100), end.z + (-50 + Math.random() * 100));
  return new THREE.CubicBezierCurve3(start, c1, c2, end);
}

function createShootingStar() {
  const trailLength = 100;

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(2, 32, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    })
  );

  // Lingkaran cahaya di sekitar kepala bintang.
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(3, 32, 32),
    new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        uniform float time;
        void main() {
          float intensity = pow(0.7 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
          gl_FragColor = vec4(1.0, 1.0, 1.0, intensity * (0.8 + sin(time * 5.0) * 0.2));
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
    })
  );
  head.add(glow);

  const curve = createRandomCurve();
  const trailPoints = [];
  for (let i = 0; i < trailLength; i++) {
    trailPoints.push(curve.getPoint(i / (trailLength - 1)));
  }
  const trail = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(trailPoints),
    new THREE.LineBasicMaterial({ color: 0x99eaff, transparent: true, opacity: 0.7 })
  );

  const group = new THREE.Group();
  group.add(head, trail);
  group.userData = {
    curve,
    progress: 0,
    speed: 0.001 + Math.random() * 0.001,
    life: 0,
    maxLife: 300,
    head,
    trail,
    trailLength,
    trailPoints,
  };
  scene.add(group);
  shootingStars.push(group);
}

/** Memperbarui posisi, ekor, dan transparansi semua bintang jatuh. */
function updateShootingStars(time) {
  for (let i = shootingStars.length - 1; i >= 0; i--) {
    const star = shootingStars[i];
    const data = star.userData;
    data.life++;

    // Fade-in 30 frame pertama, fade-out 30 frame terakhir.
    let opacity = 1.0;
    if (data.life < 30) {
      opacity = data.life / 30;
    } else if (data.life > data.maxLife - 30) {
      opacity = Math.max(0, (data.maxLife - data.life) / 30);
    }

    data.progress += data.speed;
    if (data.progress > 1) {
      scene.remove(star);
      shootingStars.splice(i, 1);
      continue;
    }

    const currentPos = data.curve.getPoint(data.progress);
    star.position.copy(currentPos);
    data.head.material.opacity = opacity;
    data.head.children[0].material.uniforms.time.value = time;

    data.trailPoints[0].copy(currentPos);
    for (let j = 1; j < data.trailLength; j++) {
      const trailProgress = Math.max(0, data.progress - j * 0.01);
      data.trailPoints[j].copy(data.curve.getPoint(trailProgress));
    }
    data.trail.geometry.setFromPoints(data.trailPoints);
    data.trail.material.opacity = opacity * 0.7;
  }

  // Munculkan bintang jatuh baru secara acak (maksimal 3 sekaligus).
  if (shootingStars.length < 3 && Math.random() < 0.02) {
    createShootingStar();
  }
}

/* ==========================================================================
 * Planet pusat
 * ========================================================================== */

/** Tekstur planet prosedural: gradasi pastel + bercak warna + goresan. */
function createPlanetTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createRadialGradient(size / 2, size / 2, size / 8, size / 2, size / 2, size / 2);
  gradient.addColorStop(0.00, '#f8bbd0');
  gradient.addColorStop(0.12, '#f48fb1');
  gradient.addColorStop(0.22, '#f06292');
  gradient.addColorStop(0.35, '#ffffff');
  gradient.addColorStop(0.50, '#e1aaff');
  gradient.addColorStop(0.62, '#a259f7');
  gradient.addColorStop(0.75, '#b2ff59');
  gradient.addColorStop(1.00, '#3fd8c7');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  // Bercak warna acak.
  const spotColors = ['#f8bbd0', '#f8bbd0', '#f48fb1', '#f48fb1', '#f06292', '#f06292', '#ffffff', '#e1aaff', '#a259f7', '#b2ff59'];
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const radius = 30 + Math.random() * 120;
    const color = spotColors[Math.floor(Math.random() * spotColors.length)];
    const spot = ctx.createRadialGradient(x, y, 0, x, y, radius);
    spot.addColorStop(0, color + 'cc');
    spot.addColorStop(1, color + '00');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, size, size);
  }

  // Goresan awan melengkung.
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(Math.random() * size, Math.random() * size);
    ctx.bezierCurveTo(
      Math.random() * size, Math.random() * size,
      Math.random() * size, Math.random() * size,
      Math.random() * size, Math.random() * size
    );
    ctx.strokeStyle = `rgba(180, 120, 200, ${0.12 + Math.random() * 0.18})`;
    ctx.lineWidth = 8 + Math.random() * 18;
    ctx.stroke();
  }

  // Haluskan sedikit (jika browser mendukung ctx.filter).
  if (ctx.filter !== undefined) {
    ctx.filter = 'blur(2px)';
    ctx.drawImage(canvas, 0, 0);
    ctx.filter = 'none';
  }

  return new THREE.CanvasTexture(canvas);
}

const planet = new THREE.Mesh(
  new THREE.SphereGeometry(PLANET_RADIUS, 48, 48),
  new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0.0 },
      baseTexture: { value: createPlanetTexture() },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    // Memutar-mutar UV supaya permukaan planet terlihat seperti badai.
    fragmentShader: `
      uniform float time;
      uniform sampler2D baseTexture;
      varying vec2 vUv;
      void main() {
        vec2 uv = vUv;
        float angle = length(uv - vec2(0.5)) * 3.0;
        float twist = sin(angle * 3.0 + time) * 0.1;
        uv.x += twist * sin(time * 0.5);
        uv.y += twist * cos(time * 0.5);
        vec4 texColor = texture2D(baseTexture, uv);
        float noise = sin(uv.x * 10.0 + time) * sin(uv.y * 10.0 + time) * 0.1;
        texColor.rgb += noise * vec3(0.8, 0.4, 0.2);
        gl_FragColor = texColor;
      }
    `,
  })
);
planet.name = 'main-planet';
scene.add(planet);

// Atmosfer ungu tipis di sekeliling planet (dibuat sekali saja).
planet.add(
  new THREE.Mesh(
    new THREE.SphereGeometry(PLANET_RADIUS * 1.05, 48, 48),
    new THREE.ShaderMaterial({
      uniforms: { glowColor: { value: new THREE.Color(0xe0b3ff) } },
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        uniform vec3 glowColor;
        void main() {
          float intensity = pow(0.7 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
          gl_FragColor = vec4(glowColor, 1.0) * intensity;
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
    })
  )
);

/* ==========================================================================
 * Cincin teks di sekeliling planet
 * ========================================================================== */

const textRings = [];

function createTextRings() {
  const numRings = RING_TEXTS.length;
  const baseRingRadius = PLANET_RADIUS * 1.1;
  const ringSpacing = 5;

  const textureHeight = 150;
  const fontSize = Math.max(130, 0.8 * textureHeight);
  const fontSpec = `bold ${fontSize}px Arial, sans-serif`;
  const measureCtx = document.createElement('canvas').getContext('2d');
  measureCtx.font = fontSpec;

  for (let i = 0; i < numRings; i++) {
    const ringRadius = baseRingRadius + i * ringSpacing;

    // Ulang teks sampai menutupi seluruh keliling cincin.
    const segment = RING_TEXTS[i] + '   ';
    const segmentWidth = measureCtx.measureText(segment).width;
    const circumferenceWidth = 2 * Math.PI * ringRadius * 180;
    const repeatCount = Math.max(1, Math.ceil(circumferenceWidth / segmentWidth));
    const fullText = segment.repeat(repeatCount);
    const textureWidth = Math.max(1, segmentWidth * repeatCount);

    const textCanvas = document.createElement('canvas');
    textCanvas.width = Math.ceil(textureWidth);
    textCanvas.height = textureHeight;
    const ctx = textCanvas.getContext('2d');
    ctx.font = fontSpec;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // Garis tepi bercahaya ungu.
    ctx.shadowColor = '#e0b3ff';
    ctx.shadowBlur = 18;
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#fff';
    ctx.strokeText(fullText, 0, textureHeight * 0.82);

    // Isi teks putih dengan cahaya pink.
    ctx.shadowColor = '#ffb3de';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#fff';
    ctx.fillText(fullText, 0, textureHeight * 0.84);

    const ringTexture = new THREE.CanvasTexture(textCanvas);
    ringTexture.wrapS = THREE.RepeatWrapping;
    ringTexture.repeat.x = textureWidth / circumferenceWidth;
    ringTexture.needsUpdate = true;

    const textRingMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(ringRadius, ringRadius, 1, 128, 1, true),
      new THREE.MeshBasicMaterial({
        map: ringTexture,
        transparent: true,
        side: THREE.DoubleSide,
        alphaTest: 0.01,
        opacity: 1,
        depthWrite: false,
      })
    );
    textRingMesh.rotation.y = Math.PI / 2;

    const ringGroup = new THREE.Group();
    ringGroup.add(textRingMesh);
    ringGroup.userData = {
      isTextRing: true,
      angleOffset: 0.15 * Math.PI * 0.5,
      speed: 0.00225, // kecepatan putar per frame
    };
    ringGroup.rotation.x = (i / numRings) * Math.PI;
    scene.add(ringGroup);
    textRings.push(ringGroup);
  }
}

createTextRings();

/** Memutar setiap cincin dan membuatnya berdenyut (opacity naik-turun). */
function updateTextRings(time) {
  textRings.forEach((ringGroup, index) => {
    const data = ringGroup.userData;
    data.angleOffset += data.speed;

    ringGroup.rotation.x = (index / textRings.length) * Math.PI;
    ringGroup.rotation.y = data.angleOffset;

    const pulse = (Math.sin(time * 1.5 + index) + 1) / 2;
    const textMesh = ringGroup.children[0];
    if (textMesh?.material) {
      textMesh.material.opacity = 0.7 + pulse * 0.3;
    }
  });
}

/* ==========================================================================
 * Petunjuk "klik planet" (ikon kursor + teks)
 * ========================================================================== */

let introStarted = false;
let fadeOpacity = 0.1;
let fadeInProgress = false;

let hintIcon;
let hintText;

function createHintIcon() {
  hintIcon = new THREE.Group();
  hintIcon.name = 'hint-icon-group';
  scene.add(hintIcon);

  // Bentuk panah kursor.
  const h = 1.5;
  const w = h * 0.5;
  const cursorShape = new THREE.Shape();
  cursorShape.moveTo(0, 0);
  cursorShape.lineTo(-w * 0.4, -h * 0.7);
  cursorShape.lineTo(-w * 0.25, -h * 0.7);
  cursorShape.lineTo(-w * 0.5, -h);
  cursorShape.lineTo(w * 0.5, -h);
  cursorShape.lineTo(w * 0.25, -h * 0.7);
  cursorShape.lineTo(w * 0.4, -h * 0.7);
  cursorShape.closePath();

  const shapeGeometry = new THREE.ShapeGeometry(cursorShape);
  const shapeMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const backgroundMesh = new THREE.Mesh(shapeGeometry, shapeMaterial);
  const foregroundMesh = new THREE.Mesh(shapeGeometry, shapeMaterial);
  foregroundMesh.scale.set(0.8, 0.8, 1);
  foregroundMesh.position.z = 0.01;

  const cursorVisuals = new THREE.Group();
  cursorVisuals.add(backgroundMesh, foregroundMesh);
  cursorVisuals.position.y = h / 2;
  cursorVisuals.rotation.x = Math.PI / 2;

  // Cincin denyut di bawah kursor.
  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(1.8, 2.0, 32),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
  );
  ringMesh.rotation.x = Math.PI / 2;
  hintIcon.userData.ringMesh = ringMesh;

  hintIcon.add(cursorVisuals, ringMesh);
  hintIcon.position.set(1.5, 1.5, 15);
  hintIcon.scale.set(0.8, 0.8, 0.8);
  hintIcon.lookAt(planet.position);
  hintIcon.userData.initialPosition = hintIcon.position.clone();
}

function createHintText() {
  const canvasSize = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = canvasSize;
  const ctx = canvas.getContext('2d');
  const cx = canvasSize / 2;

  ctx.font = 'bold 50px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Dua lapis garis tepi (pink & ungu), lalu isi putih.
  ctx.lineWidth = 2;
  ctx.shadowBlur = 5;
  ctx.shadowColor = '#ffb3de';
  ctx.strokeStyle = 'rgba(255, 200, 220, 0.8)';
  ctx.strokeText(HINT_TEXT, cx, cx);
  ctx.shadowColor = '#e0b3ff';
  ctx.strokeStyle = 'rgba(220, 180, 255, 0.5)';
  ctx.strokeText(HINT_TEXT, cx, cx);
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'white';
  ctx.fillText(HINT_TEXT, cx, cx);

  hintText = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 8),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      side: THREE.DoubleSide,
    })
  );
  hintText.position.set(0, 15, 0);
  scene.add(hintText);
}

/** Animasi ikon "tap" + teks petunjuk; disembunyikan setelah intro dimulai. */
function animateHint(time) {
  if (!hintIcon) return;

  if (introStarted) {
    hintIcon.visible = false;
    if (hintText) hintText.visible = false;
    return;
  }

  hintIcon.visible = true;

  const tapFrequency = 2.5;
  const tapOffset = Math.sin(time * tapFrequency) * 1.5;
  const direction = new THREE.Vector3();
  hintIcon.getWorldDirection(direction);
  hintIcon.position.copy(hintIcon.userData.initialPosition).addScaledVector(direction, -tapOffset);

  const ring = hintIcon.userData.ringMesh;
  const ringScale = 1 + Math.sin(time * tapFrequency) * 0.1;
  ring.scale.set(ringScale, ringScale, 1);
  ring.material.opacity = 0.5 + Math.sin(time * tapFrequency) * 0.2;

  if (hintText) {
    hintText.visible = true;
    hintText.material.opacity = 0.7 + Math.sin(time * 3) * 0.3;
    hintText.position.y = 15 + Math.sin(time * 2) * 0.5;
    hintText.lookAt(camera.position);
  }
}

/* ==========================================================================
 * Loop animasi
 * ========================================================================== */

/**
 * Mengatur transparansi isi scene: redup (10%) sebelum planet diklik,
 * lalu perlahan terang (fade-in) setelah intro dimulai.
 * Planet, glow, bintang latar, teks petunjuk, cincin teks, dan objek di dalam
 * grup (bintang jatuh, ikon petunjuk) mengatur transparansinya sendiri.
 */
function updateSceneFade() {
  if (fadeInProgress && fadeOpacity < 1) {
    fadeOpacity = Math.min(1, fadeOpacity + 0.025);
  }
  if (!introStarted) fadeOpacity = 0.1;

  scene.traverse((obj) => {
    const material = obj.material;
    if (!material || material.opacity === undefined) return;
    if (obj === planet || obj === centralGlow || obj === starField || obj === hintText) return;
    if (obj.parent === planet || obj.parent?.isGroup) return;

    material.transparent = true;
    material.opacity = fadeOpacity;
  });
}

const tmpVec = new THREE.Vector3();

/** Tukar tampilan foto antara mode "dekat" (jelas) dan "jauh" (bersinar). */
function updatePhotoLOD() {
  scene.traverse((obj) => {
    if (!obj.isPoints || !obj.userData.materialNear) return;

    const { materialNear, geometryNear, materialFar, geometryFar } = obj.userData;
    const sphere = geometryFar.boundingSphere;

    // Pemeriksaan cepat: jika kamera jauh dari seluruh kelompok, tak perlu cek tiap titik.
    tmpVec.copy(sphere.center).add(obj.position);
    let isClose = false;
    if (camera.position.distanceTo(tmpVec) - sphere.radius < 10) {
      const attr = geometryFar.getAttribute('position');
      for (let i = 0; i < attr.count; i++) {
        tmpVec.set(
          attr.getX(i) + obj.position.x,
          attr.getY(i) + obj.position.y,
          attr.getZ(i) + obj.position.z
        );
        if (camera.position.distanceTo(tmpVec) < 10) {
          isClose = true;
          break;
        }
      }
    }

    const wantedMaterial = isClose ? materialNear : materialFar;
    if (obj.material !== wantedMaterial) {
      obj.material = wantedMaterial;
      obj.geometry = isClose ? geometryNear : geometryFar;
    }
  });
}

function animate() {
  requestAnimationFrame(animate);
  const time = performance.now() * 0.001;

  animateHint(time);
  controls.update();
  planet.material.uniforms.time.value = time * 0.5;

  updateSceneFade();
  updateShootingStars(time);
  updatePhotoLOD();

  planet.lookAt(camera.position);
  updateTextRings(time);

  renderer.render(scene, camera);
}

/* ==========================================================================
 * Interaksi: klik planet, animasi kamera, fullscreen
 * ========================================================================== */

function startCameraAnimation() {
  const startPos = camera.position.clone();
  const midPos1 = new THREE.Vector3(startPos.x, 0, startPos.z);
  const midPos2 = new THREE.Vector3(startPos.x, 0, 160);
  const endPos = new THREE.Vector3(-40, 100, 100);

  // Porsi tiap tahap dari total progres (0..1).
  const duration1 = 0.2;
  const duration2 = 0.55;
  const duration3 = 0.4;
  let progress = 0;

  controls.enabled = false;

  function step() {
    progress += 0.0025;
    const newPos = new THREE.Vector3();

    if (progress < duration1) {
      newPos.lerpVectors(startPos, midPos1, progress / duration1);
    } else if (progress < duration1 + duration2) {
      newPos.lerpVectors(midPos1, midPos2, (progress - duration1) / duration2);
    } else if (progress < duration1 + duration2 + duration3) {
      const t = (progress - duration1 - duration2) / duration3;
      const eased = 0.5 - 0.5 * Math.cos(Math.PI * t); // ease-in-out
      newPos.lerpVectors(midPos2, endPos, eased);
    } else {
      camera.position.copy(endPos);
      camera.lookAt(0, 0, 0);
      controls.target.set(0, 0, 0);
      controls.update();
      controls.enabled = true;
      return;
    }

    camera.position.copy(newPos);
    camera.lookAt(0, 0, 0);
    requestAnimationFrame(step);
  }
  step();
}

function requestFullScreen() {
  const elem = document.documentElement;
  const request =
    elem.requestFullscreen ||
    elem.webkitRequestFullscreen ||
    elem.mozRequestFullScreen ||
    elem.msRequestFullscreen;
  // Fullscreen bisa ditolak browser; abaikan error-nya.
  if (request) Promise.resolve(request.call(elem)).catch(() => {});
}

/** Memulai musik lewat tombol yang dikelola di index.html (YouTube player). */
function startMusic() {
  const button = document.getElementById('musicButton');
  if (button && !button.disabled) button.click();
}

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

function onCanvasClick(event) {
  if (introStarted) return;

  const rect = renderer.domElement.getBoundingClientRect();
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);

  if (raycaster.intersectObject(planet).length === 0) return;

  requestFullScreen();
  introStarted = true;
  fadeInProgress = true;
  document.body.classList.add('intro-started');
  startMusic();
  startCameraAnimation();
  starField.geometry.setDrawRange(0, starCount); // tampilkan semua bintang
}

renderer.domElement.addEventListener('click', onCanvasClick);

/* ==========================================================================
 * Responsif: ukuran layar & orientasi
 * ========================================================================== */

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  controls.target.set(0, 0, 0);
  controls.update();
});

// Perbaiki tinggi viewport di browser mobile (address bar yang berubah-ubah).
function setFullScreen() {
  const vh = window.innerHeight * 0.01;
  document.documentElement.style.setProperty('--vh', `${vh}px`);
  const container = document.getElementById('container');
  if (container) container.style.height = `${window.innerHeight}px`;
}
window.addEventListener('resize', setFullScreen);
window.addEventListener('orientationchange', () => setTimeout(setFullScreen, 300));
setFullScreen();

// Cegah scroll/zoom bawaan browser saat menyentuh layar.
const preventDefault = (event) => event.preventDefault();
document.addEventListener('touchmove', preventDefault, { passive: false });
document.addEventListener('gesturestart', preventDefault, { passive: false });

function checkOrientation() {
  const isMobilePortrait = window.innerHeight > window.innerWidth && 'ontouchstart' in window;
  document.body.classList.toggle('portrait-mode', isMobilePortrait);
}
window.addEventListener('DOMContentLoaded', checkOrientation);
window.addEventListener('resize', checkOrientation);
window.addEventListener('orientationchange', () => setTimeout(checkOrientation, 200));

/* ==========================================================================
 * Mulai
 * ========================================================================== */

createShootingStar();
createHintIcon();
createHintText();
animate();
