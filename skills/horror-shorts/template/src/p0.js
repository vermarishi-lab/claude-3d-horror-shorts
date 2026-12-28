import { house, yard } from './sets.js';
import { chain, models, people, sit, at, eye, arr, V } from './kit.js';

// Test pictures of the places, not part of a story, needs no voice: node render.mjs p0v shots build/places
export const MODELS = models('boy', 'mother');
export function makeShots() {
  const sets = { house: () => people(house(), 'boy', 'mother'), yard: () => people(yard(), 'boy', 'mother') };
  const G = (name, mood, pos, look, fov = 46, f = () => {}) => ({ name, set: 'house', to: 0, update: ({ S, t }) => { f(S, t); return { ...S.mood(mood), cam: { pos, look, fov } }; } }), O = (name, mood, pos, look, fov = 46, f = () => {}, k = {}) => ({ name, set: 'yard', to: 0, update: ({ S, t }) => { f(S, t); return { ...S.mood(mood, [look[0], 0, look[2]], k), cam: { pos, look, fov } }; } });
  const shots = [
    G('night', 'night', [0, 1.35, 2.3], [0, 0.95, -1.2], 60), G('door', 'night', [0.2, 1.1, 1.2], [0.9, 0.95, -2.2], 46, S => { S.props.door.leaf.rotation.y = -1.7; at(S.p.boy, 0.95, 0, -1.9, 0); }), G('day', 'day', [0, 1.35, 2.3], [0, 0.95, -1.2], 60, S => { S.props.stone.visible = true; S.props.sandook.lid.rotation.x = -1.4; }), G('front', 'night', [0.2, 1.2, -1.7], [0, 0.9, 2.6], 60, S => { S.props.chulha.visible = true; }),
    O('house_dusk', 'dusk', [0.6, 1.5, 4.4], [0.2, 1.2, -2], 52, S => { S.props.door.leaf.rotation.y = -1.6; at(S.p.mother, 0.3, 0.12, -1.3, 0); }), O('pond_dusk', 'dusk', [0.6, 1.5, 1.6], [0, 0.9, 12], 50, S => { at(S.p.mother, -0.2, 0, 6.2, Math.PI); at(S.p.boy, 0.3, 0, 6.2, Math.PI); }), O('pond_night', 'night', [0.4, 1.3, 5.0], [0, 0.7, 14], 50, S => { at(S.p.mother, -0.2, -0.05, 7.4, Math.PI); S.ripples([[0, 12, 1.2, 0.08]]); }), O('mist', 'mist', [0.4, 1.4, 3.4], [0, 0.8, 12], 46, S => { at(S.p.mother, -0.2, 0, 6.6, Math.PI); at(S.p.boy, 0.3, 0, 6.6, Math.PI); }),
    O('shore', 'night', [1.2, 0.5, 13.5], [-0.4, 0.8, 6], 50, S => { at(S.p.mother, -0.4, -0.35, 9.2, 0); }), O('dawn', 'dawn', [-1.6, 1.4, 3.6], [1.0, 0.7, 13], 50), O('clouds', 'badal', [0, 1.4, 1.0], [0, 0.9, 13], 50), O('pyres', 'night', [3.4, 1.2, 11.0], [8.0, 0.7, 5.8], 50, S => { S.props.pyres.visible = true; }), O('fair', 'night', [0, 1.6, 7.0], [0, 1.4, 20], 46, S => { S.props.mela.visible = true; S.props.boat.position.set(0, -0.3, 15); S.props.boat.rotation.set(0, 1.4, 0.1); }), O('noon', 'day', [2.3, 1.6, 4.6], [-0.2, 1.1, -2], 50),
  ];
  shots.forEach((s, i) => { s.to = i + 1; }); return { shots: chain(shots), sets, duration: shots.length };
}
