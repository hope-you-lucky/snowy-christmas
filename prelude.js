/* 序章：粒子汇聚 → 名字 → 圣诞色礼盒微开、左右轻蹦（等待轻点）→ 轻点后蹦出单个大光晕 + 一条点状螺旋拖尾
   盘旋飞到顶部消失 → 顺时针涡旋从底部聚合到中间 → 转逆时针下探成帘 → 由下而上螺旋点状拖尾生成圣诞树 → 顶部化星 → 交回成品树。
   全程圣诞色，不做粉→金渐变。 */
(() => {
  'use strict';
  const {sin, cos, PI, min, max, pow, sqrt, abs} = Math, TAU = 2 * PI;
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const ease = x => (x = clamp(x), x * x * (3 - 2 * x));
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  let seed = 1225;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const range = (a, b) => a + rnd() * (b - a);
  const normal = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.4;

  function sprite(rgb) {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d'), grad = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    for (const [t, a] of [[0, 1], [.09, .82], [.24, .4], [.5, .14], [.76, .04], [1, 0]])
      grad.addColorStop(t, 'rgba(' + rgb + ',' + a + ')');
    g.fillStyle = grad; g.fillRect(0, 0, 96, 96);
    return c;
  }
  // 圣诞色：香槟金 / 暖金 / 浅松绿 / 松绿 / 暖白 / 红点缀
  const gold = sprite('255,190,86'), cream = sprite('255,236,186');
  const pine = sprite('30,204,102'), mint = sprite('166,251,195');
  const ruby = sprite('255,72,52'), amber = sprite('255,140,54');
  const XMAS = ['rgb(255,214,134)', 'rgb(235,205,142)', 'rgb(166,251,195)',
                'rgb(30,204,102)', 'rgb(255,236,186)', 'rgb(255,110,70)'];
  const xmas = p => XMAS[min(5, Math.floor(p.f * 6))];
  const xmasSprite = p => p.kind > .93 ? ruby : p.kind > .78 ? mint : p.kind > .6 ? pine : p.kind > .32 ? cream : gold;

  const N = 1400;
  const P = Array.from({length: N}, () => ({
    a: rnd(), b: rnd(), c: rnd(), d: rnd(), e: rnd(), f: rnd(), g: rnd(), h: rnd(),
    r: range(.55, 1.65), kind: rnd()
  }));
  // 树：螺旋彩带上的点 + 锥内细雾，与成品树同一套几何
  const TN = 3000, FN = 1150;
  const T = Array.from({length: TN}, () => ({u: pow(rnd(), .94), off: normal(), r: range(.55, 1.85), f: rnd(), s: rnd()}));
  const F = Array.from({length: FN}, () => ({u: pow(rnd(), .9), a: rnd() * TAU, r: sqrt(rnd()), f: rnd(), s: range(.6, 1.7)}));

  let W = 0, H = 0, dpr = 1, cvs, ctx, namePts = [], R = 0, baseY = 0, cx = 0;
  let cxT = 0, sizeT = 0, topT = 0, trails = [];
  let unlocked = false, live = 0;
  const WAIT = 4.02;              // 礼盒成形后冻结，等轻点

  function nameTargets() {
    const c = document.createElement('canvas'), w = 600, h = 260;
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 168px "Songti SC","STSong","SimSun","Noto Serif CJK SC",serif';
    g.fillText('历历', w / 2, h / 2);
    let data;
    try { data = g.getImageData(0, 0, w, h).data; } catch (_) { return []; }
    const pts = [];
    for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3)
      if (data[(y * w + x) * 4 + 3] > 110) pts.push([(x - w / 2) / w, (y - h / 2) / h]);
    return pts;
  }
  function resize() {
    W = cvs.clientWidth || innerWidth; H = cvs.clientHeight || innerHeight;
    dpr = min(2, devicePixelRatio || 1, Math.sqrt(2600000 / (W * H)));
    cvs.width = Math.round(W * dpr); cvs.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = min(W * .40, H * .62); baseY = H * .79;
    cxT = W > 899 ? W * .37 : W / 2;
    sizeT = min(H * .654, W > 899 ? W * .7 : W * 1.055);
    topT = H * .453 - sizeT * .48;
    cx = cxT;                          // 礼盒/拖尾/涡旋/树共用同一中轴，衔接不断层
    namePts = nameTargets();
  }
  const scatter = p => [p.a * W, p.b * H];
  const cloud = p => [cx + normal() * W * .15, H * .45 + normal() * H * .16];
  const name = p => {
    if (!namePts.length) return cloud(p);
    const q = namePts[Math.floor(p.c * namePts.length)], k = min(W * .62 / 600, H * .5 / 260);
    return [cx + q[0] * 600 * k + normal() * 2, H * .45 + q[1] * 260 * k + normal() * 2];
  };
  const gift = p => [cx + normal() * 9 + sin(p.d * TAU) * 6, baseY + normal() * 7];
  // 视频 10-11.5s：只在礼盒旁绕一圈扁椭圆的小拖尾，随后短距离上升消失。
  // 大圈点状螺旋只在最后「圣诞树框架浮现」时出现（见 tree()）。
  function helixPoint(s) {
    const rx = min(W * .17, H * .28) * (1 - .35 * ease(s)), ry = rx * .34;
    const a = 1.45 * TAU * s + .3;
    const rise = ease(clamp((s - .35) / .65)) * H * .34;
    return [cx + cos(a) * rx, baseY - H * .03 - rise + sin(a) * ry];
  }
  const helix = (p, t) => {
    const q = clamp((t - 4.15) / 2.45);
    const [x, y] = helixPoint(min(p.a, q));
    return [x + normal() * 4, y + normal() * 4];
  };
  // 视频 13-16s：顺时针大圆盘从底部聚合到中间 → 转逆时针下探成帘 → 由下而上螺旋生成树
  const V0 = 6.85, VG = 7.25, V1 = 8.25, V2 = 9.2;
  function vortex(p, t) {
    const s = ease(clamp((t - VG) / (V1 - VG)));      // 顺时针聚合进度
    const rev = ease(clamp((t - V1) / (V2 - V1)));    // 逆时针下探进度
    const a = p.d * TAU + (t < V1 ? (t - V0) * 2.1 : (V1 - V0) * 2.1 - (t - V1) * 2.1);
    const rr = R * (1 - .58 * s) * (1 + .35 * rev) * (.18 + .82 * pow(p.a, .62))
             * (1 + .07 * sin(a * 3));
    const cy = baseY - (baseY - H * .58) * s;          // 从底部升到画面中间
    let x = cx + cos(a) * rr;
    let y = cy + sin(a) * rr * (.13 + .10 * s) + normal() * H * .02;
    if (rev > 0) {                                     // 反转后向下垂落，交给由下而上的螺旋拖尾
      const drop = pow(p.b, 1.4);
      y += rev * H * .30 * drop;
      x = cx + (x - cx) * (1 - .22 * rev * drop) + sin(a * 2 + p.c * 9) * R * .09 * rev;
    }
    return [x, y];
  }
  function position(p, t) {
    const T0 = t - p.h * .28;
    if (T0 < 1.0) return mix(scatter(p), cloud(p), ease(T0 / 1.0));
    if (T0 < 1.85) return mix(cloud(p), name(p), ease((T0 - 1) / .85));
    if (T0 < 2.85) return name(p);
    if (T0 < 3.65) return mix(name(p), gift(p), ease((T0 - 2.85) / .8));
    if (T0 < 4.15) return gift(p);
    if (T0 < 6.6) {                       // 粒子被螺旋拖尾逐个带出，沿点状轨迹排布
      const q = clamp((T0 - 4.15) / 2.45);
      if (p.a > q) {                       // 还没被拖尾带出的粒子聚在光斑头附近，礼盒处不留亮斑
        const [hx, hy] = helixPoint(q);
        return [hx + normal() * 9, hy + normal() * 9];
      }
      return mix(gift(p), helix(p, T0), ease((q - p.a) / .07));
    }
    return mix(helix(p, 6.6), vortex(p, t), ease((T0 - 6.45) / .7));
  }
  function alpha(p, t) {
    let a = .55 + .45 * pow((sin(t * 2.1 + p.e * 18) + 1) * .5, 2);
    a *= ease(t / .6);
    if (t < 1.0) a *= .35 + .65 * ease(t / 1.0);
    if (t > 1.55 && t < 2.85) a = min(1, a + .28);
    if (t > 6.4 && t < 7.1) a *= 1 - .42 * ease((t - 6.4) / .5);
    if (!unlocked && t > 3.7) return 0;             // 等待期粒子完全收进礼盒，不留星形亮团
    if (t > 4.15 && t < 6.6 && p.a > clamp((t - 4.15) / 2.45)) a *= .12;  // 未抽出的粒子不聚成亮团
    if (t > 7.0) a *= .8 + .2 * pow((sin(p.d * TAU * 2 + (t - 6.85) * 3.2) + 1) * .5, 2);
    if (t > V2) a *= 1 - ease((t - V2) / 1.05);      // 下探的粒子被由下而上的螺旋拖尾抽走
    return a;
  }
  function glow(s, x, y, r, a) {
    if (a <= .002 || r <= 0) return;
    ctx.globalAlpha = clamp(a); ctx.drawImage(s, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1;
  }
  function streak(x, y, r, a) {          // 炫亮横向光斑（彗星头）
    if (a <= .01) return;
    ctx.globalAlpha = clamp(a);
    ctx.drawImage(gold, x - r * 3.4, y - r * .34, r * 6.8, r * .68);
    ctx.globalAlpha = 1;
  }
  function flare(x, y, r, a) {           // 引诱点击的细长横向炫光
    if (a <= .01) return;
    ctx.globalAlpha = clamp(a);
    ctx.drawImage(gold, x - r * 5, y - r * .13, r * 10, r * .26);
    ctx.globalAlpha = 1;
  }
  function glint(x, y, r, a, col = '#fff6dc') {
    if (a <= .01) return;
    ctx.globalAlpha = clamp(a); ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x + r * .04, y - r * .06, x + r * .78, y);
    ctx.quadraticCurveTo(x + r * .04, y + r * .06, x, y + r);
    ctx.quadraticCurveTo(x - r * .04, y + r * .06, x - r * .78, y);
    ctx.quadraticCurveTo(x - r * .04, y - r * .06, x, y - r); ctx.fill(); ctx.globalAlpha = 1;
  }
  function head(t) {
    if (t < 4.15 || t > 7.05) return null;
    return helixPoint(clamp((t - 4.15) / 2.45));
  }
  function leaves(x, y, s, t, a) {    // 围绕礼盒的松绿树叶，和圣诞树同色
    const n = 14;
    for (let i = 0; i < n; i++) {
      const ang = i / n * TAU + .3 + sin(t * 1.15 + i * 1.7) * .1;
      const rx = s * (1.02 + .09 * sin(t * .9 + i));
      const lx = x + cos(ang) * rx, ly = y + s * .16 + sin(ang) * s * .5;
      const L = s * (.19 + .055 * sin(i * 2.3 + t * .8));
      ctx.save();
      ctx.globalAlpha = a * (.45 + .4 * pow((sin(t * 1.7 + i * 1.3) + 1) * .5, 2));
      ctx.translate(lx, ly); ctx.rotate(ang + PI / 2 + sin(t + i) * .2);
      ctx.fillStyle = i % 3 === 0 ? '#a6fbc3' : i % 3 === 1 ? '#1fbd6b' : '#43d98a';
      ctx.beginPath();
      ctx.moveTo(0, -L * .5);
      ctx.quadraticCurveTo(L * .32, -L * .06, 0, L * .5);
      ctx.quadraticCurveTo(-L * .32, -L * .06, 0, -L * .5);
      ctx.fill();
      ctx.restore();
      glow(i % 3 === 0 ? mint : pine, lx, ly, s * .16, a * .16);
    }
  }
  function giftBox(t) {                  // 圣诞礼盒：红盒 + 金带 + 松绿蝴蝶结，微微左右蹦跶像要开
    const appear = ease((t - 3.35) / .45), leave = 1 - ease((t - 4.2) / .3);
    const a = appear * leave;
    if (a <= .01) return;
    const s = min(W, H) * .088, x = cx, y = baseY + s * .2;
    const waiting = t <= WAIT + .001 && !unlocked;
    const beat = pow((sin(live * 3.3) + 1) * .5, 2);
    const sway = waiting ? sin(live * 2.5) : 0;
    const dx = sway * s * .055, dy = -abs(sin(live * 2.5)) * s * .045;
    const tilt = sway * .055;
    const pulse = waiting ? .84 + .16 * beat : 1;
    const lift = waiting ? s * (.10 + .05 * beat) : ease((t - 4.05) / .72) * s * 2.1;
    const spin = waiting ? -(.05 + .045 * beat) : ease((t - 4.05) / .72) * .5;
    if (waiting) {                       // 引诱点击：细长横向炫光 + 呼吸光晕 + 松绿树叶，无文字无光圈
      const fy = y + s * .13;
      flare(x, fy, s * (.55 + .10 * beat), .60 + .38 * beat);
      glow(gold, x, fy, s * (1.25 + .25 * beat), .15 + .10 * beat);
      glow(amber, x, fy, s * 1.9, .07 + .05 * beat);
      glow(cream, x, fy, s * .26, .10 + .08 * beat);
      leaves(x, y, s, live, .9);
    }
    ctx.save();
    ctx.translate(x + dx, y + dy); ctx.rotate(tilt); ctx.translate(-x, -y);
    glow(amber, x, y, s * (1.5 + .3 * beat), (.10 + .05 * beat) * a);
    glow(gold, x, y, s * .68, .12 * a);
    ctx.globalAlpha = a * pulse;
    ctx.fillStyle = '#b3121f'; ctx.fillRect(x - s * .62, y - s * .28, s * 1.24, s * .82);
    ctx.fillStyle = '#d8202c'; ctx.fillRect(x - s * .62, y - s * .28, s * 1.24, s * .12);
    ctx.fillStyle = '#ffd27a'; ctx.fillRect(x - s * .12, y - s * .28, s * .24, s * .82);
    ctx.fillStyle = '#fff0c4'; ctx.fillRect(x - s * .03, y - s * .28, s * .06, s * .82);
    ctx.save(); ctx.translate(x - spin * s * .8, y - s * .36 - lift); ctx.rotate(-spin);
    glow(gold, 0, 0, s * 1.1, .3 * a * pulse);
    ctx.globalAlpha = a * pulse;
    ctx.fillStyle = '#c91826'; ctx.fillRect(-s * .7, -s * .16, s * 1.4, s * .3);
    ctx.fillStyle = '#ffd27a'; ctx.fillRect(-s * .12, -s * .16, s * .24, s * .3);
    ctx.fillStyle = '#1fbd6b';
    ctx.beginPath(); ctx.ellipse(-s * .22, -s * .3, s * .24, s * .14, -.5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * .22, -s * .3, s * .24, s * .14, .5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#43d98a';
    ctx.beginPath(); ctx.ellipse(0, -s * .29, s * .11, s * .1, 0, 0, TAU); ctx.fill();
    ctx.restore(); ctx.restore();
    if (t > WAIT && t < WAIT + .2) {     // 轻点瞬间从礼盒里蹦出的那一下闪光
      const u = (t - WAIT) / .2;
      glow(gold, x, y, s * (.7 + 3.6 * ease(u)), (1 - u) * .75);
      glow(cream, x, y, s * (.35 + 1.5 * ease(u)), (1 - u) * .6);
    }
    if (t > 4.05 && t < 5.1 && !waiting) {
      for (let i = 0; i < 26; i++) {
        const u = i / 26, s2 = [gold, mint, cream, ruby][i % 4];
        glow(s2, x - spin * s * .8 + sin(u * 9 + i) * s * .3,
          y - s * .36 - lift * u + u * s * .8, s * (.16 - u * .1), (1 - u) * .7);
      }
    }
  }
  function comets(t, dt) {             // 只有一个大光晕 + 一条点状拖尾
    const q = head(t);
    if (!q) return;
    const fade = 1 - ease((t - 6.6) / .42);
    if (fade <= .01) return;
    if (dt > 0 && trails.length < 900) {
      const last = trails[trails.length - 1];
      if (!last || Math.hypot(q[0] - last.x, q[1] - last.y) > 2)
        trails.push({x: q[0], y: q[1], born: t, r: range(.6, 1.7), c: Math.floor(rnd() * 6)});
    }
    streak(q[0], q[1], min(W, H) * .026, .9 * fade);
    glow(gold, q[0], q[1], min(W, H) * .062, .95 * fade);
    glow(cream, q[0], q[1], min(W, H) * .02, fade);
    glint(q[0], q[1], min(W, H) * .018, .9 * fade);
  }
  function drawTrails(t) {
    for (let i = trails.length - 1; i >= 0; i--) {
      const d = trails[i], age = t - d.born;
      if (age > 2.6) { trails[i] = trails[trails.length - 1]; trails.pop(); continue; }
      const a = pow(1 - age / 2.6, 1.35) * .85 * (1 - ease((t - 6.75) / .55));
      if (i % 4 === 0) glow(d.c % 3 === 0 ? mint : cream, d.x, d.y, d.r * 2.3, a * .4);
      ctx.globalAlpha = a; ctx.fillStyle = XMAS[d.c];
      ctx.fillRect(d.x - d.r * .45, d.y - d.r * .45, d.r, d.r); ctx.globalAlpha = 1;
    }
  }

  // ---- 视频 12s 起的方式：点状螺旋拖尾自下而上盘旋，沿路留下粒子长成树 ----
  const TG = 9.0, TD = 3.15, TE = TG + TD;
  const turns = 5.12;
  const ribbonR = u => .018 + .393 * pow(u, 1.065);
  const ribbonY = u => .018 + .911 * pow(u, 1.26);
  function spiral(u, t) {
    const a = turns * TAU * u + 1.1 + .23 * t, r = ribbonR(u);
    return [cxT + cos(a) * r * sizeT, topT + sizeT * (ribbonY(u) + r * sin(a) * .071)];
  }
  function tree(t) {
    if (t < TG) return;
    const q = ease((t - TG) / TD), headU = 1 - q;
    // 锥内细雾：只显示螺旋已经过（下方）的部分
    for (let i = 0; i < FN; i++) {
      const p = F[i];
      if (p.u < headU) continue;
      const born = ease((p.u - headU) / .06);
      const a = born * (.22 + .42 * pow((sin(t * 1.7 + p.f * 21) + 1) * .5, 2));
      const ang = p.a + .23 * t * .55, rr = ribbonR(p.u) * sizeT * p.r;
      const x = cxT + cos(ang) * rr;
      const y = topT + sizeT * (ribbonY(p.u) + ribbonR(p.u) * sin(ang) * .071) + (p.f - .5) * sizeT * .014;
      ctx.globalAlpha = a; ctx.fillStyle = p.f > .78 ? XMAS[5] : p.f > .45 ? XMAS[3] : XMAS[1];
      ctx.fillRect(x - p.s * .4, y - p.s * .4, p.s, p.s);
    }
    ctx.globalAlpha = 1;
    // 螺旋彩带上的点：u 由 1（底部大盘）向 0（树顶）逐段点亮
    for (let i = 0; i < TN; i++) {
      const p = T[i];
      if (p.u < headU) continue;
      const born = ease((p.u - headU) / .028);
      const a = born * (.42 + .58 * pow((sin(t * 2.3 + p.f * 23) + 1) * .5, 2));
      const [x0, y0] = spiral(p.u, t), d = p.off * sizeT * .005;
      const x = x0 + d, y = y0 + d;
      ctx.globalAlpha = a; ctx.fillStyle = XMAS[p.f > .9 ? 5 : p.f > .66 ? 2 : p.f > .4 ? 0 : 4];
      ctx.fillRect(x - p.r * .45, y - p.r * .45, p.r, p.r);
      if (p.s > .955) glow(cream, x, y, p.r * 3.3, a * .55);
    }
    ctx.globalAlpha = 1;
    // 彗星头与点状拖尾（沿刚走过的螺旋段）
    for (let i = 104; i >= 0; i--) {
      const u = headU + i * .0025;
      if (u > 1) continue;
      const [x, y] = spiral(u, t), f = 1 - i / 105;
      ctx.globalAlpha = f * f * .9;
      ctx.fillStyle = i % 5 ? '#ffe6b0' : '#a6fbc3';
      ctx.fillRect(x - 1.05, y - 1.05, 2.1, 2.1);
      if (i % 13 === 0) glow(cream, x, y, sizeT * .008 * f, f * .5);
    }
    ctx.globalAlpha = 1;
    const [hx, hy] = spiral(headU, t);
    streak(hx, hy, sizeT * .036, .92);
    glow(gold, hx, hy, sizeT * .055, .9); glow(cream, hx, hy, sizeT * .02, 1);
    glint(hx, hy, max(7, sizeT * .013), .95);
    // 到达顶部化成树顶星
    const star = ease((q - .955) / .045);
    if (star > 0) {
      const sx = cxT, sy = topT - sizeT * .021;
      glow(gold, sx, sy, sizeT * .075, star * .9);
      glow(cream, sx, sy, sizeT * .03, star);
      glint(sx, sy, sizeT * .024, star);
    }
  }
  function backdrop(t) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#04080a'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(cxT, H * .5, 0, cxT, H * .5, max(W, H) * .72);
    g.addColorStop(0, 'rgba(12,42,30,.55)'); g.addColorStop(.55, 'rgba(8,20,18,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {
      const x = (i * 719.3 % W), y = (i * 431.7 % H), a = .1 + .32 * pow((sin(i * 3.1 + t * .8) + 1) * .5, 3);
      glint(x, y, .6 + (i % 4) * .35, a, '#e9f6e2');
    }
  }
  function draw(t, dt) {
    backdrop(t);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < N; i++) {
      const p = P[i], [x, y] = position(p, t), a = alpha(p, t);
      if (a <= .01) continue;
      glow(xmasSprite(p), x, y, p.r * 4.4, a * .42);
      if (i % 7 === 0) glint(x, y, p.r * 3.1, a * .7, '#fff6dc');
      else { ctx.globalAlpha = a; ctx.fillStyle = xmas(p); ctx.fillRect(x - p.r * .45, y - p.r * .45, p.r, p.r); ctx.globalAlpha = 1; }
    }
    drawTrails(t); giftBox(t); comets(t, dt); tree(t);
    ctx.globalCompositeOperation = 'source-over';
  }

  const DURATION = 12.6;
  function start(fromTree = false) {
    return new Promise(resolve => {
      cvs = document.createElement('canvas'); cvs.id = 'prelude';
      document.body.appendChild(cvs);
      ctx = cvs.getContext('2d', {alpha: false});
      trails = []; resize();
      unlocked = fromTree; live = 0;
      cvs.style.pointerEvents = fromTree ? 'none' : 'auto';
      cvs.style.cursor = fromTree ? '' : 'pointer';
      window.addEventListener('resize', resize);
      const offset = fromTree ? TG - .1 : 0;
      let begin = 0, raf = 0, done = false, prev = 0, t = offset;
      const unlock = () => {
        if (unlocked || done) return;
        unlocked = true;
        cvs.style.pointerEvents = 'none'; cvs.style.cursor = '';
        cvs.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', onKey);
      };
      const onKey = e => { if (e.key === 'Enter' || e.key === ' ') unlock(); };
      if (!fromTree) { cvs.addEventListener('pointerdown', unlock); window.addEventListener('keydown', onKey); }
      const finish = () => {
        if (done) return; done = true;
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', resize);
        cvs.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', onKey);
        cvs.style.transition = 'opacity .55s'; cvs.style.opacity = '0';
        setTimeout(() => cvs.remove(), 580);
        resolve();
      };
      const frame = ms => {
        if (!begin) begin = ms;
        live = (ms - begin) / 1000;
        const dt = prev ? min(.05, (ms - prev) / 1000) : 0;
        prev = ms;
        t = min(unlocked ? DURATION : WAIT, t + dt);   // 未轻点时冻结在礼盒跳动
        draw(t, dt);
        if (t >= DURATION) finish(); else raf = requestAnimationFrame(frame);
      };
      draw(offset, 0);
      raf = requestAnimationFrame(frame);
      window.ChristmasPrelude.skip = finish;
      window.ChristmasPrelude.unlock = unlock;
    });
  }
  window.ChristmasPrelude = {
    start, treeOnly: () => start(true), skip: null,
    debug(t, dt = 0) {
      if (!cvs) { cvs = document.createElement('canvas'); cvs.id = 'prelude'; document.body.appendChild(cvs); ctx = cvs.getContext('2d', {alpha: false}); resize(); }
      live = t; unlocked = t > WAIT;
      draw(t, dt);
    }
  };
})();
