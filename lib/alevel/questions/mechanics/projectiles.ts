import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "projectiles";

// Angles in checks are in radians (30° is pi/6), except where a roots check says degrees.
export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Horizontal and vertical components",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question:
      "A particle is projected with speed $26$ m s⁻¹ at an angle of $40^\\circ$ above the horizontal. Find the horizontal component of its initial velocity, to 3 significant figures.",
    answer: "$19.9$ m s⁻¹",
    accept: { kind: "number", value: 19.917155521093427, sf: 3 },
    check: { kind: "value", expr: "26*cos(40*pi/180)" },
    diagram: { type: "projectile", u: 26, angle: 40, uLabel: "26 m s⁻¹", start: "O" },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Horizontal projection",
    set: "warm-up",
    marks: 3,
    calculator: false,
    question:
      "A ball is thrown horizontally with speed $8$ m s⁻¹ from the top of a vertical cliff $44.1$ m above the sea. Taking $g = 9.8$ m s⁻², find the horizontal distance from the foot of the cliff to the point where the ball hits the sea.",
    answer: "$24$ m (the ball takes $3$ s to fall)",
    accept: { kind: "number", value: 24, sf: 2 },
    check: { kind: "value", expr: "8*sqrt(2*44.1/9.8)" },
    diagram: { type: "projectile", u: 8, angle: 0, height: 44.1, from: "cliff", below: "sea", uLabel: "8 m s⁻¹", heightLabel: "44.1 m", rangeLabel: "d" },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Horizontal and vertical components",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question:
      "At a certain instant, the velocity of a projectile has a horizontal component of $12$ m s⁻¹ and a vertical component of $5$ m s⁻¹ downwards. Find the angle that its direction of motion makes with the horizontal, to 3 significant figures.",
    answer: "$22.6$° below the horizontal",
    accept: { kind: "number", value: 22.61986494804043, sf: 3 },
    check: { kind: "value", expr: "atan(5/12)*180/pi" },
    diagram: { type: "vectors", axes: { x: "horizontal", y: "up" }, arrows: [{ to: [12, 0], label: "12 m s⁻¹", kind: "velocity" }, { from: [12, 0], to: [12, -5], label: "5 m s⁻¹", kind: "velocity" }, { to: [12, -5], label: "direction of motion", kind: "result" }] },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Projectile motion formulae",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A particle is projected from a point on horizontal ground with speed $24.5$ m s⁻¹ at an angle of $30^\\circ$ above the horizontal. Taking $g = 9.8$ m s⁻², find its time of flight.",
    answer: "$2.5$ s",
    accept: { kind: "number", value: 2.5, sf: 2 },
    check: { kind: "value", expr: "2*24.5*sin(pi/6)/9.8" },
    diagram: { type: "projectile", u: 24.5, angle: 30, uLabel: "24.5 m s⁻¹", start: "O" },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Horizontal projection",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "A stone is thrown horizontally with speed $15$ m s⁻¹ from a point $19.6$ m above horizontal ground. Taking $g = 9.8$ m s⁻², find (a) the time taken for the stone to reach the ground, (b) the speed of the stone as it hits the ground, to 3 significant figures.",
    answer: "$24.7$ m s⁻¹ (3 s.f.), after $2$ s",
    accept: { kind: "number", value: 24.681166909204276, sf: 3 },
    check: { kind: "value", expr: "sqrt(15^2 + 2*9.8*19.6)" },
    diagram: { type: "projectile", u: 15, angle: 0, height: 19.6, from: "tower", uLabel: "15 m s⁻¹", heightLabel: "19.6 m" },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Projection at any angle",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "A ball is projected from a point $O$ on horizontal ground with speed $35$ m s⁻¹ at an angle $\\alpha$ above the horizontal, where $\\tan\\alpha = \\tfrac{3}{4}$. Taking $g = 9.8$ m s⁻², find (a) the greatest height of the ball, (b) the horizontal distance from $O$ to the point where the ball lands. Give the answer to (b) as your answer.",
    answer: "$120$ m; the greatest height is $22.5$ m",
    accept: { kind: "number", value: 120 },
    check: { kind: "value", expr: "2*(35*3/5)*(35*4/5)/9.8" },
    diagram: { type: "projectile", u: 35, angle: 36.87, uLabel: "35 m s⁻¹", angleLabel: "α", start: "O", maxHeightLabel: "H", rangeLabel: "R" },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Horizontal and vertical components",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "A particle is projected from a point $O$ with speed $30$ m s⁻¹ at an angle of $40^\\circ$ above the horizontal. Taking $g = 9.8$ m s⁻², find the height of the particle above $O$ at the instant when it has travelled $30$ m horizontally. Give your answer to 3 significant figures.",
    answer: "$16.8$ m",
    accept: { kind: "number", value: 16.822956799213344, sf: 3 },
    check: { kind: "value", expr: "30*tan(40*pi/180) - 4.9/(cos(40*pi/180))^2" },
    diagram: { type: "projectile", u: 30, angle: 40, uLabel: "30 m s⁻¹", start: "O", mark: { x: 30, label: "30 m along" } },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Projectile motion formulae",
    set: "practice",
    marks: 6,
    calculator: true,
    question:
      "A particle is projected from a point on horizontal ground with speed $u$ at an angle $\\alpha$ above the horizontal. (a) Show that its range on the horizontal ground is $R = \\dfrac{u^2\\sin 2\\alpha}{g}$. (b) A ball is projected with speed $21$ m s⁻¹ and lands $36$ m away on the same horizontal ground. Taking $g = 9.8$ m s⁻², find the two possible angles of projection, to 1 decimal place.",
    answer: "$26.6$° and $63.4$°",
    accept: { kind: "set", values: ["asin(0.8)*90/pi", "90 - asin(0.8)*90/pi"], tolerance: 0.05 },
    check: { kind: "roots", f: "21^2*sin(2x)/9.8 - 36", range: [0.5, 89.5], degrees: true },
    diagram: { type: "projectile", u: 21, angle: 45, uLabel: "u", angleLabel: "α", rangeLabel: "R" },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Horizontal projection",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "A particle is projected horizontally with speed $U$ m s⁻¹ from the top of a vertical tower of height $40$ m, standing on horizontal ground. It lands $30$ m from the foot of the tower. Taking $g = 9.8$ m s⁻², find (a) the value of $U$, (b) the speed of the particle as it hits the ground, to 3 significant figures, (c) the angle its direction of motion then makes with the horizontal. Give your answer to (b) as your answer.",
    answer: "$29.9$ m s⁻¹ (3 s.f.). (a) $U = 10.5$; (c) $69.4$° below the horizontal",
    accept: { kind: "number", value: 29.90401310861136, sf: 3 },
    check: { kind: "value", expr: "sqrt((30/sqrt(2*40/9.8))^2 + 2*9.8*40)" },
    diagram: { type: "projectile", u: 10.5, angle: 0, height: 40, from: "tower", uLabel: "U m s⁻¹", heightLabel: "40 m", rangeLabel: "30 m" },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Projection at any angle",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "A ball is kicked from a point $O$ on horizontal ground with speed $26$ m s⁻¹ at an angle $\\alpha$ above the horizontal, where $\\tan\\alpha = \\tfrac{5}{12}$. A vertical wall of height $3$ m stands $18$ m from $O$. The ball is modelled as a particle moving freely under gravity, with $g = 9.8$ m s⁻². (a) Find the time taken for the ball to reach the wall. (b) Show that the ball passes over the wall, and find by how much it clears the wall, to 3 significant figures. (c) State one limitation of the model. Give your answer to (b) as your answer.",
    answer:
      "$1.74$ m (3 s.f.). (a) $0.75$ s; (b) the ball is $4.74$ m high at the wall; (c) for example, air resistance is ignored, or the ball's size is ignored.",
    accept: { kind: "number", value: 1.74375, sf: 3 },
    check: { kind: "value", expr: "(26*5/13)*(18/(26*12/13)) - 4.9*(18/(26*12/13))^2 - 3" },
    diagram: {
      type: "graph",
      xRange: [0, 52],
      yRange: [0, 6.5],
      curves: [{ expr: "(10/24)x - 4.9x^2/576", domain: [0, 48.98] }],
      lines: [{ from: [18, 0], to: [18, 3], label: "wall" }],
      axes: { x: "x", y: "y" },
    },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Projectile motion formulae",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "A particle is projected from the origin $O$ with speed $u$ at an angle $\\alpha$ above the horizontal, and moves freely under gravity. (a) Show that the equation of its path is $y = x\\tan\\alpha - \\dfrac{gx^2}{2u^2}(1 + \\tan^2\\alpha)$, where $x$ and $y$ are its horizontal and vertical distances from $O$. (b) The particle is projected with speed $14$ m s⁻¹ and passes through the point $(10, 5)$. Taking $g = 9.8$ m s⁻², find the two possible angles of projection, to 1 decimal place where necessary.",
    answer: "$45$° and $71.6$°",
    accept: { kind: "set", values: ["45", "atan(3)*180/pi"], tolerance: 0.05 },
    check: { kind: "roots", f: "10*tan(x) - 9.8*10^2/(2*14^2*(cos(x))^2) - 5", range: [0.5, 89.7], degrees: true },
    diagram: { type: "projectile", u: 14, angle: 55, uLabel: "u", angleLabel: "α", start: "O", mark: { x: 10, label: "(10, 5)" } },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Projection at any angle",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "A ball is projected from a point $A$ on the edge of a vertical cliff, $25$ m above the sea, with speed $20$ m s⁻¹ at an angle of $30^\\circ$ above the horizontal. The ball moves freely under gravity, with $g = 9.8$ m s⁻². (a) Find the time taken for the ball to reach the sea. (b) Find the horizontal distance from the foot of the cliff to the point where the ball hits the sea, to 3 significant figures. (c) Find the speed of the ball as it hits the sea. Give your answer to (b) as your answer.",
    answer: "$60.6$ m (3 s.f.). (a) $3.50$ s; (c) $29.8$ m s⁻¹",
    accept: { kind: "number", value: 60.60395511389186, sf: 3 },
    check: { kind: "value", expr: "20*cos(pi/6)*(20*sin(pi/6) + sqrt((20*sin(pi/6))^2 + 2*9.8*25))/9.8" },
    diagram: { type: "projectile", u: 20, angle: 30, height: 25, from: "cliff", below: "sea", uLabel: "20 m s⁻¹", start: "A", heightLabel: "25 m", rangeLabel: "d" },
  },
];
