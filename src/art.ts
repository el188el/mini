import { block, type Game } from "./game";
type P = [number, number];
export function draw(canvas: HTMLCanvasElement, g: Game) {
  const c = canvas.getContext("2d")!;
  c.setTransform(2, 0, 0, 2, 0, 0);
  let seed = 971 * g.run;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function poly(color: string, ...pts: P[]) {
    c.fillStyle = color;
    c.beginPath();
    pts.forEach((p) => c.lineTo(...p));
    c.closePath();
    c.fill();
  }
  function line(color: string, w: number, ...pts: P[]) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    pts.forEach((p) => c.lineTo(...p));
    c.stroke();
  }
  function glow(x: number, y: number, size: number, color: string) {
    const a = c.createRadialGradient(x, y, 0, x, y, size);
    a.addColorStop(0, color);
    a.addColorStop(1, "transparent");
    c.fillStyle = a;
    c.fillRect(x - size, y - size, size * 2, size * 2);
  }
  c.fillStyle = "#100e0e";
  c.fillRect(0, 0, 600, 480);
  const nodes = Array.from({ length: 30 }, (_, i): P => [
    20 + (i % 6) * 112 + r() * 27 - 14,
    13 + Math.floor(i / 6) * 113 + r() * 25 - 12,
  ]);
  for (let i = 0; i < 20; i++) {
    const j = i + Math.floor(i / 5),
      corners = [nodes[j], nodes[j + 1], nodes[j + 7], nodes[j + 6]];
    const x = corners.reduce((a, p) => a + p[0] / 4, 0),
      y = corners.reduce((a, p) => a + p[1] / 4, 0);
    const mix = (a: P, b: P, t: number): P => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
    ];
    const outer = corners
      .flatMap((p, k) => [
        mix(p, corners[(k + 1) % 4], 0.06 + r() * 0.23),
        mix(p, corners[(k + 1) % 4], 0.74 + r() * 0.2),
      ])
      .map((p) => mix(p, [x, y], 0.035));
    const inner = outer.map((p) => mix(p, [x, y], 0.14 + r() * 0.35));
    const { vein, rich, hp, marked } = block(g, i),
      hits = g.hits[i];
    const base = 24 + r() * 12 - Math.hypot(x - 270, y - 205) / 28;
    const rock = (l: number) => "hsl(210 7% " + l + "%)";
    poly(rock(base), ...outer);
    outer.forEach((p, k) => {
      const m = (k + 1) % 8,
        v = base + [15, 5, -7, -12, -17, -9, 4, 11][k];
      poly(rock(v), p, outer[m], inner[m], inner[k]);
      poly(rock(v - 5), p, inner[m], inner[k]);
      poly(rock(base + r() * 6 - 3), inner[k], inner[m], [x + 3, y - 6]);
      line(rock(v + 7), 1, p, outer[m]);
    });
    for (let a = 0; a < 25; a++) {
      const u = x + r() * 86 - 43,
        v = y + r() * 75 - 38;
      poly(
        r() < 0.5 ? "#14131138" : "#fff8d51c",
        [u, v],
        [u + r() * 10, v - 5 * r()],
        [u + 2, v + 2],
      );
    }
    const path: P[] = [
      [x - 39, y + 27],
      [x - 17, y + 9],
      [x - 9, y + 11],
      [x + 7, y - 9],
      [x + 20, y - 10],
      [x + 39, y - 36],
    ];
    line("#161519a0", 2, ...path);
    if (vein || marked) {
      glow(x, y, 54, "#ffb13745");
      line("#c28a42", rich ? 4 : 2, ...path);
      for (let a = 0; a < (rich ? 15 : 7); a++) {
        const u = x + Math.sin(a * 32 + i) * 29,
          v = y - u + x + Math.cos(a * 4) * 10;
        poly("#e3a547", [u - 6, v + 7], [u + 3, v - 6], [u + 5, v], [u, v + 6]);
        line("#ffe7a0", 2, [u - 5, v + 6], [u + 3, v - 5]);
      }
    }
    for (let h = 0; h < hits * 2; h++) {
      const p = inner[(h * 3) % 8],
        q = mix(p, [x + 14, y - 9], 0.5);
      line("#100d0c", 4, [x, y], q, p);
    }
    if (hits === hp) {
      poly("#100f10", ...outer);
      outer.forEach((p, k) =>
        poly(rock(10 + (k % 3) * 3), p, outer[(k + 1) % 8], inner[k]),
      );
    }
    if (marked) {
      line("#fff7cf", 6, [x - 17, y - 17], [x + 17, y + 17]);
      line("#fff7cf", 6, [x + 17, y - 17], [x - 17, y + 17]);
    }
  }
  const shade = c.createRadialGradient(280, 210, 40, 280, 210, 360);
  shade.addColorStop(0, "#ffe6a917");
  shade.addColorStop(0.6, "#10090225");
  shade.addColorStop(1, "#050506df");
  c.fillStyle = shade;
  c.fillRect(0, 0, 600, 480);
  poly("#ffe5a410", [260, -50], [332, -50], [558, 480], [30, 480]);
  for (const side of [0, 1]) {
    c.save();
    if (side) {
      c.translate(600, 0);
      c.scale(-1, 1);
    }
    poly("#56331e", [0, 0], [39, 0], [24, 480], [0, 480]);
    for (let i = 0; i < 60; i++) {
      const x = r() * 38,
        y = r() * 480;
      line(
        i % 2 ? "#20120aaa" : "#cc884944",
        1 + r() * 3,
        [x, y],
        [x - 5, y + r() * 160],
      );
    }
    for (const y of [80, 347])
      for (let a = 0; a < 6; a++)
        line(
          a % 2 ? "#a47746" : "#29190f",
          5,
          [0, y + a * 4],
          [38, y + a * 4 - 5],
        );
    c.restore();
  }
  for (let a = 0; a < 130; a++) {
    const x = r() * 600,
      y = 489 - r() * 19,
      w = 6 + r() * 34;
    poly(
      "hsl(24 10% " + (9 + r() * 19) + "%)",
      [x - w, y],
      [x, y - w * 0.8],
      [x + w, y + 4],
    );
    poly("#121012a6", [x, y - w * 0.8], [x + w, y + 4], [x - 4, y + 3]);
  }
  glow(56, 106, 205, "#ff952299");
  line("#211709", 5, [68, 0], [68, 75]);
  c.fillStyle = "#201811";
  c.fillRect(47, 72, 42, 65);
  c.fillStyle = "#ffce63";
  c.fillRect(51, 81, 34, 46);
  glow(68, 103, 70, "#ffae16");
  c.fillStyle = "#fff6bd";
  c.fillRect(57, 84, 22, 39);
  for (const x of [49, 86]) line("#502508", 3, [x, 81], [135 - x, 128]);
  poly("#322116", [39, 81], [55, 63], [80, 63], [96, 81]);
  line("#d78b36", 2, [44, 79], [92, 79]);
  for (let i = 0; i < 100; i++) {
    c.fillStyle = "#ffdc875e";
    c.fillRect(r() * 600, r() * 480, r() * 3, 2);
  }
}
