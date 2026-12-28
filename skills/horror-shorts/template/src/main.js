// The frame loop and the chain of picture effects grew out of claude-animation-skills, Copyright (c) 2026 Artem Novitckii, MIT License (see THIRD_PARTY_NOTICES.md)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { shake, lerp } from './anim.js';
import { loadCast } from './human.js';
import { overlay } from './overlay.js';

// index.html?job=p1v   part 1, vertical 1080x1920      ?job=p1h   chapter 1 of the landscape film, 1920x1080
//            &poster=1  the thumbnail picture of that part
const qs = new URLSearchParams(location.search), JOB = qs.get('job') || 'p1v', PART = JOB.slice(0, -1), WIDE = JOB.endsWith('h'), GALLERY = qs.has('gallery'), POSTER = qs.has('poster'), OFF = GALLERY || POSTER || PART === 'p0';
const W = WIDE ? 1920 : 1080, H = WIDE ? 1080 : 1920, SS = POSTER ? 2 : 1, RW = W * SS, RH = H * SS /* thumbnails are drawn in 4K */, $ = id => document.getElementById(id); document.body.className = WIDE ? 'wide' : 'tall';
const json = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' missing: run python tools/plan.py first'); return r.json(); });
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(RW, RH, false); renderer.domElement.style.cssText = `width:${W}px;height:${H}px`; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; $('stage').prepend(renderer.domElement);

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(RW, RH, { samples: 4, type: THREE.HalfFloatType }));
const cam = new THREE.PerspectiveCamera(32, W / H, 0.03, 260), empty = new THREE.Scene();
const pass = new RenderPass(empty, cam), bokeh = new BokehPass(empty, cam, { focus: 2, aperture: 0, maxblur: 0.01 }), bloom = new UnrealBloomPass(new THREE.Vector2(RW / 2, RH / 2), 0.4, 0.6, 1.0);
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uVig: { value: 0.62 }, uRed: { value: 0 }, uSize: { value: new THREE.Vector2(RW, RH) }, uAsp: { value: new THREE.Vector2(WIDE ? 1 : 0.62, WIDE ? 0.62 : 1) }, uCold: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  // teal shadows, orange highlights, S-curve, vignette (it spares what shines: a flame near the edge must not turn grey), grain, a hint of colour fringe. uRed = shock tint, uCold = colour drains away
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uT,uVig,uRed,uCold; uniform vec2 uSize,uAsp; varying vec2 vUv; float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+uT*7.13)*43758.5453);}
  void main(){ vec2 q=vUv-.5; vec2 o=q*.0022; vec3 c=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b); float l=dot(c,vec3(.299,.587,.114));
  c+=vec3(-.030,.012,.034)*(1.-smoothstep(0.,.5,l)); c+=vec3(.045,.010,-.035)*smoothstep(.4,1.,l); c=mix(c,c*c*(3.-2.*c),.22); c=mix(vec3(l),c,.94-.7*uCold); c=mix(c,vec3(l*1.5,l*.25,l*.18),uRed);
  q*=uAsp; c*=1.-uVig*smoothstep(.20,.62,length(q))*(1.-.85*smoothstep(.82,.97,dot(c,vec3(.30,.59,.11)))); c+=(h(floor(vUv*uSize/1.5))-.5)*.040; gl_FragColor=vec4(c,1.); }` });
[pass, bokeh, bloom, new OutputPass(), grade].forEach(p => composer.addPass(p));

const SER = await json('series.json'), timing = OFF ? { lines: [], words: [], cards: [], duration: 1, mode: 'v' } : await json(`build/${JOB}/timing.json`);
const { makeShots, MODELS } = await import(GALLERY ? './gallery.js' : POSTER ? './covers.js' : `./${PART}.js`);
await Promise.all([loadCast(MODELS || []), document.fonts.load('700 60px Cap', 'कक्षा'), document.fonts.load('800 40px Lat', 'R')]);
document.documentElement.lang = SER.lang || 'en';
const film = makeShots({ series: SER, timing, L: timing.lines, wide: WIDE, job: JOB }); // { shots, sets, duration }
const over = overlay({ $, SER, timing, part: PART, wide: WIDE, off: OFF });

window.DURATION = film.duration; window.SHOTS = film.shots.map(s => ({ name: s.name, start: s.start, end: s.end }));
window.FILM = film; // for tests
// every frame starts with the lights where the set was built with them, so no shot depends on the shots before it
const homes = new WeakMap(), goHome = S => {
  if (!homes.has(S)) homes.set(S, Object.values(S.lights).filter(l => l.isLight).map(l => [l, l.position.clone(), l.target?.position.clone(), l.color.clone(), l.groundColor?.clone()]));
  for (const [l, p, q, c, g] of homes.get(S)) { l.position.copy(p); if (q) l.target.position.copy(q); l.color.copy(c); if (g) l.groundColor.copy(g); }
};
let last = null;
window.renderAt = t => {
  const f = film.shots.findIndex(s => t >= s.start && t < s.end), i = f < 0 ? film.shots.length - 1 : f, sh = film.shots[i], set = film.sets[sh.set];
  const S = typeof set === 'function' ? (film.sets[sh.set] = set()) : set; const lt = t - sh.start, k = Math.min(1, lt / (sh.end - sh.start));
  goHome(S); if (last !== S && S.enter) S.enter(); last = S; if (S.reset) S.reset(t); S.tick(t);
  const r = sh.update({ lt, k, t, S }) || {}, L = S.lights, h = shake(t, (r.shake ?? 1), i); let c = r.cam;
  if (WIDE) c = r.wide ? { ...c, ...r.wide } : { ...c, fov: (c.fov || 32) * 0.86 }; // the landscape picture is cut a little tighter unless the shot says otherwise
  cam.fov = c.fov || 32; cam.position.set(c.pos[0] + h[0], c.pos[1] + h[1], c.pos[2] + h[2]); if (c.up) cam.up.set(...c.up); else cam.up.set(Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0); cam.lookAt(...c.look); cam.updateProjectionMatrix();
  if (S.scene.userData.sky) S.scene.userData.sky.position.copy(cam.position); if (S.see) S.see(cam, t);
  L.key.intensity = (r.key ?? 5) * (L.key.userData.f || 1); if (r.keyPos) L.key.position.set(...r.keyPos); L.key.color.set(r.keyColor ?? 0xffa860); L.key.distance = r.keyFar ?? 9; L.rim.intensity = r.rim ?? 0.8; L.moon.intensity = r.moon ?? 0.6; L.hemi.intensity = r.hemi ?? 0.45;
  L.face.intensity = r.face ?? 0; L.face.color.set(r.faceColor ?? 0xffb070); if (r.facePos) L.face.position.set(...r.facePos); if (r.faceAt) L.face.target.position.set(...r.faceAt); if (r.rimPos) L.rim.position.set(...r.rimPos); if (r.moonPos) L.moon.position.set(...r.moonPos); if (r.moonAt) L.moon.target.position.set(...r.moonAt);
  if (L.shaft) { L.shaft.intensity = r.shaft ?? 0; if (r.shaftColor) L.shaft.color.set(r.shaftColor); }
  pass.scene = bokeh.scene = S.scene; const d = r.dof; bokeh.enabled = !!d; if (d) { bokeh.uniforms.focus.value = d[0]; bokeh.uniforms.aperture.value = d[1]; bokeh.uniforms.maxblur.value = d[2] ?? 0.010; bokeh.uniforms.nearClip.value = cam.near; bokeh.uniforms.farClip.value = cam.far; }
  bloom.strength = r.bloom ?? 0.35; renderer.toneMappingExposure = r.exposure ?? 1.15; grade.uniforms.uT.value = t; grade.uniforms.uVig.value = r.vig ?? 0.62; grade.uniforms.uRed.value = r.red ?? 0; grade.uniforms.uCold.value = r.cold ?? 0; composer.render();
  $('fade').style.opacity = r.fade ?? 0; over(t, r); return sh.name;
};
window.ready = document.fonts.ready.then(() => true);
if (!qs.has('render')) { const v = qs.has('t') ? +qs.get('t') : null; if (v !== null) window.renderAt(v); else { const t0 = performance.now(), loop = () => { window.renderAt(((performance.now() - t0) / 1000) % window.DURATION); requestAnimationFrame(loop); }; loop(); } }
