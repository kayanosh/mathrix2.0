import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "constant-acceleration";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "The constant acceleration formulae",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A car moves along a straight road with constant acceleration. Its speed increases from $4$ m s⁻¹ to $22$ m s⁻¹ in $6$ seconds. Find the acceleration of the car.",
    answer: "$3$ m s⁻²",
    accept: { kind: "number", value: 3 },
    check: { kind: "value", expr: "(22 - 4)/6" },
    diagram: { type: "motion", points: [{ at: 0, label: "t = 0" }, { at: 1, label: "t = 6 s" }], body: "car", bodyAt: 0, arrows: [{ at: 0, label: "4 m s⁻¹", dir: 1 }, { at: 1, label: "22 m s⁻¹", dir: 1 }] },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "The constant acceleration formulae",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A particle moves in a straight line with constant acceleration $2.5$ m s⁻². Its initial speed is $3$ m s⁻¹. Find the distance it travels in the first $8$ seconds.",
    answer: "$104$ m",
    accept: { kind: "number", value: 104 },
    check: { kind: "value", expr: "3*8 + 0.5*2.5*8^2" },
    diagram: { type: "motion", points: [{ at: 0, label: "t = 0" }, { at: 1, label: "t = 8 s" }], bodyAt: 0, arrows: [{ at: 0, label: "3 m s⁻¹", dir: 1 }, { at: 0, label: "2.5 m s⁻²", dir: 1, kind: "acceleration" }], gaps: [{ from: 0, to: 1, label: "s" }] },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Displacement-time graphs",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "The displacement-time graph shows the displacement $s$ m of a cyclist from her home $t$ seconds after she sets off along a straight road. She rides away from home for $5$ s, stops for $4$ s, then rides straight back, arriving home when $t = 13$. Find her velocity during the final stage of the journey.",
    answer: "$-10$ m s⁻¹",
    accept: { kind: "number", value: -10 },
    check: { kind: "gradient", f: "40 - 10(x - 9)", at: "11" },
    diagram: {
      type: "graph",
      xRange: [0, 14],
      yRange: [0, 48],
      curves: [
        { expr: "8x", domain: [0, 5] },
        { expr: "40", domain: [5, 9] },
        { expr: "40 - 10(x - 9)", domain: [9, 13] },
      ],
      points: [
        { x: 5, y: 40, label: "(5, 40)" },
        { x: 9, y: 40, label: "(9, 40)" },
        { x: 13, y: 0, label: "(13, 0)" },
      ],
      axes: { x: "t", y: "s" },
    },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Vertical motion under gravity",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A stone is dropped from rest from the top of a cliff and hits the sea $3$ seconds later. Taking $g = 9.8$ m s⁻², find the speed of the stone as it hits the sea.",
    answer: "$29.4$ m s⁻¹",
    accept: { kind: "number", value: 29.4, sf: 3 },
    check: { kind: "value", expr: "9.8*3" },
    diagram: { type: "motion", vertical: true, structure: "cliff", ground: "sea", points: [{ at: 1, label: "top" }, { at: 0, label: "sea" }], gaps: [{ from: 0, to: 1, label: "3 s to fall" }], body: "particle", bodyAt: 1, bodyLabel: "stone, from rest" },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Velocity-time graphs",
    set: "practice",
    marks: 5,
    calculator: false,
    question:
      "A train starts from rest at station $A$ and accelerates uniformly for $20$ s until it reaches a speed of $15$ m s⁻¹. It travels at this speed for $T$ seconds, then decelerates uniformly to rest at station $B$ in $30$ s. The distance from $A$ to $B$ is $2.4$ km. The velocity-time graph is sketched. Find the value of $T$.",
    answer: "$T = 135$",
    accept: { kind: "number", value: 135 },
    check: { kind: "value", expr: "(2400 - 0.5*20*15 - 0.5*30*15)/15" },
    diagram: {
      type: "graph",
      xRange: [0, 190],
      yRange: [0, 18],
      curves: [
        { expr: "0.75x", domain: [0, 20] },
        { expr: "15", domain: [20, 155] },
        { expr: "15 - 0.5(x - 155)", domain: [155, 185] },
      ],
      axes: { x: "t", y: "v" },
    },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "The constant acceleration formulae",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "A particle $P$ moves along a straight line with constant deceleration. It passes the point $A$ with speed $18$ m s⁻¹ and then the point $B$ with speed $6$ m s⁻¹, where $AB = 48$ m. (a) Find the deceleration of $P$. (b) Find the time taken for $P$ to travel from $A$ to $B$.",
    answer: "$4$ s (the deceleration is $3$ m s⁻²)",
    accept: { kind: "number", value: 4 },
    check: { kind: "value", expr: "(18 - 6)/((18^2 - 6^2)/(2*48))" },
    diagram: { type: "motion", points: [{ at: 0, label: "A" }, { at: 48, label: "B" }], bodyAt: 0, bodyLabel: "P", arrows: [{ at: 0, label: "18 m s⁻¹", dir: 1 }, { at: 48, label: "6 m s⁻¹", dir: 1 }], gaps: [{ from: 0, to: 48, label: "48 m" }] },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Vertical motion under gravity",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "A ball is projected vertically upwards with speed $21$ m s⁻¹ from a point $2$ m above horizontal ground. Taking $g = 9.8$ m s⁻², find (a) the greatest height of the ball above the ground, (b) the time taken for the ball to reach the ground, to 3 significant figures.",
    answer: "$4.38$ s (3 s.f.); the greatest height is $24.5$ m above the ground",
    accept: { kind: "number", value: 4.378925120356932, sf: 3 },
    check: { kind: "roots", f: "2 + 21x - 4.9x^2", range: [0, 10] },
    diagram: { type: "motion", vertical: true, ground: "ground", points: [{ at: 0, label: "ground level" }, { at: 2, label: "start" }, { at: 12, label: "highest point" }], gaps: [{ from: 0, to: 2, label: "2 m" }], body: "ball", bodyAt: 2, arrows: [{ at: 2, label: "21 m s⁻¹", dir: 1 }] },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Displacement-time graphs",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "The displacement-time graph shows the motion of a runner along a straight path, where $s$ m is her displacement from a post $t$ seconds after she starts. She runs away from the post for $20$ s, rests for $10$ s, then runs back past the post, finishing $20$ m on the other side of it at the end of the $50$ s. Find (a) her velocity during the last stage, (b) her average speed over the whole $50$ s.",
    answer: "$2.8$ m s⁻¹ (her velocity in the last stage is $-4$ m s⁻¹)",
    accept: { kind: "number", value: 2.8 },
    check: { kind: "value", expr: "(60 + 80)/50" },
    diagram: {
      type: "graph",
      xRange: [0, 55],
      yRange: [-30, 70],
      curves: [
        { expr: "3x", domain: [0, 20] },
        { expr: "60", domain: [20, 30] },
        { expr: "60 - 4(x - 30)", domain: [30, 50] },
      ],
      points: [
        { x: 20, y: 60, label: "(20, 60)" },
        { x: 30, y: 60, label: "(30, 60)" },
        { x: 50, y: -20, label: "(50, −20)" },
      ],
      axes: { x: "t", y: "s" },
    },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Velocity-time graphs",
    set: "exam",
    marks: 7,
    calculator: false,
    question:
      "A car is at rest at a point $A$ on a straight road. At the instant it starts, a motorcycle passes $A$ travelling at a constant speed of $20$ m s⁻¹ along the road in the same direction. The car accelerates uniformly at $2$ m s⁻² until it reaches a speed of $24$ m s⁻¹, and then moves at this constant speed. The car overtakes the motorcycle $T$ seconds after leaving $A$. (a) Sketch, on the same axes, the velocity-time graphs of the car and the motorcycle. (b) Find the value of $T$. (c) Find the distance from $A$ at which the car overtakes the motorcycle. Give your answer to (b) as your answer.",
    answer: "$T = 36$; the car overtakes $720$ m from $A$",
    accept: { kind: "number", value: 36 },
    check: { kind: "value", expr: "(24*(24/2) - 0.5*(24/2)*24)/(24 - 20)" },
    diagram: { type: "motion", body: "car", bodyAt: 0, bodyLabel: "car, from rest", points: [{ at: 0, label: "A" }, { at: 1, label: "car overtakes" }], arrows: [{ at: 0, label: "car 2 m s⁻²", dir: 1, kind: "acceleration" }, { at: 0, label: "motorcycle 20 m s⁻¹", dir: 1 }], gaps: [{ from: 0, to: 1, label: "T seconds" }] },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Vertical motion under gravity",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "A ball $A$ is projected vertically upwards from a point $O$ on the ground with speed $14.7$ m s⁻¹. One second later, a second ball $B$ is projected vertically upwards from $O$ with speed $19.6$ m s⁻¹. The balls are modelled as particles moving freely under gravity, with $g = 9.8$ m s⁻². (a) Find the time, after $A$ is projected, at which the balls are at the same height. (b) Find this height above $O$, to 3 significant figures.",
    answer: "$10.9$ m (3 s.f.), when $t = \\tfrac{5}{3}$ s after $A$ is projected",
    accept: { kind: "number", value: 10.888888888888886, sf: 3 },
    check: { kind: "value", expr: "14.7*((19.6 + 4.9)/(19.6 - 14.7 + 9.8)) - 4.9*((19.6 + 4.9)/(19.6 - 14.7 + 9.8))^2" },
    diagram: { type: "motion", vertical: true, ground: "ground", points: [{ at: 0, label: "O" }], bodyLabel: "B is projected 1 s after A", arrows: [{ at: 0, label: "A: 14.7 m s⁻¹", dir: 1 }, { at: 0, label: "B: 19.6 m s⁻¹", dir: 1 }] },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "The constant acceleration formulae",
    set: "exam",
    marks: 8,
    calculator: false,
    question:
      "A particle $P$ moves along a straight line with constant acceleration. It passes through three points $A$, $B$ and $C$ on the line, in that order. $P$ takes $4$ s to travel from $A$ to $B$ and a further $6$ s to travel from $B$ to $C$. Given that $AB = 32$ m and $BC = 108$ m, find (a) the acceleration of $P$, (b) the speed of $P$ at $A$, (c) the speed of $P$ at $C$.",
    answer: "$24$ m s⁻¹ (the acceleration is $2$ m s⁻² and the speed at $A$ is $4$ m s⁻¹)",
    accept: { kind: "number", value: 24 },
    check: { kind: "value", expr: "(32/4 - 2*((140/10 - 32/4)/3)) + 10*((140/10 - 32/4)/3)" },
    diagram: { type: "motion", points: [{ at: 0, label: "A" }, { at: 32, label: "B" }, { at: 140, label: "C" }], bodyAt: 0, bodyLabel: "P", arrows: [{ at: 0, label: "a", dir: 1, kind: "acceleration" }], gaps: [{ from: 0, to: 32, label: "32 m, 4 s" }, { from: 32, to: 140, label: "108 m, 6 s" }] },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Velocity-time graphs",
    set: "exam",
    marks: 7,
    calculator: false,
    question:
      "A car travels along a straight road between two sets of traffic lights, $1.2$ km apart, starting and finishing at rest. It accelerates uniformly at $1$ m s⁻² to a speed of $V$ m s⁻¹, travels at this speed, then decelerates uniformly at $2$ m s⁻² to rest. The whole journey takes $75$ s. (a) Sketch a velocity-time graph for the journey. (b) Show that $V^2 - 100V + 1600 = 0$. (c) Find the value of $V$, explaining why one solution is rejected.",
    answer: "$V = 20$ ($V = 80$ is rejected: accelerating and braking would then take $120$ s, longer than the whole journey)",
    accept: { kind: "number", value: 20 },
    check: { kind: "roots", f: "1200 - 75x + 0.75x^2", range: [0, 50] },
    diagram: { type: "motion", body: "car", bodyAt: 0, points: [{ at: 0, label: "lights, at rest" }, { at: 600, label: "V m s⁻¹" }, { at: 1200, label: "lights, at rest" }], arrows: [{ at: 0, label: "1 m s⁻²", dir: 1, kind: "acceleration" }, { at: 1200, label: "2 m s⁻²", dir: -1, kind: "acceleration" }], gaps: [{ from: 0, to: 1200, label: "1.2 km, 75 s" }] },
  },
];
