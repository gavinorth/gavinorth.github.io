// Tube around a trefoil, with a frame perpendicular to its tangent.
const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d");
const { sin, cos, PI } = Math;
const curve = (t) => [
  sin(t) + 2 * sin(2 * t),
  cos(t) - 2 * cos(2 * t),
  -sin(3 * t),
];
const unit = (a) => {
  const length = Math.hypot(...a);
  return a.map((v) => v / length);
};
const cross = ([a, b, c], [x, y, z]) => [
  b * z - c * y,
  c * x - a * z,
  a * y - b * x,
];
const rows = 120,
  cols = 32;
const vertices = [];
for (let i = 0; i < rows; i++) {
  const t = (i * 2 * PI) / rows;
  const center = curve(t);
  const tangent = unit(curve(t + 0.001).map((v, k) => v - center[k]));
  const u = unit(cross(tangent, [0, 0, 1]));
  const v = cross(tangent, u);
  for (let j = 0; j < cols; j++) {
    const a = (j * 2 * PI) / cols;
    vertices.push(
      center.map((p, k) => p + 0.705 * (u[k] * cos(a) + v[k] * sin(a))),
    );
  }
}

let pitch = -0.28,
  yaw = 0.32;
let pending = false;
let resetFrom;
let resumeAt = 0; // auto-rotate stays paused until this timestamp
function draw() {
  pending = false;
  const points = vertices.map(([x, y, z]) => {
    const depth = z * cos(yaw) - x * sin(yaw);
    return [
      440 + 110 * (x * cos(yaw) + z * sin(yaw)),
      440 + 110 * (y * cos(pitch) - depth * sin(pitch)),
      depth * cos(pitch) + y * sin(pitch),
    ];
  });
  const faces = [];
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % cols ? i + 1 : i + 1 - cols;
    const a = points[i],
      b = points[j],
      c = points[(j + cols) % points.length],
      d = points[(i + cols) % points.length];
    // Only the screen-space winding is needed for back-face culling.
    if ((b[0]-a[0]) * (d[1]-a[1]) < (b[1]-a[1]) * (d[0]-a[0])) continue;
    faces.push({ path: [a, b, c, d], z: a[2] + b[2] + c[2] + d[2] });
  }
  ctx.clearRect(0, 0, 880, 880);
  ctx.lineWidth = 1.35;
  ctx.strokeStyle = "#afbfff";
  for (const { path, z } of faces.sort((a, b) => a.z - b.z)) {
    ctx.fillStyle = "hsl(232 98% " + (43 + z * 1.45) + "%)";
    ctx.beginPath();
    for (const p of path) ctx.lineTo(p[0], p[1]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function rotate(dx, dy) {
  resetFrom = null;
  yaw += dx;
  pitch += dy;
  resumeAt = performance.now() + 2500; // pause auto-rotate while the user interacts
  if (!pending) requestAnimationFrame(draw);
  pending = true;
}
let drag;
canvas.onpointerdown = (e) => {
  resetFrom = null;
  canvas.setPointerCapture(e.pointerId);
  drag = [e.clientX, e.clientY];
};
canvas.onpointermove = (e) => {
  if (!drag) return;
  rotate((e.clientX - drag[0]) * 0.01, (drag[1] - e.clientY) * 0.01);
  drag = [e.clientX, e.clientY];
};
canvas.onlostpointercapture = () => {
  drag = null;
  resumeAt = performance.now() + 2500; // wait a moment after release
};
canvas.onkeydown = (e) => {
  if (!e.key.startsWith("Arrow")) return;
  e.preventDefault();
  rotate(
    e.key === "ArrowLeft" ? -0.14 : e.key === "ArrowRight" ? 0.14 : 0,
    e.key === "ArrowUp" ? 0.14 : e.key === "ArrowDown" ? -0.14 : 0,
  );
};
document.querySelector("#reset").onclick = () => {
  const wrap = angle => Math.atan2(sin(angle), cos(angle));
  resetFrom = {
    start: performance.now(),
    pitch: wrap(pitch + 0.28),
    yaw: wrap(yaw - 0.32),
  };
  resumeAt = performance.now() + 2500;
};
draw();

// NEW: slow idle rotation
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let visible = true,
  last = 0;
new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(
  canvas,
);
function spin(now) {
  requestAnimationFrame(spin);
  if (resetFrom) {
    const t = calm.matches ? 1 : Math.max(0, Math.min(1, (now - resetFrom.start) / 550));
    const remaining = (1 - t) ** 3;
    pitch = -0.28 + remaining * resetFrom.pitch;
    yaw = 0.32 + remaining * resetFrom.yaw;
    if (t === 1) resetFrom = null;
    draw();
    return;
  }
  if (drag || now < resumeAt || !visible || document.hidden || calm.matches) {
    last = now;
    return;
  }
  const dt = now - last;
  if (dt < 33) return; // about 30 fps is enough and lighter on phones
  last = now;
  yaw += Math.min(dt, 100) * 0.0003; // about 21 seconds per full turn
  draw();
}
requestAnimationFrame(spin);
