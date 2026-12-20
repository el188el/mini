import {
  kindFor,
  rollTier,
  multipliers,
  type Game,
  type Stone,
} from "./game.ts";

export const chestPrice = 60;
export const chestOdds = (pulls: number) =>
  pulls % 5 === 4 ? [0, 92, 7, 1] : [65, 27, 7, 1];
export function chest(g: Game, random = Math.random): Game {
  if (g.mode !== "home" || g.bag.length || g.coins < chestPrice) return g;
  const pulls = g.pulls + 1,
    roll = random();
  const tier = rollTier(chestOdds(g.pulls), roll);
  const kind = kindFor(tier, random);
  const item: Stone = {
    tier,
    kind,
    geode: true,
    raw: "Запечатанная жеода",
    grams: 40 + tier * 46,
    depth: 0,
    flaw: "Без изъянов",
    value: 12 * multipliers[tier],
  };
  return { ...g, coins: g.coins - chestPrice, pulls, bag: [item], step: 0 };
}
function catalog(g: Game, item: Stone) {
  const previous = g.atlas.find((t) => t.kind === item.kind);
  if (previous && previous.value >= item.value) return g.atlas;
  return [...g.atlas.filter((t) => t.kind !== item.kind), item];
}
export function reveal(g: Game, random = Math.random): Game {
  const [raw, ...rest] = g.bag;
  if (!raw || g.mode !== "home" || g.step >= 3) return g;
  if (g.step < 2) return { ...g, step: g.step + 1 };
  const item = { ...raw };
  const roll = random();
  const blueprint = !g.blueprint && raw.geode && roll < 0.04;
  if (blueprint) item.trait = "Чертёж баллона · +15% воздуха навсегда";
  else if (roll < 0.16) {
    item.trait = "Чистая вода ×2";
    item.value *= 2;
  }
  return {
    ...g,
    step: 3,
    bag: [item, ...rest],
    atlas: catalog(g, item),
    blueprint: g.blueprint || !!blueprint,
  };
}
export function cut(g: Game, insured = false, random = Math.random): Game {
  const [raw, ...rest] = g.bag;
  if (!raw || raw.cut || g.mode !== "home" || g.step !== 3) return g;
  const item = { ...raw };
  if (random() < 0.65) {
    const factor = random() < 0.5 ? 2 : 3;
    item.value *= factor;
    item.tier = Math.min(3, item.tier + 1);
    item.cut = "Успешная огранка ×" + factor;
  } else if (insured) item.cut = "Страховка сохранила камень";
  else {
    item.value = Math.max(1, Math.floor(item.value / 2));
    item.flaw = "Скол";
    item.cut = "Скол · цена снижена вдвое";
  }
  return { ...g, bag: [item, ...rest], atlas: catalog(g, item) };
}
export function finish(g: Game, sell: boolean): Game {
  const [item, ...rest] = g.bag;
  if (!item || g.mode !== "home" || g.step !== 3) return g;
  return {
    ...g,
    step: 0,
    bag: rest,
    coins: g.coins + (sell ? item.value : 0),
    shelf: sell ? g.shelf : [item, ...g.shelf],
  };
}
