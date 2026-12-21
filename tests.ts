import {
  chest,
  reveal,
  finish,
  cut,
  rawClass,
  assayClass,
  bulkSell,
  move,
  payouts,
  chestOdds,
  chestPrice,
  canCut,
} from "./src/loot.ts";
import { rescuePack, web, insure, sponsoredChest } from "./src/platform.ts";
import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  airCapacity,
  ascent,
  baseTier,
  chances,
  flawFactor,
  rich,
  row,
  salePrice,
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
      const rolls = [0.8, roll, i / 5, 0.5];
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
  for (const size of [5, 6, 7, 8, 9, 9]) {
    g = upgrade(g, 4);
    assert.equal(capacity(g), size);
  }
  assert.equal(pocket(g), true);
  const emergency: Game = { ...g, mode: "danger", bag: [common, found.bag[0]] };
  assert.equal(atRisk({ ...emergency, bag: [common] }), false);
  const returned = home(emergency);
  assert.deepEqual(returned.bag, [found.bag[0], common]);
  assert.equal(returned.cache, null);
  const single = home({ ...emergency, levels: [0, 0, 0, 0, 3] });
  assert.deepEqual(single.bag, found.bag);
  assert.deepEqual(single.cache?.stone, common);
  assert.equal(returned.gift, true);
});
function opened(g: Game, roll = 0.9) {
  for (let j = 0; j < 3; j++) g = reveal(g, () => roll);
  return g;
}
test("chest boundaries, no overdraft, and guaranteed every fifth even after reload", () => {
  const base = { ...home(start()), coins: 1000 };
  assert.equal(chest({ ...base, coins: 39 }).bag.length, 0);
  for (const [roll, tier] of [
    [0, 3],
    [0.05, 2],
    [0.12, 1],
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
  assert.deepEqual(g.plans, [0]);
  assert.equal(g.atlas.length, 1);
  assert.equal(reveal(g), g);
  assert.equal(descend(finish(g, true)).air, 115);
});
test("version two restore keeps progress and populates atlas", () => {
  const old = { ...found, version: 2, levels: [1, 2, 3, 0], shelf: [common] };
  const g = restore(old);
  assert.equal(g.version, 4);
  assert.equal(g.atlas[0].tier, 0);
  assert.equal(capacity(g), 4);
  assert.equal(g.bag[0].tier, 1);
});
const rolls =
  (...values: number[]) =>
  () =>
    values.shift() ?? 0.5;
const base = { ...home(start()), coins: 500 };
test("raw backpack and scales have no rarity class or weight signal", () => {
  const samples = [0.9, 0.15, 0.01, 0].map((n) =>
    stone(start(), 8, rolls(0.9, n)),
  );
  assert.deepEqual(
    samples.map((t) => t.tier),
    [0, 1, 2, 3],
  );
  assert.equal(new Set(samples.map((t) => t.grams)).size, 1);
  for (const item of samples) {
    assert.equal(rawClass(item), "");
    assert.equal(rawClass({ ...item, geode: true }), "sealed");
    assert.equal(assayClass({ ...base, bag: [item] }), "assay");
  }
  assert.equal(
    chest(base, rolls(0.9)).bag[0].grams,
    chest(base, rolls(0.01)).bag[0].grams,
  );
});
test("quick reveal, ritual and bulk sales preserve in-progress and sealed items", () => {
  const geode = { ...common, geode: true };
  assert.equal(reveal({ ...base, bag: [common] }).step, 3);
  let g = { ...base, bag: [geode, common, common, found.bag[0]] };
  g = reveal(g);
  const sold = bulkSell(g, () => 0.9);
  assert.deepEqual(sold.bag, [geode, found.bag[0]]);
  assert.equal(sold.coins, 500 + 2 * common.value);
  assert.equal(sold.step, 1);
  assert.equal(sold.atlas.length, 1);
  assert.equal(reveal(sold).step, 2);
  assert.equal(reveal(reveal(sold)).step, 3);
});
const ready = { ...base, step: 3, bag: [{ ...common, value: 100 }] };
test("cascade payouts are relative to original value, with fixed mineral identity and exact EV", () => {
  let g: Game = ready;
  const expected = [132, 196.5, 222.5];
  for (const [i, chance] of [0.6, 0.45, 0.25].entries()) {
    const win = cut(g, false, () => chance - 0.0001),
      lost = cut(g, false, () => chance);
    assert.equal(win.bag[0].value, 200 * 2 ** i);
    assert.equal(win.bag[0].tier, 0);
    assert.equal(lost.bag[0].value, 30);
    assert.equal(lost.bag[0].flaw, "Скол");
    assert.equal(canCut(lost), false);
    assert.equal(win.bag[0].value * chance + 30 * (1 - chance), expected[i]);
    assert.equal(cut(g, true, () => 0.99).bag[0].value, g.bag[0].value);
    g = restore(JSON.parse(JSON.stringify(win)));
  }
  assert.equal(cut(g), g);
});
test("trial consumed once, unavailable purchases do not grant free cuts or crates", async () => {
  const first = await insure(ready, web, () => 0);
  assert.equal(first.trial, false);
  assert.equal(await insure(first), first);
  assert.equal(await sponsoredChest(base), base);
  const adapter = {
    ...web,
    async purchase() {
      return true;
    },
  };
  const next = await insure(first, adapter, () => 1);
  assert.equal(next.bag[0].value, 200);
  assert.equal(canCut(next), false);
  const sponsored = await sponsoredChest(base, adapter);
  assert.equal(sponsored.coins, base.coins);
  assert.equal(sponsored.pulls, 1);
});
test("base crate EV and guarantee, excluding extra traits", () => {
  assert.equal(chestPrice, 40);
  for (const [count, expected] of [
    [0, 42.32],
    [4, 83],
  ]) {
    const odds = chestOdds(count);
    assert.equal(
      odds.reduce((a, b) => a + b),
      100,
    );
    assert.equal(odds[3], count ? 10 : 5);
    assert.equal(
      odds.reduce((a, b, i) => a + b * payouts[i], 0) / 100,
      expected,
    );
  }
  assert.ok(payouts[1] >= chestPrice);
});
test("lamp raises both chances each level and rich veins are better", () => {
  let prev = chances(start(), 12);
  for (let i = 1; i <= 6; i++) {
    const g = { ...start(), levels: [0, 0, i, 0, 0] };
    const n = chances(g, 12);
    assert.ok(n.geodes > prev.geodes && n.odds[0] < prev.odds[0]);
    assert.ok(
      block(g, 8).vein && rich(g, 8) && chances(g, 8).geodes > n.geodes,
    );
    assert.equal(block(g, 7).glint, 8);
    prev = n;
  }
});
test("price reflects independent flaw rolls on identical raw finds", () => {
  const items = [0, 0.5, 0.99].map((f) =>
    stone(start(), 8, rolls(0.8, 0.9, 0.5, f)),
  );
  assert.equal(new Set(items.map((s) => s.raw)).size, 1);
  assert.deepEqual(
    items.map((s) => flawFactor(s.flaw)),
    [0.8, 1, 1.25],
  );
  const price = items[1].value;
  assert.deepEqual(
    items.map((s) => s.value),
    [Math.round(0.8 * price), price, Math.round(1.25 * price)],
  );
});
test("lift costs coins, unlocks at 4, does not reset record, cavern threshold is 18%", () => {
  const locked = { ...base, record: 3 },
    poor = { ...base, record: 4, coins: 9 };
  assert.equal(descend(locked, true), locked);
  assert.equal(descend(poor, true), poor);
  const g = descend({ ...base, record: 7 }, true, () => 0.179);
  assert.equal(g.floor, 5);
  assert.equal(g.record, 7);
  assert.equal(g.coins, 490);
  assert.ok(g.cavern);
  assert.ok(g.hits.filter((_, i) => block(g, i).vein).length >= 5);
  assert.equal(descend({ ...base, record: 4 }, true, () => 0.18).cavern, false);
  assert.equal(descend(base, false, () => 0).cavern, false);
});
test("atlas bonuses apply to all four rows, and distinct plans stack", () => {
  const atlas = minerals.map((_, kind) => ({
    ...common,
    kind,
    tier: baseTier(kind),
  }));
  let g: Game = { ...base, atlas };
  for (let i = 0; i < 4; i++) assert.ok(row(g, i).complete);
  assert.equal(salePrice(g, ready.bag[0]), 125);
  assert.equal(airCapacity(g), 110);
  assert.equal(chances(g, 8).geodes, 13);
  for (let i = 0; i < 3; i++) g = finish(opened(chest(g), 0.01), true);
  assert.deepEqual(g.plans, [0, 1, 2]);
  assert.equal(airCapacity(g), 125);
  assert.equal(ascent({ ...g, floor: 5 }), 17);
  assert.equal(chances(g, 8).geodes, 23);
});
test("v3 keeps resources, partial reveal, atlas, overflow shelf, trial, lift and old cut payout", () => {
  const promoted = {
    ...common,
    tier: 1,
    value: 90,
    cut: "Успешная огранка ×2",
  };
  const hidden = { ...found.bag[0], grams: 95 };
  const old = {
    ...base,
    version: 3,
    blueprint: true,
    record: 7,
    levels: [3, 1, 2, 4, 6],
    step: 2,
    pulls: 9,
    gift: false,
    bag: [hidden],
    shelf: [promoted, common, common, common],
    atlas: [found.bag[0]],
    cache: { floor: 4, stone: hidden },
    pending: hidden,
  };
  const g = restore(old);
  assert.equal(g.version, 4);
  assert.equal(g.step, 2);
  assert.equal(g.pulls, 9);
  assert.equal(g.record, 7);
  assert.equal(g.coins, base.coins);
  assert.deepEqual(g.levels, old.levels);
  assert.equal(g.gift, false);
  assert.equal(g.trial, true);
  assert.deepEqual(g.plans, [0]);
  assert.equal(g.bag[0].grams, 49);
  assert.equal(g.pending?.grams, 49);
  assert.equal(g.cache?.stone.grams, 49);
  assert.equal(g.atlas.length, 2);
  assert.equal(g.display.length, 3);
  assert.equal(g.display[0].tier, 0);
  assert.equal(g.display[0].value, 90);
  assert.equal(g.shelf.length, 1);
  assert.deepEqual(restore(JSON.parse(JSON.stringify(g))), g);
  const removed = move(g, "display", 0);
  assert.equal(removed.display.length, 2);
  assert.ok(airCapacity(removed) < airCapacity(g));
  assert.equal(move(removed, "shelf", 0, true).coins, 590);
  assert.equal(move(g, "shelf", 0), g);
});
