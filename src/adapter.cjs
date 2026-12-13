// Only run a trusted, locally supplied build. vm is not a security boundary.
const fs = require('node:fs');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const digest = 'bf9838ee6ac2dc96ca56c8872cd0824b3b4b45e5a690f24bfca932a262881bb0';

function load(track) {
  const file = process.env.LR_ENGINE;
  if (!file) throw Error('Set LR_ENGINE to your local Line Rider 2262.0 main bundle. See docs/preview.md.');
  const bytes = fs.readFileSync(file);
  if (createHash('sha256').update(bytes).digest('hex') !== digest)
    throw Error('Unsupported LR_ENGINE build. See docs/preview.md.');
  const context = {
    console, Date, performance, TextEncoder, TextDecoder, setTimeout, clearTimeout,
    location: new URL('https://www.linerider.com/'),
    store: {getState: () => ({settings: {}})}
  };
  context.window = context.self = context;
  const code = bytes.toString('utf8').replace('n(n.s=437)', 'globalThis.lrRequire=n');
  vm.runInNewContext(code, context, {filename: 'line-rider-2262.0.js'});
  const reducer = context.lrRequire(575).engine;
  context._computeGravity = () => context.$ENGINE_PARAMS.gravity;
  const initial = reducer(undefined, {type: 'NEW_TRACK'});
  return reducer(initial, {type: 'LOAD_TRACK', payload: {...track}});
}
module.exports = {load};
