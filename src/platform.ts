import { start, type Game } from "./game";
export interface PlatformAdapter {
  load(): Game;
  save(game: Game): boolean;
  purchase(id: number): Promise<boolean>;
}
const key = "shtolnya-1";
export const web: PlatformAdapter = {
  load() {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null") ?? start();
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
  async purchase() {
    return true;
  },
};
const pending: PlatformAdapter = {
  ...web,
  async purchase() {
    return false;
  },
};
export const telegramStars = { ...pending };
export const yandexGames = { ...pending };
export const platform: PlatformAdapter = web;
