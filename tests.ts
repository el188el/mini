import { rescuePack, web } from "./src/platform.ts";
import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  block,
  strike,
  home,
  descend,
  upgrade,
  restore,
  minerals,
  climbCost,
  type Game,
} from "./src/game.ts";
function dig(g: Game, i: number) {
  const count = block(g, i).hp - g.hits[i];
  for (let h = 0; h < count; h++) g = strike(g, i);
  return g;
}
function deeper(g: Game) {
  const shaft = g.hits.findIndex((_, i) => block(g, i).chute);
  return [7, 12, shaft - 5, shaft].reduce(dig, g);
}
const found = dig(dig(start(), 7), 8);
test("entry light, clue, resistance and adjacency", () => {
  const g = start();
  assert.deepEqual(
    g.hits.flatMap((_, i) => (block(g, i).lit ? [i] : [])),
    [1, 3, 7],
  );
  assert.equal(strike(g, 8), g);
  assert.equal(block(g, 7).glint, 12);
  assert.equal(block(g, 7).vein, false);
  assert.equal(block(strike(g, 7), 8).lit, false);
  assert.equal(found.bag.length, 1);
  assert.equal(block(found, 7).glint, 12);
  assert.equal(strike(found, 8), found);
  const full = { ...found, bag: Array(4).fill(found.bag[0]) };
  assert.equal(strike(full, 12), full);
});
test("shaft resets wall, raises record, preserves resources and charges climb", () => {
  const g = deeper(found);
  assert.equal(g.floor, 2);
  assert.equal(g.record, 2);
  assert.equal(g.bag.length, 2);
  assert.ok(g.hits.every((h) => !h));
  assert.ok(g.air < found.air);
  assert.equal(home(g).air, g.air - climbCost(2));
  assert.equal(descend(home(g)).record, 2);
  assert.equal(home({ ...g, air: 8 }).mode, "danger");
});
test("tiers grow harder and all minerals can be found", () => {
  const kinds = new Set();
  for (let floor = 1; floor <= 8; floor++)
    for (let run = 1; run <= 15; run++) {
      const g = { ...start(run), floor };
      for (let i = 0; i < 20; i++) {
        if (!block(g, i).vein) continue;
        const opened = g.hits.map((_, j) => (j === i ? 0 : block(g, j).hp));
        const s = dig({ ...g, hits: opened }, i).bag[0];
        assert.equal(s.depth, 5 * floor);
        kinds.add(s.kind);
      }
    }
  assert.equal(kinds.size, minerals.length);
  assert.ok(block({ ...start(), floor: 6 }, 7).hp > block(start(), 7).hp);
});
test("both dangers use the same one-time rescue only with cargo", () => {
  for (const danger of [
    strike({ ...found, roof: 1 }, 12),
    strike({ ...found, air: 1 }, 12),
  ]) {
    assert.equal(danger.mode, "danger");
    assert.equal(home(danger, true).gift, false);
    assert.deepEqual(home(danger, true).bag, found.bag);
    assert.equal(home({ ...danger, bag: [] }).gift, true);
  }
});
test("best stone is recoverable only next run at the collapse floor", () => {
  const g = deeper(found);
  const lost = home({
    ...g,
    mode: "danger",
    bag: [...g.bag, { ...g.bag[0], value: 99 }],
  });
  const next = descend(restore(JSON.parse(JSON.stringify(lost))));
  assert.equal(next.gift, false);
  assert.equal(block(next, 7).marked, false);
  const floor2 = deeper(next);
  assert.equal(block(floor2, 7).marked, true);
  assert.equal(dig(floor2, 7).bag.at(-1)?.value, 99);
  assert.equal(dig(floor2, 7).cache, null);
  assert.equal(home(next).cache, null);
});
test("workbench spending persists, respects costs and cap", () => {
  const g = home(start());
  assert.equal(upgrade(g, 1), g);
  const equipped = [0, 1, 2, 3].reduce(upgrade, { ...g, coins: 40 });
  assert.equal(equipped.coins, 0);
  const run = descend(home(descend(equipped)));
  assert.deepEqual(run.levels, [1, 1, 1, 1]);
  assert.equal(run.air, 125);
  assert.equal(run.roof, 125);
  assert.equal(
    block(run, 7).hp,
    block({ ...run, levels: [0, 0, 0, 0] }, 7).hp - 1,
  );
  const max = { ...g, levels: [3, 3, 3, 3], coins: 100 };
  assert.equal(upgrade(max, 1), max);
});
test("legacy progress is preserved", () => {
  const old = {
    run: 4,
    shelf: found.bag,
    bag: [],
    cache: null,
    coins: 11,
    tools: [true, false, true],
    gift: false,
    mode: "home" as const,
    air: 60,
    roof: 45,
  };
  const g = restore(old);
  assert.equal(g.spare, true);
  assert.equal(g.coins, 11);
  assert.equal(g.levels[3], 1);
  assert.deepEqual(g.shelf, found.bag);
});
test("free rescue precedes paid rescue and cancellation preserves danger", async () => {
  let calls = 0;
  const adapter = {
    ...web,
    async purchase(id: "rescue") {
      assert.equal(id, "rescue");
      calls++;
      return calls === 2;
    },
  };
  const danger = strike({ ...found, air: 1, coins: 26 }, 12);
  const free = await rescuePack(danger, adapter);
  assert.equal(calls, 0);
  assert.equal(free.gift, false);
  const again = { ...danger, gift: false };
  assert.equal(await rescuePack(again, adapter), again);
  const paid = await rescuePack(again, adapter);
  assert.equal(calls, 2);
  assert.equal(paid.coins, 26);
  assert.equal(paid.mode, "home");
  assert.deepEqual(paid.bag, found.bag);
});
