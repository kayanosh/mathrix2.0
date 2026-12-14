import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "correlation";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Correlation",
    set: "warm-up",
    marks: 1,
    calculator: false,
    question: "The product moment correlation coefficient between the age of a car and its value is $-0.92$. Describe the correlation between the age of a car and its value.",
    answer: "Strong negative correlation: older cars tend to be worth less",
    accept: { kind: "choice", any: [["strong", "negative"]], not: ["positive", "weak", "no"] },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Linear regression",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "The regression line of $h$ on $t$ for some data is $h = 4.2 + 1.5t$. Use it to estimate the value of $h$ when $t = 6$, which lies within the range of the data.",
    answer: "$h = 13.2$",
    accept: { kind: "number", value: 13.2 },
    check: { kind: "value", expr: "4.2 + 1.5*6" },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Correlation",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question: "Use your calculator to find the product moment correlation coefficient, $r$, for these five pairs $(x, y)$: (1, 2), (2, 4), (3, 5), (4, 4), (5, 5). Give your answer to 3 significant figures.",
    answer: "$r = 0.775$ (3 s.f.)",
    accept: { kind: "number", value: 0.7745966692414834, sf: 3 },
    check: { kind: "stat", measure: "pmcc", data: [1, 2, 3, 4, 5], y: [2, 4, 5, 4, 5] },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Interpolation and extrapolation",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A regression line was found from data with $x$ between 10 and 50. It is used to estimate $y$ when $x = 35$ and when $x = 70$. State which of these estimates is an extrapolation, and explain why it is less reliable.",
    answer: "The estimate at $x = 70$: it is outside the range of the data, and the linear relationship may not continue beyond $x = 50$",
    accept: { kind: "choice", any: [["70"]], not: ["35"] },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Linear regression",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "For some bivariate data, $S_{xx} = 40$, $S_{xy} = 30$, $\\bar{x} = 6$ and $\\bar{y} = 14.5$. The regression line of $y$ on $x$ is $y = a + bx$, where $b = \\dfrac{S_{xy}}{S_{xx}}$ and $a = \\bar{y} - b\\bar{x}$. Find the equation of the regression line.",
    answer: "$y = 10 + 0.75x$",
    accept: { kind: "equation", expr: "y - (10 + 0.75x)" },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Interpolation and extrapolation",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "On 12 days, a café recorded the midday temperature, $t$ °C, and the number of ice creams sold, $s$. The temperatures ranged from 12 °C to 28 °C. The regression line of $s$ on $t$ is $s = 3.6t - 18$. (a) Estimate the number of ice creams sold on a day when the midday temperature is 20 °C. (b) Comment on the reliability of using the line to estimate sales when the temperature is 35 °C. Give the answer to (a) as your answer.",
    answer:
      "$54$ ice creams ($3.6 \\times 20 - 18$). (b) Unreliable: 35 °C is outside the range of the data (12 °C to 28 °C), so this would be extrapolation.",
    accept: { kind: "number", value: 54 },
    check: { kind: "value", expr: "3.6*20 - 18" },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Correlation",
    set: "practice",
    marks: 4,
    calculator: true,
    question:
      "Six students recorded the hours they spent revising, $x$, and their test score, $y$: (2, 35), (4, 48), (5, 50), (7, 61), (8, 70), (10, 76). (a) Find the product moment correlation coefficient, giving your answer to 3 significant figures. (b) Interpret your answer in context. Give the answer to (a) as your answer.",
    answer:
      "$r = 0.992$ (3 s.f.). (b) There is strong positive correlation: students who revised for longer tended to score higher in the test.",
    accept: { kind: "number", value: 0.9924652472012109, sf: 3 },
    check: { kind: "stat", measure: "pmcc", data: [2, 4, 5, 7, 8, 10], y: [35, 48, 50, 61, 70, 76] },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Linear regression",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "A vet records the mass, $m$ kg, and the daily food intake, $f$ grams, of 10 dogs with masses from 5 kg to 40 kg. The regression line of $f$ on $m$ is $f = 45 + 12.5m$. (a) State the explanatory variable. (b) Interpret the value 12.5 in context. (c) Explain why this line should not be used to estimate the mass of a dog from its food intake.",
    answer:
      "(a) The mass, $m$. (b) For each extra kilogram of mass, a dog eats about 12.5 g more food a day. (c) The line is the regression line of $f$ on $m$, which is used to estimate $f$ from a given $m$; estimating $m$ from $f$ would need the regression line of $m$ on $f$.",
    accept: { kind: "self" },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Correlation",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "The table shows the age, $a$ years, and the value, $v$ (£1000s), of eight cars of the same model. (a) Find the product moment correlation coefficient between $a$ and $v$, giving your answer to 3 significant figures. (b) Interpret your answer in context. (c) The regression line of $v$ on $a$ is $v = 19.4 - 1.63a$. Interpret the gradient, and use the line to estimate the value of a car that is 5.5 years old. Give the answer to (a) as your answer.",
    answer:
      "$r = -0.993$ (3 s.f.). (b) Strong negative correlation: older cars of this model tend to be worth less. (c) The value falls by about £1630 for each extra year of age. Estimate: $19.4 - 1.63 \\times 5.5 = 10.4$, about £10 400.",
    accept: { kind: "number", value: -0.9932432838048804, sf: 3 },
    check: { kind: "stat", measure: "pmcc", data: [1, 2, 3, 4, 5, 6, 7, 8], y: [18.5, 16.0, 14.2, 12.8, 10.5, 9.6, 8.1, 6.9] },
    diagram: {
      type: "table",
      headers: ["Age, $a$ (years)", "1", "2", "3", "4", "5", "6", "7", "8"],
      rows: [["Value, $v$ (£1000s)", "18.5", "16.0", "14.2", "12.8", "10.5", "9.6", "8.1", "6.9"]],
    },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Interpolation and extrapolation",
    set: "exam",
    marks: 6,
    calculator: false,
    question:
      "A delivery firm records the distance, $d$ km, and the cost, $c$ (£), of 15 deliveries, with distances from 5 km to 40 km. The regression line of $c$ on $d$ is $c = 15.3 + 0.82d$. (a) Interpret the values 15.3 and 0.82 in context. (b) Estimate the cost of a delivery of 25 km. (c) Explain why the line may give an unreliable estimate for a delivery of 60 km. Give the answer to (b) as your answer.",
    answer:
      "$35.8$ (£35.80). (a) 15.3: a fixed charge of about £15.30 (the cost when $d = 0$); 0.82: the cost rises by about £0.82 for each extra kilometre. (b) $15.3 + 0.82 \\times 25 = 35.8$. (c) 60 km is outside the range of the data (5 to 40 km), so it is extrapolation: the linear relationship may not hold there.",
    accept: { kind: "number", value: 35.8 },
    check: { kind: "value", expr: "15.3 + 0.82*25" },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Linear regression",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "For 10 pairs of data with $x$ between 2 and 9: $\\sum x = 50$, $\\sum y = 300$, $\\sum x^2 = 330$ and $\\sum xy = 1640$. (a) Find $S_{xx}$ and $S_{xy}$. (b) Find the equation of the regression line of $y$ on $x$, $y = a + bx$, where $b = \\dfrac{S_{xy}}{S_{xx}}$. (c) Use your line to estimate $y$ when $x = 6$. Give the answer to (c) as your answer.",
    answer:
      "$31.75$. (a) $S_{xx} = 330 - \\tfrac{50^2}{10} = 80$, $S_{xy} = 1640 - \\tfrac{50 \\times 300}{10} = 140$. (b) $b = \\tfrac{140}{80} = 1.75$, $a = 30 - 1.75 \\times 5 = 21.25$, so $y = 21.25 + 1.75x$. (c) $21.25 + 1.75 \\times 6 = 31.75$.",
    accept: { kind: "number", value: 31.75 },
    check: { kind: "value", expr: "(300/10 - (1640 - 50*300/10)/(330 - 50^2/10)*50/10) + (1640 - 50*300/10)/(330 - 50^2/10)*6" },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Correlation",
    set: "exam",
    marks: 5,
    calculator: false,
    question:
      "A researcher collects data on the number of ice creams sold and the number of people treated for sunburn at a seaside resort on 20 summer days. The product moment correlation coefficient is 0.87. (a) Describe the correlation. (b) The researcher claims that eating ice cream causes sunburn. Comment on this claim. (c) The scatter diagram for the data shows two separate clusters of points. Suggest a reason for this, and explain how it could affect the interpretation of the correlation coefficient.",
    answer:
      "(a) Strong positive correlation. (b) Correlation does not imply causation: both are likely to be caused by a third factor, hot and sunny weather, which brings more people to the resort. (c) The data may come from two different groups, such as weekdays and weekends (or sunny and cloudy days). The correlation may come mostly from the difference between the two groups rather than a relationship within each group, so one coefficient for all the data could be misleading; each group should be considered separately.",
    accept: { kind: "self" },
  },
];
