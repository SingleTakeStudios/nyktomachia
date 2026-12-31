// The cities to come, played by their own names. Nothing of them has been built, so there is no picture to show: every word does what the ship did to its city.
// Each act is a function of its seconds and its length, and draws the same thing every time.
const r = i => {
    const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return x - Math.floor(x);
  },
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  ease = v => {
    const k = clamp(v);
    return k * k * (3 - 2 * k);
  },
  n1 = v => v.toFixed(1),
  n3 = v => v.toFixed(3),
  many = (n, f) => Array.from({length: n}, (_, i) => f(i)).join('');
const svg = (inner, style = '') =>
  `<svg viewBox="0 0 1920 1080" style="position:absolute;inset:0;${style}">${inner}</svg>`;
/** A word whose letters move on their own: `f(i, n, letter)` gives the style of each, or [style, other letter]. */
const word = (text, f = () => '', size = 230, style = '') =>
  `<h2 style="position:relative;white-space:nowrap;font-size:${size}px;${style}">${[
    ...text,
  ]
    .map((c, i, a) => {
      const q = f(i, a.length, c),
        [s, d] = Array.isArray(q) ? q : [q, c];
      return `<span style="display:inline-block;${s}">${d === ' ' ? '&nbsp;' : d}</span>`;
    })
    .join('')}</h2>`;
const eye = (x, y, w, col, open = 1) =>
  `<g transform="translate(${x} ${y})"><ellipse rx="${w}" ry="${n1(w * 0.42 * open)}" fill="${col}" opacity=".18"/><ellipse rx="${n1(w * 0.8)}" ry="${n1(w * 0.3 * open)}" fill="none" stroke="${col}" stroke-width="5"/><circle r="${n1(w * 0.2 * open)}" fill="${col}"/></g>`;

export const ACTS = {
  /** The clock ticks, the snow falls, and then neither does. */
  moscow: (t, d) => {
    const stop = d * 0.46,
      k = Math.min(t, stop),
      still = ease((t - stop) / 0.25),
      a = Math.floor(k * 5) * 18 + 200;
    return (
      svg(
        `<g transform="translate(960 540)" fill="none" stroke="${still > 0.5 ? '#9fd8ff' : '#ff7a2f'}" opacity=".55"><circle r="430" stroke-width="7"/>${many(12, i => `<path d="M0-400V-${i % 3 ? 375 : 345}" stroke-width="${i % 3 ? 6 : 12}" transform="rotate(${i * 30})"/>`)}<path d="M0 60V-350" stroke-width="7" transform="rotate(${a})"/><path d="M0 40V-230" stroke-width="13" transform="rotate(${n1(300 + k * 9)})"/></g>${many(130, i => `<circle cx="${n1(r(i) * 1920 + Math.sin(k * 2 + i) * 14)}" cy="${n1((r(i + 500) * 1080 + k * (170 + r(i + 900) * 160)) % 1080)}" r="${n1(2 + r(i + 77) * 4)}" fill="#dfefff" opacity=".8"/>`)}`,
      ) +
      word(
        'Moscow',
        i =>
          `transform:translateY(${n1(Math.sin(k * 7 + i * 0.9) * 20)}px);color:${still > 0.5 ? '#cfeaff' : '#f7efdf'}`,
      )
    );
  },
  /** The letters leave one after the other. A line stays where each has stood. */
  tbilisi: (t, d) => {
    const order = [3, 0, 5, 2, 6, 1, 4];
    return word('Tbilisi', i => {
      const k = ease((t - d * 0.28 - order[i] * d * 0.075) / 0.35);
      return `border-bottom:8px solid rgb(247 239 223/${n3(0.25 + k * 0.6)});margin:0 9px;color:rgb(247 239 223/${n3(1 - k)});text-shadow:none;filter:blur(${n1(k * 14)}px)`;
    });
  },
  /** Sand from below, blown sideways. */
  dubai: (t, d) => {
    const h = ease(t / (d * 0.85)) * 660;
    return (
      word(
        'Dubai',
        i =>
          `transform:translateY(${n1(ease((t - 0.3 - r(i) * 0.4) / d) * 150)}px) rotate(${n1((r(i + 4) - 0.5) * 22 * ease(t / d))}deg)`,
      ) +
      svg(
        `<defs><linearGradient id="s" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#c98a3c" stop-opacity="0"/><stop offset=".35" stop-color="#c98a3c" stop-opacity=".9"/><stop offset="1" stop-color="#6e4215"/></linearGradient></defs><rect y="${n1(1080 - h)}" width="1920" height="${n1(h + 1)}" fill="url(#s)"/>${many(
          240,
          i => {
            const y = 1080 - r(i + 60) * (h + 140);
            return `<path d="M${n1(((r(i) * 2300 + t * (900 + r(i + 9) * 1100)) % 2300) - 200)} ${n1(y)}h${n1(30 + r(i + 5) * 130)}" stroke="#f0c27a" stroke-width="${n1(1 + r(i + 3) * 3)}" opacity="${n3(0.15 + r(i + 2) * 0.5)}"/>`;
          },
        )}`,
      )
    );
  },
  /** Rain, and the water rises over the name. */
  mumbai: (t, d) => {
    const y = 1080 - ease(t / (d * 0.9)) * 540,
      wave = p =>
        `M0 ${n1(y)}${many(33, i => `L${i * 60} ${n1(y + Math.sin(i * 0.7 + t * 3 + p) * 13)}`)}V1080H0Z`;
    return (
      word(
        'Mumbai',
        i =>
          `transform:translateY(${n1(Math.sin(t * 3 + i * 0.8) * 10 * ease(t / d))}px)`,
      ) +
      svg(
        `${many(210, i => {
          const v = 1500 + r(i + 9) * 900,
            q = ((r(i + 40) * 1300 + t * v) % 1300) - 120;
          return `<path d="M${n1(r(i) * 2050 - q * 0.08)} ${n1(q)}l-7 ${n1(60 + r(i + 5) * 70)}" stroke="#a9d3f0" stroke-width="2.4" opacity="${n3(0.2 + r(i + 2) * 0.45)}"/>`;
        })}<path d="${wave(0)}" fill="#1b6e9c" opacity=".55"/><path d="${wave(2)}" fill="#0f4468" opacity=".6"/>`,
      )
    );
  },
  /** Nothing holds the letters down any more. */
  shanghai: (t, d) => {
    const s = d * 0.25;
    return (
      svg(
        many(70, i => {
          const q = Math.max(0, t - s - r(i) * 0.5);
          return `<rect x="${n1(r(i + 3) * 1920)}" y="${n1(1000 + r(i + 8) * 90 - q * q * (130 + r(i) * 260))}" width="${n1(6 + r(i + 5) * 26)}" height="${n1(6 + r(i + 6) * 26)}" fill="#ff7a2f" opacity="${n3(0.25 + r(i + 1) * 0.5)}" transform="rotate(${n1(q * 60 * (r(i + 2) - 0.5))} ${n1(r(i + 3) * 1920)} 540)"/>`;
        }),
      ) +
      word('Shanghai', i => {
        const q = Math.max(0, t - s - r(i + 21) * 0.55);
        return `transform:translate(${n1((r(i + 7) - 0.5) * 90 * q)}px,${n1(-q * q * (55 + r(i) * 70))}px) rotate(${n1((r(i + 31) - 0.5) * 70 * q)}deg)`;
      })
    );
  },
  /** The name is on the tip of the tongue, and gone. */
  tokyo: (t, d) => {
    const G = '東京名前誰何?XKNRAEVW';
    return word('Tokyo', (i, n, c) => {
      const k = (t - d * 0.2) / (d * 0.55),
        gone = k > 0.25 + i * 0.15;
      if (gone) return ['color:#c65cff;opacity:.9', '?'];
      return k > 0 && r(Math.floor(t * 14) * 7 + i) < k * 1.6
        ? [
            `opacity:.75;filter:blur(${n1(k * 5)}px)`,
            G[Math.floor(r(Math.floor(t * 14) * 13 + i) * G.length)],
          ]
        : '';
    });
  },
  /** The needle turns, and takes the town with it. */
  sydney: (t, d) => {
    const a = Math.sin(t * 2.1) * 130 + t * 190 + Math.sin(t * 5.3) * 60;
    return (
      svg(
        `<g transform="translate(960 540) rotate(${n1(Math.sin(t * 1.7) * 24)})" fill="none" stroke="#6fb1c9" opacity=".6"><circle r="420" stroke-width="5"/>${many(36, i => `<path d="M0-420v${i % 9 ? 22 : 60}" stroke-width="${i % 9 ? 3 : 9}" transform="rotate(${i * 10})"/>`)}</g><g transform="translate(960 540) rotate(${n1(a)})"><path d="M0-390 34 0H-34Z" fill="#ff4d4d" opacity=".75"/><path d="M0 390 34 0H-34Z" fill="#f7efdf" opacity=".4"/></g>`,
      ) +
      word(
        'Sydney',
        () => '',
        230,
        `transform:rotate(${n1(Math.sin(t * 1.9) * 15 * ease(t / 0.8))}deg)`,
      )
    );
  },
  /** Under the ice a light goes on, and it is not theirs. */
  antarctica: (t, d) => {
    const k = ease((t - d * 0.3) / (d * 0.5)),
      open = ease((t - d * 0.62) / 0.6);
    return (
      svg(
        `<defs><linearGradient id="i" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#9fd0ea" stop-opacity=".75"/><stop offset=".5" stop-color="#1d5a80" stop-opacity=".6"/><stop offset="1" stop-color="#04101c"/></linearGradient><radialGradient id="g"><stop offset="0" stop-color="#ffc83d" stop-opacity=".75"/><stop offset="1" stop-color="#ffc83d" stop-opacity="0"/></radialGradient></defs><path d="M0 505 260 488 520 512 900 494 1300 515 1620 490 1920 508V1080H0Z" fill="url(#i)"/><ellipse cx="960" cy="800" rx="760" ry="210" fill="url(#g)" opacity="${n3(k)}"/><ellipse cx="960" cy="800" rx="560" ry="72" fill="#050a14" stroke="#ffc83d" stroke-width="5" opacity="${n3(0.25 + k * 0.75)}"/><g opacity="${n3(open)}">${eye(960, 800, 120, '#ffc83d', Math.max(0.05, open))}</g>${many(9, i => `<path d="M${n1(200 + i * 190)} 505l${n1((r(i) - 0.5) * 160)} ${n1(80 + r(i + 4) * 130)} ${n1((r(i + 8) - 0.5) * 120)} 90" fill="none" stroke="#e8f6ff" stroke-width="3" opacity="${n3(0.5 * k)}"/>`)}`,
      ) + word('Antarctica', () => 'color:#f3fbff', 210, 'top:-190px')
    );
  },
  /** Every letter wears another face. At the end they all wear the same. */
  rio: (t, d) => {
    const F = [
        '#ffc83d',
        '#35a7e0',
        '#5cc45a',
        '#f27fc2',
        '#ff7a2f',
        '#f7efdf',
      ],
      end = t > d * 0.72,
      step = Math.floor(t * 8);
    return (
      word(
        'Rio de Janeiro',
        i => {
          const f = Math.floor(r(step * 17 + i) * 6);
          return end
            ? 'color:#c65cff'
            : `color:${F[f]};transform:scaleX(${r(step * 5 + i) < 0.2 ? -1 : 1}) translateY(${n1(Math.sin(t * 9 + i) * 12)}px)`;
        },
        190,
      ) +
      (end
        ? svg(
            eye(560, 300, 110, '#c65cff', ease((t - d * 0.72) / 0.2)) +
              eye(1360, 300, 110, '#c65cff', ease((t - d * 0.72) / 0.2)),
          )
        : '')
    );
  },
  /** A bridge that grows faster than anyone can drive. */
  sanfrancisco: (t, d) => {
    const k = ease(t / d),
      g = 1 + k * k * 3.2;
    return (
      svg(
        `<g fill="none" stroke="#e8553c" opacity=".85"><path d="M0 760H1920" stroke-width="12"/>${many(
          13,
          i => {
            const x = 960 + (i - 6) * 330 * g;
            return `<path d="M${n1(x)} 860V380" stroke-width="16"/><path d="M${n1(x)} 395Q${n1(x + 165 * g)} 860 ${n1(x + 330 * g)} 395" stroke-width="6"/>`;
          },
        )}</g>`,
      ) +
      word(
        'San Francisco',
        (i, n) =>
          `transform:translateX(${n1((i - (n - 1) / 2) * k * k * 150)}px)`,
        190,
        'top:-20px',
      )
    );
  },
  /** The ceiling comes down on the name. */
  newyork: (t, d) => {
    const k = ease(t / (d * 0.9)),
      y = 120 + k * 400;
    return (
      svg(
        `<defs><linearGradient id="c" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0a0514"/><stop offset="1" stop-color="#6a2aa8"/></linearGradient></defs><rect width="1920" height="${n1(y)}" fill="url(#c)"/><path d="M0 ${n1(y)}H1920" stroke="#d9a0ff" stroke-width="7"/>${many(24, i => `<path d="M${n1(r(i) * 1920)} ${n1(y)}v${n1(20 + r(i + Math.floor(t * 12)) * 90)}" stroke="#c65cff" stroke-width="4" opacity=".6"/>`)}`,
      ) +
      word(
        'New York',
        () => '',
        230,
        `transform-origin:50% 100%;transform:scale(${n3(1 + k * 0.14)},${n3(1 - k * 0.62)});top:70px`,
      )
    );
  },
  /** Three voices say it, and one of them lies. */
  london: (t, d) => {
    const q = Math.floor(t * 11),
      j = i => (r(q * 3 + i) - 0.5) * 70 * ease(t / d),
      alt = [
        'London',
        'London',
        'Trust me',
        'London',
        'It is Dora',
        'London',
        'Come home',
      ][Math.floor(r(Math.floor(t * 5)) * 7)];
    const ghost = (c, i, w) =>
      `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;mix-blend-mode:screen;opacity:.6;transform:translate(${n1(j(i))}px,${n1(j(i + 5) * 0.4)}px)">${word(w, () => `color:${c}`)}</div>`;
    return (
      ghost('#ff2f4f', 1, 'London') +
      ghost('#2fd6ff', 2, t > d * 0.35 ? alt : 'London') +
      word(
        'London',
        () => `opacity:${t > d * 0.35 && alt !== 'London' ? 0.15 : 0.95}`,
      ) +
      svg(
        many(
          26,
          i =>
            `<rect y="${n1(r(q + i * 3) * 1080)}" width="1920" height="${n1(1 + r(i) * 5)}" fill="#fff" opacity=".07"/>`,
        ),
      )
    );
  },
  /** Two halves of one word. */
  paris: (t, d) => {
    const k = ease((t - d * 0.3) / (d * 0.65)),
      x = k * 400;
    return (
      svg(
        `<path d="M960 0L${n1(948)} 220 975 430 944 640 968 850 955 1080" fill="none" stroke="#c65cff" stroke-width="${n1(2 + k * 10)}" opacity="${n3(ease((t - d * 0.25) / 0.2))}"/><g font-family="Barlow" font-weight="600" font-size="52" text-anchor="middle" opacity="${n3(k)}"><text x="${n1(960 - 190 - x)}" y="730" fill="#ffc83d">Danae</text><text x="${n1(960 + 150 + x)}" y="730" fill="#4fd6ff">Nikos</text></g>`,
      ) +
      word(
        'Paris',
        i =>
          `transform:translateX(${n1(i < 3 ? -x : x)}px) rotate(${n1((i < 3 ? -1 : 1) * k * 4)}deg);opacity:${n3(1 - k * 0.25)}`,
        250,
      )
    );
  },
  /** The wind drops, and with it everything that flew. */
  capetown: (t, d) => {
    const k = 1 - ease((t - d * 0.2) / (d * 0.5)),
      run = Math.min(t, d * 0.45) * 1500 + Math.max(0, t - d * 0.45) * 90;
    return (
      svg(
        many(
          90,
          i =>
            `<path d="M${n1(((r(i) * 2400 + run * (0.6 + r(i + 6) * 0.7)) % 2400) - 300)} ${n1(r(i + 4) * 1080 + (1 - k) * (1 - k) * 160)}h${n1((60 + r(i + 2) * 240) * k + 5)}" stroke="#bfe3ef" stroke-width="3" opacity="${n3((0.15 + r(i + 8) * 0.5) * (0.25 + k * 0.75))}"/>`,
        ),
      ) +
      word(
        'Cape Town',
        i =>
          `transform:skewX(${n1(-24 * k + Math.sin(t * 16 + i) * 4 * k)}deg) translateX(${n1(k * 30)}px)`,
        220,
      )
    );
  },
  /** Two herds, violet and gold. Then they run the same way. */
  nairobi: (t, d) => {
    const k = ease((t - d * 0.3) / (d * 0.4));
    return (
      svg(
        many(150, i => {
          const ally = i % 2,
            side = ally ? -1 : 1,
            v = (ally ? -1 : 1) * (1 - k) + k,
            y = 700 + r(i + 5) * 300,
            x =
              ((((960 +
                side * -500 +
                (r(i) - 0.5) * 1300 +
                Math.min(t, d * 0.5) * 330 * v +
                Math.max(0, t - d * 0.5) * 520) %
                2100) +
                2100) %
                2100) -
              90,
            h = Math.abs(Math.sin(t * 9 + i)) * 16;
          return `<ellipse cx="${n1(x)}" cy="${n1(y - h)}" rx="${n1(9 + r(i + 2) * 12)}" ry="${n1(6 + r(i + 2) * 7)}" fill="${ally ? (k > 0.5 ? '#ffc83d' : '#c65cff') : '#ffc83d'}" opacity="${n3(0.5 + r(i + 1) * 0.5)}"/>`;
        }),
      ) +
      word(
        'Nairobi',
        () => `color:${k > 0.5 ? '#ffc83d' : '#f7efdf'}`,
        230,
        'top:-90px',
      )
    );
  },
  /** The stars go out one by one, and then they all come back. */
  cairo: (t, d) => {
    const back = ease((t - d * 0.56) / 0.35);
    return (
      svg(
        `${many(420, i => {
          const off = ease((t - 0.1 - r(i + 9) * d * 0.4) / 0.15),
            o = Math.max(1 - off, back),
            z = 1.2 + r(i + 3) * 3.6 + (back > 0 ? (1 - back) * 5 : 0);
          return o < 0.02
            ? ''
            : `<circle cx="${n1(r(i) * 1920)}" cy="${n1(r(i + 50) * 1080)}" r="${n1(z)}" fill="${i % 7 ? '#fff' : '#ffc83d'}" opacity="${n3(o * (0.4 + r(i + 4) * 0.6))}"/>`;
        })}<path d="M300 1080 700 640 1100 1080ZM920 1080 1240 740 1560 1080Z" fill="#050a14" stroke="#ffc83d" stroke-width="4" stroke-opacity="${n3(back)}"/>`,
      ) +
      word(
        'Cairo',
        () =>
          `color:rgb(${back > 0.5 ? '255 200 61' : '247 239 223'}/${n3(Math.max(back, 1 - ease(t / (d * 0.5)) * 0.8))})`,
        260,
        'top:-90px',
      )
    );
  },
  /** Away at the speed of light. */
  jump: (t, d) => {
    const k = ease(t / d),
      q = 1 + k * k * 26;
    return svg(
      `<g transform="translate(960 540)">${many(420, i => {
        const a = r(i) * 6.2832,
          b = 40 + r(i + 50) * 1050,
          z = b * (1 + t * t * 0.35),
          l = 4 + q * q * 2.2 * (b / 700);
        return `<path d="M${n1(Math.cos(a) * z)} ${n1(Math.sin(a) * z)}L${n1(Math.cos(a) * (z + l))} ${n1(Math.sin(a) * (z + l))}" stroke="${i % 5 ? '#e9f4ff' : i % 2 ? '#8fd0ff' : '#ffc83d'}" stroke-width="${n1(2 + r(i + 7) * 3)}" stroke-linecap="round"/>`;
      })}</g><rect width="1920" height="1080" fill="#fff" opacity="${n3(ease((t - d + 0.35) / 0.35))}"/>`,
    );
  },
  /** Another sun, another planet, and somebody who watches. */
  world: (t, d) => {
    const names = ['The harbour', 'The factory', 'The capital'];
    return (
      svg(
        `<defs><radialGradient id="p" cx=".35" cy=".3"><stop offset="0" stop-color="#b45cff"/><stop offset=".55" stop-color="#4a1580"/><stop offset="1" stop-color="#0b0316"/></radialGradient></defs>${many(260, i => `<circle cx="${n1(r(i + 700) * 1920)}" cy="${n1(r(i + 750) * 1080)}" r="${n1(1 + r(i) * 2.4)}" fill="#fff" opacity="${n3(0.2 + r(i + 4) * 0.7)}"/>`)}<circle cx="960" cy="${n1(1400 - t * 14)}" r="860" fill="url(#p)" stroke="#d9a0ff" stroke-width="4"/><g font-family="Barlow" font-weight="600" font-size="64" fill="#f7efdf" text-anchor="middle">${names.map((n, i) => `<text x="${420 + i * 540}" y="850" opacity="${n3(ease((t - d * 0.4 - i * 0.55) / 0.2))}">${n}</text>`).join('')}</g>`,
      ) + word('Their world', () => 'color:#e6c2ff', 210, 'top:-230px')
    );
  },
  /** The parcel from the first day, and a line to sign on. */
  sign: (t, d) => {
    const k = ease((t - d * 0.4) / (d * 0.42));
    return svg(
      `<g fill="none" stroke-linejoin="round" transform="translate(960 380) scale(3.1) translate(-60 -60)"><rect x="14" y="30" width="92" height="70" rx="4" stroke="#ff7a2f" stroke-width="4"/><path d="M14 48h92M60 30v70" stroke="#ff7a2f" stroke-width="4"/><path d="M24 24 60 8l36 16" stroke="#f7efdf" stroke-width="4"/></g><path d="M560 850H1360" stroke="#f7efdf" stroke-width="4"/><text x="560" y="900" font-family="Barlow" font-weight="600" font-size="40" fill="#b9c1cc">Signature</text><path d="M640 820c60-120 110-130 90-40s-20 60 40-10 60-50 50 10 20 40 70-20 70-20 50 20 60 20 110-30 80 0 60 30 90-10 170-50" fill="none" stroke="#c65cff" stroke-width="9" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${n3(1 - k)}"/>`,
    );
  },
  /** The cage breaks, and the sun is out. */
  sun: (t, d) => {
    const k = ease((t - d * 0.5) / (d * 0.42)),
      R = 300;
    const bars = many(14, i => {
      const a = i * 25.7,
        q = k * (500 + r(i) * 900);
      return `<g transform="translate(${n1(Math.cos(a) * q)} ${n1(Math.sin(a) * q)}) rotate(${n1(k * 200 * (r(i + 5) - 0.5))})"><ellipse rx="${n1(R * Math.abs(Math.cos(i * 0.45)) + 6)}" ry="${R}" fill="none" stroke="#1a0d08" stroke-width="20" stroke-dasharray="${i % 2 ? '150 26' : '90 14'}" transform="rotate(${n1(i * 13)})"/></g>`;
    });
    return svg(
      `<defs><radialGradient id="q"><stop offset="0" stop-color="#fff6d8"/><stop offset=".28" stop-color="#ffd36b"/><stop offset=".5" stop-color="#ff8a2f" stop-opacity=".55"/><stop offset="1" stop-color="#ff7a2f" stop-opacity="0"/></radialGradient></defs><g transform="translate(960 480)"><circle r="${n1(420 + Math.sin(t * 3) * 12 + k * 1500)}" fill="url(#q)" opacity="${n3(0.5 + k * 0.5)}"/><circle r="${R - 12}" fill="#ffdf8f"/>${bars}</g><rect width="1920" height="1080" fill="#fff8e6" opacity="${n3(ease((t - d + 0.45) / 0.45))}"/>`,
    );
  },
};
