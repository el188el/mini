import {
  kindFor,
  rollTier,
  plans,
  salePrice,
  type Game,
  type Stone,
} from "./game.ts";

export const chestPrice = 40;
export const payouts = [12, 44, 120, 320];
export const chestOdds = (pulls: number) =>
  pulls % 5 === 4 ? [0, 75, 15, 10] : [65, 23, 7, 5];
export const planChance = (g: Game) => (g.plans.length < plans.length ? 4 : 0);
export function chest(g: Game, random = Math.random, sponsored = false): Game {
  if (g.mode !== "home" || g.bag.length || (!sponsored && g.coins < chestPrice))
    return g;
  const tier = rollTier(chestOdds(g.pulls), random());
  const item: Stone = {
    tier,
    kind: kindFor(tier, random),
    geode: true,
    raw: "Запечатанная жеода",
    grams: 18 + Math.floor(random() * 43),
    depth: 0,
    flaw: "Тонкая трещина",
    value: payouts[tier],
  };
  return {
    ...g,
    coins: g.coins - (sponsored ? 0 : chestPrice),
    pulls: g.pulls + 1,
    bag: [item],
    step: 0,
  };
}
function catalog(g: Game, item: Stone) {
  const previous = g.atlas.find((t) => t.kind === item.kind);
  if (previous && previous.value >= item.value) return g.atlas;
  return [...g.atlas.filter((t) => t.kind !== item.kind), item];
}
export const quick = (item: Stone) => !item.geode && item.tier === 0;
export const rawClass = (item?: Stone) => (item?.geode ? "sealed" : "");
export const assayClass = (g: Game) =>
  g.step === 3 ? "assay tier" + g.bag[0].tier : "assay";
export function reveal(g: Game, random = Math.random): Game {
  const [raw, ...rest] = g.bag;
  if (!raw || g.mode !== "home" || g.step >= 3) return g;
  if (!quick(raw) && g.step < 2) return { ...g, step: g.step + 1 };
  const item = { ...raw };
  const roll = random();
  let known = g.plans;
  if (raw.geode && roll < planChance(g) / 100) {
    const missing = plans.map((_, i) => i).filter((i) => !known.includes(i));
    const id = missing[Math.floor(random() * missing.length)];
    item.trait = plans[id];
    known = [...known, id];
  } else if (roll < 0.16) {
    item.trait = "Чистая вода ×2";
    item.value *= 2;
  }
  return {
    ...g,
    step: 3,
    bag: [item, ...rest],
    atlas: catalog(g, item),
    plans: known,
  };
}
export const rates = [0.6, 0.45, 0.25];
export const canCut = (g: Game) =>
  g.mode === "home" &&
  g.step === 3 &&
  !!g.bag[0] &&
  !g.bag[0].closed &&
  (g.bag[0].facets ?? 0) < rates.length;
export function cut(g: Game, insured = false, random = Math.random): Game {
  if (!canCut(g)) return g;
  const [raw, ...rest] = g.bag;
  const step = raw.facets ?? 0;
  const item = { ...raw, original: raw.original ?? raw.value };
  if (random() < rates[step]) {
    item.facets = step + 1;
    const factor = 2 ** item.facets;
    item.value = item.original * factor;
    item.cut = "Идеальная грань ×" + factor;
  } else {
    item.closed = true;
    if (insured)
      item.cut = (raw.cut ? raw.cut + " · " : "") + "Страховка сохранила цену";
    else {
      item.value = Math.max(1, Math.round(item.original * 0.3));
      item.flaw = "Скол";
      item.cut = "Скол · ×0,3 от оценки";
    }
  }
  return { ...g, bag: [item, ...rest], atlas: catalog(g, item) };
}
export function finish(g: Game, sell: boolean): Game {
  const [item, ...rest] = g.bag;
  if (
    !item ||
    g.mode !== "home" ||
    g.step !== 3 ||
    (!sell && g.display.length >= 3)
  )
    return g;
  return {
    ...g,
    step: 0,
    bag: rest,
    coins: g.coins + (sell ? salePrice(g, item) : 0),
    display: sell ? g.display : [item, ...g.display],
  };
}
export const bulkCount = (g: Game) =>
  g.bag.filter((item, i) => quick(item) && (i > 0 || g.step === 0)).length;
export function bulkSell(g: Game, random = Math.random): Game {
  if (g.mode !== "home" || bulkCount(g) < 2) return g;
  const bag: Stone[] = [];
  let next = g;
  g.bag.forEach((item, i) => {
    if (!quick(item) || (!i && g.step !== 0)) bag.push(item);
    else next = finish(reveal({ ...next, bag: [item], step: 0 }, random), true);
  });
  return { ...next, bag, step: g.step };
}
export function move(
  g: Game,
  from: "shelf" | "display",
  i: number,
  sell = false,
): Game {
  const item = g[from][i];
  if (
    !item ||
    g.mode !== "home" ||
    (!sell && from === "shelf" && g.display.length >= 3)
  )
    return g;
  const result = { ...g, [from]: g[from].filter((_, j) => j !== i) };
  if (sell) result.coins += salePrice(g, item);
  else if (from === "display") result.shelf = [item, ...g.shelf];
  else result.display = [item, ...g.display];
  return result;
}
