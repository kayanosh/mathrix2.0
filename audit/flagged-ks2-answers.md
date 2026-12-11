# Flagged KS2 lesson answers

The first recheck turned down 330 of 2,338 answers in 110 of the 285 KS2 maths lessons pupils are served. All 110 were rewritten through the lesson pipeline (`scripts/write-ks2-lessons.ts --force`), which runs the same answer check before saving.

Most had failed because a built-in answer method wrote over the right answer or picture, so those methods were fixed first. Examples: “Draw an angle of 60°” was answered 120°, “Is 29 prime?” 29, the angle opposite 68° 112°, angles around point O −100°, “0.64 × 1{,}000” 0.64, and any question with a negative number “difference …; greater …”. The angle method now handles vertically opposite angles (by name, or left/right and top/bottom where lines cross) and quadrilaterals. The number line counts through zero. Ordering FDP and comparing cuboids get the number line and the working the picture rules need.

Rechecked afterwards (`scripts/recheck-ks2-answers.ts --keys …`), **17 answers in 6 served lessons** are still turned down. None is a wrong answer:

- **Chart, table and grid questions** that use the picture shown with the lesson. The checker sees each question alone, so it says the chart is missing. These are false alarms.
- **Two wording points**: “identify the number of thousandths” (the answer shows 0.347 but doesn’t say “347 thousandths”), and “an isosceles triangle” (1 line of symmetry, or 3 if equilateral counts).

Not counted: 9 answers in rows for skills that were renamed or split (`y5m-mult-div`, the old “multiply and divide decimals by 10, 100 and 1,000”). No page serves these rows.

## `v19|11-data|eleven_plus|secure|lesson|tables, charts and graphs` (5)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| guided 1 | How many pupils chose bananas? | $8$ pupils | The question needs the chart but does not include it or refer to it. (checker: 8 pupils if using question 1's chart) |
| guided 2 | Which fruit was chosen by $6$ pupils? | Grapes | The question needs the chart but does not include it or refer to it. (checker: Grapes if using question 1's chart) |
| independent 1 | How many pupils chose grapes? | $6$ pupils | The question needs the chart but does not include it or refer to it. (checker: 6 pupils if using question 1's chart) |
| independent 2 | Which fruit was chosen by the most pupils? | Apples | The question needs the chart but does not include it or refer to it. (checker: Apples if using question 1's chart) |
| independent 3 | How many more pupils chose apples than bananas? | $4$ pupils | The question needs the chart but does not include it or refer to it. (checker: 4 pupils if using question 1's chart) |

## `v19|y5m-decimals-percentages|curriculum|secure|lesson|thousandths` (1)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| worked 1 | Write $\frac{347}{1000}$ as a decimal and identify the number of thousandths. | 347/1000 = 0.347 = 34.7% | The decimal is correct, but the answer does not explicitly identify 347 as the number of thousandths. The final step in the picture should display 34.7%, not 34.699999999999996%. (checker: 0.347, which is 347 thousandths) |

## `v19|y5m-position-direction|curriculum|secure|guided|read and plot coordinates (first quadrant)` (1)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| try 1 | Plot point $T$ at $\left(9, 7\right)$. What are its coordinates? | (9,7) | The coordinates are correct, but no grid is provided for the plotting instruction. (checker: (9, 7)) |

## `v19|y5m-shape|curriculum|secure|lesson|lines of symmetry` (1)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| independent 1 | How many lines of symmetry does an isosceles triangle have? | An isosceles triangle has $1$ line of symmetry. | If isosceles means at least two equal sides, it includes equilateral triangles. Say 'exactly two equal sides' to make 1 the only answer. (checker: 1 line for a triangle with exactly two equal sides; 3 if it is equilateral.) |

## `v19|y5m-statistics|curriculum|secure|lesson|read and interpret line graphs` (4)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| guided 1 | Using the line graph, how many books did the class read on Tuesday? | The class read $15$ books on Tuesday. | This question needs a line graph, but none is supplied with it. Include the graph or refer explicitly to question 1. (checker: 15 books using the graph in question 1) |
| guided 2 | Using the line graph, on which day did the class read $10$ books? | The class read $10$ books on Monday. | This question needs a line graph, but none is supplied with it. Include the graph or refer explicitly to question 1. (checker: Monday using the graph in question 1) |
| independent 1 | Using the line graph, how many books did the class read on Thursday? | The class read $15$ books on Thursday. | This question needs a line graph, but none is supplied with it. Include the graph or refer explicitly to question 1. (checker: 15 books using the graph in question 1) |
| independent 2 | Using the line graph, on which day did the class read $25$ books? | The class read $25$ books on Friday. | This question needs a line graph, but none is supplied with it. Include the graph or refer explicitly to question 1. (checker: Friday using the graph in question 1) |

## `v19|y5m-statistics|curriculum|secure|lesson|read and interpret tables` (5)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| guided 1 | How many books did Maple class borrow on Monday? | Maple class borrowed $14$ books on Monday. | The answer matches the table in question 1, but this question does not include or refer to that table. (checker: Cannot be determined from this question alone.) |
| guided 2 | Which class borrowed $13$ books on Thursday? | Willow class borrowed $13$ books on Thursday. | The answer matches the table in question 1, but this question does not include or refer to that table. (checker: Cannot be determined from this question alone.) |
| independent 1 | How many books did Oak class borrow on Tuesday? | Oak class borrowed $15$ books on Tuesday. | The answer matches the table in question 1, but this question does not include or refer to that table. (checker: Cannot be determined from this question alone.) |
| independent 2 | How many books did Maple class borrow on Friday? | Maple class borrowed $15$ books on Friday. | The answer matches the table in question 1, but this question does not include or refer to that table. (checker: Cannot be determined from this question alone.) |
| independent 3 | Which class borrowed $10$ books on Wednesday? | Oak class borrowed $10$ books on Wednesday. | The answer matches the table in question 1, but this question does not include or refer to that table. (checker: Cannot be determined from this question alone.) |
