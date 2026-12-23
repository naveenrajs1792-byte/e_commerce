import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLayerOffsets,
  getChapterIndex,
  getScrollChoreography,
} from './scrollMath';

test('getChapterIndex maps progress ranges deterministically', () => {
  assert.equal(getChapterIndex(0), 0);
  assert.equal(getChapterIndex(0.22), 1);
  assert.equal(getChapterIndex(0.5), 2);
  assert.equal(getChapterIndex(0.76), 3);
  assert.equal(getChapterIndex(1), 4);
});

test('getScrollChoreography keeps layers assembled at hero and exploded at anatomy chapter', () => {
  const hero = getScrollChoreography(0);
  assert.equal(hero.chapterId, 'hero');
  assert.equal(hero.explodeFactor, 0);
  assert.equal(hero.layers.outsoleY, 0);
  assert.equal(hero.layers.tongueLacesY, 0);

  const anatomy = getScrollChoreography(0.5);
  assert.equal(anatomy.chapterId, 'anatomy');
  assert.ok(anatomy.explodeFactor > 0.9);
  assert.ok(anatomy.layers.outsoleY < -0.65);
  assert.ok(anatomy.layers.tongueLacesY > 0.55);
});

test('manual explode slider overrides assembled state', () => {
  const assembledWithOverride = getScrollChoreography(0, 0.8);
  assert.equal(assembledWithOverride.explodeFactor, 0.8);
  assert.ok(assembledWithOverride.layers.outsoleY < -0.5);
  assert.ok(assembledWithOverride.layers.upperY > 0.25);
});

test('layer offsets remain ordered bottom-to-top when exploded', () => {
  const layers = computeLayerOffsets(1);
  assert.ok(layers.outsoleY < layers.plateY);
  assert.ok(layers.plateY < layers.midsoleY);
  assert.ok(layers.midsoleY < layers.insoleY);
  assert.ok(layers.insoleY < layers.upperY);
  assert.ok(layers.upperY < layers.tongueLacesY);
});

test('narrow viewport centers shoe x position and pulls camera back', () => {
  const desktop = getScrollChoreography(0, 0, false);
  const mobile = getScrollChoreography(0, 0, true);
  assert.ok(desktop.shoePos.x > 0.5);
  assert.equal(mobile.shoePos.x, 0);
  assert.ok(mobile.cameraPos.z > desktop.cameraPos.z);
});
