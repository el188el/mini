export type Stone = {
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
];
export const gear = ["Кирка", "Баллон", "Фонарь", "Крепь"];
export const effects = [
  "Быстрее дробит камень",
  "Больше воздуха на 25%",
  "Ярче блики и свет на забое",
  "Прочнее свод на 25%",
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
    version: 2,
    run,
    floor: 1,
    record: 1,
    air: 100,
    roof: 100,
    hits: wall(),
    bag: [] as Stone[],
    shelf: [] as Stone[],
    coins: 0,
    levels: [0, 0, 0, 0],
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
  if ("version" in old) return old;
  const { run, bag, shelf, coins, gift, tools, mode, cache } = old;
  // Old walls had no shaft. Keep the haul and convert unused supplies.
  return {
    ...start(run),
    bag,
    shelf,
    coins,
    gift,
    mode,
    spare: tools[0],
    levels: [0, +tools[1], 0, +tools[2]],
    cache: cache ? { floor: 1, stone: cache } : null,
    ...(mode === "danger" ? { air: old.air, roof: old.roof } : {}),
  };
}
export const climbCost = (floor: number) => floor * 4;
export const price = (level: number) => 10 * (level + 1);
export function upgrade(g: Game, i: number) {
  const level = g.levels[i],
    cost = price(level);
  if (g.mode !== "home" || level >= 3 || g.coins < cost) return g;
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
function stone(g: Game, i: number): Stone {
  const n = i * 13 + g.run * 31 + g.floor * 19;
  const grams = 18 + (n % 43);
  const kind = Math.min(
    minerals.length - 1,
    2 * (g.floor - 1) + ((n + Math.floor(i / 5)) % 4),
  );
  return {
    grams,
    depth: g.floor * 5,
    kind,
    raw: ["Тёмный сросток", "Пёстрый обломок", "Серый желвак"][n % 3],
    flaw: ["Скол", "Тонкая трещина", "Без изъянов"][n % 3],
    value: Math.floor(grams / 6) + kind * 2 + g.floor,
  };
}
export function strike(state: Game, i: number): Game {
  const b = block(state, i);
  if (state.mode !== "mine" || state.bag.length === 4 || !b.lit) return state;
  const g = { ...state, hits: [...state.hits] };
  g.air = Math.max(0, g.air - 3);
  g.roof = Math.max(0, g.roof - (b.hp > 2 ? 4 : 2));
  g.note =
    b.glint !== undefined ? "Звонкий отклик. Рядом жила." : "Глухой стук…";
  const broken = ++g.hits[i] === b.hp;
  if (broken) {
    if (b.marked || b.vein) {
      const item = b.marked ? g.cache!.stone : stone(g, i);
      if (b.marked) g.cache = null;
      g.bag = [...g.bag, item];
      g.note = item.raw + ", " + item.grams + " г";
    } else if (b.glint === undefined) g.note = "Пустая порода";
  }
  if (!g.roof || !g.air) g.mode = "danger";
  else if (broken && b.chute) {
    g.floor++;
    g.record = Math.max(g.record, g.floor);
    g.hits = wall();
    g.note = "";
  }
  return g;
}
export function home(state: Game, save = false): Game {
  const g = { ...state };
  if (g.mode === "mine") {
    g.air = Math.max(0, g.air - climbCost(g.floor));
    if (!g.air) return { ...g, mode: "danger" };
  }
  g.cache = null;
  if (g.mode === "danger" && g.bag.length) {
    if (g.spare) {
      if (save) g.spare = false;
    } else g.gift = false;
    if (!save) {
      g.cache = {
        floor: g.floor,
        stone: g.bag.reduce((a, b) => (a.value >= b.value ? a : b)),
      };
      g.bag = [];
    }
  }
  g.mode = "home";
  return g;
}
export function descend(g: Game): Game {
  return {
    ...g,
    run: g.run + 1,
    mode: "mine",
    floor: 1,
    hits: wall(),
    note: "",
    air: 100 + 25 * g.levels[1],
    roof: 100 + 25 * g.levels[3],
  };
}
