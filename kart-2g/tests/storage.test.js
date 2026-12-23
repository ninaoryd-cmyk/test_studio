import test from 'node:test';
import assert from 'node:assert/strict';
import { PHYSICS_MODEL } from '../js/core/physics.js';
import { reverseTrack } from '../js/core/track.js';
import { trackKey } from '../js/storage.js';
import { loadTrackJson } from './helpers.js';

test('ключ рекорда содержит версию физики и различает направления', () => {
  const json = loadTrackJson();
  assert.ok(trackKey(json).includes(`:m${PHYSICS_MODEL}:`));
  assert.notEqual(trackKey(json), trackKey(reverseTrack(json)));
  assert.equal(trackKey(json), trackKey(loadTrackJson()));
});
