# Flagged KS2 lesson answers

The first recheck turned down 330 of 2,338 answers in 110 of the 285 KS2 maths lessons pupils are served. Those 110 lessons were rewritten through the lesson pipeline (`scripts/write-ks2-lessons.ts --force`), which runs the same answer check before saving and keeps the saved lesson when a new one fails. Fixing what the rewrite turned up (built-in answers that wrote over the right one: “Draw an angle of 60°” as 120°, “Is 29 prime?” as 29, the angle opposite 68° as 112°, angles around point O as −100°, “0.64 × 1{,}000” as 0.64, and “difference …; greater …” on any question with a negative number) let most of them pass.

Rechecked afterwards (`scripts/recheck-ks2-answers.ts --keys …`), **68 answers in 14 served lessons** are still turned down:

- **The 8 lessons that would not rewrite** (most of these answers). Each new draft was refused, usually because it had no picture of the kind the skill needs, once the built-in angle picture stopped answering questions it cannot. These need their own picture builders (vertically opposite angles, drawing an angle with a protractor, angles in a polygon, comparing two cuboids, ordering on a number line).
- **Chart and table questions** that use the chart shown with the lesson. The checker sees each question alone, so it says no chart is given. These are false alarms.
- **A few wording points**, such as “an isosceles triangle” (1 line of symmetry, or 3 if equilateral counts).

Not counted: 9 answers in rows for skills that were renamed or split (`y5m-mult-div`, the old “multiply and divide decimals by 10, 100 and 1,000”). No page serves these rows.

## `v19|11-data|eleven_plus|secure|lesson|tables, charts and graphs` (5)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| guided 1 | How many pupils chose bananas? | $8$ pupils | No chart or table is supplied with this question. (checker: Cannot tell without the chart or table.) |
| guided 2 | Which fruit was chosen by $6$ pupils? | Grapes | No chart or table is supplied with this question. (checker: Cannot tell without the chart or table.) |
| independent 1 | How many pupils chose grapes? | $6$ pupils | No chart or table is supplied with this question. (checker: Cannot tell without the chart or table.) |
| independent 2 | Which fruit was chosen by the most pupils? | Apples | No chart or table is supplied with this question. (checker: Cannot tell without the chart or table.) |
| independent 3 | How many more pupils chose apples than bananas? | $4$ pupils | No chart or table is supplied with this question. (checker: Cannot tell without the chart or table.) |

## `v19|y5m-decimals-percentages|curriculum|secure|lesson|thousandths` (1)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| worked 1 | Write $\frac{347}{1000}$ as a decimal and identify the number of thousandths. | 347/1000 = 0.347 = 34.7% | The decimal is correct, but the answer does not state that there are 347 thousandths. The picture should also show 34.7% in the final equation step. (checker: 0.347; 347 thousandths) |

## `v19|y5m-mult-div-a|curriculum|secure|lesson|cube numbers` (1)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| quick 1 | Which calculation shows $7^3$ correctly? | $7 \times 7 \times 7$ | The given calculation is correct, but 'Which calculation' asks pupils to choose and no options are provided. To make the intended answer clear, ask pupils to write 7³ as a multiplication of three factors. (checker: 7 × 7 × 7) |

## `v19|y5m-negative-numbers|curriculum|secure|lesson|count through zero` (7)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| worked 1 | Count backwards from $3$ to $-3$. | difference 6; greater 3 | The given answer states the difference and the greater number instead of listing the counting sequence. (checker: 3, 2, 1, 0, −1, −2, −3) |
| guided 1 | Count backwards from $4$ to $-2$. | difference 6; greater 4 | The given answer states the difference and the greater number instead of listing the counting sequence. (checker: 4, 3, 2, 1, 0, −1, −2) |
| guided 2 | Count forwards from $-3$ to $2$. | difference 5; greater 2 | The given answer states the difference and the greater number instead of listing the counting sequence. (checker: −3, −2, −1, 0, 1, 2) |
| independent 1 | Count backwards from $5$ to $-1$. | difference 6; greater 5 | The given answer states the difference and the greater number instead of listing the counting sequence. (checker: 5, 4, 3, 2, 1, 0, −1) |
| independent 2 | Count forwards from $-4$ to $1$. | difference 5; greater 1 | The given answer states the difference and the greater number instead of listing the counting sequence. (checker: −4, −3, −2, −1, 0, 1) |
| independent 3 | Write the next three numbers: $2$, $1$, $0$, ... | 2 | The sequence counts backwards in ones, and the question asks for the next three numbers, not just one. (checker: −1, −2, −3) |
| try 1 | Count backwards from $2$ to $-2$. | difference 4; greater 2 | The given answer states the difference and the greater number instead of listing the counting sequence. (checker: 2, 1, 0, −1, −2) |

## `v19|y5m-shape|curriculum|secure|guided|draw angles` (7)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| worked 1 | Draw an angle of $65°$. | 115° | 115° is the adjacent angle on the straight line, not the angle the question asks pupils to draw. (checker: Draw two rays from the same point with a 65° opening between them.) |
| guided 1 | Draw an angle of $30°$. What degree mark will you place your dot on? | 150° | Use the scale that starts at 0° on the starting arm. The same tick may read 150° on the other scale. (checker: 30°) |
| guided 2 | Draw an angle of $75°$. What degree mark will you place your dot on? | 105° | Use the scale that starts at 0° on the starting arm. The same tick may read 105° on the other scale. (checker: 75°) |
| guided 3 | Draw an angle of $100°$. What degree mark will you place your dot on? | 80° | Use the scale that starts at 0° on the starting arm. The same tick may read 80° on the other scale. (checker: 100°) |
| guided 4 | Draw an angle of $155°$. What degree mark will you place your dot on? | 25° | Use the scale that starts at 0° on the starting arm. The same tick may read 25° on the other scale. (checker: 155°) |
| independent 1 | Draw an angle of $45°$. What degree mark will you use? | 135° | Use the scale that starts at 0° on the starting arm. The same tick may read 135° on the other scale. (checker: 45°) |
| independent 2 | Draw an angle of $135°$. What degree mark will you use? | 45° | Use the scale that starts at 0° on the starting arm. The same tick may read 45° on the other scale. (checker: 135°) |

## `v19|y5m-shape|curriculum|secure|lesson|draw angles` (6)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| worked 1 | Draw an angle of $60°$ with vertex $B$. | 120° | 120° is supplementary to 60°. The picture shows angles at O, but the question asks for an angle at B. (checker: Draw two rays from B with a 60° angle between them.) |
| guided 1 | Draw an angle of $45°$ with vertex $D$. | 135° | 135° is supplementary to the requested 45° angle. (checker: Draw two rays from D with a 45° angle between them.) |
| independent 1 | Draw an angle of $70°$ with vertex $F$. | 110° | 110° is supplementary to the requested 70° angle. (checker: Draw two rays from F with a 70° angle between them.) |
| independent 2 | Draw an angle of $135°$ with vertex $G$. | 45° | 45° is supplementary to the requested 135° angle. (checker: Draw two rays from G with a 135° angle between them.) |
| independent 3 | Draw an angle of $150°$ with vertex $H$. | 30° | 30° is supplementary to the requested 150° angle. (checker: Draw two rays from H with a 150° angle between them.) |
| try 1 | Draw an angle of $120°$ with vertex $P$. | 60° | 60° is supplementary to the requested 120° angle. (checker: Draw two rays from P with a 120° angle between them.) |

## `v19|y5m-shape|curriculum|secure|lesson|lines of symmetry` (1)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| independent 1 | How many lines of symmetry does an isosceles triangle have? | An isosceles triangle has $1$ line of symmetry. | Under the definition that an isosceles triangle has at least two equal sides, an equilateral triangle also counts. Specify that exactly two sides are equal to make 1 the only answer. (checker: 1 if exactly two sides are equal; 3 if all three sides are equal.) |

## `v19|y5m-statistics|curriculum|secure|lesson|read and interpret line graphs` (4)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| guided 1 | Using the line graph, how many books did the class read on Tuesday? | The class read $15$ books on Tuesday. | No line graph is provided with this question. (checker: 15 books if the graph from question 1 is intended.) |
| guided 2 | Using the line graph, on which day did the class read $10$ books? | The class read $10$ books on Monday. | No line graph is provided with this question. (checker: Monday if the graph from question 1 is intended.) |
| independent 1 | Using the line graph, how many books did the class read on Thursday? | The class read $15$ books on Thursday. | No line graph is provided with this question. (checker: 15 books if the graph from question 1 is intended.) |
| independent 2 | Using the line graph, on which day did the class read $25$ books? | The class read $25$ books on Friday. | No line graph is provided with this question. (checker: Friday if the graph from question 1 is intended.) |

## `v19|y5m-statistics|curriculum|secure|lesson|read and interpret tables` (5)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| guided 1 | How many books did Maple class borrow on Monday? | Maple class borrowed $14$ books on Monday. | The question needs the table from question 1, but it does not include it or refer to it. (checker: Cannot be determined from this question alone.) |
| guided 2 | Which class borrowed $13$ books on Thursday? | Willow class borrowed $13$ books on Thursday. | The question needs the table from question 1, but it does not include it or refer to it. (checker: Cannot be determined from this question alone.) |
| independent 1 | How many books did Oak class borrow on Tuesday? | Oak class borrowed $15$ books on Tuesday. | The question needs the table from question 1, but it does not include it or refer to it. (checker: Cannot be determined from this question alone.) |
| independent 2 | How many books did Maple class borrow on Friday? | Maple class borrowed $15$ books on Friday. | The question needs the table from question 1, but it does not include it or refer to it. (checker: Cannot be determined from this question alone.) |
| independent 3 | Which class borrowed $10$ books on Wednesday? | Oak class borrowed $10$ books on Wednesday. | The question needs the table from question 1, but it does not include it or refer to it. (checker: Cannot be determined from this question alone.) |

## `v19|y5m-volume|curriculum|secure|guided|compare volume` (6)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| worked 1 | Cuboid A is $3$ cubes long, $2$ cubes wide and $2$ cubes high. Cuboid B is $2$ cubes long, $2$ cubes wide and $2$ cubes high. Compare their volumes. | 12 | 12 is A’s volume, but it does not compare the two volumes. (checker: A: 3 × 2 × 2 = 12 cubic units. B: 2 × 2 × 2 = 8 cubic units. A has the greater volume by 4 cubic units.) |
| guided 1 | Cuboid E is $3$ cubes long, $2$ cubes wide and $3$ cubes high. Cuboid F is $4$ cubes long, $2$ cubes wide and $2$ cubes high. Compare their volumes. | 18 | 18 is E’s volume, but it does not compare the two volumes. (checker: E: 3 × 2 × 3 = 18 cubic units. F: 4 × 2 × 2 = 16 cubic units. E has the greater volume by 2 cubic units.) |
| guided 2 | Cuboid G is $2$ cubes long, $3$ cubes wide and $2$ cubes high. Cuboid H is $3$ cubes long, $2$ cubes wide and $2$ cubes high. Compare their volumes. | 12 | 12 is the volume of each cuboid, but the answer does not say that both have this volume. (checker: G: 2 × 3 × 2 = 12 cubic units. H: 3 × 2 × 2 = 12 cubic units. Their volumes are equal.) |
| independent 1 | Cuboid J is $5$ cubes long, $2$ cubes wide and $2$ cubes high. Cuboid K is $4$ cubes long, $3$ cubes wide and $1$ cube high. Compare their volumes. | 20 | 20 is J’s volume, but it does not compare the two volumes. (checker: J: 5 × 2 × 2 = 20 cubic units. K: 4 × 3 × 1 = 12 cubic units. J has the greater volume by 8 cubic units.) |
| independent 2 | Cuboid L is $3$ cubes long, $3$ cubes wide and $2$ cubes high. Cuboid M is $6$ cubes long, $3$ cubes wide and $1$ cube high. Compare their volumes. | 18 | 18 is the volume of each cuboid, but the answer does not say that both have this volume. (checker: L: 3 × 3 × 2 = 18 cubic units. M: 6 × 3 × 1 = 18 cubic units. Their volumes are equal.) |
| try 1 | Cuboid C is $4$ cubes long, $2$ cubes wide and $2$ cubes high. Cuboid D is $3$ cubes long, $3$ cubes wide and $1$ cube high. Which cuboid has the greater volume? | 16 | 16 is C’s volume, but the question asks which cuboid has the greater volume. (checker: Cuboid C has the greater volume: 4 × 2 × 2 = 16 cubic units, compared with 3 × 3 × 1 = 9 cubic units for D.) |

## `v19|y5m-volume|curriculum|secure|lesson|compare volume` (8)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| worked 1 | Cuboid A is $3$ cubes long, $2$ cubes wide and $2$ cubes high. Cuboid B is $4$ cubes long, $2$ cubes wide and $1$ cube high. Which cuboid has the greater volume? | 12 | 12 is A's volume, but the question asks which cuboid has the greater volume. (checker: Cuboid A: 3 × 2 × 2 = 12 cubic units, compared with 4 × 2 × 1 = 8 cubic units for B.) |
| guided 1 | Cuboid E is $2$ cubes long, $2$ cubes wide and $3$ cubes high. Cuboid F is $3$ cubes long, $2$ cubes wide and $2$ cubes high. Which cuboid has the greater volume? | 12 | The question assumes one cuboid has a greater volume, but their volumes are equal. The answer gives the shared volume without stating that neither is greater. (checker: Neither. E has a volume of 2 × 2 × 3 = 12 cubic units, and F has a volume of 3 × 2 × 2 = 12 cubic units.) |
| guided 2 | Cuboid G has $5$ cubes in one row, $2$ rows in each layer and $2$ layers. Cuboid H has $4$ cubes in one row, $2$ rows in each layer and $2$ layers. Which has the greater volume? | 5 | 5 is the number of cubes in one row of G, not the choice of cuboid. (checker: Cuboid G: 5 × 2 × 2 = 20 cubic units, compared with 4 × 2 × 2 = 16 cubic units for H.) |
| independent 1 | Cuboid J is $3$ cubes long, $3$ cubes wide and $2$ cubes high. Cuboid K is $4$ cubes long, $3$ cubes wide and $1$ cube high. Which cuboid has the greater volume? | 18 | 18 is J's volume, but the question asks which cuboid has the greater volume. (checker: Cuboid J: 3 × 3 × 2 = 18 cubic units, compared with 4 × 3 × 1 = 12 cubic units for K.) |
| independent 2 | Cuboid L is $4$ cubes long, $2$ cubes wide and $3$ cubes high. Cuboid M is $3$ cubes long, $4$ cubes wide and $2$ cubes high. Compare their volumes. | 24 | 24 is the shared volume, but the answer does not say that the volumes are equal. (checker: Their volumes are equal: L is 4 × 2 × 3 = 24 cubic units and M is 3 × 4 × 2 = 24 cubic units.) |
| independent 3 | Cuboid N has $2$ cubes in each row, $5$ rows in each layer and $2$ layers. Cuboid P has $3$ cubes in each row, $3$ rows in each layer and $2$ layers. Which has the smaller volume? | 2 | The answer does not identify P as the cuboid with the smaller volume. (checker: Cuboid P: 3 × 3 × 2 = 18 cubic units, compared with 2 × 5 × 2 = 20 cubic units for N.) |
| quick 1 | A cuboid has $3$ cubes in each row, $2$ rows in each layer and $2$ layers. Another cuboid has $2$ cubes in each row, $3$ rows in each layer and $2$ layers. Compare their volumes. | 3 | 3 is not the volume of either cuboid and does not compare their volumes. (checker: Their volumes are equal: 3 × 2 × 2 = 12 cubic units and 2 × 3 × 2 = 12 cubic units.) |
| try 1 | Cuboid C has $2$ cubes in each row, $3$ rows in each layer and $2$ layers. Cuboid D has $3$ cubes in each row, $3$ rows in one layer and $1$ layer. Which cuboid has the greater volume? | 2 | The answer does not identify C as the cuboid with the greater volume. (checker: Cuboid C: 2 × 3 × 2 = 12 cubic units, compared with 3 × 3 × 1 = 9 cubic units for D.) |

## `v19|y6m-fdp|curriculum|secure|lesson|order fractions, decimals and percentages` (7)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| worked 1 | Order $\frac{3}{5}$, $0.65$ and $70\%$ from smallest to largest. | 3/5, 0.65 | The given answer leaves out 70%, which is the largest. (checker: 3/5, 0.65, 70%) |
| guided 1 | Order $\frac{1}{2}$, $0.55$ and $48\%$ from smallest to largest. | 1/2, 0.55 | The given answer leaves out 48%, which is the smallest. (checker: 48%, 1/2, 0.55) |
| guided 2 | Order $75\%$, $\frac{4}{5}$ and $0.78$ from smallest to largest. | 0.78, 4/5 | The given answer leaves out 75%, which is the smallest. (checker: 75%, 0.78, 4/5) |
| independent 1 | Order $\frac{2}{5}$, $35\%$ and $0.42$ from smallest to largest. | 2/5, 0.42 | The given answer leaves out 35%, which is the smallest. (checker: 35%, 2/5, 0.42) |
| independent 2 | Order $0.85$, $\frac{9}{10}$ and $88\%$ from smallest to largest. | 0.9 | The given answer gives only the largest value, 0.9, and leaves out 0.85 and 88%. (checker: 0.85, 88%, 9/10) |
| independent 3 | Order $\frac{3}{4}$, $0.68$ and $72\%$ from smallest to largest. | 0.68, 3/4 | The given answer leaves out 72%, which goes between 0.68 and 3/4. (checker: 0.68, 72%, 3/4) |
| try 1 | Order $\frac{7}{10}$, $68\%$ and $0.72$ from smallest to largest. | 0.7 | The given answer gives only the middle value, 0.7, and leaves out 68% and 0.72. (checker: 68%, 7/10, 0.72) |

## `v19|y6m-shape|curriculum|secure|lesson|angles in quadrilaterals and polygons` (2)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| worked 1 | Find the missing interior angle $x$ in this quadrilateral: $95°$, $110°$, $80°$, and $x$. | -105° | The picture shows a triangle and uses 180°, but the question asks about a quadrilateral. Its interior angles add to 360°, so x = 360° − 285° = 75°. (checker: 75°) |
| quick 1 | The known angles in a quadrilateral total $245°$. What is the missing angle? | -65° | A quadrilateral's interior angles add to 360°, so the missing angle is 360° − 245° = 115°. (checker: 115°) |

## `v19|y6m-shape|curriculum|secure|lesson|vertically opposite angles` (8)

| Where | Question | Saved answer | Why it was turned down |
|---|---|---|---|
| worked 1 | Two straight lines cross at point $O$. Angle $AOB$ is $68°$. Find angle $COD$. | 112° | The diagram does not label D or show which angle is COD. The calculation 180° − 68° gives an adjacent angle, not a vertically opposite angle. (checker: Cannot be determined as written. If COD is vertically opposite AOB, it is 68°.) |
| guided 1 | Two straight lines cross at $M$. Angle $LMN$ is $45°$. Angle $PMQ$ is directly opposite. Find angle $PMQ$. | 135° | Vertically opposite angles are equal. 135° is an adjacent angle. (checker: 45°) |
| guided 2 | Two straight lines cross at $X$. One angle is $137°$. Find the angle directly opposite it. | 43° | Vertically opposite angles are equal. 43° is an adjacent angle. (checker: 137°) |
| independent 1 | Two straight lines cross at $R$. Angle $SRT$ is $76°$. Find the angle directly opposite angle $SRT$. | 104° | Vertically opposite angles are equal. 104° is an adjacent angle. (checker: 76°) |
| independent 2 | Two straight lines cross at $K$. An angle is $104°$. Find its vertically opposite angle. | 76° | Vertically opposite angles are equal. 76° is an adjacent angle. (checker: 104°) |
| independent 3 | Two straight lines cross at $H$. Angle $JHL$ is $89°$. Angle $MHN$ is directly opposite. Find angle $MHN$. | 91° | Vertically opposite angles are equal. 91° is an adjacent angle. (checker: 89°) |
| quick 1 | An angle is $63°$. What is the size of its vertically opposite angle? | 117° | Vertically opposite angles are equal. 117° is an adjacent angle. (checker: 63°) |
| try 1 | Two straight lines cross at $P$. Angle $QPR$ is $112°$. The angle directly opposite is angle $SPT$. Find angle $SPT$. | 68° | Vertically opposite angles are equal. 68° is an adjacent angle. (checker: 112°) |
