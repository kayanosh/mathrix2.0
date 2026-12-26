import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "data-presentation";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Outliers",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "For a set of data, the lower quartile is 20 and the upper quartile is 32. An outlier is a value greater than $Q_3 + 1.5 \\times (Q_3 - Q_1)$ or less than $Q_1 - 1.5 \\times (Q_3 - Q_1)$. Find the value above which a data value is an outlier.",
    answer: "$50$ ($32 + 1.5 \\times 12$)",
    accept: { kind: "number", value: 50 },
    check: { kind: "value", expr: "32 + 1.5*(32 - 20)" },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Histograms",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "In a grouped frequency table, the class $10 \\le x < 25$ has frequency 30. Find the frequency density of this class, for drawing a histogram.",
    answer: "$2$ ($30 \\div 15$)",
    accept: { kind: "number", value: 2 },
    check: { kind: "value", expr: "30/(25 - 10)" },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Cumulative frequency",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "The cumulative frequency graph shows the times taken by 120 people to complete a puzzle. Use the graph to estimate the median time.",
    answer: "$30$ minutes (read across from a cumulative frequency of 60)",
    accept: { kind: "number", value: 30, tolerance: 1, units: "minutes" },
    diagram: {
      type: "chart",
      chartType: "cumulative_frequency",
      cumulativePoints: [
        { upperBound: 10, cumulativeFrequency: 8 },
        { upperBound: 20, cumulativeFrequency: 30 },
        { upperBound: 30, cumulativeFrequency: 60 },
        { upperBound: 40, cumulativeFrequency: 96 },
        { upperBound: 50, cumulativeFrequency: 112 },
        { upperBound: 60, cumulativeFrequency: 120 },
      ],
      xLabel: "Time (minutes)",
      yLabel: "Cumulative frequency",
    },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Comparing data",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "In a test, the marks of class Lime had median 42 and interquartile range 10. The marks of class Oak had median 38 and interquartile range 15. State which class's marks were more consistent, giving a reason.",
    answer: "Class Lime: its marks have a smaller interquartile range (10, compared with 15), so they are less spread out",
    accept: { kind: "choice", any: [["lime"]], not: ["oak"] },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Histograms",
    set: "practice",
    marks: 3,
    calculator: false,
    question: "The table shows the times, $t$ seconds, taken by 100 people to solve a puzzle. Assuming the times are evenly spread within each class, estimate the number of people who took between 25 and 40 seconds.",
    answer: "$27$ people ($\\tfrac{5}{10} \\times 24 + \\tfrac{10}{20} \\times 30 = 12 + 15$)",
    accept: { kind: "number", value: 27 },
    check: { kind: "value", expr: "24*5/10 + 30*10/20" },
    diagram: {
      type: "table",
      headers: ["Time, $t$ (seconds)", "Frequency"],
      rows: [
        ["$0 \\le t < 10$", "12"],
        ["$10 \\le t < 20$", "18"],
        ["$20 \\le t < 30$", "24"],
        ["$30 \\le t < 50$", "30"],
        ["$50 \\le t < 80$", "16"],
      ],
    },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Outliers",
    set: "practice",
    marks: 3,
    calculator: false,
    question:
      "A set of data has smallest value 4, lower quartile 15, upper quartile 23 and largest value 40. An outlier is a value more than $1.5 \\times$ the interquartile range below the lower quartile or above the upper quartile. Find the two boundaries for outliers.",
    answer: "$3, 35$",
    accept: { kind: "set", values: ["3", "35"] },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Box plots",
    set: "practice",
    marks: 2,
    calculator: false,
    question:
      "The box plot summarises the lengths of 40 leaves: the shortest is 3.1 cm, the lower quartile 4.6 cm, the median 5.2 cm, the upper quartile 6.8 cm and the longest 9.0 cm. Use the quartiles to decide whether the lengths are spread symmetrically about the median, giving a reason.",
    answer: "They are not symmetrical: $Q_3 - Q_2 = 1.6$ is greater than $Q_2 - Q_1 = 0.6$, so the lengths above the median are more spread out",
    accept: { kind: "choice", any: [["not symmetric"], ["n t symmetric"], ["nt symmetric"], ["not spread symmetrically"], ["n t spread symmetrically"], ["nt spread symmetrically"], ["asymmetric"], ["unsymmetrical"], [" no "], ["more spread out"], ["positive skew"], ["positively skewed"]], not: ["yes", "is symmetrical", "are symmetrical", "is symmetric", "are symmetric", "no difference"] },
    diagram: {
      type: "chart",
      chartType: "box_plot",
      boxPlot: { min: 3.1, q1: 4.6, median: 5.2, q3: 6.8, max: 9.0 },
      xLabel: "Length (cm)",
    },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Cumulative frequency",
    set: "practice",
    marks: 4,
    calculator: false,
    question: "The table gives the cumulative frequencies of the times, $t$ minutes, that 200 students spent on homework one evening. Use linear interpolation to estimate the 90th percentile of the times.",
    answer: "$54$ minutes (the 180th value: $50 + \\tfrac{180 - 172}{192 - 172} \\times 10$)",
    accept: { kind: "number", value: 54, units: "minutes" },
    check: { kind: "value", expr: "50 + (180 - 172)/(192 - 172)*10" },
    diagram: {
      type: "table",
      headers: ["Time, $t$ (minutes)", "Cumulative frequency"],
      rows: [
        ["$t < 20$", "18"],
        ["$t < 30$", "62"],
        ["$t < 40$", "130"],
        ["$t < 50$", "172"],
        ["$t < 60$", "192"],
        ["$t < 80$", "200"],
      ],
    },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Histograms",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "The histogram shows the masses, in kg, of 80 parcels. (a) Find the frequency of each class. (b) Estimate the mean mass of the parcels. (c) Estimate the number of parcels with a mass of more than 4 kg. Give the answer to (b) as your answer.",
    answer:
      "$3.225$ kg. (a) The frequencies are 8, 16, 20, 24 and 12 (frequency density × class width). (b) $\\tfrac{0.5 \\times 8 + 1.5 \\times 16 + 2.5 \\times 20 + 4 \\times 24 + 7 \\times 12}{80} = \\tfrac{258}{80} = 3.225$ kg. (c) Half of the $3$–$5$ kg class plus the $5$–$9$ kg class: $12 + 12 = 24$ parcels.",
    accept: { kind: "number", value: 3.225, tolerance: 0.005, units: "kg" },
    check: { kind: "stat", measure: "mean", data: [0.5, 1.5, 2.5, 4, 7], freq: [8, 16, 20, 24, 12] },
    diagram: {
      type: "chart",
      chartType: "histogram",
      classIntervals: [
        { from: 0, to: 1, frequency: 8 },
        { from: 1, to: 2, frequency: 16 },
        { from: 2, to: 3, frequency: 20 },
        { from: 3, to: 5, frequency: 24 },
        { from: 5, to: 9, frequency: 12 },
      ],
      xLabel: "Mass (kg)",
      yLabel: "Frequency density",
    },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Comparing data",
    set: "exam",
    marks: 6,
    calculator: true,
    question:
      "The daily maximum temperatures, $x$ °C, at Seaview in June have mean 18.4 °C and standard deviation 2.1 °C. At Hillford, over the same 30 days, $\\sum x = 453$ and $\\sum x^2 = 7475.1$. (a) Find the mean and standard deviation of the daily maximum temperatures at Hillford. (b) Compare the daily maximum temperatures at the two places. Give the standard deviation at Hillford as your answer.",
    answer:
      "$4.6$ °C. (a) Mean $= \\tfrac{453}{30} = 15.1$ °C; $\\sigma = \\sqrt{\\tfrac{7475.1}{30} - 15.1^2} = \\sqrt{21.16} = 4.6$ °C. (b) Seaview was warmer on average (mean 18.4 °C against 15.1 °C), and its temperatures were more consistent (standard deviation 2.1 °C against 4.6 °C).",
    accept: { kind: "number", value: 4.6, units: "°C" },
    check: { kind: "value", expr: "sqrt(7475.1/30 - (453/30)^2)" },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Outliers",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "For 12 values, $\\sum x = 600$ and $\\sum x^2 = 30432$. The two smallest values are 37 and 40, and the largest is 61. An outlier is a value more than 2 standard deviations from the mean. (a) Find the mean and standard deviation of the values. (b) Show that there is exactly one outlier. (c) The outlier is removed. Find the mean of the remaining values, giving your answer to 3 significant figures. Give the answer to (c) as your answer.",
    answer:
      "$51.2$ (3 s.f.). (a) Mean $= 50$; $\\sigma = \\sqrt{\\tfrac{30432}{12} - 50^2} = \\sqrt{36} = 6$. (b) Outliers are below $50 - 12 = 38$ or above $50 + 12 = 62$: 37 is below 38, so it is an outlier. The next smallest value, 40, is above 38 and the largest, 61, is below 62, so there are no others. (c) $\\tfrac{600 - 37}{11} = \\tfrac{563}{11} = 51.18$.",
    accept: { kind: "number", value: 51.18181818181818, sf: 3 },
    check: { kind: "value", expr: "(600 - 37)/11" },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Box plots",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "The table shows the times, $t$ minutes, that 120 people spent in a museum. The shortest time was 3 minutes and the longest was 58 minutes. (a) Use linear interpolation to estimate the median and the quartiles. (b) Find the interquartile range. (c) Show that there are no outliers, where an outlier is more than $1.5 \\times$ the interquartile range beyond the nearer quartile, and describe the box plot you would draw. Give the interquartile range as your answer.",
    answer:
      "$20$ minutes. (a) Cumulative frequencies 6, 18, 48, 78, 108, 120. $Q_1 = 20 + \\tfrac{30 - 18}{30} \\times 10 = 24$, median $= 30 + \\tfrac{60 - 48}{30} \\times 10 = 34$, $Q_3 = 40 + \\tfrac{90 - 78}{30} \\times 10 = 44$. (b) $44 - 24 = 20$. (c) The outlier boundaries are $24 - 30 = -6$ and $44 + 30 = 74$; 3 and 58 lie inside them, so there are no outliers. The box plot has whiskers to 3 and 58, a box from 24 to 44, and the median line at 34.",
    accept: { kind: "number", value: 20, units: "minutes" },
    check: { kind: "value", expr: "(40 + (90 - 78)/30*10) - (20 + (30 - 18)/30*10)" },
    diagram: {
      type: "table",
      headers: ["Time, $t$ (minutes)", "Frequency"],
      rows: [
        ["$0 \\le t < 10$", "6"],
        ["$10 \\le t < 20$", "12"],
        ["$20 \\le t < 30$", "30"],
        ["$30 \\le t < 40$", "30"],
        ["$40 \\le t < 50$", "30"],
        ["$50 \\le t < 60$", "12"],
      ],
    },
  },
];
