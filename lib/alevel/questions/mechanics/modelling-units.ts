import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "modelling-units";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Quantities and units",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "A car travels at a constant speed of $72$ km h⁻¹. Convert this speed into m s⁻¹.",
    answer: "$20$ m s⁻¹",
    accept: { kind: "number", value: 20 },
    check: { kind: "value", expr: "72*1000/3600" },
    diagram: { type: "motion", points: [], body: "car", bodyAt: 0, arrows: [{ at: 0, label: "72 km h⁻¹", dir: 1 }] },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Quantities and units",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "A particle has mass $3.5$ kg. Taking $g = 9.8$ m s⁻², find the weight of the particle.",
    answer: "$34.3$ N",
    accept: { kind: "number", value: 34.3, sf: 3 },
    check: { kind: "value", expr: "3.5*9.8" },
    diagram: { type: "forces", body: "particle", bodyLabel: "3.5 kg", forces: [{ label: "W", angle: 270 }] },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Working with vectors",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "A particle moves with velocity $(5\\mathbf{i} - 12\\mathbf{j})$ m s⁻¹. Find the speed of the particle.",
    answer: "$13$ m s⁻¹",
    accept: { kind: "number", value: 13 },
    check: { kind: "value", expr: "sqrt(5^2 + 12^2)" },
    diagram: { type: "vectors", arrows: [{ to: [5, -12], label: "5i − 12j", kind: "velocity" }] },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Modelling assumptions",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A football is kicked across a field. In a model of its motion, the ball is modelled as a particle. Explain what is meant by modelling the ball as a particle, and state one effect this has on the model.",
    answer:
      "The ball's dimensions are negligible: its mass is treated as concentrated at a single point. So the ball's rotation (spin) and the effect of its size on air resistance are ignored.",
    accept: { kind: "self" },
    diagram: { type: "projectile", u: 18, angle: 35, uLabel: "u", angleLabel: "α", start: "ball" },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Quantities and units",
    set: "practice",
    marks: 3,
    calculator: true,
    question:
      "A car starts from rest and accelerates uniformly, reaching a speed of $90$ km h⁻¹ after $10$ s. Find the acceleration of the car in m s⁻².",
    answer: "$2.5$ m s⁻²",
    accept: { kind: "number", value: 2.5 },
    check: { kind: "value", expr: "(90*1000/3600)/10" },
    diagram: { type: "motion", points: [{ at: 0, label: "at rest" }, { at: 1, label: "10 s later" }], body: "car", bodyAt: 0, arrows: [{ at: 1, label: "90 km h⁻¹", dir: 1 }] },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Working with vectors",
    set: "practice",
    marks: 4,
    calculator: true,
    question:
      "A particle moves with velocity $(-6\\mathbf{i} + 8\\mathbf{j})$ m s⁻¹, where $\\mathbf{i}$ and $\\mathbf{j}$ are perpendicular unit vectors. (a) Find the speed of the particle. (b) Find the angle between the direction of motion of the particle and the vector $\\mathbf{i}$, giving your answer in degrees to 1 decimal place.",
    answer: "$126.9$° (and the speed is $10$ m s⁻¹)",
    accept: { kind: "number", value: 126.86989764584402, dp: 1 },
    check: { kind: "value", expr: "180 - atan(8/6)*180/pi" },
    diagram: { type: "vectors", arrows: [{ to: [-6, 8], label: "−6i + 8j", kind: "velocity" }] },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Working with vectors",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "A particle moves at constant velocity from the point $A$, with position vector $(2\\mathbf{i} + 3\\mathbf{j})$ m, to the point $B$, with position vector $(14\\mathbf{i} - 2\\mathbf{j})$ m. It takes $5$ seconds. (a) Find the displacement $\\overrightarrow{AB}$. (b) Find the distance $AB$. (c) Find the speed of the particle.",
    answer: "$2.6$ m s⁻¹ (the displacement is $12\\mathbf{i} - 5\\mathbf{j}$ m and $AB = 13$ m)",
    accept: { kind: "number", value: 2.6 },
    check: { kind: "value", expr: "sqrt((14 - 2)^2 + (-2 - 3)^2)/5" },
    diagram: { type: "vectors", points: [{ x: 2, y: 3, label: "A" }, { x: 14, y: -2, label: "B" }], arrows: [{ from: [2, 3], to: [14, -2], label: "5 s", kind: "velocity" }] },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Constructing a model",
    set: "practice",
    marks: 4,
    calculator: true,
    question:
      "A stone is dropped from rest from a bridge and hits the water below $2.5$ seconds later. The height of the bridge above the water is modelled by $h = \\tfrac{1}{2}gt^2$, taking $g = 9.8$ m s⁻². (a) Use the model to estimate the height of the bridge above the water. (b) Give one reason why the true height may be less than this estimate. Give your answer to (a) as your answer.",
    answer:
      "$30.6$ m (3 s.f.). (b) Air resistance slows the stone, so it takes longer to fall than it would freely: the true height is less than the model's estimate.",
    accept: { kind: "number", value: 30.625, sf: 3 },
    check: { kind: "value", expr: "0.5*9.8*2.5^2" },
    diagram: { type: "motion", vertical: true, structure: "bridge", ground: "water", points: [{ at: 1, label: "bridge" }, { at: 0, label: "water" }], gaps: [{ from: 0, to: 1, label: "h" }], body: "particle", bodyAt: 1, bodyLabel: "stone, dropped" },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Constructing a model",
    set: "exam",
    marks: 6,
    calculator: true,
    question:
      "A ball is thrown vertically upwards from a point $1.5$ m above horizontal ground. Its height $h$ m above the ground $t$ seconds after it is thrown is modelled by $h = 1.5 + 14t - 4.9t^2$. (a) Find the greatest height of the ball above the ground. (b) Find the time at which the ball hits the ground, giving your answer to 3 significant figures. (c) Suggest one refinement that would make the model more realistic. Give your answer to (b) as your answer.",
    answer:
      "$t = 2.96$ s (3 s.f.). (a) The greatest height is $11.5$ m, when $t = \\tfrac{10}{7}$. (c) For example, include air resistance, or allow for the ball's spin.",
    accept: { kind: "number", value: 2.960543613537658, sf: 3 },
    check: { kind: "roots", f: "1.5 + 14x - 4.9x^2", range: [0, 10] },
    diagram: {
      type: "graph",
      xRange: [0, 3.2],
      yRange: [-1, 13],
      curves: [{ expr: "1.5 + 14x - 4.9x^2", domain: [0, 2.9605] }],
      axes: { x: "t", y: "h" },
    },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Modelling assumptions",
    set: "exam",
    marks: 5,
    calculator: false,
    question:
      "A box is pulled across a rough horizontal floor by a rope. In a model of the motion, the box is modelled as a particle, the rope is modelled as light and inextensible, and air resistance is ignored. Explain what each of these four modelling assumptions means, and how it simplifies the calculations.",
    answer:
      "Particle: the box's dimensions are negligible, so it does not rotate and all forces act at one point. Light rope: the rope has negligible mass, so the tension is the same throughout it. Inextensible rope: the rope does not stretch, so the box and whatever pulls it have the same speed and acceleration. No air resistance: the only resistance to motion is friction from the floor, so no extra force needs to be included.",
    accept: { kind: "self" },
    diagram: { type: "forces", body: "block", surface: true, bodyLabel: "box", forces: [{ label: "T", angle: 0 }, { label: "F", angle: 180 }, { label: "R", angle: 90 }, { label: "W", angle: 270 }] },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Working with vectors",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "In this question $\\mathbf{i}$ and $\\mathbf{j}$ are unit vectors due east and due north. A ship leaves a port $O$ at noon and sails with constant velocity $(6\\mathbf{i} + 8\\mathbf{j})$ km h⁻¹. A lighthouse is at the point with position vector $(20\\mathbf{i} + 5\\mathbf{j})$ km relative to $O$. (a) Find the speed of the ship. (b) Find the bearing on which the ship sails, to the nearest degree. (c) Find the distance between the ship and the lighthouse at 2:30 pm, giving your answer to 3 significant figures.",
    answer:
      "$15.8$ km (3 s.f.). (a) $10$ km h⁻¹. (b) $037$°. (c) At 2:30 pm the ship is at $15\\mathbf{i} + 20\\mathbf{j}$, so the lighthouse is $5\\mathbf{i} - 15\\mathbf{j}$ from it, a distance of $\\sqrt{250}$ km.",
    accept: { kind: "number", value: 15.811388300841896, sf: 3 },
    check: { kind: "value", expr: "sqrt((20 - 6*2.5)^2 + (5 - 8*2.5)^2)" },
    diagram: { type: "vectors", axes: { x: "i (east)", y: "j (north)" }, points: [{ x: 20, y: 5, label: "lighthouse" }], arrows: [{ to: [6, 8], label: "6i + 8j", kind: "velocity" }] },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Constructing a model",
    set: "exam",
    marks: 6,
    calculator: true,
    question:
      "A car is travelling at $108$ km h⁻¹ when its driver sees a hazard ahead. The stopping distance $d$ metres is modelled as $d = vT + \\dfrac{v^2}{2a}$, where $v$ is the car's speed in m s⁻¹, $T = 0.6$ s is the driver's reaction time and $a = 7.5$ m s⁻² is the car's deceleration when braking. (a) Convert the speed of the car into m s⁻¹. (b) Use the model to find the stopping distance. (c) State one assumption made about the braking in this model. Give your answer to (b) as your answer.",
    answer:
      "$78$ m. (a) $30$ m s⁻¹. (b) Thinking distance $18$ m plus braking distance $60$ m. (c) The deceleration is constant once the brakes are applied (and the car moves at constant speed during the reaction time).",
    accept: { kind: "number", value: 78 },
    check: { kind: "value", expr: "(108/3.6)*0.6 + (108/3.6)^2/(2*7.5)" },
    diagram: { type: "motion", points: [{ at: 0, label: "sees hazard" }, { at: 1, label: "stops" }], body: "car", bodyAt: 0, arrows: [{ at: 0, label: "108 km h⁻¹", dir: 1 }], gaps: [{ from: 0, to: 1, label: "d" }] },
  },
];
