export type Stone = {
  raw: string;
  grams: number;
  depth: number;
  kind: number;
  flaw: string;
  value: number;
};
export const minerals = ["Кварц", "Пирит", "Малахит", "Аметист", "Гранат"];
export const gear = [
  "Аварийная лебёдка",
  "Запасной баллон",
  "Укрепление свода",
];
export function start(run = 1) {
  return {
    run,
    depth: 1,
    air: 100,
    roof: 100,
    hits: Array<number>(20).fill(0),
    bag: [] as Stone[],
    shelf: [] as Stone[],
    coins: 0,
    tools: [false, false, false],
    gift: true,
    cache: null as Stone | null,
    mode: "mine" as "mine" | "danger" | "home",
    note: "",
  };
}
export type Game = ReturnType<typeof start>;
export function block(g: Game, i: number) {
  const k = (i * 7 + g.run * 3) % 20;
  return {
    vein: k < 8,
    rich: k < 2,
    hp: 2 + (k % 3),
    marked: !!g.cache && i === 12,
  };
}
export function strike(state: Game, i: number) {
  const b = block(state, i);
  if (state.mode !== "mine" || state.bag.length === 4 || state.hits[i] >= b.hp)
    return state;
  const g = structuredClone(state);
  g.air = Math.max(0, g.air - 6);
  g.roof = Math.max(0, g.roof - (b.hp === 4 ? 10 : 7));
  g.note = "Камень поддаётся…";
  if (++g.hits[i] === b.hp) {
    const n = i * 13 + g.run * 31 + g.depth;
    const grams = 18 + (n % 43);
    const kind = b.rich ? 3 + (n % 2) : n % 3;
    const stone: Stone = {
      grams,
      depth: g.depth,
      kind,
      raw: ["Тёмный сросток", "Пёстрый обломок", "Серый желвак"][n % 3],
      flaw: ["Скол", "Тонкая трещина", "Без изъянов"][n % 3],
      value: Math.floor(grams / 10) + kind * 2 + g.depth,
    };
    if (b.marked || b.vein) {
      const item = b.marked ? g.cache! : stone;
      if (b.marked) g.cache = null;
      g.bag.push(item);
      g.note = item.raw + ", " + item.grams + " г";
    } else g.note = "Пустая порода";
    g.depth += 2;
  }
  if (!g.roof || !g.air) g.mode = "danger";
  return g;
}
export function rescue(g: Game) {
  return g.tools[0]
    ? "Аварийная лебёдка"
    : g.gift && !g.roof && g.bag.some((s) => s.kind >= 3)
      ? "Дедовская лебёдка"
      : "";
}
export function home(state: Game, save = false) {
  const g = structuredClone(state);
  g.cache = null;
  if (g.mode === "danger") {
    if (save && rescue(g)) {
      if (g.tools[0]) g.tools[0] = false;
      else g.gift = false;
    } else {
      if (rescue(g) === "Дедовская лебёдка") g.gift = false;
      g.cache = g.bag.sort((a, b) => b.value - a.value)[0] ?? null;
      g.bag = [];
    }
  }
  g.mode = "home";
  return g;
}
export function descend(g: Game) {
  return {
    ...start(g.run + 1),
    coins: g.coins,
    shelf: g.shelf,
    tools: [g.tools[0], false, false],
    gift: g.gift,
    cache: g.cache,
    air: g.tools[1] ? 136 : 100,
    roof: g.tools[2] ? 140 : 100,
  };
}
