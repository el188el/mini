export type Stone = {
  tier: number;
  trait?: string;
  cut?: string;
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
  "Ярче блики и свет на забое",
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
    version: 3,
    step: 0,
    pulls: 0,
    atlas: [] as Stone[],
    pending: null as Stone | null,
    blueprint: false,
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
export function restore(old: Legacy | Game | null): Game {
  if (!old) return start();
  if ("version" in old && old.version === 3) return old;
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
  const migrate = (item: Stone) => ({ ...item, tier: baseTier(item.kind) });
  const shelf = state.shelf.map(migrate);
  return {
    ...base,
    ...state,
    version: 3,
    levels: [...state.levels.slice(0, 4), 0],
    bag: state.bag.map(migrate),
    shelf,
    atlas: [...new Map(shelf.map((t) => [t.kind, t])).values()],
    cache: state.cache
      ? { ...state.cache, stone: migrate(state.cache.stone) }
      : null,
  };
}
export const tiers = ["Обычный", "Редкий", "Реликтовый", "Легендарный"];
export const multipliers = [1, 2, 4, 8];
export const baseTier = (kind: number) =>
  kind < 3 ? 0 : kind < 8 ? 1 : kind < 13 ? 2 : 3;
export const capacity = (g: Game) => [4, 5, 6, 6, 6, 6, 8][g.levels[4]];
export const pocket = (g: Game) => g.levels[4] >= 3;
export const packEffects = [
  "5 мест",
  "6 мест",
  "Сейф-карман для лучшей находки",
  "Подъём дешевле на 1%",
  "Подъём дешевле ещё на 1%",
  "8 мест",
  "8 мест и сейф-карман",
];
export const atRisk = (g: Game) => g.bag.length > Number(pocket(g));
export const freeRescue = (g: Game) =>
  g.gift && !g.spare && atRisk(g) && g.bag.some((t) => t.tier > 0);
export const airCapacity = (g: Game) =>
  100 + 25 * g.levels[1] + (g.blueprint ? 15 : 0);
export const ascent = (g: Game) =>
  climbCost(g.floor) - Math.min(2, Math.max(0, g.levels[4] - 3));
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
export function block(g: Game, i: number) {
  const seed = g.run * 37 + g.floor * 17;
  const chute = 16 + ((seed + 1) % 3);
  const marked = g.cache?.floor === g.floor && i === 7;
  // One early seam, one in the middle band, one in a side pocket.
  const veins = [
    seed % 2 ? 6 : 8,
    10 + ((seed * 3) % 5),
    [5, 9, 15, 19][Math.floor(seed / 4) % 4],
  ];
  const hp = (j: number) =>
    j === 2
      ? 0
      : Math.max(
          1,
          2 + ((seed + j) % 2) + Math.floor((g.floor - 1) / 2) - g.levels[0],
        );
  const open = (j: number) => g.hits[j] >= hp(j);
  const near = neighbours(i);
  const glint = near.find((j) => veins.includes(j) && !open(j));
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
export function stone(g: Game, i: number, random = Math.random): Stone {
  const n = i * 13 + g.run * 31 + g.floor * 19;
  const geode = random() < 0.09;
  const depth = Math.min(g.floor - 1, 8);
  const legendary = 0.25 + depth * 0.6 + (geode ? 2 : 0);
  const relic = 2 + depth * 2 + (geode ? 8 : 0);
  const rare = 18 + depth * 3 + (geode ? 12 : 0);
  const tier = rollTier(
    [100 - legendary - relic - rare, rare, relic, legendary],
    random(),
  );
  const kind = kindFor(tier, random);
  const grams = 18 + (n % 43) + tier * 46;
  return {
    tier,
    geode,
    grams,
    depth: g.floor * 5,
    kind,
    raw: geode
      ? "Запечатанная жеода"
      : ["Тёмный сросток", "Пёстрый обломок", "Серый желвак"][n % 3],
    flaw: ["Скол", "Тонкая трещина", "Без изъянов"][n % 3],
    value: (Math.floor(grams / 6) + g.floor) * multipliers[tier],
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
      g.bag = pocket(g) ? sorted.splice(0, 1) : [];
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
export function descend(g: Game): Game {
  if (g.mode !== "home" || g.bag.length) return g;
  return {
    ...g,
    run: g.run + 1,
    mode: "mine",
    floor: 1,
    hits: wall(),
    note: "",
    air: airCapacity(g),
    roof: 100 + 25 * g.levels[3],
  };
}
