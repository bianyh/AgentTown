// Original pixel art. All coordinates are in virtual pixels.
const Office = (() => {
  const W = 576,
    H = 360;
  const colors = [
    "#77f0b5",
    "#ff9e88",
    "#82c9ff",
    "#ffd179",
    "#d8a6ff",
    "#f88fbf",
  ];
  const palettes = {
    sunset: [
      "#514693",
      "#cf76a3",
      "#ffb579",
      "#ffdb91",
      "#5b5688",
      "#3d416b",
      "#252d50",
      "#f4bc70",
      "#4a3b4c",
      "#594956",
      "#403847",
    ],
    day: [
      "#469ad2",
      "#78d4ef",
      "#c3f2ec",
      "#fffbd8",
      "#749ccb",
      "#517dac",
      "#304d80",
      "#bbdeef",
      "#665259",
      "#795f5c",
      "#59464a",
    ],
    moon: [
      "#101932",
      "#20326c",
      "#935f98",
      "#ffe6bc",
      "#3a4067",
      "#292f53",
      "#141e3b",
      "#9a91fb",
      "#2b2b40",
      "#353348",
      "#242338",
    ],
    rain: [
      "#25365a",
      "#6362aa",
      "#c6899d",
      "#ffdcc6",
      "#454873",
      "#373757",
      "#1f2949",
      "#70d4eb",
      "#313343",
      "#403e52",
      "#272938",
    ],
  };
  const desks = Array.from({ length: 6 }, (_, i) => [
    105 + (i % 3) * 183,
    137 + Math.floor(i / 3) * 98,
  ]);
  const black = "#1c1e34";
  function build(canvas) {
    const c = canvas.getContext("2d");
    c.imageSmoothingEnabled = false;
    const r = (x, y, w, h, fill) => {
      c.fillStyle = fill;
      c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    function label(text, x, y, color, size = 10) {
      c.fillStyle = color;
      c.textAlign = "center";
      c.font = size + "px Display, monospace";
      c.fillText(text, Math.round(x), Math.round(y));
    }
    function glow(x, y, radius, color) {
      const g = c.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, color);
      g.addColorStop(1, "#00000000");
      r(x - radius, y - radius, radius * 2, radius * 2, g);
    }
    function disk(x, y, radius, color) {
      for (let i = -radius; i <= radius; i++) {
        const a = Math.round(Math.sqrt(radius * radius - i * i));
        r(x - a, y + i, 2 * a + 1, 1, color);
      }
    }
    function city(p, weather, tick) {
      const sky = c.createLinearGradient(0, 0, 0, 88);
      sky.addColorStop(0, p[0]);
      sky.addColorStop(0.57, p[1]);
      sky.addColorStop(1, p[2]);
      r(0, 0, W, 100, sky);
      const night = weather === "moon";
      if (night)
        for (let j = 0; j < 48; j++)
          r(
            (19 * j) % W,
            (j * 53) % 55,
            1 + ((j + tick) % 33) / 30,
            1,
            "#fbf0dc",
          );
      if (weather !== "rain") {
        glow(407, 33, 53, p[3] + "96");
        disk(407, 33, 18, p[3]);
        if (night) disk(414, 27, 15, p[0]);
        else
          for (let i = 0; i < 4; i++) r(386, 35 + i * 4, 40, 1 + (i % 2), p[1]);
      }
      for (let j = 0; j < 9; j++) {
        const x = ((j * 117 + tick * 0.18) % 690) - 90,
          y = 12 + ((j * 23) % 48);
        r(x, y, 40 + j, 2, "#ffefe533");
        r(x + 22, y - 4, 26, 4, "#ffefe52b");
        r(x + 18, y + 5, 53, 1, "#ffefe566");
      }
      for (let layer = 0; layer < 3; layer++) {
        for (let i = 0; i < 28; i++) {
          const x = i * 24 - 10 + layer * 3,
            y = 19 + ((i * 17 + i * i + layer * 13) % 35) + layer * 17;
          const col = p[4 + layer],
            width = 16 + (i % 4) * 4;
          r(x, y, width, 99 - y, col);
          r(x + 3, y - 3, width / 2, 3, col);
          if (i % 4 === 1) {
            r(x + 5, y - 14, 1, 12, col);
            r(x + 5, y - 14, 1, 2, tick % 30 < 18 ? "#ff7069" : col);
          }
          for (let u = 2; u < width - 2; u += 5)
            for (let v = y + 4; v < 90; v += 6) {
              let seed = (x + u * 7 + v * 17) % 13;
              if (seed < 6)
                r(x + u, v, 3, 3, seed < 2 ? p[7] + "b0" : "#b4ceff44");
            }
        }
      }
      if (weather === "rain")
        for (let i = 0; i < 230; i++) {
          let x = (i * 419 - ((2 * tick) % W) + W) % W,
            y = (i * 61 + tick * 5) % 96;
          for (let j = 0; j < 3; j++) r(x - j, y + j * 2, 1, 2, "#bef1ff77");
        }
      for (let i = 0; i <= W; i += 96) {
        r(i - 3, 0, 7, 99, black);
        r(i - 2, 0, 1, 99, "#667498");
        for (let j = 0; j < 46; j++) r(i + 32 - j, 6 + j, 14, 1, "#ffffff0b");
      }
      r(0, 0, W, 4, black);
      r(0, 66, W, 3, black);
      r(0, 88, W, 4, "#888ba2");
      r(0, 92, W, 16, black);
      r(0, 94, W, 8, "#3a3953");
      for (const x of [96, 288, 480]) {
        r(x - 1, 0, 2, 16, black);
        r(x - 6, 16, 12, 3, black);
        r(x - 11, 19, 22, 4, black);
        r(x - 10, 23, 20, 2, "#ffdd95");
        glow(x, 26, 20, "#ffaf5755");
      }
    }
    function plant(x, y, k = 1) {
      c.save();
      c.translate(x, y);
      c.scale(k, k);
      r(-10, -3, 22, 5, "#1b1b3277");
      r(-7, -11, 14, 11, black);
      r(-6, -9, 12, 8, "#b05955");
      r(-8, -12, 16, 4, "#eb9659");
      r(-4, -7, 4, 6, "#e6824c");
      for (let i = 0; i < 5; i++) {
        const dx = (i - 2) * 4,
          h = [6, 12, 19, 9, 5][i];
        r(dx - 2, -12 - h, 5, h, i % 2 ? "#439373" : "#1f745c");
        r(dx - 3, -13 - h, 6, 5, "#60bb76");
        r(dx - 2, -14 - h, 4, 2, "#9bde77");
      }
      c.restore();
    }
    function shelf(x, y) {
      r(x, y, 60, 28, black);
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 11; j++) {
          const h = 6 + ((j * 7 + i * 3) % 5),
            col = ["#68a1bb", "#e7996b", "#c17577", "#9b80c7", "#ffe6b1"][
              (i * 2 + j) % 5
            ];
          r(x + 4 + j * 5, y + 12 + i * 13 - h, 4, h, col);
          r(x + 4 + j * 5, y + 14 + i * 13 - h, 4, 1, "#ffffff70");
        }
        r(x, y + 12 + i * 13, 60, 2, "#916258");
      }
      r(x - 1, y - 2, 62, 3, "#d89469");
    }
    function room(p, tick, weather) {
      r(0, 100, W, H, p[10]);
      for (let j = 0; j < 24; j++) {
        for (let i = 0; i < 13; i++) {
          const x = i * 50 - 25 * (j % 2),
            y = 108 + j * 11;
          r(x, y, 49, 10, (i + j * 3) % 5 ? p[8] : p[9]);
          r(x + 6, y + 2, 14, 1, "#ffffff08");
          if ((i + j) % 4) r(x + 27, y + 7, 16, 1, "#1a1d3022");
        }
      }
      city(p, weather, tick);
      for (let x of [12, 535]) {
        for (let i = 0; i < 2; i++) {
          r(x + i * 14, 78, 13, 31, black);
          r(x + 1 + i * 14, 79, 11, 28, "#363a51");
          for (let k = 0; k < 5; k++) {
            r(x + 2 + i * 14, 81 + k * 5, 8, 3, "#171f33");
            r(
              x + 3 + i * 14,
              82 + k * 5,
              2,
              1,
              (i + k + Math.floor(tick / 4)) % 4 ? "#67efc1" : "#ff9670",
            );
          }
        }
      }
      shelf(160, 83);
      shelf(354, 83);
      plant(173, 81, 0.72);
      plant(391, 81, 0.7);
      plant(55, 109);
      plant(523, 109);
      plant(25, 219, 1.3);
      plant(550, 219, 1.3);
      r(245, 68, 86, 26, black);
      r(247, 70, 82, 22, "#393454");
      r(249, 72, 78, 18, "#21243d");
      glow(288, 83, 50, "#73ffdc20");
      label("AgentTown", 288, 85, "#8efbd8", 12);
      // Break room, rug, low tables and cushions.
      r(168, 301, 240, 56, "#262538");
      r(171, 303, 234, 52, "#3e5966");
      r(174, 306, 228, 46, "#56808c");
      r(176, 308, 224, 42, "#446373");
      for (let i = 0; i < 18; i++) {
        r(176 + 13 * i, 309, 2, 40, "#99e0cb16");
      }
      for (const x of [203, 288, 373]) {
        r(x - 28, 315, 56, 26, "#20243a");
        r(x - 26, 315, 52, 23, "#a86558");
        r(x - 26, 313, 52, 19, "#e6a96d");
        r(x - 25, 313, 50, 2, "#ffce86");
        r(x - 12, 318, 13, 10, "#c9bca8");
        r(x - 10, 317, 11, 10, "#f0d8b6");
        r(x - 7, 319, 7, 1, "#7e7688");
        r(x - 7, 322, 5, 1, "#7e7688");
        mug(x + 13, 323, tick);
      }
      plant(151, 352, 1.4);
      plant(427, 352, 1.5);
      for (let i = 0; i < 2; i++) {
        let x = i ? 459 : 38;
        r(x, 318, 78, 31, black);
        r(x + 2, 314, 74, 28, "#457d7d");
        r(x + 4, 316, 70, 12, "#72ada0");
        r(x + 4, 329, 70, 9, "#68a19d");
        r(x + 36, 316, 2, 23, "#437477");
        r(x - 2, 327, 9, 17, "#518786");
        r(x + 70, 327, 9, 17, "#518786");
        r(x + 11, 322, 12, 10, "#f3b778");
        r(x + 13, 322, 2, 10, "#ffc987");
      }
    }
    function mug(x, y, tick) {
      r(x - 4, y - 6, 8, 7, "#ffda9f");
      r(x - 3, y - 5, 6, 2, "#583946");
      r(x + 4, y - 5, 2, 4, "#ffc993");
      const s = Math.floor(tick / 3) % 6;
      r(x - 2, y - 9 - s, 2, 3, "#fff4d759");
      r(x, y - 12 - s, 1, 2, "#fff4d730");
    }
    function desk(x, y, i, state, tick) {
      const col = colors[i];
      r(x - 61, y + 10, 126, 27, "#10162c75");
      for (let j of [-54, 47]) r(x + j, y + 19, 7, 14, black);
      r(x - 61, y - 1, 122, 27, black);
      r(x - 59, y + 1, 118, 23, "#8e5251");
      r(x - 59, y, 118, 19, "#d48a64");
      r(x - 58, y, 116, 2, "#eaa474");
      r(x - 58, y + 18, 116, 2, "#f9bb78");
      r(x - 32, y + 7, 65, 10, "#6e5158");
      r(x - 20, y + 9, 28, 7, black);
      r(x - 18, y + 10, 24, 4, "#788197");
      for (let k = 0; k < 8; k++) r(x - 17 + k * 3, y + 10, 1, 3, "#464465");
      r(x + 16, y + 10, 5, 6, "#baa6a4");
      r(x - 12, y + 5, 24, 3, black);
      r(x - 3, y, 6, 7, "#444662");
      r(x - 24, y - 25, 48, 28, black);
      r(x - 22, y - 23, 44, 24, "#364960");
      r(x - 21, y - 22, 42, 21, "#172a41");
      if (state !== "empty") {
        const light = state === "error" ? "#ff8576" : col;
        glow(x, y, 36, light + "32");
        for (let k = 0; k < 5; k++) {
          r(x - 18, y - 19 + k * 4, 2, 2, "#506e7b");
          const length =
            6 +
            ((i + k * 17 + (state === "code" ? Math.floor(tick / 3) : 0)) % 18);
          r(
            x - 13 + (k % 3) * 2,
            y - 19 + k * 4,
            length,
            2,
            k % 3 ? light : "#ceedff",
          );
        }
        r(x + 12, y - 20, 1, 18, "#3a4a6b");
        for (let k = 0; k < 5; k++)
          r(x + 14, y - 19 + k * 4, 2 + (k % 4), 2, "#6e8ca3");
        r(x + 19, y + 1, 3, 1, light);
      }
      if (i % 2) plant(x + 46, y + 12, 0.65);
      else mug(x + 41, y + 11, tick);
      if (i % 2) mug(x - 42, y + 11, tick);
      else {
        r(x - 51, y + 2, 12, 10, "#b55c52");
        r(x - 50, y + 1, 12, 8, "#efbd8e");
        r(x - 47, y, 9, 2, "#fff6c4");
      }
      r(x - 14, y + 25, 28, 23, black);
      r(x - 12, y + 24, 24, 21, "#48526b");
      r(x - 16, y + 47, 32, 3, black);
    }
    function person(x, y, i, tick, walk, state) {
      const color = colors[i];
      const skin = [
        "#ffd4a2",
        "#c78b73",
        "#f3b998",
        "#ffe0b6",
        "#d69568",
        "#fac896",
      ][i];
      const hair = [
        "#46405c",
        "#52334c",
        "#464668",
        "#865134",
        "#36283f",
        "#d97466",
      ][i];
      const step = walk ? Math.floor(tick / 2) % 2 : 0;
      const jump =
        state === "done" ? Math.round(Math.abs(Math.sin(tick * 0.22)) * 5) : 0;
      r(x - 12, y - 2, 24, 4, "#14182c70");
      y -= jump;
      r(x - 8, y - 7 - step * 3, 6, 7, black);
      r(x + 2, y - 7 - (walk ? 1 - step : 0) * 3, 6, 7, black);
      y += walk ? step : Math.floor(tick / 7 + i) % 2;
      r(x - 10, y - 17, 20, 12, black);
      r(x - 8, y - 17, 16, 10, color);
      r(x - 8, y - 8, 16, 2, "#00000042");
      r(x - 2, y - 17, 4, 6, "#ffffffb0");
      for (let side of [-1, 1]) {
        const hand =
          state === "done"
            ? 8
            : state === "code" || state === "test"
              ? (tick + i + side) % 4
              : 0;
        r(x + side * 11 - 2, y - 16 - hand, 5, 8, color);
        r(x + side * 11 - 2, y - 12 - hand, 5, 4, skin);
      }
      r(x - 11, y - 31, 22, 15, black);
      r(x - 8, y - 34, 16, 21, black);
      r(x - 10, y - 30, 20, 12, hair);
      r(x - 8, y - 33, 16, 5, hair);
      r(x - 8, y - 25, 16, 10, skin);
      r(x - 6, y - 27, 12, 2, skin);
      r(x - 8, y - 28, 7, 4, hair);
      r(x + 3, y - 28, 6, 3, hair);
      for (let dx of [-5, 3]) {
        r(x + dx, y - 22, 2, (tick + i * 7) % 65 < 3 ? 1 : 4, black);
        r(x + dx - 1, y - 18, 4, 1, "#ef807e77");
      }
      if (i % 3 === 0) {
        r(x - 9, y - 33, 18, 5, color);
        r(x - 11, y - 30, 23, 3, color);
        r(x + 1, y - 32, 4, 3, "#fff1cd");
      }
      if (i % 3 === 1) {
        r(x - 10, y - 29, 20, 2, color);
        for (let dx of [-12, 8]) {
          r(x + dx, y - 25, 5, 8, color);
          r(x + dx + 1, y - 23, 3, 4, hair);
        }
      }
      if (i % 3 === 2) {
        r(x - 9, y - 22, 18, 1, black);
        r(x - 8, y - 21, 7, 4, "#433f5c");
        r(x + 1, y - 21, 7, 4, "#433f5c");
        r(x - 7, y - 21, 2, 1, "#e0eeff");
        r(x + 2, y - 21, 2, 1, "#e0eeff");
      }
      if (state === "error") {
        r(x - 3, y - 16, 6, 2, black);
        r(x + 9, y - 30, 3, 5, "#a4e4ff");
      }
    }
    function cat(tick) {
      const u = tick * 0.014,
        side = Math.sin(u) > 0 ? 1 : -1;
      c.save();
      c.translate(Math.round(W / 2 + 244 * Math.sin(u)), 294);
      c.scale(Math.cos(u) > 0 ? 1 : -1, 1);
      r(-9, 0, 18, 2, "#17152980");
      r(-9, -8, 16, 7, "#ffbb73");
      r(2, -14, 10, 10, "#febb7a");
      r(2, -16, 3, 3, "#febb7a");
      r(9, -16, 3, 3, "#febb7a");
      r(8, -11, 2, 2, black);
      r(11, -8, 2, 2, "#ffc6c0");
      r(-6, -3, 3, 4, "#fff4c4");
      r(4, -3 + (Math.floor(tick / 3) % 2), 3, 4, "#fff4c4");
      r(-12, -10, 4, 5, "#fca467");
      r(-14, -13 + (Math.floor(tick / 4) % 2), 3, 6, "#ffdfae");
      c.restore();
    }
    function draw(
      crew,
      { tick = 0, weather = "sunset", selected = 0, showLabels = true } = {},
    ) {
      room(palettes[weather] || palettes.sunset, tick, weather);
      desks.forEach(([x, y], i) =>
        desk(x, y, i, crew[i]?.state || "empty", tick),
      );
      const targets = [];
      for (let i = 0; i < crew.length; i++) {
        const agent = crew[i],
          [dx, dy] = desks[i];
        const state = agent.state;
        const dest =
          state === "sync"
            ? [203 + (i % 3) * 85, i < 3 ? 317 : 352]
            : [dx, dy + 51];
        const p = agent.position ?? (agent.position = [dx, dy + 51]);
        // Walk along the clear aisle between desk columns.
        const lane = dx + (i % 3 === 2 ? -88 : 87);
        let tx = dest[0],
          ty = dest[1];
        if (p[1] !== ty) {
          if (p[0] !== lane) {
            tx = lane;
            ty = p[1];
          } else tx = lane;
        }
        const moving = p[0] !== dest[0] || p[1] !== dest[1];
        if (tick !== agent.lastTick) {
          agent.lastTick = tick;
          p[0] += Math.sign(tx - p[0]) * Math.min(6, Math.abs(tx - p[0]));
          p[1] += Math.sign(ty - p[1]) * Math.min(6, Math.abs(ty - p[1]));
        }
        let x = p[0],
          y = p[1];
        if (state === "plan" && !moving)
          x += Math.round(Math.sin(tick * 0.065 + i) * 40);
        targets.push({ i, x, y, state, walking: moving || state === "plan" });
      }
      cat(tick);
      for (const { i, x, y, state, walking } of [...targets].sort(
        (a, b) => a.y - b.y,
      )) {
        let col = colors[i];
        if (i === selected) {
          glow(x, y - 17, 42, col + "33");
          r(x - 14, y, 28, 2, col);
        }
        person(x, y, i, tick, walking, state);
        const sym =
          {
            plan: "?",
            test: ">_",
            code: "<>",
            read: "..",
            reply: "ok",
            error: "!",
            done: "+",
            sync: "&",
            idle: "z",
          }[state] || "·";
        const bx = x + 22,
          by =
            y -
            37 -
            (i === selected ? Math.round(2 * Math.sin(tick * 0.18)) : 0);
        r(bx - 9, by - 9, 18, 14, black);
        r(bx - 7, by - 7, 14, 10, state === "error" ? "#ff7f77" : col);
        r(bx - 6, by + 3, 3, 3, black);
        label(sym, bx, by + 1, black, 9);
        if (state === "done")
          for (let a = 0; a < 6; a++) {
            let v = (tick + a * 7) % 32;
            r(x - 19 + a * 8, y - 36 - v, 2, 3, colors[a]);
          }
        if (showLabels) {
          const name = crew[i].name.slice(0, 12);
          c.font = "9px Display, monospace";
          const width = Math.ceil(c.measureText(name).width) + 14;
          const py = Math.min(y + 5, H - 14);
          r(x - width / 2 - 1, py - 1, width + 2, 14, black);
          r(x - width / 2, py, width, 12, i === selected ? col : black);
          label(name, x, py + 9, i === selected ? black : col, 9);
        }
      }
      return targets;
    }
    return { draw, person };
  }
  return { build, colors, desks, W, H };
})();
