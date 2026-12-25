
(async function cameraProject() {
  const settings = {
    capOn: true,
    // Direction from the camera model to the viewer [left/right, height, front/back].
    // Try [0,0,1] for straight ahead, [0,1,0.01] for the top, [0,0,-1] for the rear.
    angle: [-0.39, 0.215, 1],
    explodedAngle: [-1, 0.38, 0.42],
    zoom: 1, // Try 1.1 for a closer view or 0.85 for more space around the kit.
    gap: 36, // Millimetres between parts in the exploded view.
    scrollZoom: false, // Let the wheel scroll the page, including over the camera.
    // Fractions of the animation at which each label begins to appear.
    fadeStart: { body: 0.22, adapter: 0.4, lens: 0.56, cap: 0.72 },
    fadeLength: 0.2, // Increase for a longer fade.
    light: 1, // Multiplies all three studio lights. Try 0.8 or 1.2.
  };
  const { T, GLTFLoader, OrbitControls, RoomEnvironment } = window.R100Library;

  const $ = (x) => document.querySelector("#camera-project").querySelector(x),
    host = $("#stage"),
    s = new T.Scene(),
    cam = new T.PerspectiveCamera(29, 1, 0.5, 1500),
    r = new T.WebGLRenderer({ alpha: true, antialias: true });
  host.append(r.domElement);
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  s.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture;
  s.environmentIntensity = 0.68;
  let orbit = new OrbitControls(cam, r.domElement);
  orbit.enableZoom = settings.scrollZoom;
  orbit.enablePan = false;
  orbit.minDistance = 65;
  orbit.maxDistance = 850;
  function light(x, y, z, k, c) {
    let l = new T.DirectionalLight(c, k * settings.light);
    l.position.set(x, y, z);
    s.add(l);
  }
  light(-4, 6, 3, 2.15, 0xfff6ed);
  light(3, 3, -4, 3.3, 0xdbeaff);
  light(4, 0, 4, 0.6, 0xeaf1ff);
  const loader = new GLTFLoader();
  async function loadCamera() {
    if (location.protocol !== "file:") {
      return loader.loadAsync("camera/r100-assembled.glb");
    }
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "camera/offline.js";
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
    const bytes = Uint8Array.from(atob(window.r100Bytes), (c) => c.charCodeAt(0));
    delete window.r100Bytes;
    return loader.parseAsync(bytes.buffer, "");
  }
  const { scene: model } = await loadCamera();
  function part(name) {
    const node = model.getObjectByName(T.PropertyBinding.sanitizeNodeName(name));
    if (!node) throw Error("Missing GLB group: " + name);
    const wrapper = new T.Group();
    wrapper.name = name;
    const scale = new T.Group();
    scale.scale.setScalar(1000);
    model.updateMatrixWorld(true);
    node.matrixWorld.decompose(node.position, node.quaternion, node.scale);
    scale.add(node);
    wrapper.add(scale);
    s.add(wrapper);
    return wrapper;
  }
  const B = part("EOS R100");
  const A = part("Andoer EF-EOS R");
  const L = part("EF-S 24mm f2.8 STM + UV");
  const C = part("52mm cap");
  s.traverse((obj) => {
    if (!obj.isMesh) return;
    const m = obj.material;
    if (m.map) m.map.anisotropy = 8;
    if (m.transparent) m.depthWrite = false;
  });

  const parts = { body: B, adapter: A, lens: L, cap: C };
  const layout = {
    body:    { anchor: [-44, 40, -26], column: 0.21, top: true },
    adapter: { anchor: [-14, -28, 12], column: 0.35, top: false },
    lens:    { anchor: [-10, 31, 36], column: 0.70, top: true },
    cap:     { anchor: [-6, -19, 56], column: 0.84, top: false },
  };
  const overlay = host.querySelector('.leaders');
  function svg(tag, parent) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    parent.append(node);
    return node;
  }
  const captions = [...host.querySelectorAll('[data-part]')].map(el => {
    const name = el.dataset.part;
    const group = svg('g', overlay);
    const line = svg('path', group);
    const dot = svg('circle', group);
    dot.setAttribute('r', 3.6);
    return { el, name, group, line, dot, ...layout[name] };
  });
  C.visible = settings.capOn;
  r.domElement.setAttribute(
    "aria-label",
    "3D camera. Scroll down to separate the parts and up to reassemble. Drag to rotate.",
  );
  let progress = 0;
  function draw() {
    r.render(s, cam);
    const w = host.clientWidth, h = host.clientHeight;
    for (const {el, name, group, line, dot, anchor, column, top} of captions) {
      const part = parts[name];
      const start = settings.fadeStart[name];
      const opacity = T.MathUtils.smoothstep(progress, start, start + settings.fadeLength);
      el.hidden = !part.visible || opacity === 0;
      group.style.display = el.hidden ? 'none' : '';
      if (el.hidden) continue;

  
      const point = part.localToWorld(new T.Vector3(...anchor)).project(cam);
      const x = (1 + point.x) * w / 2, y = (1 - point.y) * h / 2;
      const margin = el.offsetWidth / 2 + 10;
      const left = T.MathUtils.clamp(column * w, margin, w - margin);
      const inset = Math.min(42, h * 0.098);
      const center = top ? inset : h - inset;
      const sign = top ? 1 : -1;
      const from = center + sign * (el.offsetHeight / 2 + 6);
      const bend = from + sign * Math.min(24, Math.abs(y - from) * 0.32);
      el.style.left = left + 'px';
      el.style.top = center + 'px';
      el.style.opacity = group.style.opacity = opacity;
      line.setAttribute('d', ['M',left,from,'V',bend,'L',x,y].join(' '));
      dot.setAttribute('cx', x);
      dot.setAttribute('cy', y);
    }
  }

  function setExplosion(value) {
    progress = T.MathUtils.clamp(value, 0, 1);
    // At 1 all four parts have reached their final positions.
    // Removing the class as progress drops below 1 reverses the CSS fade.
    host.closest(".camera-pin").classList.toggle("is-exploded", progress === 1);
    const gap = progress * settings.gap;
    A.position.z = gap;
    L.position.z = 2 * gap;
    C.position.z = 3 * gap;
    orbit.target.set(-9, 6, 1 + gap * 1.5);
    const angle = new T.Vector3(...settings.angle)
      .lerp(new T.Vector3(...settings.explodedAngle), progress)
      .normalize();
    const distance = ((267 + 4.9 * gap) * Math.max(1, 1.22 / cam.aspect)) / settings.zoom;
    cam.position.copy(orbit.target).addScaledVector(angle, distance);
    orbit.update();
    draw();
  }
  function size() {
    const w = host.clientWidth,
      h = host.clientHeight;
    r.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    setExplosion(progress);
  }
  orbit.addEventListener("change", () => {
    if (!scrolling) draw();
  });
  let scrolling = false;
  new ResizeObserver(size).observe(host);
  size();
  window.r100 = { parts, setExplosion, draw, orbit, camera: cam };
  // SCROLL ANIMATION. The section's top reaches the viewport at 0.
  // At 1 the camera is fully separated. Reading the same distance on the
  // way back automatically reverses the gaps, viewing angle and captions.
  const section = document.getElementById("camera-project");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0,
    target = 0,
    last = 0;
  function updateScroll() {
    const bounds = section.getBoundingClientRect();
    const distance = Math.max(1, bounds.height - window.innerHeight);
    const startPoint = window.innerHeight * 0.2;

    const fraction = T.MathUtils.clamp(
        (startPoint - bounds.top) / distance,
        0,
        1
    );
    target = T.MathUtils.smoothstep(fraction, 0, 0.94);
    if (!frame && target !== progress) {
      last = performance.now();
      frame = requestAnimationFrame(advance);
    }
  }
  function advance(now) {
    // Smooth wheel steps. Smaller values than 85 ms make it follow more closely.
    const blend = reduceMotion.matches ? 1 : 1 - Math.exp(-Math.max(1, now - last) / 85);
    last = now;
    const next = progress + (target - progress) * blend;
    scrolling = true;
    setExplosion(Math.abs(next - target) < 0.001 ? target : next);
    scrolling = false;
    frame = progress === target ? 0 : requestAnimationFrame(advance);
  }
  window.addEventListener("scroll", updateScroll, { passive: true });
  window.addEventListener("resize", updateScroll);
  window.addEventListener("pageshow", updateScroll);
  updateScroll();
})().catch((error) => {
  console.error("Camera viewer", error);
  document.querySelector("#stage").textContent = "The camera model could not be loaded.";
});
