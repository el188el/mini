import { chest, reveal, finish, cut } from "./src/loot.ts";
import { rescuePack, web } from "./src/platform.ts";
import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  stone,
  swap,
  capacity,
  pocket,
  freeRescue,
  atRisk,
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
  for (let h = 0; h < count; h++)
    g = strike(g, i, () => (i === 8 ? 0.14 : 0.9));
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
  const dilemma = dig(full, 12);
  assert.ok(dilemma.pending);
  assert.equal(strike(dilemma, 3), dilemma);
  assert.equal(swap(dilemma, 2).bag[2], dilemma.pending);
  assert.equal(home(dilemma).pending, null);
  assert.deepEqual(home(dilemma).bag, full.bag);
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
  for (const roll of [0.001, 0.02, 0.15, 0.9]) {
    for (let i = 0; i < 5; i++) {
      const rolls = [0.8, roll, i / 5];
      const s = stone(start(), 8, () => rolls.shift()!);
      assert.equal(s.depth, 5);
      kinds.add(s.kind);
    }
  }
  assert.equal(stone(start(), 8, () => 0.3).tier, 0);
  assert.equal(stone({ ...start(), floor: 8 }, 8, () => 0.3).tier, 1);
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
  assert.equal(next.gift, true);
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
  assert.deepEqual(run.levels, [1, 1, 1, 1, 0]);
  assert.equal(run.air, 125);
  assert.equal(run.roof, 125);
  assert.equal(
    block(run, 7).hp,
    block({ ...run, levels: [0, 0, 0, 0] }, 7).hp - 1,
  );
  const max = { ...g, levels: [6, 6, 6, 6, 6], coins: 1000 };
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
const common = dig(dig(start(), 7), 12).bag[0];
test("only a rescue of rare cargo spends the gift", async () => {
  const crisis: Game = { ...found, mode: "danger" };
  assert.equal(freeRescue(crisis), true);
  assert.equal(home(crisis).gift, true);
  const ordinary = { ...crisis, bag: [common] };
  assert.equal(freeRescue(ordinary), false);
  assert.equal((await rescuePack(ordinary)).gift, true);
  assert.equal((await rescuePack(crisis)).gift, false);
});
test("pack levels, protected best stone and recovery of runner-up", () => {
  let g = { ...home(start()), coins: 1000 };
  for (const size of [5, 6, 6, 6, 6, 8]) {
    g = upgrade(g, 4);
    assert.equal(capacity(g), size);
  }
  assert.equal(pocket(g), true);
  const emergency: Game = { ...g, mode: "danger", bag: [common, found.bag[0]] };
  assert.equal(atRisk({ ...emergency, bag: [common] }), false);
  const returned = home(emergency);
  assert.deepEqual(returned.bag, found.bag);
  assert.deepEqual(returned.cache?.stone, common);
  assert.equal(returned.gift, true);
});
function opened(g: Game, roll = 0.9) {
  for (let j = 0; j < 3; j++) g = reveal(g, () => roll);
  return g;
}
test("chest boundaries, no overdraft, and guaranteed every fifth even after reload", () => {
  const base = { ...home(start()), coins: 1000 };
  assert.equal(chest({ ...base, coins: 59 }).bag.length, 0);
  for (const [roll, tier] of [
    [0, 3],
    [0.01, 2],
    [0.08, 1],
    [0.35, 0],
  ]) {
    const pulled = chest(base, () => roll);
    assert.equal(pulled.bag[0].tier, tier);
    assert.equal(chest(pulled), pulled);
  }
  let g = base;
  for (let i = 1; i <= 10; i++) {
    g = chest(restore(JSON.parse(JSON.stringify(g))), () => 0.95);
    assert.equal(g.bag[0].tier, i % 5 === 0 ? 1 : 0);
    g = finish(opened(g), true);
  }
  assert.equal(g.atlas.length, 2);
  assert.equal(g.pulls, 10);
});
test("third tap registers discoveries and permanent blueprint once", () => {
  const chestGame = chest({ ...home(start()), coins: 60 });
  const almost = reveal(reveal(chestGame));
  assert.equal(almost.atlas.length, 0);
  assert.equal(finish(almost, true), almost);
  const g = reveal(almost, () => 0.01);
  assert.equal(g.blueprint, true);
  assert.equal(g.atlas.length, 1);
  assert.equal(reveal(g), g);
  assert.equal(descend(finish(g, true)).air, 115);
});
test("cut locks after one attempt, premium protection covers failure", () => {
  const g = opened(home(found), 0.1),
    item = g.bag[0];
  assert.equal(item.value, found.bag[0].value * 2);
  const boosted = cut(g, false, () => 0.649);
  assert.equal(boosted.bag[0].tier, item.tier + 1);
  assert.equal(boosted.bag[0].value, item.value * 3);
  assert.equal(cut(boosted), boosted);
  const chipped = cut(g, false, () => 0.65);
  assert.equal(chipped.bag[0].value, Math.floor(item.value / 2));
  const insured = cut(g, true, () => 0.65);
  assert.equal(insured.bag[0].value, item.value);
  assert.equal(cut(insured), insured);
});
test("version two restore keeps progress and populates atlas", () => {
  const old = { ...found, version: 2, levels: [1, 2, 3, 0], shelf: [common] };
  const g = restore(old);
  assert.equal(g.version, 3);
  assert.equal(g.atlas[0].tier, 0);
  assert.equal(capacity(g), 4);
  assert.equal(g.bag[0].tier, 1);
});
