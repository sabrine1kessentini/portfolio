// Le logo S en 3D : des blocs s'assemblent, tiennent debout et suivent la souris.
import * as T from './three/three.module.min.js';
import {RoundedBoxGeometry} from './three/RoundedBoxGeometry.js';
import {RoomEnvironment} from './three/RoomEnvironment.js';

export function start(el, still) {
  const r = new T.WebGLRenderer({antialias: true, alpha: true});
  r.setPixelRatio(Math.min(Math.max(devicePixelRatio, 1.5), 2));
  r.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 1, 400), g = new T.Group();
  cam.position.z = 112; scene.add(g);
  const pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .75;
  const sun = new T.DirectionalLight('#fff1e8', 2.2); sun.position.set(-30, 50, 60); scene.add(sun);

  const ribbon = [
    ['#7a1236', [[47, 20.5], [32, 12], [17, 20.5], [17, 25.5], [32, 32]]],
    ['#6a57c4', [[32, 32], [47, 38.5], [47, 43.5], [32, 52], [17, 43.5]]]];
  const geo = new RoundedBoxGeometry(5.1, 7.4, 9, 4, 1.1), bits = [];
  ribbon.forEach(([color, pts], k) => {
    const mat = new T.MeshPhysicalMaterial({color, roughness: .28, clearcoat: 1, clearcoatRoughness: .15});
    const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
    const total = len.reduce((a, b) => a + b), n = Math.round(total / 5.3);
    for (let i = 0; i < n; i++) {
      let d = (i + .5) / n * total, s = 0;
      while (d > len[s] && s < len.length - 1) d -= len[s++];
      const [a, b] = [pts[s], pts[s + 1]], f = d / len[s], m = new T.Mesh(geo, mat);
      m.userData = {to: new T.Vector3(a[0] + (b[0] - a[0]) * f - 32, 32 - a[1] - (b[1] - a[1]) * f, 0),
        rz: -Math.atan2(b[1] - a[1], b[0] - a[0]), from: new T.Vector3(), spin: new T.Vector3(), d: (k ? n - 1 - i : n * 2 - 1 - i) * .055};
      g.add(m); bits.push(m);
    }
  });

  let t0 = 0, on = false, raf = 0, mx = 0, my = 0;
  const rnd = x => (Math.random() - .5) * x;
  const build = () => { t0 = performance.now(); bits.forEach(({userData: u, position: p}) => {
    u.from.set(rnd(130), 35 + Math.random() * 45, rnd(70)); u.spin.set(rnd(9), rnd(9), rnd(9)); }); };
  const ease = x => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
  const draw = now => {
    const t = (now - t0) / 1000;
    bits.forEach(m => { const u = m.userData, x = still ? 1 : Math.min(1, Math.max(0, (t - u.d) / .95)), e = ease(x);
      m.position.lerpVectors(u.from, u.to, e); m.rotation.set(u.spin.x * (1 - e), u.spin.y * (1 - e), u.rz + u.spin.z * (1 - e)); m.scale.setScalar(Math.min(1, x * 3)); });
    const a = still ? -.45 : Math.sin(now / 1600) * .5 + mx * .7;
    g.rotation.y += (a - g.rotation.y) * (still ? 1 : .06); g.rotation.x += ((still ? .12 : .1 + my * .4) - g.rotation.x) * (still ? 1 : .06);
    g.position.y = still ? 0 : Math.sin(now / 1100) * 1.1;
    r.render(scene, cam);
  };
  const loop = now => { draw(now); raf = on ? requestAnimationFrame(loop) : 0; };
  const size = () => { const w = el.clientWidth, h = el.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(performance.now()); };
  build(); el.append(r.domElement); new ResizeObserver(size).observe(el); size(); el.classList.add('ok');
  if (still) return;
  let seen = false;
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !seen) { seen = true; build(); } if (on && !raf) raf = requestAnimationFrame(loop); }, {threshold: .25}).observe(el);
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, {passive: true});
  el.addEventListener('click', build);
}
