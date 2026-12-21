export type Stone = {
  tier: number;
  trait?: string;
  cut?: string;
  facets?: number;
  original?: number;
  closed?: boolean;
  geode?: boolean;
  raw: string;
  grams: number;
  depth: number;
  kind: number;
  flaw: string;
  value: number;
};
export const minerals = [
  "Кварц",
  "Пирит",
  "Малахит",
  "Аметист",
  "Гранат",
  "Азурит",
  "Топаз",
  "Турмалин",
  "Опал",
  "Аквамарин",
  "Рубин",
  "Изумруд",
  "Сапфир",
  "Алмаз",
  "Александрит",
  "Огненный опал",
];
export const gear = ["Кирка", "Баллон", "Фонарь", "Крепь", "Рюкзак"];
export const effects = [
  "Быстрее дробит камень",
  "Больше воздуха на 25%",
  "+2 п. п. к шансу жеоды, +1 п. п. к редким. Двойной блик у богатой жилы",
  "Прочнее свод на 25%",
  "Расширение и защита груза",
];
const marks = [
  "Здесь оставили сломанную кирку",
  "Слышал воду за стеной",
  "До смены — полсвечи",
  "Левую стойку ставил Егор",
  "На этом месте погасли три лампы",
  "Ниже стучат. Нас здесь двое",
];
const wall = () => Array.from<number>({ length: 20 }).fill(0);
export function start(run = 1) {
  return {
    version: 4,
    step: 0,
    pulls: 0,
    atlas: [] as Stone[],
    pending: null as Stone | null,
    plans: [] as number[],
    trial: true,
    cavern: false,
    display: [] as Stone[],
    run,
    floor: 1,
    record: 1,
    air: 100,
    roof: 100,
    hits: wall(),
    bag: [] as Stone[],
    shelf: [] as Stone[],
    coins: 0,
    levels: [0, 0, 0, 0, 0],
    gift: true,
    spare: false,
    cache: null as { floor: number; stone: Stone } | null,
    mode: "mine" as "mine" | "danger" | "home",
    note: "",
  };
}
export type Game = ReturnType<typeof start>;
type Legacy = Pick<
  Game,
  "run" | "bag" | "shelf" | "coins" | "gift" | "mode" | "air" | "roof"
> & { tools: boolean[]; cache: Stone | null };
type V3 = Omit<Game, "plans" | "display" | "trial" | "cavern"> & {
  blueprint: boolean;
};
export function restore(old: Legacy | V3 | Game | null): Game {
  if (!old) return start();
  if ("version" in old && old.version === 4) return old as Game;
  const base = start(old.run);
  const state =
    "version" in old
      ? old
      : {
          ...base,
          ...old,
          levels: [0, +old.tools[1], 0, +old.tools[2]],
          spare: old.tools[0],
          cache: old.cache ? { floor: 1, stone: old.cache } : null,
        };
  const v3 = state.version === 3;
  // v3 added 46 grams per rarity. Reverse only the hidden weight offset.
  function migrate(s: Stone, hidden = false): Stone {
    const grams =
      v3 && hidden && s.grams >= 18 + s.tier * 46
        ? s.grams - s.tier * 46
        : s.grams;
    return {
      ...s,
      grams,
      tier: baseTier(s.kind),
      ...(s.cut ? { closed: true } : {}),
    };
  }
  const shelf = state.shelf.map((t) => migrate(t));
  const atlas = new Map<number, Stone>();
  for (const s of [...(state.atlas ?? []), ...shelf]) {
    if ((atlas.get(s.kind)?.value ?? -1) < s.value)
      atlas.set(s.kind, migrate(s));
  }
  const { blueprint, ...previous } = state as V3;
  return {
    ...base,
    ...previous,
    version: 4,
    plans: blueprint ? [0] : [],
    trial: true,
    cavern: false,
    levels: [...state.levels.slice(0, 4), v3 ? state.levels[4] : 0],
    bag: state.bag.map((t, i) => migrate(t, i > 0 || state.step !== 3)),
    pending: state.pending ? migrate(state.pending, true) : null,
    display: v3 ? shelf.slice(0, 3) : [],
    shelf: v3 ? shelf.slice(3) : shelf,
    atlas: [...atlas.values()],
    cache: state.cache
      ? { ...state.cache, stone: migrate(state.cache.stone, true) }
      : null,
    note: state.mode === "mine" ? "" : state.note,
  };
}
export const tiers = ["Обычный", "Редкий", "Реликтовый", "Легендарный"];
export const multipliers = [1, 2, 4, 8];
export const baseTier = (kind: number) =>
  kind < 3 ? 0 : kind < 8 ? 1 : kind < 13 ? 2 : 3;
export const capacity = (g: Game) => Math.min(9, 4 + g.levels[4]);
export const safeSlots = (g: Game) => Math.floor(g.levels[4] / 3);
export const pocket = (g: Game) => safeSlots(g) > 0;
export const packEffects = [
  "5 мест",
  "6 мест",
  "7 мест и сейф-карман",
  "8 мест",
  "9 мест",
  "Второй сейф-карман",
  "9 мест и два сейф-кармана",
];
export const atRisk = (g: Game) => g.bag.length > safeSlots(g);
export const plans = [
  "Чертёж баллона · +15% O₂",
  "Чертёж лебёдки · −15% O₂ на подъём",
  "Чертёж бура · +10 п. п. к шансу жеоды",
];
export const bonuses = [
  "+10% к продаже",
  "+4 п. п. к шансу жеоды",
  "+10% к запасу O₂",
  "+15% ко всем доходам",
];
export function row(g: Game, tier: number) {
  const total = minerals.filter((_, i) => baseTier(i) === tier).length;
  const count = g.atlas.filter((t) => baseTier(t.kind) === tier).length;
  return { total, count, complete: count === total };
}
export const salePrice = (g: Game, item: Stone) =>
  Math.round(
    (item.value *
      (100 + (row(g, 0).complete ? 10 : 0) + (row(g, 3).complete ? 15 : 0))) /
      100,
  );
export const freeRescue = (g: Game) =>
  g.gift && !g.spare && atRisk(g) && g.bag.some((t) => t.tier > 0);
export const airCapacity = (g: Game) =>
  Math.round(
    ((100 + 25 * g.levels[1]) *
      (100 +
        (g.plans.includes(0) ? 15 : 0) +
        (row(g, 2).complete ? 10 : 0) +
        5 * g.display.length)) /
      100,
  );
export const ascent = (g: Game) =>
  Math.round(climbCost(g.floor) * (g.plans.includes(1) ? 0.85 : 1));
export const climbCost = (floor: number) => floor * 4;
export const price = (level: number) => 10 * (level + 1) + 5 * level * level;
export function upgrade(g: Game, i: number) {
  const level = g.levels[i],
    cost = price(level);
  if (g.mode !== "home" || level >= 6 || g.coins < cost) return g;
  return {
    ...g,
    coins: g.coins - cost,
    levels: g.levels.map((v, j) => v + Number(i === j)),
  };
}
export function inscription(g: Game) {
  if (g.floor < 3 || (g.floor + g.run) % 2) return "";
  return marks[(Math.floor(g.floor / 2) + g.run) % marks.length];
}
const neighbours = (i: number) =>
  [i - 5, i + 5, i - 1, i + 1].filter(
    (j) => j >= 0 && j < 20 && Math.abs((j % 5) - (i % 5)) <= 1,
  );
function floorLayout(g: Game) {
  const seed = g.run * 37 + g.floor * 17;
  const chute = 16 + ((seed + 1) % 3);

  // One early seam, one in the middle band, one in a side pocket.
  const veins = [
    seed % 2 ? 6 : 8,
    10 + ((seed * 3) % 5),
    [5, 9, 15, 19][Math.floor(seed / 4) % 4],
  ];
  if (g.cavern) veins.push(1, 3, ...(seed % 2 ? [4] : []));
  return { seed, chute, veins };
}
export function rich(g: Game, i: number) {
  if (!g.levels[2]) return false;
  const { seed, veins } = floorLayout(g);
  return i === veins[seed % veins.length];
}
export function block(g: Game, i: number) {
  const { seed, chute, veins } = floorLayout(g);
  const marked = g.cache?.floor === g.floor && i === 7;
  const hp = (j: number) =>
    j === 2
      ? 0
      : Math.max(
          1,
          2 + ((seed + j) % 2) + Math.floor((g.floor - 1) / 2) - g.levels[0],
        );
  const open = (j: number) => g.hits[j] >= hp(j);
  const near = neighbours(i);
  const nearby = near.filter((j) => veins.includes(j) && !open(j));
  const glint = nearby.find((j) => rich(g, j)) ?? nearby[0];
  return {
    hp: hp(i),
    marked,
    vein: veins.includes(i),
    chute: i === chute,
    lit: !open(i) && near.some(open),
    glint,
  };
}
export function rollTier(chances: number[], roll: number) {
  let cumulative = 0;
  for (let tier = 3; tier > 0; tier--) {
    cumulative += chances[tier];
    if (roll < cumulative / 100) return tier;
  }
  return 0;
}
export function kindFor(tier: number, random: () => number) {
  const pool = minerals.map((_, i) => i).filter((i) => baseTier(i) === tier);
  return pool[Math.floor(random() * pool.length)];
}
export const flaws = ["Скол", "Тонкая трещина", "Без изъянов"];
export const flawFactor = (name: string) =>
  name === flaws[0] ? 0.8 : name === flaws[2] ? 1.25 : 1;

export function chances(g: Game, i: number, geode = false) {
  const light = g.levels[2],
    boost = rich(g, i) ? 4 : 0;
  const geodes =
    9 +
    light * 2 +
    boost +
    (g.cavern ? 20 : 0) +
    (row(g, 1).complete ? 4 : 0) +
    (g.plans.includes(2) ? 10 : 0);
  const depth = Math.min(g.floor - 1, 8);
  const legendary = 0.25 + depth * 0.6 + (geode ? 2 : 0);
  const relic = 2 + depth * 2 + (geode ? 8 : 0);
  const rare = 18 + depth * 3 + (geode ? 12 : 0) + light + boost;
  return {
    geodes,
    odds: [100 - legendary - relic - rare, rare, relic, legendary],
  };
}
export function stone(g: Game, i: number, random = Math.random): Stone {
  const n = i * 13 + g.run * 31 + g.floor * 19;
  const geode = random() < chances(g, i).geodes / 100;
  const tier = rollTier(chances(g, i, geode).odds, random());
  const kind = kindFor(tier, random);
  const grams = 18 + (n % 43);
  const flaw = flaws[Math.floor(random() * 3)];
  return {
    tier,
    geode,
    grams,
    depth: g.floor * 5,
    kind,
    raw: geode
      ? "Запечатанная жеода"
      : ["Тёмный сросток", "Пёстрый обломок", "Серый желвак"][n % 3],
    flaw,
    value: Math.round(
      (Math.floor(grams / 6) + g.floor) * multipliers[tier] * flawFactor(flaw),
    ),
  };
}
export function strike(state: Game, i: number, random = Math.random): Game {
  const b = block(state, i);
  if (state.mode !== "mine" || state.pending || !b.lit) return state;
  const g = { ...state, hits: [...state.hits] };
  g.air = Math.max(0, g.air - 3);
  g.roof = Math.max(0, g.roof - (b.hp > 2 ? 4 : 2));
  g.note =
    b.glint !== undefined ? "Звонкий отклик. Рядом жила." : "Глухой стук…";
  const broken = ++g.hits[i] === b.hp;
  if (broken) {
    if (b.marked || b.vein) {
      const item = b.marked ? g.cache!.stone : stone(g, i, random);
      if (b.marked) g.cache = null;
      if (g.bag.length >= capacity(g)) g.pending = item;
      else g.bag = [...g.bag, item];
      g.note = item.raw + ", " + item.grams + " г";
    } else if (b.glint === undefined) g.note = "Пустая порода";
  }
  if (!g.roof || !g.air) {
    g.mode = "danger";
    g.pending = null;
  } else if (broken && b.chute) {
    g.floor++;
    g.cavern = random() < 0.18;
    g.record = Math.max(g.record, g.floor);
    g.hits = wall();
    g.note = "";
  }
  return g;
}
export function home(state: Game, save = false): Game {
  const g: Game = { ...state, pending: null };
  if (g.mode === "mine") {
    g.air = Math.max(0, g.air - ascent(g));
    if (!g.air) return { ...g, mode: "danger" };
  }
  g.cache = null;
  if (g.mode === "danger" && g.bag.length) {
    if (save && atRisk(g)) {
      if (freeRescue(g)) g.gift = false;
      else if (g.spare) g.spare = false;
    } else {
      const sorted = [...g.bag].sort((a, b) => b.value - a.value);
      g.bag = sorted.splice(0, safeSlots(g));
      if (sorted.length) g.cache = { floor: g.floor, stone: sorted[0] };
    }
  }
  g.mode = "home";
  return g;
}
export function swap(g: Game, index: number): Game {
  if (!g.pending || !g.bag[index] || g.mode !== "mine") return g;
  const bag = [...g.bag];
  bag[index] = g.pending;
  return { ...g, bag, pending: null };
}
export const liftPrice = 10;
export function descend(g: Game, lift = false, random = Math.random): Game {
  if (lift && (g.record < 4 || g.coins < liftPrice)) return g;
  if (g.mode !== "home" || g.bag.length) return g;
  return {
    ...g,
    run: g.run + 1,
    mode: "mine",
    floor: lift ? g.record - 2 : 1,
    coins: g.coins - (lift ? liftPrice : 0),
    cavern: lift && random() < 0.18,
    hits: wall(),
    note: "",
    air: airCapacity(g),
    roof: 100 + 25 * g.levels[3],
  };
}
