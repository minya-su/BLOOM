
let bloom = 0.2;
let targetBloom = 0.2;
let yaw = 0;
let tilt = 0.8;
let size = 200;
let particles = [];
let center = { x: 0, y: 0 };
let turn = 0;

const flowers = [
  { x:  0.00, y: -1.25, scale: 0.46, turn: 0.3, speed: 0.060, max: 1.0 },
  { x: -0.85, y: -0.80, scale: 0.40, turn: 1.4, speed: 0.040, max: 1.0 },
  { x:  0.85, y: -0.80, scale: 0.42, turn: 2.5, speed: 0.050, max: 1.0 },
  { x: -0.55, y: -1.50, scale: 0.26, turn: 0.9, speed: 0.030, max: 0.25 },
  { x:  0.55, y: -1.55, scale: 0.28, turn: 5.2, speed: 0.025, max: 0.35 }
];
for (const f of flowers) f.bloom = 0.2;

function setup() {
  pixelDensity(1);
  createCanvas(windowWidth, windowHeight);
  for (let i = 0; i < 70; i++) {
    particles.push({ x: random(), y: random(), r: random(1, 3), phase: random(TWO_PI) });
  }
}

function draw() {
  drawBackground();

  if (window.handState && window.handState.visible) {
    targetBloom = window.handState.openness;
  } else {
    targetBloom = constrain(map(mouseX, width * 0.2, width * 0.8, 0, 1), 0, 1);
  }

  const targetTilt = constrain(map(mouseY, 0, height, 1.15, 0.45), 0.45, 1.15);
  tilt = lerp(tilt, targetTilt, 0.04);
  yaw = sin(frameCount * 0.006) * 0.6;

  const s = min(width, height) * 0.25;
  const origin = { x: width / 2, y: height * 0.55 };

  for (let i = 0; i < flowers.length; i++) {
    const f = flowers[i];
    f.px = origin.x + f.x * s + sin(frameCount * 0.015 + i) * s * 0.025;
    f.py = origin.y + f.y * s + cos(frameCount * 0.012 + i) * s * 0.018;
  }

  drawParticles();
  drawBranch(origin, s);

  for (const f of flowers) {
    f.bloom = lerp(f.bloom, targetBloom * f.max, f.speed);
    bloom = f.bloom;
    size = s * f.scale;
    turn = f.turn;
    center = { x: f.px, y: f.py };
    drawHalo();
    drawFlower();
  }
}

function project(x, y, z) {
  const a = yaw + turn;
  const x1 = x * cos(a) + z * sin(a);
  const z1 = -x * sin(a) + z * cos(a);

  const y2 = y * cos(tilt) - z1 * sin(tilt);
  const z2 = y * sin(tilt) + z1 * cos(tilt);

  const camera = size * 5;
  const k = camera / (camera - z2);

  return { x: center.x + x1 * k, y: center.y - y2 * k, z: z2 };
}

function drawBackground() {
  const ctx = drawingContext;
  const g = ctx.createRadialGradient(
    width / 2, height * 0.42, 0,
    width / 2, height * 0.42, max(width, height) * 0.7
  );
  g.addColorStop(0, '#1b2233');
  g.addColorStop(1, '#05070d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
}

function drawParticles() {
  noStroke();
  for (const p of particles) {
    const glow = 60 + 60 * sin(frameCount * 0.02 + p.phase);
    fill(255, 214, 225, glow);
    const drift = sin(frameCount * 0.008 + p.phase) * 12;
    circle(p.x * width + drift, p.y * height + drift, p.r);
  }
}

function petalPoint(angle, u, v) {
  const lift = lerp(1.5, 0.12, bloom) + u * lerp(0.35, 0.3, bloom);
  const len = size * lerp(0.7, 1, bloom);

  const out = u * len * cos(lift);
  const side = v * len * lerp(0.6, 1, bloom);
  const up = u * len * sin(lift) + v * v * len * 0.4;

  return project(
    cos(angle) * out - sin(angle) * side,
    up,
    sin(angle) * out + cos(angle) * side
  );
}

function petalOutline(angle, scale) {
  const points = [];
  for (let i = 0; i <= 28; i++) {
    const t = (TWO_PI / 28) * i;
    let u = (1 - cos(t)) / 2;
    const v = sin(t) * 0.44 * (0.3 + 0.7 * u);
    u -= 0.07 * exp(-v * v * 150) * pow(u, 8);
    points.push(petalPoint(angle, u * scale, v * scale));
  }
  return points;
}

function tracePath(points) {
  const ctx = drawingContext;
  ctx.beginPath();
  for (const p of points) ctx.lineTo(p.x, p.y);
  ctx.closePath();
}

function drawPetal(angle) {
  const ctx = drawingContext;
  const base = petalPoint(angle, 0, 0);
  const tip = petalPoint(angle, 1, 0);

  const g = ctx.createLinearGradient(base.x, base.y, tip.x, tip.y);
  g.addColorStop(0, 'rgba(255, 105, 160, 0.95)');
  g.addColorStop(0.45, 'rgba(255, 205, 222, 0.82)');
  g.addColorStop(1, 'rgba(238, 244, 255, 0.9)');

  ctx.save();
  ctx.fillStyle = g;
  tracePath(petalOutline(angle, 1));
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  noFill();
  stroke(255, 130, 175, 80);
  strokeWeight(1);
  for (const v of [-0.12, 0, 0.12]) {
    beginShape();
    for (let u = 0.05; u <= 0.7; u += 0.08) {
      const p = petalPoint(angle, u, v * u);
      vertex(p.x, p.y);
    }
    endShape();
  }
}

function drawHalo() {
  const ctx = drawingContext;
  const r = size * 1.7;
  const g = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, r);
  g.addColorStop(0, `rgba(255, 150, 195, ${0.1 + 0.25 * bloom})`);
  g.addColorStop(1, 'rgba(255, 150, 195, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(center.x - r, center.y - r, r * 2, r * 2);
}

function drawFlower() {
  const petals = [];
  for (let i = 0; i < 5; i++) {
    const angle = (TWO_PI / 5) * i + 0.3;
    petals.push({ angle: angle, depth: petalPoint(angle, 0.6, 0).z });
  }
  petals.sort((a, b) => a.depth - b.depth);

  for (let i = 0; i < 3; i++) drawPetal(petals[i].angle);
  drawStamens();
  for (let i = 3; i < 5; i++) drawPetal(petals[i].angle);
}

function drawStamens() {
  const ctx = drawingContext;
  const count = 16;
  const base = project(0, size * 0.05, 0);

  ctx.save();
  for (let i = 0; i < count; i++) {
    const a = (TWO_PI / count) * i;
    const r = size * (i % 2 ? 0.17 : 0.28) * lerp(0.3, 1, bloom);
    const h = size * (i % 2 ? 0.34 : 0.27);
    const end = project(cos(a) * r, h, sin(a) * r);

    stroke(255, 226, 180, 170);
    strokeWeight(1.2);
    line(base.x, base.y, end.x, end.y);

    noStroke();
    fill(255, 190, 120);
    circle(end.x, end.y, size * 0.035);
  }
  ctx.restore();
}

function drawBranch(origin, s) {
  const node = { x: origin.x, y: origin.y };

  noFill();
  stroke(80, 150, 120);

  const xs = [width / 2, width / 2 - s * 0.35, node.x + s * 0.15, node.x];
  const ys = [height + 10, height * 0.85, node.y + s * 0.5, node.y];

  strokeWeight(s * 0.028);
  bezier(xs[0], ys[0], xs[1], ys[1], xs[2], ys[2], xs[3], ys[3]);

  strokeWeight(s * 0.012);
  for (const f of flowers) {
    bezier(node.x, node.y,
           node.x, node.y - s * 0.4,
           lerp(node.x, f.px, 0.75), f.py + s * 0.35,
           f.px, f.py);
  }

  drawLeaf(bezierPoint(...xs, 0.55), bezierPoint(...ys, 0.55), s * 0.7, -PI * 0.85);
  drawLeaf(bezierPoint(...xs, 0.68), bezierPoint(...ys, 0.68), s * 0.6, -PI * 0.15);
}

function drawLeaf(x, y, len, angle) {
  push();
  translate(x, y);
  rotate(angle + sin(frameCount * 0.02) * 0.04);

  noStroke();
  for (const side of [-1, 1]) {
    if (side < 0) fill(105, 175, 140, 220);
    else fill(55, 115, 95, 220);
    beginShape();
    vertex(0, 0);
    bezierVertex(len * 0.25, side * len * 0.34, len * 0.7, side * len * 0.27, len, 0);
    vertex(0, 0);
    endShape(CLOSE);
  }
  pop();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
