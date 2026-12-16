import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "forces-friction";

const D = Math.PI / 180;

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Resolving forces",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question:
      "A force of $20$ N acts on a particle at an angle of $35^\\circ$ above the horizontal. Find the horizontal component of the force, to 3 significant figures.",
    answer: "$16.4$ N",
    accept: { kind: "number", value: 20 * Math.cos(35 * D), sf: 3, units: "N" },
    check: { kind: "value", expr: "20*cos(35*pi/180)" },
    diagram: { type: "forces", body: "particle", forces: [{ label: "20 N", angle: 35 }] },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Inclined planes",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question:
      "A particle of mass $5$ kg rests on a smooth plane inclined at $30^\\circ$ to the horizontal. Find the magnitude of the normal reaction between the particle and the plane. Take $g = 9.8$ m s$^{-2}$ and give your answer to 3 significant figures.",
    answer: "$R = 42.4$ N",
    accept: { kind: "number", value: 5 * 9.8 * Math.cos(30 * D), sf: 3, units: "N" },
    check: { kind: "value", expr: "5*9.8*cos(30*pi/180)" },
    diagram: {
      type: "forces",
      body: "block",
      slope: 30,
      forces: [
        { label: "R", angle: 120 },
        { label: "5g", angle: 270 },
      ],
    },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Friction",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question:
      "A crate of mass $8$ kg rests on rough horizontal ground. The coefficient of friction between the crate and the ground is $0.35$. Find the maximum possible frictional force on the crate. Take $g = 9.8$ m s$^{-2}$ and give your answer to 3 significant figures.",
    answer: "$F_{\\max} = 27.4$ N",
    accept: { kind: "number", value: 0.35 * 8 * 9.8, sf: 3, units: "N" },
    check: { kind: "value", expr: "0.35*8*9.8" },
    diagram: { type: "forces", body: "block", surface: true, bodyLabel: "8 kg", forces: [{ label: "R", angle: 90 }, { label: "F", angle: 180 }, { label: "8g", angle: 270 }] },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Friction",
    set: "warm-up",
    marks: 3,
    calculator: true,
    question:
      "A box of mass $12$ kg is pulled along rough horizontal ground by a horizontal force of $60$ N. The coefficient of friction between the box and the ground is $0.4$. Taking $g = 9.8$ m s$^{-2}$, find the acceleration of the box.",
    answer: "$a = 1.08$ m s$^{-2}$",
    accept: { kind: "number", value: (60 - 0.4 * 12 * 9.8) / 12, sf: 3, units: "m s^-2" },
    check: { kind: "value", expr: "(60 - 0.4*12*9.8)/12" },
    diagram: {
      type: "forces",
      body: "block",
      surface: true,
      forces: [
        { label: "60 N", angle: 0 },
        { label: "F", angle: 180 },
        { label: "R", angle: 90 },
        { label: "12g", angle: 270 },
      ],
    },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Resolving forces",
    set: "practice",
    marks: 4,
    calculator: true,
    question:
      "Two forces act on a particle: a force of $8$ N acting due east, and a force of $12$ N acting at $60^\\circ$ anticlockwise from east. By resolving, find the magnitude of the resultant force, to 3 significant figures.",
    answer: "$17.4$ N",
    accept: { kind: "number", value: Math.hypot(8 + 12 * Math.cos(60 * D), 12 * Math.sin(60 * D)), sf: 3, units: "N" },
    check: { kind: "value", expr: "sqrt((8 + 12*cos(60*pi/180))^2 + (12*sin(60*pi/180))^2)" },
    diagram: {
      type: "forces",
      body: "particle",
      forces: [
        { label: "8 N", angle: 0 },
        { label: "12 N", angle: 60 },
      ],
    },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Inclined planes",
    set: "practice",
    marks: 4,
    calculator: true,
    question:
      "A particle of mass $3$ kg is pulled up a line of greatest slope of a smooth plane inclined at $25^\\circ$ to the horizontal, by a force of $22$ N acting parallel to the plane. Taking $g = 9.8$ m s$^{-2}$, find the acceleration of the particle, to 3 significant figures.",
    answer: "$a = 3.19$ m s$^{-2}$",
    accept: { kind: "number", value: (22 - 3 * 9.8 * Math.sin(25 * D)) / 3, sf: 3, units: "m s^-2" },
    check: { kind: "value", expr: "(22 - 3*9.8*sin(25*pi/180))/3" },
    diagram: {
      type: "forces",
      body: "block",
      slope: 25,
      forces: [
        { label: "22 N", angle: 25 },
        { label: "R", angle: 115 },
        { label: "3g", angle: 270 },
      ],
    },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Friction",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "A block of mass $6$ kg slides down a line of greatest slope of a rough plane inclined at $30^\\circ$ to the horizontal. The coefficient of friction between the block and the plane is $0.25$. Taking $g = 9.8$ m s$^{-2}$, find the acceleration of the block, to 3 significant figures.",
    answer: "$a = 2.78$ m s$^{-2}$",
    accept: { kind: "number", value: 9.8 * (Math.sin(30 * D) - 0.25 * Math.cos(30 * D)), sf: 3, units: "m s^-2" },
    check: { kind: "value", expr: "(6*9.8*sin(30*pi/180) - 0.25*6*9.8*cos(30*pi/180))/6" },
    diagram: {
      type: "forces",
      body: "block",
      slope: 30,
      forces: [
        { label: "F", angle: 30 },
        { label: "R", angle: 120 },
        { label: "6g", angle: 270 },
      ],
    },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Friction",
    set: "practice",
    marks: 6,
    calculator: true,
    question:
      "A box of mass $15$ kg is pulled along rough horizontal ground by a light rope inclined at $30^\\circ$ above the horizontal. The tension in the rope is $80$ N and the coefficient of friction between the box and the ground is $0.3$. Taking $g = 9.8$ m s$^{-2}$, find the acceleration of the box, to 3 significant figures.",
    answer: "$a = 2.48$ m s$^{-2}$",
    accept: { kind: "number", value: (80 * Math.cos(30 * D) - 0.3 * (15 * 9.8 - 80 * Math.sin(30 * D))) / 15, sf: 3, units: "m s^-2" },
    check: { kind: "value", expr: "(80*cos(30*pi/180) - 0.3*(15*9.8 - 80*sin(30*pi/180)))/15" },
    diagram: {
      type: "forces",
      body: "block",
      surface: true,
      forces: [
        { label: "80 N", angle: 30 },
        { label: "F", angle: 180 },
        { label: "R", angle: 90 },
        { label: "15g", angle: 270 },
      ],
    },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Inclined planes",
    set: "exam",
    marks: 9,
    calculator: true,
    question:
      "A particle of mass $2$ kg is projected with speed $8$ m s$^{-1}$ up a line of greatest slope of a rough plane inclined at an angle $\\alpha$ to the horizontal, where $\\tan\\alpha = \\dfrac{3}{4}$. The coefficient of friction between the particle and the plane is $0.25$. Take $g = 9.8$ m s$^{-2}$. (a) Find the deceleration of the particle as it moves up the plane. (b) Find the distance it travels up the plane before coming to rest. (c) Show that the particle then slides back down the plane. (d) Find the speed of the particle when it returns to its starting point. Give the answer to (d), to 3 significant figures, as your answer.",
    answer: "$5.66$ m s$^{-1}$ (the deceleration is $7.84$ m s$^{-2}$, it travels $4.08$ m up the plane, and it slides back because $0.25 < \\tan\\alpha$)",
    accept: { kind: "number", value: Math.sqrt(32), sf: 3, units: "m/s" },
    check: { kind: "value", expr: "sqrt(2*9.8*(0.6 - 0.25*0.8)*8^2/(2*9.8*(0.6 + 0.25*0.8)))" },
    diagram: {
      type: "forces",
      body: "block",
      slope: 37,
      slopeLabel: "α",
      forces: [
        { label: "R", angle: 127 },
        { label: "F", angle: 217 },
        { label: "2g", angle: 270 },
      ],
    },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Friction",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "A particle of mass $5$ kg is held at rest on a rough plane inclined at $30^\\circ$ to the horizontal by a horizontal force of magnitude $P$ N, acting in the vertical plane containing a line of greatest slope. The coefficient of friction between the particle and the plane is $0.2$. The particle is on the point of slipping down the plane. Taking $g = 9.8$ m s$^{-2}$, find the value of $P$, to 3 significant figures.",
    answer: "$P = 16.6$",
    accept: { kind: "number", value: (5 * 9.8 * (Math.sin(30 * D) - 0.2 * Math.cos(30 * D))) / (Math.cos(30 * D) + 0.2 * Math.sin(30 * D)), sf: 3, units: "N" },
    check: { kind: "value", expr: "5*9.8*(sin(30*pi/180) - 0.2*cos(30*pi/180))/(cos(30*pi/180) + 0.2*sin(30*pi/180))" },
    diagram: {
      type: "forces",
      body: "block",
      slope: 30,
      forces: [
        { label: "P", angle: 0 },
        { label: "F", angle: 30 },
        { label: "R", angle: 120 },
        { label: "5g", angle: 270 },
      ],
    },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Resolving forces",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "A particle is in equilibrium under three horizontal forces: a force of $10$ N acting due east, a force of $8$ N acting at $120^\\circ$ anticlockwise from east, and a force of magnitude $P$ N. (a) By resolving, find the exact value of $P$. (b) Find the angle, $\\theta$, between the force of magnitude $P$ N and the $10$ N force, to 1 decimal place. Give both values.",
    answer: "$P = 2\\sqrt{21}, \\theta = 130.9$",
    accept: { kind: "set", values: ["2sqrt(21)", "130.8934"], tolerance: 0.05 },
    diagram: {
      type: "forces",
      body: "particle",
      forces: [
        { label: "10 N", angle: 0 },
        { label: "8 N", angle: 120 },
        { label: "P", angle: 229 },
      ],
    },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Friction",
    set: "exam",
    marks: 9,
    calculator: true,
    question:
      "A box of mass $20$ kg is pushed along rough horizontal ground by a force of $120$ N directed at $30^\\circ$ below the horizontal. The box moves at constant speed. Take $g = 9.8$ m s$^{-2}$. (a) Find the coefficient of friction between the box and the ground. (b) The force is removed when the box is moving at $3$ m s$^{-1}$. Find the distance the box then slides before it comes to rest. Give the answer to (b), to 3 significant figures, as your answer.",
    answer: "$1.13$ m (the coefficient of friction is $0.406$)",
    accept: { kind: "number", value: 9 / (2 * ((120 * Math.cos(30 * D)) / (20 * 9.8 + 120 * Math.sin(30 * D))) * 9.8), sf: 3, units: "m" },
    check: { kind: "value", expr: "3^2/(2*(120*cos(30*pi/180)/(20*9.8 + 120*sin(30*pi/180)))*9.8)" },
    diagram: {
      type: "forces",
      body: "block",
      surface: true,
      forces: [
        { label: "120 N", angle: 330 },
        { label: "F", angle: 180 },
        { label: "R", angle: 90 },
        { label: "20g", angle: 270 },
      ],
    },
  },
];
