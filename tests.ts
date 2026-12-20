import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  block,
  strike,
  home,
  descend,
  rescue,
  type Game,
} from "./src/game.ts";

function breakRock(g: Game, i: number) {
  for (let h = 0; h < block(g, i).hp; h++) g = strike(g, i);
  return g;
}
test("resistance, damage and exhaustion of a seam", () => {
  const g = strike(start(), 11);
  assert.equal(g.bag.length, 0);
  assert.equal(g.air, 94);
  assert.equal(g.roof, 93);
  const next = strike(g, 11);
  assert.equal(next.bag.length, 1);
  assert.equal(next.depth, 3);
  assert.equal(strike(next, 11), next);
});
test("four slots stop further strikes", () => {
  const g = [11, 14, 17, 0].reduce(breakRock, start());
  assert.equal(g.bag.length, 4);
  assert.equal(strike(g, 3), g);
  assert.deepEqual(home(g).bag, g.bag);
});
const fallen = [11, 0, 2, 4, 5, 7, 8, 10].reduce(breakRock, start());
test("rare collapse offers a free rescue only once", () => {
  assert.equal(fallen.mode, "danger");
  assert.equal(rescue(fallen), "Дедовская лебёдка");
  const g = home(fallen, true);
  assert.equal(g.gift, false);
  assert.deepEqual(g.bag, fallen.bag);
  assert.equal(rescue({ ...fallen, gift: g.gift }), "");
  assert.equal(rescue({ ...fallen, bag: [] }), "");
});
test("decline, reload, recover or expire", () => {
  const g = descend(JSON.parse(JSON.stringify(home(fallen))));
  assert.equal(g.cache?.value, Math.max(...fallen.bag.map((s) => s.value)));
  assert.equal(g.gift, false);
  assert.ok(block(g, 12).marked);
  const next = breakRock(g, 12);
  assert.deepEqual(next.bag, [g.cache]);
  assert.equal(next.cache, null);
  assert.equal(descend(home(g)).cache, null);
});
test("gear and oxygen emergency", () => {
  const g = descend({ ...start(), tools: [true, true, true] });
  assert.equal(g.air, 136);
  assert.equal(g.roof, 140);
  assert.deepEqual(g.tools, [true, false, false]);
  const danger = strike({ ...g, air: 6 }, 1);
  assert.equal(danger.mode, "danger");
  assert.equal(rescue(danger), "Аварийная лебёдка");
  assert.equal(home(danger, true).tools[0], false);
});
