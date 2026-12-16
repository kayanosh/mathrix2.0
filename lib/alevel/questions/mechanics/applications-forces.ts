import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "applications-forces";

const D = Math.PI / 180;

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Static particles",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A particle is in equilibrium under the action of three forces: $(3\\mathbf{i} - 2\\mathbf{j})$ N, $(-5\\mathbf{i} + 7\\mathbf{j})$ N and $\\mathbf{F}$ N. Find $\\mathbf{F}$.",
    answer: "$\\mathbf{F} = 2\\mathbf{i} - 5\\mathbf{j}$",
    accept: { kind: "vector", components: ["2", "-5"] },
    diagram: { type: "vectors", arrows: [{ to: [3, -2], label: "3i − 2j" }, { to: [-5, 7], label: "−5i + 7j" }] },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Modelling with statics",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A lamp of mass $2.5$ kg hangs at rest from the ceiling on a light inextensible cord. Modelling the lamp as a particle and taking $g = 9.8$ m s$^{-2}$, find the tension in the cord.",
    answer: "$T = 24.5$ N",
    accept: { kind: "number", value: 2.5 * 9.8, sf: 3, units: "N" },
    check: { kind: "value", expr: "2.5*9.8" },
    diagram: {
      type: "forces",
      body: "particle",
      forces: [
        { label: "T", angle: 90 },
        { label: "2.5g", angle: 270 },
      ],
    },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Friction and static particles",
    set: "warm-up",
    marks: 3,
    calculator: true,
    question:
      "A block of mass $3$ kg rests in equilibrium on a rough plane inclined at $25^\\circ$ to the horizontal. Taking $g = 9.8$ m s$^{-2}$, find the magnitude of the frictional force acting on the block, to 3 significant figures.",
    answer: "$F = 12.4$ N",
    accept: { kind: "number", value: 3 * 9.8 * Math.sin(25 * D), sf: 3, units: "N" },
    check: { kind: "value", expr: "3*9.8*sin(25*pi/180)" },
    diagram: {
      type: "forces",
      body: "block",
      slope: 25,
      forces: [
        { label: "F", angle: 25 },
        { label: "R", angle: 115 },
        { label: "3g", angle: 270 },
      ],
    },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Modelling with statics",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A plank rests on two supports, and a heavy box is placed on it. In a model of this situation, the plank is described as a uniform rod and the box as a particle. Explain what each of these two modelling assumptions means.",
    answer:
      "Uniform rod: the plank has no width or thickness (it is one-dimensional and does not bend), and its mass is spread evenly, so its weight acts at its midpoint. Particle: the box has no size, so its weight, and every other force on it, acts at a single point.",
    accept: { kind: "self" },
    diagram: { type: "rod", length: 4, supports: [{ at: 0.5, kind: "support" }, { at: 3.5, kind: "support" }], forces: [{ at: 2, label: "plank", dir: "down" }, { at: 2.9, label: "box", dir: "down" }] },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Static particles",
    set: "practice",
    marks: 6,
    calculator: true,
    question:
      "A particle of mass $3$ kg hangs in equilibrium, supported by two light inextensible strings. One string is inclined at $30^\\circ$ to the horizontal and the other at $45^\\circ$ to the horizontal, on opposite sides of the particle. Taking $g = 9.8$ m s$^{-2}$, find the tension $T_1$ N in the string at $30^\\circ$ and the tension $T_2$ N in the string at $45^\\circ$, to 3 significant figures. Give both values.",
    answer: "$T_1 = 21.5, T_2 = 26.4$",
    accept: { kind: "set", values: ["21.5223", "26.3593"], tolerance: 0.05 },
    diagram: {
      type: "forces",
      body: "particle",
      forces: [
        { label: "T1", angle: 150 },
        { label: "T2", angle: 45 },
        { label: "3g", angle: 270 },
      ],
    },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Friction and static particles",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "A particle of mass $4$ kg rests on a rough plane inclined at $20^\\circ$ to the horizontal. The coefficient of friction between the particle and the plane is $0.3$. A force of magnitude $P$ N, acting up the plane along a line of greatest slope, holds the particle in equilibrium. Taking $g = 9.8$ m s$^{-2}$, find the greatest possible value of $P$, to 3 significant figures.",
    answer: "$P = 24.5$",
    accept: { kind: "number", value: 4 * 9.8 * (Math.sin(20 * D) + 0.3 * Math.cos(20 * D)), sf: 3, units: "N" },
    check: { kind: "value", expr: "4*9.8*sin(20*pi/180) + 0.3*4*9.8*cos(20*pi/180)" },
    diagram: {
      type: "forces",
      body: "block",
      slope: 20,
      forces: [
        { label: "P", angle: 20 },
        { label: "F", angle: 200 },
        { label: "R", angle: 110 },
        { label: "4g", angle: 270 },
      ],
    },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Dynamics and inclined planes",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "A particle of mass $2$ kg is released from rest on a rough plane inclined at $35^\\circ$ to the horizontal, and slides down a line of greatest slope. The coefficient of friction between the particle and the plane is $0.4$. Taking $g = 9.8$ m s$^{-2}$, find the speed of the particle when it has travelled $3$ m, to 3 significant figures.",
    answer: "$v = 3.80$ m s$^{-1}$",
    accept: { kind: "number", value: Math.sqrt(2 * 3 * 9.8 * (Math.sin(35 * D) - 0.4 * Math.cos(35 * D))), sf: 3, units: "m/s" },
    check: { kind: "value", expr: "sqrt(2*3*(2*9.8*sin(35*pi/180) - 0.4*2*9.8*cos(35*pi/180))/2)" },
    diagram: {
      type: "forces",
      body: "block",
      slope: 35,
      forces: [
        { label: "F", angle: 35 },
        { label: "R", angle: 125 },
        { label: "2g", angle: 270 },
      ],
    },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Static rigid bodies",
    set: "practice",
    marks: 6,
    calculator: true,
    question:
      "A uniform ladder of length $6$ m and mass $15$ kg rests with its foot on rough horizontal ground and its top against a smooth vertical wall. The ladder makes an angle of $60^\\circ$ with the ground and is on the point of slipping. Find the coefficient of friction between the ladder and the ground, to 3 significant figures.",
    answer: "$\\mu = 0.289$",
    accept: { kind: "number", value: 1 / (2 * Math.tan(60 * D)), sf: 3 },
    check: { kind: "value", expr: "(15*9.8*3*cos(60*pi/180)/(6*sin(60*pi/180)))/(15*9.8)" },
    diagram: { type: "ladder", angle: 60, lengthLabel: "6 m", groundLabel: "rough", wallLabel: "smooth", forces: [{ at: 0, label: "R", dir: "up" }, { at: 0, label: "F", dir: "right" }, { at: 1, label: "S", dir: "left" }, { at: 0.5, label: "15g", dir: "down" }] },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Connected particles",
    set: "exam",
    marks: 10,
    calculator: true,
    question:
      "A particle $A$ of mass $3$ kg rests on a rough horizontal table. It is attached to one end of a light inextensible string, which passes over a small smooth pulley fixed at the edge of the table. A particle $B$ of mass $2$ kg hangs freely from the other end of the string, $0.8$ m above the floor. The coefficient of friction between $A$ and the table is $0.2$. The system is released from rest with the string taut. Take $g = 9.8$ m s$^{-2}$. (a) Find the acceleration of $A$ and the tension in the string. (b) $B$ hits the floor and does not rebound. Find the further distance that $A$ moves before coming to rest, given that it does not reach the pulley. Give the answer to (b) as your answer.",
    answer: "$1.12$ m (the acceleration is $2.744$ m s$^{-2}$ and the tension is $14.1$ N)",
    accept: { kind: "number", value: 1.12, sf: 3, units: "m" },
    check: { kind: "value", expr: "2*((2*9.8 - 0.2*3*9.8)/5)*0.8/(2*0.2*9.8)" },
    diagram: {
      type: "forces",
      body: "block",
      surface: true,
      forces: [
        { label: "T", angle: 0 },
        { label: "F", angle: 180 },
        { label: "R", angle: 90 },
        { label: "3g", angle: 270 },
      ],
    },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Static rigid bodies",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "A uniform ladder $AB$, of length $5$ m and mass $20$ kg, rests with $A$ on rough horizontal ground and $B$ against a smooth vertical wall. The ladder makes an angle $\\alpha$ with the ground, where $\\tan\\alpha = \\dfrac{4}{3}$, and the coefficient of friction between the ladder and the ground is $0.4$. A man of mass $80$ kg climbs the ladder. Modelling the man as a particle, find how far up the ladder from $A$ he can climb before the ladder starts to slip, to 3 significant figures.",
    answer: "$2.71$ m",
    accept: { kind: "number", value: 130 / 48, sf: 3, units: "m" },
    check: { kind: "value", expr: "(0.4*100*9.8*5*0.8 - 20*9.8*2.5*0.6)/(80*9.8*0.6)" },
    diagram: { type: "ladder", angle: 53.13, angleLabel: "α", lengthLabel: "5 m", groundLabel: "rough", wallLabel: "smooth", person: { at: 0.7, label: "man" }, forces: [{ at: 0, label: "R", dir: "up" }, { at: 0, label: "F", dir: "right" }, { at: 1, label: "S", dir: "left" }, { at: 0.5, label: "20g", dir: "down" }, { at: 0.7, label: "80g", dir: "down" }] },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Dynamics and inclined planes",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "A particle of mass $5$ kg is pushed up a line of greatest slope of a rough plane inclined at $30^\\circ$ to the horizontal by a horizontal force of $60$ N, acting in the vertical plane containing that line. The coefficient of friction between the particle and the plane is $0.25$. Take $g = 9.8$ m s$^{-2}$. (a) Find the normal reaction between the particle and the plane. (b) Find the acceleration of the particle. (c) The particle starts from rest. Find the distance it moves in the first $3$ seconds. Give the answer to (c), to 3 significant figures, as your answer.",
    answer: "$8.42$ m (the normal reaction is $72.4$ N and the acceleration is $1.87$ m s$^{-2}$)",
    accept: {
      kind: "number",
      value: 0.5 * ((60 * Math.cos(30 * D) - 5 * 9.8 * Math.sin(30 * D) - 0.25 * (5 * 9.8 * Math.cos(30 * D) + 60 * Math.sin(30 * D))) / 5) * 9,
      sf: 3,
      units: "m",
    },
    check: { kind: "value", expr: "0.5*((60*cos(30*pi/180) - 5*9.8*sin(30*pi/180) - 0.25*(5*9.8*cos(30*pi/180) + 60*sin(30*pi/180)))/5)*3^2" },
    diagram: {
      type: "forces",
      body: "block",
      slope: 30,
      forces: [
        { label: "60 N", angle: 0 },
        { label: "F", angle: 210 },
        { label: "R", angle: 120 },
        { label: "5g", angle: 270 },
      ],
    },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Connected particles",
    set: "exam",
    marks: 10,
    calculator: true,
    question:
      "A particle $A$ of mass $4$ kg rests on a rough plane inclined at $30^\\circ$ to the horizontal. It is attached to a light inextensible string which passes up a line of greatest slope, over a small smooth pulley fixed at the top of the plane, to a particle $B$ of mass $6$ kg hanging freely. The coefficient of friction between $A$ and the plane is $0.3$. The system is released from rest with the string taut. Take $g = 9.8$ m s$^{-2}$. (a) Find the acceleration of $B$. (b) Find the tension in the string. (c) Find the magnitude of the force exerted on the pulley by the string. Give the answer to (c), to 3 significant figures, as your answer.",
    answer: "$71.7$ N (the acceleration is $2.90$ m s$^{-2}$ and the tension is $41.4$ N)",
    accept: { kind: "number", value: Math.sqrt(3) * 6 * (9.8 - (9.8 * (6 - 2 - 1.2 * Math.cos(30 * D))) / 10), sf: 3, units: "N" },
    check: { kind: "value", expr: "2*cos(30*pi/180)*6*(9.8 - (6*9.8 - 4*9.8*sin(30*pi/180) - 0.3*4*9.8*cos(30*pi/180))/10)" },
    diagram: {
      type: "forces",
      body: "block",
      slope: 30,
      forces: [
        { label: "T", angle: 30 },
        { label: "F", angle: 210 },
        { label: "R", angle: 120 },
        { label: "4g", angle: 270 },
      ],
    },
  },
];
