(function () {
  var bot = document.getElementById("bot");
  var eyes = document.getElementById("bot-eyes");
  if (!bot || !eyes) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TOP = 88, REST_X = 32, REST_Y = 31, TRAVEL_X = 7, TRAVEL_Y = 6.5;
  var size = bot.offsetWidth || 40;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function progress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    return max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
  }
  function targetY(p) {
    var bottom = window.innerHeight - size - 24;
    return TOP + p * Math.max(0, bottom - TOP);
  }
  function setEyes(gx, gy, blink) {
    eyes.setAttribute("transform",
      "translate(" + (gx * TRAVEL_X).toFixed(2) + " " + (REST_Y + gy * TRAVEL_Y).toFixed(2) + ") " +
      "scale(1 " + blink.toFixed(3) + ") translate(0 " + (-REST_Y) + ")");
  }
  function place(y, rot) {
    bot.style.transform = "translate3d(0," + y.toFixed(2) + "px,0) rotate(" + rot.toFixed(2) + "deg)";
  }

  // Reduced motion: one still pose, looking down at the page. No bob, tracking or blink.
  if (reduce) { place(TOP, 0); setEyes(0.3, 0.55, 1); return; }

  var y = targetY(progress()), vy = 0, gx = 0.3, gy = -0.1, vgx = 0, vgy = 0;
  var px = 0, py = 0, lastMove = -1e9, last = performance.now();
  var nextBlink = last + 2200 + Math.random() * 2500, blinkStart = -1;

  window.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    px = e.clientX; py = e.clientY; lastMove = performance.now();
  }, { passive: true });
  window.addEventListener("resize", function () { size = bot.offsetWidth || size; });

  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var p = progress();

    // Body follows scroll progress down the left gutter with a soft spring (slight overshoot).
    var ay = 90 * (targetY(p) - y) - 14 * vy;
    vy += ay * dt; y += vy * dt;
    var bob = Math.sin(now / 1000 * 2 * Math.PI / 3.0) * 2.5;
    place(y + bob, clamp(vy * 0.012, -4, 4));

    // Gaze: scroll sets the base look (further down the page, further down the eyes);
    // the mouse adds to it for a couple of seconds after it moves.
    var tx = 0.3, ty = -0.1 + 0.9 * p;
    var idle = (now - lastMove) / 1000;
    var w = idle < 2.5 ? 1 : clamp(1 - (idle - 2.5) / 1.5, 0, 1);
    if (w > 0) {
      var r = bot.getBoundingClientRect();
      var dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2);
      var d = Math.sqrt(dx * dx + dy * dy) || 1, m = Math.min(1, d / 320);
      tx += (dx / d) * m * w * 0.9; ty += (dy / d) * m * w * 0.9;
    }
    tx = clamp(tx, -1, 1); ty = clamp(ty, -1, 1);
    vgx += (260 * (tx - gx) - 26 * vgx) * dt; gx += vgx * dt;
    vgy += (260 * (ty - gy) - 26 * vgy) * dt; gy += vgy * dt;

    // Blink every few seconds.
    var b = 1;
    if (blinkStart < 0 && now >= nextBlink) blinkStart = now;
    if (blinkStart >= 0) {
      var t = (now - blinkStart) / 150;
      if (t >= 1) { blinkStart = -1; nextBlink = now + 3000 + Math.random() * 3000; }
      else b = 1 - 0.9 * Math.sin(Math.PI * t);
    }
    setEyes(gx, gy, b);
    requestAnimationFrame(frame);
  }
  place(y, 0); setEyes(gx, gy, 1);
  requestAnimationFrame(frame);
})();
