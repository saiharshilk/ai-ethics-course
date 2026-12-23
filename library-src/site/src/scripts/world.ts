// The gallery: a marble bust (the human who questions), a field of LED dots and chrome instruments,
// in one three.js renderer with a grain / aberration / vignette pass. Loads after first paint; the
// still underneath stays if this cannot run. The figure is a still image layered in HTML.
type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
type Host = HTMLElement & { push?: () => Promise<string> };

function capable(): boolean {
  const n = navigator as Nav;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (n.connection?.saveData) return false;
  return (n.deviceMemory ?? 8) >= 4 && (n.hardwareConcurrency ?? 8) >= 4;
}

export function mount(host: Host) {
  if (!capable() || host.querySelector('canvas')) return;
  const small = innerWidth < 760;
  const start = () => {
    if (!host.isConnected || host.querySelector('canvas')) return;
    const run = () => build(host, small).catch(() => { /* the still stays */ });
    if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 900 });
    else setTimeout(run, 200);
  };
  if (small) {
    // Phones: wait for a first touch, so reading never competes with 3D.
    const events = ['pointerdown', 'touchstart'] as const;
    const go = () => { events.forEach((n) => removeEventListener(n, go)); start(); };
    events.forEach((n) => addEventListener(n, go, { passive: true }));
  } else if (document.readyState === 'complete') start();
  else addEventListener('load', start, { once: true });
}

async function build(host: Host, small: boolean) {
  const [THREE, { GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    import('./three-parts'),
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/libs/meshopt_decoder.module.js'),
  ]);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const model = await loader.loadAsync(host.dataset.bust!);
  if (!host.isConnected) return;

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !(window as unknown as { __cwStill?: boolean }).__cwStill });
  const capturing = !!(window as unknown as { __cwStill?: boolean }).__cwStill;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small && !capturing ? 1 : 1.5));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0a0a0b');
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60);

  // Museum light: warm key from the machine's side, cool rim from behind.
  scene.add(new THREE.HemisphereLight('#8d93a0', '#0a0a0b', 0.35));
  const key = new THREE.DirectionalLight('#fff4e6', 3.1);
  key.position.set(5, 2.5, 3);
  const rim = new THREE.DirectionalLight('#aebfd0', 2.2);
  rim.position.set(-4, 3, -4);
  scene.add(key, rim);

  // Bust: centred on its own middle and normalised to one unit tall.
  const raw = model.scene;
  const box = new THREE.Box3().setFromObject(raw);
  const size = box.getSize(new THREE.Vector3());
  raw.position.sub(box.getCenter(new THREE.Vector3()));
  const bust = new THREE.Group();
  const inner = new THREE.Group();
  inner.add(raw);
  inner.scale.setScalar(1 / size.y);
  bust.add(inner);
  scene.add(bust);

  // Chrome instruments, shaded by a small painted studio (matcap).
  const paint = document.createElement('canvas');
  paint.width = paint.height = 256;
  const p = paint.getContext('2d')!;
  const bands = p.createLinearGradient(0, 0, 0, 256);
  [[0, '#f4f4f6'], [0.3, '#8e9096'], [0.46, '#1b1c20'], [0.55, '#d9dade'], [0.68, '#55575e'], [1, '#111214']].forEach(([at, c]) => bands.addColorStop(at as number, c as string));
  p.fillStyle = bands;
  p.fillRect(0, 0, 256, 256);
  const spot = p.createRadialGradient(80, 60, 0, 80, 60, 70);
  spot.addColorStop(0, 'rgba(255,255,255,.95)');
  spot.addColorStop(1, 'rgba(255,255,255,0)');
  p.fillStyle = spot;
  p.fillRect(0, 0, 256, 256);
  const matcap = new THREE.CanvasTexture(paint);
  matcap.colorSpace = THREE.SRGBColorSpace;
  const chrome = new THREE.MeshMatcapMaterial({ matcap });
  const shapes = [
    new THREE.SphereGeometry(0.26, 48, 32),
    new THREE.TorusGeometry(0.34, 0.035, 16, 96),
    new THREE.SphereGeometry(0.1, 32, 24),
    new THREE.CylinderGeometry(0.09, 0.09, 0.62, 40),
    new THREE.SphereGeometry(0.15, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.SphereGeometry(0.055, 24, 16),
  ];
  // [x as a fraction of half the view width, y of half height, depth]
  const spots = [[-0.12, 0.62, -1], [0.2, 0.7, -2], [0.05, 0.36, 0.2], [0.36, 0.18, -1.4], [-0.3, -0.05, -2.4], [0.12, -0.3, 0.6]];
  const instruments = shapes.map((g) => {
    const m = new THREE.Mesh(g, chrome);
    scene.add(m);
    return m;
  });

  // The floor: LED dots, the same language as the figure's eyes.
  const cols = small ? 60 : 110, rows = small ? 26 : 44;
  const positions = new Float32Array(cols * rows * 3);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) positions.set([(c / (cols - 1) - 0.5) * 26, 0, 4 - (r / (rows - 1)) * 18], (r * cols + c) * 3);
  }
  const floorGeo = new THREE.BufferGeometry();
  floorGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const floorMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t: { value: 0 }, dpr: { value: renderer.getPixelRatio() } },
    vertexShader: `uniform float t; uniform float dpr; varying float a;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float wave = sin(position.x * .7 + t * .6) * sin(position.z * .5 - t * .4);
        a = (.16 + .5 * pow(max(wave, 0.0), 3.0)) * smoothstep(24.0, 8.0, -mv.z);
        gl_PointSize = dpr * 26.0 / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying float a;
      void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(vec3(.85, .86, .84), a * smoothstep(.5, .2, d)); }`,
  });
  const floor = new THREE.Points(floorGeo, floorMat);
  scene.add(floor);

  // Final pass: slight colour split, film grain, vignette.
  const target = new THREE.WebGLRenderTarget(2, 2, { samples: small ? 0 : 4, type: THREE.HalfFloatType });
  const post = new THREE.ShaderMaterial({
    uniforms: { map: { value: target.texture }, t: { value: 0 }, push: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform float t; uniform float push; varying vec2 v;
      void main(){
        vec2 d = (v - .5) * (.0022 + push * .03);
        vec3 c = vec3(texture2D(map, v + d).r, texture2D(map, v).g, texture2D(map, v - d).b);
        c = pow(max(c, 0.0), vec3(1.0 / 2.2));
        c *= 1.0 - .55 * smoothstep(.35, .95, length((v - .5) * vec2(1.1, 1.0)));
        c += (fract(sin(dot(v * 913.0 + fract(t), vec2(12.9898, 78.233))) * 43758.5453) - .5) * .045;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
  const postScene = new THREE.Scene();
  postScene.add(quad);
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const distance = 12;
  let halfH = 1, halfW = 1, bustHeight = 1;
  const home = new THREE.Vector3(0, 0, distance);
  const aim = new THREE.Vector3(0, 0, 0);
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const ratio = renderer.getPixelRatio();
    target.setSize(Math.round(w * ratio), Math.round(h * ratio));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    halfH = distance * Math.tan((camera.fov * Math.PI) / 360);
    halfW = halfH * camera.aspect;
    const alone = host.dataset.variant === 'bust';
    const tall = camera.aspect < 0.9;
    if (alone) {
      bustHeight = Math.min(halfH * 1.5, halfW * 1.5);
      bust.scale.setScalar(bustHeight);
      bust.position.set(0, halfH * 0.04, 0);
      floor.position.y = bust.position.y - bustHeight * 0.52;
      instruments.forEach((m) => { m.visible = false; });
      return;
    }
    bustHeight = tall ? Math.min(halfH * 0.78, halfW * 1.35) : Math.min(halfH * 1.34, halfW * 0.82);
    bust.scale.setScalar(bustHeight);
    bust.position.set(-halfW * (tall ? 0.46 : 0.55), tall ? halfH * 0.38 : halfH * 0.06, 0);
    floor.position.y = bust.position.y - bustHeight * 0.52;
    instruments.forEach((m) => m.scale.setScalar(tall ? 0.6 : 1));
  };
  resize();
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);

  let px = 0, py = 0, x = 0, y = 0, t = 0, last = performance.now(), frame = 0, visible = true, pushing = 0;
  const point = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    px = e.clientX / innerWidth - 0.5;
    py = e.clientY / innerHeight - 0.5;
    host.parentElement?.style.setProperty('--px', px.toFixed(3));
    host.parentElement?.style.setProperty('--py', py.toFixed(3));
  };

  const render = () => {
    // The bust faces the machine (to the right) and turns its gaze toward the cursor.
    bust.rotation.set(y * 0.18, (host.dataset.variant === 'bust' ? 0.25 : 0.55) + x * 0.7 + Math.sin(t * 0.22) * 0.05, 0);
    instruments.forEach((m, i) => {
      const [sx, sy, z] = spots[i];
      m.position.set(sx * halfW + Math.sin(t * 0.17 + i * 2) * 0.18 - x * (0.3 + i * 0.09), sy * halfH + Math.sin(t * 0.31 + i) * 0.14 + y * (0.25 + i * 0.05), z);
      m.rotation.set(t * 0.09 + i, t * 0.13 + i * 0.7, i * 0.5);
    });
    floorMat.uniforms.t.value = t;
    post.uniforms.t.value = t;
    post.uniforms.push.value = pushing;

    const eased = pushing * pushing * pushing;
    const face = new THREE.Vector3(bust.position.x + bustHeight * 0.04, bust.position.y + bustHeight * 0.2, 0);
    camera.position.set(home.x + x * 0.35, home.y - y * 0.2, home.z).lerp(new THREE.Vector3(face.x, face.y, bustHeight * 0.34), eased);
    camera.lookAt(aim.set(0, 0, 0).lerp(face, Math.min(1, pushing * 1.5)));

    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, flat);
  };
  const draw = (now: number) => {
    t += Math.min(now - last, 50) / 1000;
    last = now;
    x += (px - x) * 0.045;
    y += (py - y) * 0.045;
    render();
    host.classList.add('live');
    frame = requestAnimationFrame(draw);
  };
  const play = () => { if (!frame && visible && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(draw); } };
  const pause = () => { cancelAnimationFrame(frame); frame = 0; };
  const onVisibility = () => (document.hidden ? pause() : play());
  const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) play(); else pause(); });
  const sized = new ResizeObserver(resize);

  // Push into the marble, then hand the last frame to the page transition.
  host.push = () => new Promise<string>((resolve) => {
    pause();
    const started = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - started) / 750);
      pushing = k;
      t += 0.016;
      render();
      if (k < 1) requestAnimationFrame(step);
      else resolve(canvas.toDataURL('image/jpeg', 0.86));
    };
    requestAnimationFrame(step);
  });

  // Capture mode only: render the push at an exact moment (0 to 1) and return that frame.
  if ((window as unknown as { __cwStill?: boolean }).__cwStill) {
    (host as Host & { scrub?: (k: number) => string }).scrub = (k) => { pause(); pushing = k; render(); return canvas.toDataURL('image/jpeg', 0.86); };
  }

  const destroy = () => {
    pause();
    seen.disconnect();
    sized.disconnect();
    removeEventListener('pointermove', point);
    document.removeEventListener('visibilitychange', onVisibility);
    document.removeEventListener('astro:before-swap', destroy);
    scene.traverse((o) => {
      const m = o as InstanceType<typeof THREE.Mesh>;
      m.geometry?.dispose();
      (m.material as { dispose?: () => void } | undefined)?.dispose?.();
    });
    matcap.dispose();
    target.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
  addEventListener('pointermove', point, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  document.addEventListener('astro:before-swap', destroy);
  canvas.addEventListener('webglcontextlost', () => { pause(); host.classList.remove('live'); });
  seen.observe(host);
  sized.observe(host);
  play();
}
