// Efekt sistemi: alev, kıvılcım, duman, buhar, su sıçraması, köpük, parlama ışığı, kamera sarsıntısı ve sesler.
// Parçacıklar GPU'da tek seferde çizilir (Points), binlerce parçacık aynı anda olabilir.

export function makeFX(THREE, scene) {
  const tex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  })();
  const uScale = { value: 600 };

  function pool(N, additive) {
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 4), size = new Float32Array(N);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('col', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('size', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, scale: uScale },
      vertexShader: 'attribute float size;attribute vec4 col;varying vec4 vC;uniform float scale;void main(){vC=col;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*scale/max(.05,-mv.z);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform sampler2D map;varying vec4 vC;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vC.rgb,vC.a*t.a);if(gl_FragColor.a<.004)discard;}',
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = additive ? 8 : 7; pts.userData.noPick = 1; pts.raycast = () => {};
    scene.add(pts);
    const P = []; // canlı parçacıklar
    return { N, pos, col, size, geo, P };
  }
  const ADD = pool(6000, true), NRM = pool(9000, false);

  // tür ayarları: ömür, boyut eğrisi, renk eğrisi, yerçekimi, sürtünme
  const T = {
    fire:  { add: 1, life: [.35, .75], s0: .06, s1: .015, g: -.9, drag: 1.5 },
    spark: { add: 1, life: [.3, .9], s0: .04, s1: .012, g: 9, drag: .4 },
    flash: { add: 1, life: [.1, .18], s0: .5, s1: 1.1, g: 0, drag: 0 },
    glow:  { add: 1, life: [.08, .12], s0: .25, s1: .3, g: 0, drag: 0 },
    smoke: { add: 0, life: [1.8, 3.2], s0: .06, s1: .45, g: -.35, drag: .8 },
    steam: { add: 0, life: [1.0, 2.0], s0: .04, s1: .3, g: -.6, drag: 1.2 },
    splash:{ add: 0, life: [.6, 1.1], s0: .028, s1: .02, g: 9.8, drag: .1 },
    foam:  { add: 0, life: [26, 34], s0: .11, s1: .13, g: 3.2, drag: .9, stick: 1 },
    bubble:{ add: 0, life: [.4, .9], s0: .012, s1: .02, g: -2.5, drag: 3 }
  };
  const C = (r, g, b, a = 1) => [r, g, b, a];

  function emit(type, p, o = {}) {
    const t = T[type], L = t.add ? ADD : NRM; if (L.P.length >= L.N) return;
    const life = t.life[0] + Math.random() * (t.life[1] - t.life[0]);
    const v = o.v ? o.v.clone() : new THREE.Vector3();
    const sp = o.spread ?? 0; v.x += (Math.random() - .5) * sp; v.y += (Math.random() - .5) * sp * .6; v.z += (Math.random() - .5) * sp;
    const s = o.size ?? 1;
    L.P.push({ type, t, x: p.x + (Math.random() - .5) * (o.jit ?? 0), y: p.y, z: p.z + (Math.random() - .5) * (o.jit ?? 0), v, age: 0, life,
      c: o.c || C(1, 1, 1, 1), s0: t.s0 * s, s1: t.s1 * s, floor: o.floor ?? -1e9, ceil: o.ceil ?? 1e9, a: o.a ?? 1 });
  }
  function burst(type, p, n, o = {}) { for (let i = 0; i < n; i++) emit(type, p, o); }

  // ışık havuzu (sayı sabit kalsın diye baştan oluşturulur)
  const lights = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffaa55, 0, 6, 2); scene.add(l); l.userData.k = 0; return l; });
  function light(p, color, intensity, decay = 4) {
    const l = lights.reduce((a, b) => (a.intensity <= b.intensity ? a : b));
    l.position.copy(p); l.color.set(color); l.intensity = Math.max(l.intensity, intensity); l.userData.k = decay;
    return l;
  }

  let shakeA = 0;
  function shake(a) { shakeA = Math.max(shakeA, a); }

  function update(dt, camera, renderH) {
    uScale.value = renderH / (2 * Math.tan(camera.fov * Math.PI / 360));
    for (const L of [ADD, NRM]) {
      let n = 0;
      for (let i = L.P.length - 1; i >= 0; i--) {
        const q = L.P[i]; q.age += dt;
        if (q.age >= q.life) { L.P[i] = L.P[L.P.length - 1]; L.P.pop(); continue; }
        const t = q.t, f = Math.exp(-t.drag * dt);
        q.v.x *= f; q.v.z *= f; q.v.y = q.v.y * f - t.g * dt;
        q.x += q.v.x * dt; q.y += q.v.y * dt; q.z += q.v.z * dt;
        if (q.y > q.ceil) { q.age = q.life; continue; }
        if (q.y < q.floor) { q.y = q.floor; if (t.stick) { q.v.set(0, 0, 0); } else { q.v.y *= -.2; q.v.x *= .5; q.v.z *= .5; } }
      }
      for (const q of L.P) {
        const k = q.age / q.life, s = q.s0 + (q.s1 - q.s0) * k;
        let r = q.c[0], g = q.c[1], b = q.c[2], a = q.c[3] * q.a;
        if (q.type === 'fire') { const h = Math.min(1, k * 1.6); r *= 1 - h * .1; g *= 1 - h * .55; b *= 1 - h * .8; a *= (1 - k) * (k < .1 ? k * 10 : 1); }
        else if (q.type === 'smoke' || q.type === 'steam') a *= Math.sin(Math.min(1, k) * Math.PI) * .9;
        else if (q.type === 'foam') a *= k > .85 ? (1 - k) / .15 : 1;
        else a *= 1 - k;
        L.pos[n * 3] = q.x; L.pos[n * 3 + 1] = q.y; L.pos[n * 3 + 2] = q.z;
        L.col[n * 4] = r; L.col[n * 4 + 1] = g; L.col[n * 4 + 2] = b; L.col[n * 4 + 3] = a; L.size[n] = s; n++;
      }
      L.geo.setDrawRange(0, n);
      L.geo.attributes.position.needsUpdate = L.geo.attributes.col.needsUpdate = L.geo.attributes.size.needsUpdate = true;
    }
    for (const l of lights) if (l.intensity > 0) l.intensity = Math.max(0, l.intensity - l.userData.k * dt * Math.max(1, l.intensity));
    const s = shakeA; shakeA *= Math.exp(-dt * 6); if (shakeA < .002) shakeA = 0;
    return s ? [(Math.random() - .5) * s, (Math.random() - .5) * s] : null;
  }

  // ---- sesler (Web Audio ile sentezlenir, dosya gerekmez)
  let ac = null, hissG = null, out = null, pourG = null, pourF = null, muted = false;
  try { muted = localStorage.getItem('labSes') === '0'; } catch (e) {}
  function setMuted(v) { muted = v; try { localStorage.setItem('labSes', v ? '0' : '1'); } catch (e) {} if (out) out.gain.setTargetAtTime(v ? 0 : 1, ac.currentTime, .03); return v; }
  // sekme arkadayken ses sürmesin
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  function initAudio() {
    if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    ac.noise = buf; out = ac.createGain(); out.gain.value = muted ? 0 : 1; { const c = ac.createDynamicsCompressor(); c.threshold.value = -9; c.ratio.value = 12; c.attack.value = .002; const son = ac.createGain(); son.gain.value = .7; out.connect(c).connect(son).connect(ac.destination); ac.son = son; }
    { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = .7; pourF = ac.createBiquadFilter(); pourF.type = 'bandpass'; pourF.frequency.value = 700; pourF.Q.value = 1.6; pourG = ac.createGain(); pourG.gain.value = 0; s.connect(pourF).connect(pourG).connect(out); s.start(); }
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = 'highpass'; bp.frequency.value = 2500;
    hissG = ac.createGain(); hissG.gain.value = 0; src.connect(bp).connect(hissG).connect(out); src.start();
  }
  function hiss(level) { if (hissG) hissG.gain.setTargetAtTime(Math.min(.35, level), ac.currentTime, .08); }
  function pop(strength = 1) {
    if (!ac) return; const t = ac.currentTime, s = ac.createBufferSource(); s.buffer = ac.noise;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800 + strength * 600;
    const g = ac.createGain(); g.gain.setValueAtTime(Math.min(1, .35 * strength), t); g.gain.exponentialRampToValueAtTime(.001, t + .12 + .1 * strength);
    s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + .5);
  }
  function boom(strength = 1) {
    if (!ac) return; const t = ac.currentTime;
    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(30, t + .6);
    const g = ac.createGain(); g.gain.setValueAtTime(Math.min(1, .8 * strength), t); g.gain.exponentialRampToValueAtTime(.001, t + .9);
    o.connect(g).connect(out); o.start(t); o.stop(t + 1); pop(2.5 * strength);
  }

  // kısa tını: cam, metal, plastik ya da masa sesi
  const TINI = { cam: [[2350, .10, .34], [3870, .055, .22], [5900, .03, .12]], plastik: [[420, .12, .07], [790, .05, .05]], metal: [[1180, .07, .3], [2710, .05, .24], [4330, .02, .15]] };
  function clink(kind = 'cam', k = 1) {
    if (!ac) return; const t = ac.currentTime, p = .94 + Math.random() * .12;
    for (const [f, a, d] of TINI[kind] || TINI.cam) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * p; g.gain.setValueAtTime(a * k, t); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); }
  }
  // tek damla: hızla tizleşen kısa ses
  function drip(k = 1) {
    if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), f = 620 + Math.random() * 260;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.1, t + .07); g.gain.setValueAtTime(.0004, t); g.gain.exponentialRampToValueAtTime(.12 * k, t + .012); g.gain.exponentialRampToValueAtTime(.0004, t + .1);
    o.connect(g).connect(out); o.start(t); o.stop(t + .12);
  }
  // akan sıvı: düzey 0-1; dolu 0-1 arttıkça ses tizleşir
  function pour(level, dolu = 0) { if (!pourG) return; const t = ac.currentTime; pourG.gain.setTargetAtTime(Math.min(.3, level) * (.8 + Math.random() * .4), t, .05); if (level > 0) pourF.frequency.setTargetAtTime(520 + dolu * 900 + Math.random() * 160, t, .06); }
  return { clink, drip, pour, setMuted, isMuted: () => muted, get ac() { return ac; }, get out() { return out; }, emit, burst, light, shake, update, initAudio, hiss, pop, boom, C };
}
