import test from 'node:test';
import assert from 'node:assert/strict';
import { stickTravel, stickValue, zoneAt, pedals } from '../public/pad/controls.js';

test('the stick has a dead zone, a sign and a limit', () => {
  assert.equal(stickValue(3, 60), 0);
  assert.equal(stickValue(-3, 60), 0);
  assert.equal(stickValue(500, 60), 1);
  assert.equal(stickValue(-500, 60), -1);
  assert.ok(stickValue(30, 60) > 0.3 && stickValue(30, 60) < 0.6);
  assert.equal(stickValue(-30, 60), -stickValue(30, 60));
});

test('the stick starts from zero at the edge of the dead zone', () => {
  assert.ok(stickValue(60 * 0.09, 60) < 0.05);
});

// The block: item on top of gas, drift to the left of gas, no gaps. The brake stands apart.
const rects = {
  brake: { left: 100, right: 180, top: 200, bottom: 300 },
  drift: { left: 220, right: 300, top: 180, bottom: 300 },
  gas: { left: 300, right: 420, top: 180, bottom: 300 },
  item: { left: 300, right: 420, top: 60, bottom: 180 },
};

test('a thumb slides from gas to drift, item or brake', () => {
  assert.equal(zoneAt(360, 240, rects, null), 'gas');
  assert.equal(zoneAt(260, 240, rects, 'gas'), 'drift');
  assert.equal(zoneAt(360, 120, rects, 'gas'), 'item');
  assert.equal(zoneAt(140, 250, rects, 'drift'), 'brake');
});

test('a thumb resting on the border between two buttons does not flicker', () => {
  assert.equal(zoneAt(296, 240, rects, 'gas'), 'gas');
  assert.equal(zoneAt(304, 240, rects, 'drift'), 'drift');
  assert.equal(zoneAt(360, 176, rects, 'gas'), 'gas');
  assert.equal(zoneAt(270, 240, rects, 'gas'), 'drift');
});

test('a thumb slipping just off keeps its button', () => {
  assert.equal(zoneAt(360, 330, rects, 'gas'), 'gas');
  assert.equal(zoneAt(200, 250, rects, 'drift'), 'drift');
  assert.equal(zoneAt(200, 250, rects, 'brake'), 'brake');
});

test('a touch near a button counts for the nearest one, far away for none', () => {
  assert.equal(zoneAt(430, 310, rects, null), 'gas');
  assert.equal(zoneAt(20, 20, rects, null), null);
});

test('the whole block accelerates, the brake does not', () => {
  assert.deepEqual(pedals([{ zone: 'gas' }]), { g: 1, b: 0, d: 0 });
  assert.deepEqual(pedals([{ zone: 'drift' }]), { g: 1, b: 0, d: 1 });
  assert.deepEqual(pedals([{ zone: 'item' }]), { g: 1, b: 0, d: 0 });
  assert.deepEqual(pedals([{ zone: 'item', drifting: true }]), { g: 1, b: 0, d: 1 });
  assert.deepEqual(pedals([{ zone: 'brake' }]), { g: 0, b: 1, d: 0 });
  assert.deepEqual(pedals([{ kind: 'stick' }, { zone: null }]), { g: 0, b: 0, d: 0 });
});

test('pressing gas near its edge never fires the item or a drift by accident', () => {
  assert.equal(zoneAt(360, 170, rects, null), 'gas', 'pressed just above the edge');
  assert.equal(zoneAt(290, 240, rects, null), 'gas', 'pressed just left of the edge');
  assert.equal(zoneAt(360, 156, rects, 'gas'), 'gas', 'thumb rolled up 24 px');
  assert.equal(zoneAt(282, 240, rects, 'gas'), 'gas', 'thumb rolled left 18 px');
  assert.equal(zoneAt(360, 140, rects, 'gas'), 'item', 'a real slide up');
  assert.equal(zoneAt(360, 120, rects, null), 'item', 'a real tap on the item');
});

test('full steering to the left stays possible next to the edge of the phone', () => {
  assert.equal(stickTravel(40, 60, 120), 120);
  assert.equal(stickTravel(-40, 200, 120), 120);
  assert.equal(stickTravel(-40, 60, 120), 48);
  assert.equal(stickValue(-48, stickTravel(-48, 60, 120)), -1);
});
