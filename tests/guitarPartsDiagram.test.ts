import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guitarDiagramHeight, guitarPartsDiagram } from '../src/guitarPartsDiagram.ts';

test('on narrow and wide diagrams, labels 2 and 3 point to different guitar parts', () => {
  for (const width of [240, 320, 460]) {
    const { rosette, bridge, callouts } = guitarPartsDiagram(width);
    assert.equal(callouts.length, 6);
    const rosetteLabel = callouts[1];
    const bridgeLabel = callouts[2];
    assert.equal(rosetteLabel.x, rosette.left + rosette.width / 2);
    assert.ok(rosetteLabel.pointY >= rosette.top && rosetteLabel.pointY <= rosette.top + 3);
    assert.equal(bridgeLabel.x, bridge.left + bridge.width / 2);
    assert.ok(bridgeLabel.pointY > bridge.top && bridgeLabel.pointY < bridge.top + bridge.height);
    assert.ok(bridge.left + bridge.width < rosette.left);
    assert.ok(rosetteLabel.labelY < rosette.top);
    assert.ok(bridgeLabel.labelY > bridge.top + bridge.height);
    assert.ok(callouts.every(({ x, labelY }) => x >= 12 && x <= width - 12 && labelY >= 12 && labelY <= guitarDiagramHeight - 12));
  }
});
