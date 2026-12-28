// Planète 3D du bandeau d'accueil (Three.js r128).
// Tant qu'elle n'est pas prête, ou si WebGL manque, l'image images/planete.webp reste affichée.
(function () {
var canvas = document.getElementById('planet');
if (!canvas) { return; }

function initPlanet() {
  var stage = document.getElementById('top') || canvas.parentElement;

  var BG_COLOR = 0x0B1230;
  var ORANGE_HEX = 0xFF8F3A;
  var VIOLET_HEX = 0x9B7BFF;
  var YELLOW_HEX = 0xFFD23F;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(BG_COLOR);

  var width = stage.clientWidth || window.innerWidth;
  var height = stage.clientHeight || 640;

  var camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 1000);
  camera.position.set(0, 0.4, 9.2);

  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  var ambientLight = new THREE.AmbientLight(0x283268, 0.55);
  scene.add(ambientLight);
  var keyLight = new THREE.DirectionalLight(0xFFF1E0, 2.35);
  keyLight.position.set(-6.5, 4.0, 5.5);
  scene.add(keyLight);
  var rimLight = new THREE.DirectionalLight(VIOLET_HEX, 1.35);
  rimLight.position.set(6.0, -2.5, -4.0);
  scene.add(rimLight);

  var worldGroup = new THREE.Group();
  scene.add(worldGroup);

  function updatePlanetPosition() {
    var w = stage.clientWidth || window.innerWidth;
    if (w <= 760) {
      worldGroup.position.set(0, 0, -1.2);
      worldGroup.scale.setScalar(0.88);
    } else {
      worldGroup.position.set(2.35, 0.05, 0);
      worldGroup.scale.setScalar(1.0);
    }
  }
  updatePlanetPosition();

  var planetSystem = new THREE.Group();
  planetSystem.rotation.z = -24 * Math.PI / 180;
  planetSystem.rotation.x = 0.22;
  worldGroup.add(planetSystem);

  function hash2(ix, iy) {
    var h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967296;
  }
  function vnoise(x, y, px) {
    var x0 = Math.floor(x), y0 = Math.floor(y);
    var fx = x - x0, fy = y - y0;
    var sx = fx * fx * (3 - 2 * fx);
    var sy = fy * fy * (3 - 2 * fy);
    var xa = ((x0 % px) + px) % px;
    var xb = (xa + 1) % px;
    var a = hash2(xa, y0), b = hash2(xb, y0);
    var c = hash2(xa, y0 + 1), d = hash2(xb, y0 + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  function fbm(x, y, px, oct) {
    var s = 0, a = 0.5, f = 1, tot = 0;
    for (var i = 0; i < oct; i++) {
      s += a * vnoise(x * f, y * f, px * f);
      tot += a; f *= 2; a *= 0.5;
    }
    return s / tot;
  }

  function createGasGiantTexture() {
    // Texture allégée sur petit écran : le calcul bloque la page
    var TW = window.innerWidth <= 760 ? 512 : 1024, TH = TW / 2;
    var texCanvas = document.createElement('canvas');
    texCanvas.width = TW;
    texCanvas.height = TH;
    var ctx = texCanvas.getContext('2d');
    var img = ctx.createImageData(TW, TH);
    var data = img.data;
    var stops = [
      [0.00, 62, 22, 18], [0.20, 142, 48, 22], [0.46, 240, 120, 44],
      [0.70, 255, 168, 86], [0.88, 255, 208, 148], [1.00, 255, 234, 200]
    ];
    function ramp(v) {
      v = Math.min(1, Math.max(0, v));
      for (var i = 1; i < stops.length; i++) {
        if (v <= stops[i][0]) {
          var a = stops[i - 1], b = stops[i];
          var t = (v - a[0]) / (b[0] - a[0]);
          return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
        }
      }
      return [255, 234, 200];
    }
    var vals = new Float32Array(TW * TH);
    var lo = 9, hi = -9;
    var TAU = Math.PI * 2;
    for (var j = 0; j < TH; j++) {
      var v = j / TH;
      for (var i = 0; i < TW; i++) {
        var u = i / TW;
        var wx = fbm(u * 6, v * 6, 6, 4);
        var wy = fbm(u * 6 + 3.7, v * 6 + 9.1, 6, 4);
        var bv = v + (wy - 0.5) * 0.055;
        var sinb = 0.5 + 0.5 * Math.sin(bv * TAU * 7.2 + (wx - 0.5) * 2.6);
        var stream = fbm(u * 4, bv * 24, 4, 5);
        var fine = fbm(u * 20, v * 36, 20, 3);
        var val = 0.45 * sinb + 0.44 * stream + 0.28 * (fine - 0.5);
        var sdx = (u - 0.34) / 0.075, sdy = (v - 0.62) / 0.042;
        var sd = Math.sqrt(sdx * sdx + sdy * sdy);
        if (sd < 1.75) {
          var tt = Math.min(1, Math.max(0, (1.05 - sd) / 0.55));
          var aa = tt * tt * (3 - 2 * tt);
          var swirl = 0.14 + 0.16 * Math.sin(Math.atan2(sdy, sdx) * 2 + sd * 9.0);
          val = val * (1 - aa) + (swirl + 0.08) * aa;
          val += 0.24 * Math.exp(-Math.pow((sd - 1.22) / 0.16, 2));
        }
        vals[j * TW + i] = val;
        if (val < lo) lo = val;
        if (val > hi) hi = val;
      }
    }
    for (var j2 = 0; j2 < TH; j2++) {
      var lat = (0.5 - j2 / TH) * Math.PI;
      var pole = Math.pow(Math.abs(lat) / (Math.PI / 2), 2.8);
      for (var i2 = 0; i2 < TW; i2++) {
        var nv = (vals[j2 * TW + i2] - lo) / (hi - lo);
        nv = Math.min(1, Math.max(0, (nv - 0.06) / 0.88));
        var c = ramp(nv);
        var idx = (j2 * TW + i2) * 4;
        data[idx]     = c[0] * (1 - 0.48 * pole) + 72 * 0.48 * pole;
        data[idx + 1] = c[1] * (1 - 0.48 * pole) + 56 * 0.48 * pole;
        data[idx + 2] = c[2] * (1 - 0.48 * pole) + 108 * 0.48 * pole;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    var texture = new THREE.CanvasTexture(texCanvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.needsUpdate = true;
    return texture;
  }

  var planetRadius = 1.65;
  var gasTexture = createGasGiantTexture();
  var planetGeo = new THREE.SphereGeometry(planetRadius, 64, 64);
  var planetMat = new THREE.MeshStandardMaterial({ map: gasTexture, roughness: 0.72, metalness: 0.04, bumpMap: gasTexture, bumpScale: 0.025 });
  var planetMesh = new THREE.Mesh(planetGeo, planetMat);
  planetSystem.add(planetMesh);

  var atmosGeo = new THREE.SphereGeometry(planetRadius * 1.075, 64, 64);
  var atmosMat = new THREE.ShaderMaterial({
    vertexShader: [
      'varying vec3 vNormal;',
      'varying vec3 vViewPosition;',
      'void main() {',
      '  vNormal = normalize(normalMatrix * normal);',
      '  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
      '  vViewPosition = -mvPosition.xyz;',
      '  gl_Position = projectionMatrix * mvPosition;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'varying vec3 vNormal;',
      'varying vec3 vViewPosition;',
      'void main() {',
      '  vec3 viewDir = normalize(vViewPosition);',
      '  float fresnel = pow(1.0 - max(dot(vNormal, viewDir), 0.0), 3.0);',
      '  vec3 warm = vec3(1.0, 0.56, 0.23);',
      '  vec3 cool = vec3(0.61, 0.48, 1.0);',
      '  vec3 col = mix(warm, cool, clamp(vNormal.x * 0.5 + 0.35, 0.0, 1.0));',
      '  gl_FragColor = vec4(col, fresnel * 0.78);',
      '}'
    ].join('\n'),
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    depthWrite: false
  });
  planetSystem.add(new THREE.Mesh(atmosGeo, atmosMat));

  var ringCount = 9500;
  var ringPositions = new Float32Array(ringCount * 3);
  var ringColors = new Float32Array(ringCount * 3);
  var cA = new THREE.Color(0x9B7BFF);
  var cB = new THREE.Color(0xD8CCFF);
  var cC = new THREE.Color(0xFF9F5A);
  for (var i = 0; i < ringCount; i++) {
    var angle = Math.random() * Math.PI * 2;
    var r = planetRadius * (1.42 + Math.random() * 0.62);
    if (r > planetRadius * 1.66 && r < planetRadius * 1.72) { r += 0.14; }
    var y = (Math.random() - 0.5) * 0.035;
    ringPositions[i * 3] = Math.cos(angle) * r;
    ringPositions[i * 3 + 1] = y;
    ringPositions[i * 3 + 2] = Math.sin(angle) * r;
    var mixVal = Math.random();
    var col = mixVal < 0.72 ? cA.clone().lerp(cB, Math.random() * 0.7) : cA.clone().lerp(cC, Math.random() * 0.35);
    ringColors[i * 3] = col.r;
    ringColors[i * 3 + 1] = col.g;
    ringColors[i * 3 + 2] = col.b;
  }
  var ringGeo = new THREE.BufferGeometry();
  ringGeo.setAttribute('position', new THREE.BufferAttribute(ringPositions, 3));
  ringGeo.setAttribute('color', new THREE.BufferAttribute(ringColors, 3));
  var ringMat = new THREE.PointsMaterial({ size: 0.028, vertexColors: true, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false });
  var ringPoints = new THREE.Points(ringGeo, ringMat);
  planetSystem.add(ringPoints);

  var orbitGeo = new THREE.RingGeometry(planetRadius * 2.02, planetRadius * 2.045, 128);
  orbitGeo.rotateX(-Math.PI / 2);
  var orbitMat = new THREE.MeshBasicMaterial({ color: VIOLET_HEX, side: THREE.DoubleSide, transparent: true, opacity: 0.65 });
  planetSystem.add(new THREE.Mesh(orbitGeo, orbitMat));

  function makeMoon(radius, hexColor, emissiveHex) {
    var geo = new THREE.SphereGeometry(radius, 32, 32);
    var mat = new THREE.MeshStandardMaterial({ color: hexColor, emissive: emissiveHex, emissiveIntensity: 0.18, roughness: 0.65, metalness: 0.15 });
    return new THREE.Mesh(geo, mat);
  }
  var moonYellow = makeMoon(0.19, YELLOW_HEX, 0x7A5300);
  var moonViolet = makeMoon(0.115, VIOLET_HEX, 0x2E1F78);
  planetSystem.add(moonYellow);
  planetSystem.add(moonViolet);

  var starCount = 650;
  var starPos = new Float32Array(starCount * 3);
  for (var k = 0; k < starCount; k++) {
    starPos[k * 3] = (Math.random() - 0.5) * 38;
    starPos[k * 3 + 1] = (Math.random() - 0.5) * 22;
    starPos[k * 3 + 2] = -6 - Math.random() * 18;
  }
  var starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  var starMat = new THREE.PointsMaterial({ color: 0xF4F5FB, size: 0.055, transparent: true, opacity: 0.72 });
  scene.add(new THREE.Points(starGeo, starMat));

  var targetMX = 0, targetMY = 0, currentMX = 0, currentMY = 0;
  var onMove = function (e) {
    targetMX = (e.clientX / window.innerWidth) * 2 - 1;
    targetMY = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  var onResize = function () {
    var w = stage.clientWidth || window.innerWidth;
    var h = stage.clientHeight || 640;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    updatePlanetPosition();
    if (!raf) { animate(); }
  };
  if (window.ResizeObserver) {
    new ResizeObserver(onResize).observe(stage);
  } else {
    window.addEventListener('resize', onResize);
  }

  var reduceMotion = false;
  try { reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { reduceMotion = false; }
  var clock = new THREE.Clock();
  var visible = true, raf = 0;

  var animate = function () {
    raf = visible && !reduceMotion ? requestAnimationFrame(animate) : 0;
    var t = reduceMotion ? 0 : clock.getElapsedTime();
    planetMesh.rotation.y = t * 0.11;
    ringPoints.rotation.y = t * 0.035;
    var a1 = 0.9 + t * 0.34;
    var r1 = planetRadius * 2.18;
    moonYellow.position.set(Math.cos(a1) * r1, Math.sin(a1 * 0.5) * 0.08, Math.sin(a1) * r1);
    moonYellow.rotation.y = t * 0.4;
    var a2 = 3.9 + t * 0.82;
    var r2 = planetRadius * 1.28;
    moonViolet.position.set(Math.cos(a2) * r2, Math.cos(a2 * 0.6) * 0.12, Math.sin(a2) * r2);
    moonViolet.rotation.y = t * 0.6;
    currentMX += (targetMX - currentMX) * 0.05;
    currentMY += (targetMY - currentMY) * 0.05;
    keyLight.position.x = -6.5 + currentMX * 2.6;
    keyLight.position.y = 4.0 - currentMY * 1.8;
    camera.position.x = currentMX * 0.25;
    camera.position.y = 0.4 - currentMY * 0.18;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  };
  animate();
  canvas.classList.add('ready');

  // Animation en pause quand le bandeau sort de l'écran
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible && !raf) { animate(); }
    }).observe(stage);
  }
}

window.addEventListener('load', function () {
  var s = document.createElement('script');
  s.src = 'js/three.min.js';
  s.onload = function () {
    try { initPlanet(); } catch (e) { canvas.remove(); }
  };
  document.head.appendChild(s);
});
})();
