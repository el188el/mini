import { canCut, cut, chest } from "./loot.ts";
import { freeRescue, atRisk, home, restore, start, type Game } from "./game.ts";
export interface PlatformAdapter {
  load(): Game;
  save(game: Game): boolean;
  purchase(id: "rescue" | "insurance" | "chest"): Promise<boolean>;
}
const key = "shtolnya-1";
export const web: PlatformAdapter = {
  load() {
    try {
      return restore(JSON.parse(localStorage.getItem(key) ?? "null"));
    } catch {
      return start();
    }
  },
  save(g) {
    try {
      localStorage.setItem(key, JSON.stringify(g));
      return true;
    } catch {
      return false;
    }
  },
  async purchase(id) {
    return id === "rescue";
  },
};
const pending: PlatformAdapter = {
  ...web,
  async purchase(id) {
    return false;
  },
};
export const telegramStars = { ...pending };
export const yandexGames = { ...pending };
export const platform: PlatformAdapter = web;

export async function rescuePack(g: Game, adapter = platform): Promise<Game> {
  if (g.mode !== "danger" || !atRisk(g)) return g;
  if (freeRescue(g) || g.spare || (await adapter.purchase("rescue")))
    return home(g, true);
  return g;
}
export async function insure(
  g: Game,
  adapter = platform,
  random = Math.random,
) {
  if (!canCut(g)) return g;
  if (!g.trial && !(await adapter.purchase("insurance"))) return g;
  return cut({ ...g, trial: false }, true, random);
}
export async function sponsoredChest(g: Game, adapter = platform) {
  if (g.mode !== "home" || g.bag.length || !(await adapter.purchase("chest")))
    return g;
  return chest(g, Math.random, true);
}
