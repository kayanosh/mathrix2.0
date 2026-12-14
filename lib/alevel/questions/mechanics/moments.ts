import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "moments";

const D = Math.PI / 180;

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Moments",
    set: "warm-up",
    marks: 1,
    calculator: false,
    question:
      "A force of $12$ N acts on a rod, perpendicular to the rod, at a point $0.75$ m from the end $A$. Find the magnitude of the moment of the force about $A$.",
    answer: "$9$ N m",
    accept: { kind: "number", value: 9, units: "Nm" },
    check: { kind: "value", expr: "12*0.75" },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Resultant moments",
    set: "warm-up",
    marks: 3,
    calculator: false,
    question:
      "A light rod $AB$ of length $4$ m lies horizontally, with $A$ on the left. Three vertical forces act on it: $5$ N upwards at $A$, $8$ N downwards at a point $1.5$ m from $A$, and $6$ N upwards at $B$. Find the magnitude of the resultant moment about $A$, and state whether it is clockwise or anticlockwise.",
    answer: "$12$ N m, anticlockwise",
    accept: { kind: "number", value: 12, units: "Nm" },
    check: { kind: "value", expr: "6*4 - 8*1.5" },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Equilibrium",
    set: "warm-up",
    marks: 3,
    calculator: true,
    question:
      "A uniform rod $AB$ of length $3$ m and mass $4$ kg rests horizontally on two supports, one at $A$ and one at $B$. A particle of mass $2$ kg is attached to the rod $1$ m from $A$. Taking $g = 9.8$ m s$^{-2}$, find the reaction at $A$, to 3 significant figures.",
    answer: "$R_A = 32.7$ N",
    accept: { kind: "number", value: (10 * 9.8) / 3, sf: 3, units: "N" },
    check: { kind: "value", expr: "(4*9.8*1.5 + 2*9.8*2)/3" },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Centres of mass",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A light rod $AB$ of length $2$ m has a particle of mass $3$ kg attached at $A$ and a particle of mass $5$ kg attached at $B$. Find the distance of the centre of mass of the system from $A$.",
    answer: "$1.25$ m",
    accept: { kind: "number", value: 1.25, units: "m" },
    check: { kind: "value", expr: "(3*0 + 5*2)/(3 + 5)" },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Equilibrium",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "A uniform plank $AB$ of length $6$ m and mass $30$ kg rests horizontally on two supports, at $C$ and $D$, where $AC = 1$ m and $DB = 2$ m. A woman of mass $60$ kg stands on the plank $2$ m from $A$. Modelling the woman as a particle and taking $g = 9.8$ m s$^{-2}$, find the reactions $R_C$ N and $R_D$ N at the two supports. Give both values.",
    answer: "$R_C = 490, R_D = 392$",
    accept: { kind: "set", values: ["50*9.8", "40*9.8"] },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Centres of mass",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "A non-uniform rod $AB$ of length $5$ m and mass $12$ kg rests horizontally on two supports, one at $A$ and one at $B$. A particle of mass $3$ kg is placed at the midpoint of the rod. The reaction at $B$ is twice the reaction at $A$. Find the distance of the centre of mass of the rod from $A$, to 3 significant figures.",
    answer: "$3.54$ m",
    accept: { kind: "number", value: 42.5 / 12, sf: 3, units: "m" },
    check: { kind: "value", expr: "((2/3)*15*5 - 3*2.5)/12" },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Tilting",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "A uniform plank $AB$ of length $8$ m and mass $20$ kg rests horizontally on two supports, at $C$ and $D$, where $AC = DB = 2$ m. A man of mass $70$ kg walks along the plank from $D$ towards $B$. Find his distance from $B$ when the plank is about to tilt, to 3 significant figures.",
    answer: "$1.43$ m",
    accept: { kind: "number", value: 2 - 40 / 70, sf: 3, units: "m" },
    check: { kind: "value", expr: "2 - 20*9.8*2/(70*9.8)" },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Resultant moments",
    set: "practice",
    marks: 4,
    calculator: true,
    question:
      "A light rod $AB$ of length $4$ m lies horizontally, with $A$ on the left. A force of $10$ N acts at $B$, pointing downwards and making an angle of $40^\\circ$ with $BA$. A force of $8$ N acts vertically upwards at the midpoint of the rod. Find the magnitude of the resultant moment about $A$, to 3 significant figures, and state its sense.",
    answer: "$9.71$ N m, clockwise",
    accept: { kind: "number", value: 10 * Math.sin(40 * D) * 4 - 16, sf: 3, units: "Nm" },
    check: { kind: "value", expr: "10*sin(40*pi/180)*4 - 8*2" },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Tilting",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "A uniform beam $AB$ of length $6$ m and mass $40$ kg rests horizontally on two supports, at $C$ and $D$, where $AC = 1$ m and $CD = 3$ m. Take $g = 9.8$ m s$^{-2}$. (a) A load of mass $15$ kg is placed at $B$. Find the reactions at $C$ and at $D$. (b) The load is replaced by a particle of mass $m$ kg placed at $B$. Find the greatest value of $m$ for which the beam stays horizontal. Give the answer to (b) as your answer.",
    answer: "$m = 20$ (in (a), the reactions are $32.7$ N at $C$ and $506$ N at $D$)",
    accept: { kind: "number", value: 20, units: "kg" },
    check: { kind: "value", expr: "40*9.8*1/(9.8*2)" },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Equilibrium",
    set: "exam",
    marks: 8,
    calculator: false,
    question:
      "A non-uniform rod $AB$ of length $4$ m and mass $8$ kg hangs horizontally from two light vertical strings, attached at $C$ and $D$, where $AC = 0.5$ m and $DB = 1$ m. The tension in the string at $D$ is three times the tension in the string at $C$. (a) Find the distance of the centre of mass of the rod from $A$. (b) A particle of mass $m$ kg is now attached at $B$, and the string at $C$ is on the point of going slack. Find $m$. Give the answer to (b) as your answer.",
    answer: "$m = 5$ (the centre of mass is $2.375$ m from $A$)",
    accept: { kind: "number", value: 5, units: "kg" },
    check: { kind: "value", expr: "8*(3 - (2*0.5 + 6*3)/8)/1" },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Equilibrium",
    set: "exam",
    marks: 9,
    calculator: true,
    question:
      "A uniform rod $AB$ of length $2$ m and mass $5$ kg is freely hinged at $A$ to a vertical wall. It is held horizontal by a light inextensible string attached to $B$ and to a point $C$ on the wall vertically above $A$, with the string making an angle of $30^\\circ$ with the rod. A particle of mass $3$ kg hangs from $B$. Take $g = 9.8$ m s$^{-2}$. (a) Find the tension in the string. (b) Find the magnitude of the force exerted on the rod by the hinge. Give the answer to (b), to 3 significant figures, as your answer.",
    answer: "$96.5$ N (the tension is $107.8$ N)",
    accept: { kind: "number", value: Math.hypot(11 * 9.8 * Math.cos(30 * D), 8 * 9.8 - 11 * 9.8 * Math.sin(30 * D)), sf: 3, units: "N" },
    check: { kind: "value", expr: "sqrt((11*9.8*cos(30*pi/180))^2 + (8*9.8 - 11*9.8*sin(30*pi/180))^2)" },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Centres of mass",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "A non-uniform plank $AB$ of length $5$ m and mass $30$ kg rests horizontally on two supports, one at $A$ and one at $C$, where $CB = 1$ m. When a boy of mass $40$ kg stands at $B$, the plank is on the point of tilting about $C$. Take $g = 9.8$ m s$^{-2}$. (a) Find the distance of the centre of mass of the plank from $A$. (b) The boy now stands at the midpoint of $AB$. Find the reaction at $A$. Give the answer to (b) as your answer.",
    answer: "$R_A = 245$ N (the centre of mass is $\\dfrac{8}{3}$ m from $A$)",
    accept: { kind: "number", value: 25 * 9.8, sf: 3, units: "N" },
    check: { kind: "value", expr: "(30*9.8*(4 - 8/3) + 40*9.8*1.5)/4" },
  },
];
