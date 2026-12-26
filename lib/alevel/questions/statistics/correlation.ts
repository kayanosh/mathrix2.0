import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "correlation";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w5`,
    topic,
    subtopic: "Correlation",
    set: "warm-up",
    marks: 1,
    calculator: false,
    question:
      "The scatter diagram shows the outside temperature, $t$ °C, and the number of hot drinks sold, $h$, at a café on 8 days. Describe the correlation between $t$ and $h$.",
    answer: "Strong negative correlation: on warmer days the café tends to sell fewer hot drinks",
    accept: { kind: "choice", any: [["strong", "negative"]], not: ["positive", "weak", "no"] },
    diagram: {
      type: "coordinate_graph",
      xRange: [0, 22],
      yRange: [0, 70],
      plots: [],
      points: [
        { point: { x: 4, y: 62 }, label: " " },
        { point: { x: 6, y: 58 }, label: " " },
        { point: { x: 9, y: 49 }, label: " " },
        { point: { x: 11, y: 47 }, label: " " },
        { point: { x: 13, y: 40 }, label: " " },
        { point: { x: 15, y: 36 }, label: " " },
        { point: { x: 18, y: 30 }, label: " " },
        { point: { x: 20, y: 24 }, label: " " },
      ],
      grid: true,
      xLabel: "Temperature, t (°C)",
      yLabel: "Hot drinks sold, h",
    },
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
    id: `${topic}-w6`,
    topic,
    subtopic: "Linear regression",
    set: "warm-up",
    marks: 1,
    calculator: false,
    question:
      "A shop records the hours of sunshine, $s$, and the number of cold drinks sold, $d$, on 30 days. It finds the regression line of $d$ on $s$, to estimate the drinks it will sell from the weather forecast. State which variable is the explanatory variable.",
    answer: "The hours of sunshine, $s$: it is used to explain, or predict, the number of drinks sold",
    accept: { kind: "choice", any: [["sunshine"]], not: ["drink", "drinks"] },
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
    id: `${topic}-p5`,
    topic,
    subtopic: "Linear regression",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "Tests on a car measured its stopping distance, $d$ m, at speeds, $v$ km/h, between 30 km/h and 110 km/h. The regression line of $d$ on $v$ is $d = 0.9v - 12$. (a) Interpret the value 0.9 in context. (b) Estimate the stopping distance at 70 km/h. (c) Explain why the line should not be used to estimate the stopping distance at 10 km/h. Give the answer to (b) as your answer.",
    answer:
      "$51$ m. (a) The stopping distance rises by about 0.9 m for each extra 1 km/h of speed. (b) $0.9 \\times 70 - 12 = 51$. (c) 10 km/h is outside the range of the data (30 to 110 km/h), so it would be extrapolation; the line even gives a negative distance there ($-3$ m), which is impossible.",
    accept: { kind: "number", value: 51 },
    check: { kind: "value", expr: "0.9*70 - 12" },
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
    id: `${topic}-p6`,
    topic,
    subtopic: "Correlation",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "A study of 30 towns found that towns with more libraries tended to record more crimes, and the points on the scatter diagram lay close to a straight line. (a) Describe the correlation. (b) A councillor says that building libraries causes crime. Comment on this claim. (c) Suggest a third variable that could explain the correlation.",
    answer:
      "(a) Strong positive correlation. (b) Correlation does not imply causation: the data show the two tend to rise together, not that one causes the other. (c) The population of the town: bigger towns have more libraries and more crimes.",
    accept: { kind: "self" },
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
    id: `${topic}-e5`,
    topic,
    subtopic: "Linear regression",
    set: "exam",
    marks: 7,
    calculator: false,
    question:
      "The table shows the age, $a$ years, and the value, $v$ (£1000s), of eight cars of the same model. (a) Describe the correlation between $a$ and $v$ shown by the data. (b) The regression line of $v$ on $a$ is $v = 19.4 - 1.63a$. Interpret the value 1.63 in context. (c) Use the line to estimate the value of a car that is 5.5 years old, in £1000s to 3 significant figures. (d) Give a reason why the line should not be used to estimate the value of a car that is 15 years old. Give the answer to (c) as your answer.",
    answer:
      "$10.4$ (about £10 400). (a) Strong negative correlation: older cars of this model tend to be worth less. (b) The value falls by about £1630 for each extra year of age. (c) $19.4 - 1.63 \\times 5.5 = 10.435$, so about £10 400. (d) 15 years is outside the range of the data (1 to 8 years), so it would be extrapolation; the line would give a negative value ($-5.05$), which is impossible.",
    accept: { kind: "number", value: 10.435, sf: 3 },
    check: { kind: "value", expr: "19.4 - 1.63*5.5" },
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
    id: `${topic}-e6`,
    topic,
    subtopic: "Linear regression",
    set: "exam",
    marks: 6,
    calculator: false,
    question:
      "A garden centre records the maximum temperature, $t$ °C, and the number of bags of compost sold, $c$, on 25 days in spring, with temperatures from 8 °C to 22 °C. The regression line of $c$ on $t$ is $c = 6t - 20$. (a) State the response variable. (b) Interpret the value 6 in context. (c) Estimate the number of bags sold on a day with a maximum temperature of 15 °C. (d) The manager uses the line for a day of 2 °C and gets a negative number of bags. Explain why. Give the answer to (c) as your answer.",
    answer:
      "$70$ bags. (a) The number of bags sold, $c$. (b) About 6 more bags are sold for each extra 1 °C of maximum temperature. (c) $6 \\times 15 - 20 = 70$. (d) 2 °C is outside the range of the data (8 to 22 °C): this is extrapolation, and the straight-line relationship does not hold there.",
    accept: { kind: "number", value: 70 },
    check: { kind: "value", expr: "6*15 - 20" },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Correlation",
    set: "exam",
    marks: 5,
    calculator: false,
    question:
      "A researcher collects data on the number of ice creams sold and the number of people treated for sunburn at a seaside resort on 20 summer days. On the scatter diagram the points lie close to a straight line that slopes upwards. (a) Describe the correlation. (b) The researcher claims that eating ice cream causes sunburn. Comment on this claim. (c) The scatter diagram shows two separate clusters of points. Suggest a reason for this, and explain how it could affect the interpretation of the correlation.",
    answer:
      "(a) Strong positive correlation. (b) Correlation does not imply causation: both are likely to be caused by a third factor, hot and sunny weather, which brings more people to the resort. (c) The data may come from two different groups, such as weekdays and weekends (or sunny and cloudy days). The correlation may come mostly from the difference between the two groups rather than a relationship within each group, so describing all the data as one could be misleading; each group should be considered separately.",
    accept: { kind: "self" },
  },
];
