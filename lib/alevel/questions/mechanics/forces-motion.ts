import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "forces-motion";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Forces and acceleration",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "A resultant force of $18$ N acts on a particle of mass $4$ kg. Find the acceleration of the particle.",
    answer: "$a = 4.5$ m s$^{-2}$",
    accept: { kind: "number", value: 4.5, units: "m s^-2" },
    check: { kind: "value", expr: "18/4" },
    diagram: { type: "forces", body: "particle", bodyLabel: "4 kg", forces: [{ label: "18 N", angle: 0 }] },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Force diagrams",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A book of mass $3$ kg rests on a horizontal table. The diagram shows its weight. Copy the diagram, add the other force that acts on the book, and find the magnitude of this force. Take $g = 9.8$ m s$^{-2}$.",
    answer: "$29.4$ N (the normal reaction, straight up)",
    accept: { kind: "number", value: 3 * 9.8, sf: 3, units: "N" },
    check: { kind: "value", expr: "3*9.8" },
    diagram: {
      type: "forces",
      body: "block",
      bodyLabel: "book",
      surface: true,
      forces: [
        { label: "3g", angle: 270 },
      ],
    },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Forces as vectors",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "Three forces, $(3\\mathbf{i} - 5\\mathbf{j})$ N, $(-7\\mathbf{i} + 2\\mathbf{j})$ N and $(6\\mathbf{i} + 4\\mathbf{j})$ N, act on a particle. Find the resultant force, in the form $(a\\mathbf{i} + b\\mathbf{j})$ N.",
    answer: "$2\\mathbf{i} + \\mathbf{j}$ N",
    accept: { kind: "vector", components: ["2", "1"] },
    diagram: { type: "vectors", arrows: [{ to: [3, -5], label: "3i − 5j" }, { to: [-7, 2], label: "−7i + 2j" }, { to: [6, 4], label: "6i + 4j" }] },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Forces and acceleration",
    set: "warm-up",
    marks: 3,
    calculator: false,
    question:
      "A car of mass $1200$ kg moves along a straight horizontal road with acceleration $0.8$ m s$^{-2}$. The total resistance to motion is $450$ N. Find the driving force of the car's engine.",
    answer: "$D = 1410$ N",
    accept: { kind: "number", value: 1410, units: "N" },
    check: { kind: "value", expr: "1200*0.8 + 450" },
    diagram: {
      type: "forces",
      body: "block",
      surface: true,
      forces: [
        { label: "D", angle: 0 },
        { label: "450 N", angle: 180 },
        { label: "R", angle: 90 },
        { label: "1200g", angle: 270 },
      ],
    },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Forces as vectors",
    set: "practice",
    marks: 3,
    calculator: false,
    question:
      "A particle of mass $2$ kg is acted on by two forces, $\\mathbf{F}_1 = (4\\mathbf{i} - 3\\mathbf{j})$ N and $\\mathbf{F}_2 = (2\\mathbf{i} + 11\\mathbf{j})$ N. Find the magnitude of the acceleration of the particle.",
    answer: "$5$ m s$^{-2}$",
    accept: { kind: "number", value: 5, units: "m s^-2" },
    check: { kind: "value", expr: "sqrt((4+2)^2 + (-3+11)^2)/2" },
    diagram: { type: "vectors", arrows: [{ to: [4, -3], label: "F₁ = 4i − 3j" }, { to: [2, 11], label: "F₂ = 2i + 11j" }] },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Motion in two dimensions",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "A particle of mass $0.5$ kg moves under the action of a single constant force $(2\\mathbf{i} - 1.5\\mathbf{j})$ N. At time $t = 0$ its velocity is $(-8\\mathbf{i} + 6\\mathbf{j})$ m s$^{-1}$. Find its velocity when $t = 6$.",
    answer: "$16\\mathbf{i} - 12\\mathbf{j}$ m s$^{-1}$",
    accept: { kind: "vector", components: ["16", "-12"] },
    diagram: { type: "vectors", arrows: [{ to: [2, -1.5], label: "force 2i − 1.5j" }, { to: [-8, 6], label: "velocity at t = 0", kind: "velocity" }] },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Connected particles",
    set: "practice",
    marks: 5,
    calculator: false,
    question:
      "A car of mass $1000$ kg tows a trailer of mass $400$ kg along a straight horizontal road using a light inextensible towbar. The resistances to motion are $300$ N on the car and $200$ N on the trailer. The driving force of the car's engine is $2600$ N. Find the acceleration of the car and trailer, and hence the tension in the towbar. Give the tension as your answer.",
    answer: "$T = 800$ N (the acceleration is $1.5$ m s$^{-2}$)",
    accept: { kind: "number", value: 800, units: "N" },
    check: { kind: "value", expr: "400*(2600 - 300 - 200)/1400 + 200" },
    diagram: { type: "tow", bodies: ["Trailer 400 kg", "Car 1000 kg"], link: "T", motion: "a m s⁻²", forces: [{ body: 0, label: "T", dir: "right" }, { body: 1, label: "T", dir: "left" }, { body: 1, label: "2600 N", dir: "right" }, { body: 1, label: "300 N", dir: "left" }, { body: 0, label: "200 N", dir: "left" }] },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Pulleys",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "Particles $A$ and $B$, of masses $3$ kg and $4$ kg, are attached to the ends of a light inextensible string which passes over a smooth fixed pulley. The particles hang with the string taut and are released from rest. Taking $g = 9.8$ m s$^{-2}$, find the acceleration of the particles and the tension in the string. Give the tension as your answer.",
    answer: "$T = 33.6$ N (the acceleration is $1.4$ m s$^{-2}$)",
    accept: { kind: "number", value: 3 * (9.8 + 9.8 / 7), sf: 3, units: "N" },
    check: { kind: "value", expr: "3*(9.8 + (4-3)*9.8/7)" },
    diagram: { type: "forces", body: "pulley", masses: ["A: 3 kg", "B: 4 kg"] },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Pulleys",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "Two particles, $A$ of mass $2$ kg and $B$ of mass $3$ kg, are attached to the ends of a light inextensible string which passes over a smooth fixed pulley. The particles are held at rest with the string taut and the hanging parts vertical, and $B$ is $1.5$ m above the ground. The system is released from rest. Take $g = 9.8$ m s$^{-2}$. (a) Find the acceleration of $A$. (b) Find the speed of $B$ just before it hits the ground. $B$ does not rebound and $A$ does not reach the pulley. (c) Find the greatest height reached by $A$ above its starting position. Give the answer to (c) as your answer.",
    answer: "$1.8$ m (the acceleration is $1.96$ m s$^{-2}$ and $B$ hits the ground at $2.42$ m s$^{-1}$)",
    accept: { kind: "number", value: 1.8, units: "m" },
    check: { kind: "value", expr: "1.5 + 2*(9.8/5)*1.5/(2*9.8)" },
    diagram: { type: "forces", body: "pulley", masses: ["A: 2 kg", "B: 3 kg"] },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Connected particles",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "A car of mass $1200$ kg tows a caravan of mass $800$ kg along a straight horizontal road using a light rigid towbar. The resistances to motion are constant: $400$ N on the car and $200$ N on the caravan. The car is travelling at $20$ m s$^{-1}$ when the brakes are applied, and the car and caravan come to rest, with constant deceleration, in a distance of $50$ m. (a) Find the deceleration. (b) Find the braking force. (c) Find the force in the towbar, stating whether it is a tension or a thrust. Give the magnitude of the force in the towbar as your answer.",
    answer: "$3000$ N, a thrust (the deceleration is $4$ m s$^{-2}$ and the braking force is $7400$ N)",
    accept: { kind: "number", value: 3000, units: "N" },
    check: { kind: "value", expr: "800*(20^2/(2*50)) - 200" },
    diagram: { type: "tow", bodies: ["Caravan 800 kg", "Car 1200 kg"], link: "T", motion: "20 m s⁻¹, braking", forces: [{ body: 0, label: "T", dir: "right" }, { body: 1, label: "T", dir: "left" }, { body: 1, label: "B", dir: "left" }, { body: 1, label: "400 N", dir: "left" }, { body: 0, label: "200 N", dir: "left" }] },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Motion in two dimensions",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "A particle $P$ of mass $2$ kg is acted on by two forces, $\\mathbf{F}_1 = (3\\mathbf{i} + 2\\mathbf{j})$ N and $\\mathbf{F}_2 = (\\lambda\\mathbf{i} + 4\\mathbf{j})$ N, where $\\lambda$ is a constant. The resultant of the two forces is parallel to the vector $(2\\mathbf{i} + 3\\mathbf{j})$. (a) Find the value of $\\lambda$. (b) Find the magnitude of the acceleration of $P$. (c) $P$ starts from rest. Find the distance it travels in the first $5$ seconds. Give the answer to (c), to 3 significant figures, as your answer.",
    answer: "$45.1$ m (with $\\lambda = 1$ and acceleration $\\sqrt{13} \\approx 3.61$ m s$^{-2}$)",
    accept: { kind: "number", value: 0.5 * Math.sqrt(13) * 25, sf: 3, units: "m" },
    check: { kind: "value", expr: "0.5*(sqrt((3+1)^2 + (2+4)^2)/2)*5^2" },
    diagram: { type: "vectors", arrows: [{ to: [3, 2], label: "F₁ = 3i + 2j" }], path: { x: "4 + 2t", y: "3t", t: [0, 2.2], label: "2i + 3j" } },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Forces and acceleration",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "A lift of mass $600$ kg is raised and lowered by a vertical cable. A man of mass $75$ kg stands on the floor of the lift. The lift is moving upwards and slowing down with deceleration $1.2$ m s$^{-2}$. Take $g = 9.8$ m s$^{-2}$. (a) Find the tension in the cable. (b) Find the magnitude $R$ N of the force exerted on the man by the floor of the lift. Give the answer to (b) as your answer.",
    answer: "$R = 645$ (the tension in the cable is $5805$ N)",
    accept: { kind: "number", value: 75 * (9.8 - 1.2), sf: 3, units: "N" },
    check: { kind: "value", expr: "75*(9.8 - 1.2)" },
    diagram: {
      type: "forces",
      body: "block",
      forces: [
        { label: "T", angle: 90 },
        { label: "675g", angle: 270 },
      ],
    },
  },
];
