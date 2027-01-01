// Sabrine en 3D : la photo au centre, un ruban de mots qui tourne autour, des blocs qui flottent.
import * as T from './three/three.module.min.js';
import {RoundedBoxGeometry} from './three/RoundedBoxGeometry.js';
import {RoomEnvironment} from './three/RoomEnvironment.js';

const WORDS = {fr: 'FULL STACK  •  INTELLIGENCE ARTIFICIELLE  •  JAVA  •  REACT  •  ', en: 'FULL STACK  •  ARTIFICIAL INTELLIGENCE  •  JAVA  •  REACT  •  '};

export async function start(el, still) {
  const r = new T.WebGLRenderer({antialias: true, alpha: true});
  r.setPixelRatio(Math.min(Math.max(devicePixelRatio, 1.5), 2));
  const photo = await new T.TextureLoader().loadAsync('img/sabrine.webp');
  await document.fonts.load('700 100px SKSans');
  photo.colorSpace = T.SRGBColorSpace; photo.anisotropy = 8;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 1, 100), g = new T.Group();
  cam.position.z = 5 / Math.tan(Math.PI * 14 / 180); g.position.y = -5; scene.add(g);
  scene.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture;

  const me = new T.Mesh(new T.PlaneGeometry(9.3 * 1015 / 1220, 9.3), new T.MeshBasicMaterial({map: photo, transparent: true, depthWrite: false}));
  me.position.y = 4.45; me.renderOrder = 2; g.add(me);

  // Ruban : la moitié arrière est dessinée avant la photo, la moitié avant après
  const cv = document.createElement('canvas'); cv.width = 4096; cv.height = 150;
  const c = cv.getContext('2d'), tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const write = () => {
    const s = WORDS[document.documentElement.lang] || WORDS.fr;
    c.fillStyle = '#fff6f1'; c.fillRect(0, 0, 4096, 150); c.fillStyle = '#e9c3c9'; c.fillRect(0, 0, 4096, 5); c.fillRect(0, 145, 4096, 5);
    c.font = '700 84px SKSans, sans-serif'; c.textBaseline = 'middle';
    const w = c.measureText(s).width, n = Math.max(1, Math.round(4096 / w)), k = 4096 / (n * w);
    c.save(); c.scale(k, 1); c.fillStyle = '#7a1435'; for (let i = 0; i < n; i++) c.fillText(s, i * w, 79); c.restore(); tex.needsUpdate = true;
  };
  write(); new MutationObserver(write).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  const ring = new T.Group(), geo = new T.CylinderGeometry(4.55, 4.55, 1.04, 96, 1, true);
  const back = new T.Mesh(geo, new T.MeshBasicMaterial({map: tex, side: T.BackSide, color: '#cdb4cf', depthTest: false, transparent: true}));
  const front = new T.Mesh(geo, new T.MeshBasicMaterial({map: tex, depthTest: false, transparent: true}));
  back.renderOrder = 1; front.renderOrder = 3; ring.add(back, front); ring.position.y = 3.5; ring.rotation.set(.2, 0, -.1, 'ZXY'); g.add(ring);

  const box = new RoundedBoxGeometry(.72, .72, .72, 4, .14);
  const cubes = [[-4.6, 8.3, -1, 0], [4.5, 7.6, -1.5, 1], [-3.5, 6.5, -2, 1], [3.5, 9, -2, 0], [4.9, 5.6, -1, 0], [-5, 5.2, -1.5, 1]].map(([x, y, z, k], i) => {
    const m = new T.Mesh(box, new T.MeshPhysicalMaterial({color: k ? '#6a57c4' : '#8a1a42', roughness: .28, clearcoat: 1, transparent: true}));
    m.position.set(x, y, z); m.userData = {y, i}; m.scale.setScalar(.75 + i % 3 * .25); g.add(m); return m; });

  let on = false, raf = 0, mx = 0, my = 0, boost = 0, last = 0;
  const draw = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now; boost *= .97;
    if (!still) ring.rotation.y -= dt * (.32 + boost);
    const k = still ? 1 : .06;
    g.rotation.y += ((still ? 0 : mx * .22 + Math.sin(now / 2400) * .05) - g.rotation.y) * k;
    g.rotation.x += ((still ? 0 : my * .05) - g.rotation.x) * k;
    cubes.forEach(m => { const {y, i} = m.userData, t = still ? i : now / 1000 + i * 1.7; m.position.y = y + Math.sin(t) * .22; m.rotation.set(t * .35, t * .45, 0); });
    r.render(scene, cam);
  };
  const loop = now => { draw(now); raf = on ? requestAnimationFrame(loop) : 0; };
  const size = () => { const w = el.clientWidth, h = el.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); const up = 450 / h; g.position.y = up - 5; g.scale.setScalar(Math.min((10 - up) / 9.4, w / h / 1.02)); draw(performance.now()); };
  el.prepend(r.domElement); new ResizeObserver(size).observe(el); size(); el.classList.add('ok');
  if (still) return;
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }, {threshold: .1}).observe(el);
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, {passive: true});
  el.addEventListener('click', () => { boost = 5; });
}
