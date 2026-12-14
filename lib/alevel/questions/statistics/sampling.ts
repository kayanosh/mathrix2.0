import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "sampling";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Populations and samples",
    set: "warm-up",
    marks: 1,
    calculator: false,
    question: "A head teacher records the journey time to school of every one of the 1200 students in the school. State the name given to this type of survey.",
    answer: "A census",
    accept: { kind: "choice", any: [["census"]], not: ["sample", "not"] },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Types of data",
    set: "warm-up",
    marks: 1,
    calculator: false,
    question: "The number of goals scored by a hockey team in each match of a season is recorded. State whether this variable is discrete or continuous.",
    answer: "Discrete: it can only take whole-number values",
    accept: { kind: "choice", any: [["discrete"]], not: ["continuous", "not"] },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Random sampling",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "A systematic sample of 40 names is to be taken from an alphabetical list of 800 club members. Find the sampling interval.",
    answer: "$20$: every 20th name is taken, starting from a randomly chosen name among the first 20",
    accept: { kind: "number", value: 20 },
    check: { kind: "value", expr: "800/40" },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Non-random sampling",
    set: "warm-up",
    marks: 1,
    calculator: false,
    question: "Name the non-random sampling method in which the sample is made up of people who happen to be available at the time the data are collected, until the required sample size is reached.",
    answer: "Opportunity (convenience) sampling",
    accept: { kind: "choice", any: [["opportunity"], ["convenience"]], not: ["quota"] },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Random sampling",
    set: "practice",
    marks: 3,
    calculator: false,
    question: "A company employs 120 managers, 300 office staff and 180 factory workers. A stratified sample of 50 employees is to be taken, stratified by type of job. Find the number of factory workers in the sample.",
    answer: "$15$ (the sample has 10 managers, 25 office staff and 15 factory workers)",
    accept: { kind: "number", value: 15 },
    check: { kind: "value", expr: "50*180/600" },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Random sampling",
    set: "practice",
    marks: 4,
    calculator: false,
    question: "A gym has 450 members. The manager wants to survey a simple random sample of 30 of them. (a) Describe how she could take the sample. (b) State one advantage and one disadvantage of simple random sampling.",
    answer:
      "(a) Number the members from 1 to 450 using the membership list as the sampling frame. Use a random number generator (or random number tables) to pick 30 different numbers from 1 to 450, ignoring repeats, and survey the members with those numbers. (b) Advantage: it is free from bias, as every sample of 30 members is equally likely to be chosen. Disadvantage: it needs a full, numbered sampling frame, which can be time-consuming for a large population.",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Non-random sampling",
    set: "practice",
    marks: 4,
    calculator: false,
    question: "A market researcher in a town centre is told to interview 20 men and 20 women about their shopping habits, using quota sampling. (a) Describe how she would carry out the sampling. (b) Give one advantage and one disadvantage of quota sampling in this situation.",
    answer:
      "(a) She approaches shoppers and interviews each one who agrees, counting men and women separately; once she has 20 of one sex she interviews only the other, until both quotas of 20 are filled. (b) Advantage: no sampling frame is needed, and it is quick and cheap while still representing men and women equally. Disadvantage: it is non-random, so it can be biased (for example by who is in the town centre at that time, or whom the interviewer chooses to approach), and people who refuse are not represented.",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Random sampling",
    set: "practice",
    marks: 3,
    calculator: false,
    question: "A systematic sample of 25 items is taken from a list numbered 1 to 500. The first item is chosen at random from items 1 to 20, and is item number 13. Find the number of the 10th item in the sample.",
    answer: "$193$ (the sampling interval is $500 \\div 25 = 20$, so the 10th item is $13 + 9 \\times 20$)",
    accept: { kind: "number", value: 193 },
    check: { kind: "value", expr: "13 + 9*(500/25)" },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Random sampling",
    set: "exam",
    marks: 6,
    calculator: false,
    question:
      "A sixth form has 160 students in Year 12 and 140 students in Year 13. The head of sixth form wants to survey 45 students, using a sample stratified by year group. (a) Find the number of Year 12 students in the sample. (b) Describe how the sample of Year 12 students could be chosen. (c) Give one reason why a stratified sample is better here than a simple random sample of 45 students. Give the answer to (a) as your answer.",
    answer:
      "$24$ Year 12 students ($\\dfrac{160}{300} \\times 45$; and 21 Year 13 students). (b) Number the Year 12 students 1 to 160 from a list of them, then use a random number generator to choose 24 different numbers, ignoring repeats. (c) Both year groups are then represented in proportion to their size, so the sample better reflects the sixth form, which matters if the two years' views are likely to differ.",
    accept: { kind: "number", value: 24 },
    check: { kind: "value", expr: "45*160/300" },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Non-random sampling",
    set: "exam",
    marks: 5,
    calculator: false,
    question:
      "A council wants to know how residents of a town feel about a new leisure centre. An officer stands outside the leisure centre one weekday morning and asks the first 50 people who walk past for their opinion. (a) State the name of this sampling method. (b) Give two reasons why the sample is unlikely to be representative of the residents of the town. (c) Suggest how the council could improve the sampling method, using the electoral register.",
    answer:
      "(a) Opportunity (convenience) sampling. (b) Any two of: people near the leisure centre are likely to be users of it, so are more likely to be in favour; on a weekday morning, people at work or school are missed; some people walking past may not live in the town; the officer may choose whom to approach. (c) Use the electoral register as a sampling frame and take a random sample from it, for example a simple random sample of 50 residents chosen with a random number generator (or a systematic sample with a random start, or a sample stratified by area of the town), and contact them directly.",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Populations and samples",
    set: "exam",
    marks: 6,
    calculator: false,
    question:
      "There are 24000 adults on the electoral register of a town. The council wants to survey their views on a new car park. (a) Give one reason why the council might use a sample rather than a census. (b) State the sampling frame and the sampling unit. (c) The council decides to take a systematic sample of 120 adults from the register. Find the sampling interval, and explain how the sample would be chosen. Give the sampling interval as your answer.",
    answer:
      "$200$. (a) A census of 24000 people would take too long and cost too much (and the results would take longer to process). (b) The sampling frame is the electoral register; the sampling unit is an adult on the register. (c) $24000 \\div 120 = 200$: choose a random starting point among the first 200 names on the register, using a random number generator, and then take every 200th name after it.",
    accept: { kind: "number", value: 200 },
    check: { kind: "value", expr: "24000/120" },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Types of data",
    set: "exam",
    marks: 5,
    calculator: false,
    question:
      "A weather station records, each day: (i) the daily mean temperature, in °C, (ii) the cloud cover, in oktas (whole numbers from 0 to 8), and (iii) the wind direction, given as a compass point (N, NE, E and so on). (a) For each variable, state whether it is qualitative or quantitative; if quantitative, state whether it is discrete or continuous. (b) The daily mean temperature is recorded to 1 decimal place. Explain whether this changes your answer for that variable. (c) Explain why the daily mean temperatures would usually be grouped in a frequency table when presenting a month of data.",
    answer:
      "(a) (i) Quantitative, continuous. (ii) Quantitative, discrete. (iii) Qualitative (categorical). (b) No: temperature can take any value in a range, so it is continuous; rounding it to 1 decimal place only limits the accuracy of the record. (c) Nearly every day's value is different, so a list or ungrouped table would show little pattern; grouping into classes summarises the data and makes the distribution easier to see (at the cost of losing the exact values).",
    accept: { kind: "self" },
  },
];
