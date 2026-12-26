import type { SectionNotes } from "../types";

export const SECTIONS: SectionNotes = {
  // ── Year 12 · Mechanics ───────────────────────────────────────────────────
  "modelling-units": {
    "Constructing a model": {
      points: [
        "A mathematical model is a simplified version of a real situation, written as equations, that lets you make predictions. You choose what to keep and what to ignore, then solve the equations.",
        "The modelling cycle: state the problem, make simplifying assumptions, set up and solve the equations, compare the predictions with what really happens, then refine the assumptions and repeat if they do not match.",
        "Example: a stone dropped from 20 m, modelled as a particle with no air resistance, lands after $t = \\sqrt{\\dfrac{2 \\times 20}{9.8}} = 2.02$ s. If it really takes 2.3 s, the model is too simple, and including air resistance would improve it.",
      ],
      watchOut:
        "A vague criticism such as 'the model is unrealistic' earns nothing. Name one assumption and say how changing it would change the answer, for example 'air resistance would slow the stone, so it would take longer to land'.",
    },
    "Modelling assumptions": {
      points: [
        "Each modelling word tells you something you can use: a particle has its mass at a point, so it does not rotate; light means the mass is ignored; inextensible means it does not stretch; smooth means no friction; rough means friction acts; uniform means the mass is spread evenly; rigid means it does not bend.",
        "Assumptions change the equations. A light inextensible string has the same tension all along it, and the particles at each end move with the same speed and the same size of acceleration.",
        "Ignoring air resistance usually makes a falling object faster in the model than in reality, so predicted times are a little too short and predicted speeds a little too large.",
      ],
      watchOut:
        "Do not just list an assumption: say what it means for the problem. 'The string is light' should become 'so the tension is the same at both ends of the string'.",
    },
    "Quantities and units": {
      points: [
        "The SI base units are the kilogram (kg), the metre (m) and the second (s). Velocity is in m s$^{-1}$, acceleration in m s$^{-2}$, and force in newtons, where $1$ N is the force that gives a 1 kg mass an acceleration of 1 m s$^{-2}$.",
        "Convert to SI before using any formula: $72$ km h$^{-1}$ $= \\dfrac{72 \\times 1000}{3600} = 20$ m s$^{-1}$, $250$ g $= 0.25$ kg, and 1 tonne $= 1000$ kg.",
        "Mass (in kg) is the amount of matter and does not change; weight is the force of gravity on it, $W = mg$. A 0.25 kg mass has weight $0.25 \\times 9.8 = 2.45$ N.",
        "$g$ is not the same everywhere: it changes slightly with where you are on Earth, and on the Moon it is only about $1.6$ m s$^{-2}$. Taking $g = 9.8$ m s$^{-2}$ is a modelling assumption, and some questions use $g = 10$ instead.",
      ],
      watchOut:
        "Mixing units in one calculation, such as a speed in km h$^{-1}$ with a time in seconds, gives nonsense. Change everything into kg, m and s first.",
    },
    "Working with vectors": {
      points: [
        "A scalar has size only (distance, speed, mass, time); a vector has size and direction (displacement, velocity, acceleration, force). Vectors are written as $a\\mathbf{i} + b\\mathbf{j}$, where $\\mathbf{i}$ and $\\mathbf{j}$ are unit vectors, often east and north.",
        "For $\\mathbf{v} = 3\\mathbf{i} - 4\\mathbf{j}$ m s$^{-1}$, the speed is $|\\mathbf{v}| = \\sqrt{3^2 + 4^2} = 5$ m s$^{-1}$, and $\\tan\\theta = \\dfrac{4}{3}$ gives $\\theta = 53.1^\\circ$ below the $\\mathbf{i}$ direction. With $\\mathbf{i}$ east and $\\mathbf{j}$ north it points south of east, so its bearing, measured clockwise from north, is $90^\\circ + 53.1^\\circ = 143.1^\\circ$.",
        "At constant velocity, position $=$ starting position $+$ velocity $\\times$ time. Starting at $(2\\mathbf{i} + \\mathbf{j})$ m with velocity $(3\\mathbf{i} - 4\\mathbf{j})$ m s$^{-1}$, after 2 s the particle is at $(2\\mathbf{i} + \\mathbf{j}) + 2(3\\mathbf{i} - 4\\mathbf{j}) = (8\\mathbf{i} - 7\\mathbf{j})$ m.",
        "For two moving objects, write each position vector in terms of $t$. The vector from $P$ to $Q$ is $\\mathbf{r}_Q - \\mathbf{r}_P$. They meet only if both components are zero at the same value of $t$. They are $d$ apart when the squares of the components add up to $d^2$.",
        "Example: if $\\mathbf{r}_Q - \\mathbf{r}_P = (8 - 4t)\\mathbf{i} + (5 - 2t)\\mathbf{j}$, the components are zero at $t = 2$ and $t = 2.5$, so they never meet. They are 5 m apart when $(8 - 4t)^2 + (5 - 2t)^2 = 25$, which gives $5t^2 - 21t + 16 = 0$, so $t = 1$ or $t = 3.2$.",
      ],
      watchOut:
        "Taking an inverse tan without a sketch often gives the angle from the wrong axis or in the wrong quadrant. Sketch the vector and say clearly which direction the angle is measured from.",
    },
  },

  "constant-acceleration": {
    "Displacement-time graphs": {
      points: [
        "A displacement-time graph shows the displacement $s$ from a fixed point against time $t$. Its gradient is the velocity: a straight line means constant velocity, a horizontal line means at rest, and a curve means the velocity is changing.",
        "Example: a cyclist goes from $s = 0$ to $s = 12$ m in 4 s, stops until $t = 6$ s, then rides back to $s = 0$ at $t = 9$ s. The velocities are $\\dfrac{12}{4} = 3$ m s$^{-1}$, then 0, then $\\dfrac{0 - 12}{3} = -4$ m s$^{-1}$.",
        "Average velocity is total displacement $\\div$ total time, but average speed is total distance $\\div$ total time. For the cyclist the average velocity is 0, while the average speed is $\\dfrac{24}{9} = 2.67$ m s$^{-1}$.",
      ],
      watchOut:
        "A negative gradient means moving back towards the start, not slowing down. The speed is the size of the gradient, so $-4$ m s$^{-1}$ is faster than 3 m s$^{-1}$.",
    },
    "Velocity-time graphs": {
      points: [
        "On a velocity-time graph the gradient is the acceleration and the area between the graph and the $t$-axis is the displacement. Area below the axis counts as negative displacement.",
        "Example: a train speeds up from rest to 20 m s$^{-1}$ in 10 s, keeps that speed for 30 s, then slows to rest in 15 s. Its acceleration is $\\dfrac{20}{10} = 2$ m s$^{-2}$ and its deceleration is $\\dfrac{20}{15} = 1.33$ m s$^{-2}$.",
        "The graph is a trapezium, so the distance is $\\dfrac{1}{2}(30 + 55) \\times 20 = 850$ m, the same as $100 + 600 + 150$ from the three parts. If a time is unknown, write the area in terms of it and set it equal to the distance given.",
      ],
      watchOut:
        "Do not read a velocity-time graph as if it showed displacement: a horizontal line means moving at constant velocity, not standing still.",
    },
    "The constant acceleration formulae": {
      points: [
        "For constant acceleration only: $v = u + at$, $s = ut + \\dfrac{1}{2}at^2$, $s = vt - \\dfrac{1}{2}at^2$, $v^2 = u^2 + 2as$ and $s = \\dfrac{(u + v)t}{2}$. Each leaves out one of $s$, $u$, $v$, $a$, $t$.",
        "Write down $s$, $u$, $v$, $a$, $t$, fill in the three you know, mark the one you want, and pick the formula without the fifth. Example: $u = 12$, $a = 1.5$, $s = 40$, find $v$: $v^2 = 12^2 + 2 \\times 1.5 \\times 40 = 264$, so $v = 16.2$ m s$^{-1}$.",
        "Be ready to derive them. The area under a velocity-time graph gives $s = \\dfrac{(u + v)t}{2}$. In this, put $v = u + at$ to get $s = ut + \\dfrac{1}{2}at^2$, or $u = v - at$ to get $s = vt - \\dfrac{1}{2}at^2$, or $t = \\dfrac{v - u}{a}$ to get $s = \\dfrac{v^2 - u^2}{2a}$, which is $v^2 = u^2 + 2as$.",
        "You can also use calculus. With $a$ constant, $\\dfrac{dv}{dt} = a$ integrates to $v = u + at$, as $v = u$ when $t = 0$. Then $\\dfrac{ds}{dt} = u + at$ integrates to $s = ut + \\dfrac{1}{2}at^2$, as $s = 0$ when $t = 0$.",
        "In a two-stage journey, the final velocity of the first stage is the initial velocity of the second. When one object catches another, write each displacement in terms of $t$ and set them equal.",
      ],
      watchOut:
        "A deceleration of 3 m s$^{-2}$ means $a = -3$ when the direction of motion is positive. Choose a positive direction at the start and give every vector quantity a sign.",
    },
    "Vertical motion under gravity": {
      points: [
        "An object moving freely up or down, with air resistance ignored, has acceleration $g = 9.8$ m s$^{-2}$ downwards. If up is positive, $a = -9.8$; at the highest point $v = 0$.",
        "Example: a ball thrown up from the ground at 14.7 m s$^{-1}$. At the top, $0 = 14.7^2 - 2 \\times 9.8 \\times s$, so $s = \\dfrac{216.09}{19.6} = 11.0$ m; it gets there after $\\dfrac{14.7}{9.8} = 1.5$ s and is back on the ground at $t = 3$ s.",
        "Thrown up at 7 m s$^{-1}$ from 21 m above the sea, with up positive the sea is at $s = -21$: $-21 = 7t - 4.9t^2$ gives $4.9t^2 - 7t - 21 = 0$, so $t = \\dfrac{7 + \\sqrt{460.6}}{9.8} = 2.90$ s, rejecting the negative root.",
        "Because $g = 9.8$ is given to 2 significant figures, give final answers to 2 or 3 significant figures.",
      ],
      watchOut:
        "A point below the starting point has a negative displacement when up is positive. Using $s = +21$ for the sea in the example above gives the wrong time.",
    },
  },

  "forces-motion": {
    "Force diagrams": {
      points: [
        "A force diagram shows every force acting on one body, each as a labelled arrow: weight $mg$ straight down, normal reaction $R$ at right angles to the surface, tension pulling away from the body along a string, thrust pushing along a rod, and resistance against the motion.",
        "Show the acceleration as a separate arrow beside the diagram, not as one of the forces. Then resolve: a 2 kg book at rest on a table has $R = 2g = 19.6$ N.",
        "Newton's third law pairs act on different bodies: the book pushes down on the table with 19.6 N and the table pushes up on the book with 19.6 N. Only the force on the book goes on the book's diagram.",
      ],
      watchOut:
        "Do not draw $ma$ as a force, and do not include forces the body exerts on other things. Only forces acting on the body belong on its diagram.",
    },
    "Forces as vectors": {
      points: [
        "Forces given as $p\\mathbf{i} + q\\mathbf{j}$ are added component by component. With $\\mathbf{F}_1 = (3\\mathbf{i} + 2\\mathbf{j})$ N and $\\mathbf{F}_2 = (-5\\mathbf{i} + 4\\mathbf{j})$ N, the resultant is $(-2\\mathbf{i} + 6\\mathbf{j})$ N.",
        "Its magnitude is $\\sqrt{(-2)^2 + 6^2} = \\sqrt{40} = 6.32$ N. It points up and to the left, at $\\tan^{-1} 3 = 71.6^\\circ$ to $-\\mathbf{i}$, which is $180^\\circ - 71.6^\\circ = 108.4^\\circ$ to $\\mathbf{i}$.",
        "A particle is in equilibrium when the forces add to zero. If a third force $\\mathbf{F}_3$ keeps the particle above in equilibrium, $\\mathbf{F}_3 = -(-2\\mathbf{i} + 6\\mathbf{j}) = (2\\mathbf{i} - 6\\mathbf{j})$ N.",
      ],
      watchOut:
        "Do not add the magnitudes of forces in different directions: 3 N and 4 N at right angles give a resultant of $\\sqrt{3^2 + 4^2} = 5$ N, not 7 N.",
    },
    "Forces and acceleration": {
      points: [
        "Newton's second law: resultant force $=$ mass $\\times$ acceleration, $F = ma$, with $F$ in N, $m$ in kg and $a$ in m s$^{-2}$. The acceleration is in the direction of the resultant force.",
        "Example: a 1200 kg car with driving force 3000 N and resistance 600 N has resultant $3000 - 600 = 2400$ N, so $a = \\dfrac{2400}{1200} = 2$ m s$^{-2}$.",
        "Vertically, include the weight. A 60 kg person in a lift accelerating upwards at 0.5 m s$^{-2}$: $R - 60g = 60 \\times 0.5$, so $R = 588 + 30 = 618$ N.",
        "Many questions join this to suvat: find $a$ from $F = ma$, then use a constant acceleration formula, or the other way round.",
      ],
      watchOut:
        "Use the resultant force in $F = ma$, not just the driving force, and in a vertical equation write the weight $mg$, never the mass $m$.",
    },
    "Motion in two dimensions": {
      points: [
        "With forces in $\\mathbf{i}$, $\\mathbf{j}$ form, $\\mathbf{F} = m\\mathbf{a}$ is a vector equation: the acceleration has the same direction as the resultant force.",
        "Example: forces $(6\\mathbf{i} - 2\\mathbf{j})$ N and $(-2\\mathbf{i} + 5\\mathbf{j})$ N act on a 0.5 kg particle. The resultant is $(4\\mathbf{i} + 3\\mathbf{j})$ N, so $\\mathbf{a} = (8\\mathbf{i} + 6\\mathbf{j})$ m s$^{-2}$, of magnitude 10 m s$^{-2}$, at $\\tan^{-1}\\dfrac{6}{8} = 36.9^\\circ$ to $\\mathbf{i}$.",
        "A vector is parallel to $\\mathbf{i} + 2\\mathbf{j}$ when its $\\mathbf{j}$-component is twice its $\\mathbf{i}$-component. If a resultant $(p + 1)\\mathbf{i} + 6\\mathbf{j}$ is parallel to $\\mathbf{i} + 2\\mathbf{j}$, then $6 = 2(p + 1)$ and $p = 2$.",
      ],
      watchOut:
        "Read what is asked: the acceleration as a vector, its magnitude, or its direction. Give the angle with the axis the question names, usually $\\mathbf{i}$.",
    },
    "Connected particles": {
      points: [
        "Bodies joined by a light inextensible string or a rigid tow bar move together with the same acceleration. The tension (or thrust) between them is an internal force.",
        "Treat the whole system as one body to find the acceleration, where the tension cancels, then one body on its own to find the tension.",
        "Example: a 1000 kg car tows a 400 kg trailer with driving force 2100 N, resistances 300 N on the car and 100 N on the trailer. Whole system: $2100 - 400 = 1400a$, so $a = 1.25$ m s$^{-2}$. Trailer: $T - 100 = 400 \\times 1.25$, so $T = 600$ N.",
        "Check with the other body: car, $2100 - 300 - 600 = 1200 = 1000 \\times 1.25$. When braking, a tow bar may push: if you assume a tension and get a negative answer, it is a thrust.",
      ],
      watchOut:
        "Do not put the tension in the whole-system equation, and when you use one body on its own, use only that body's mass and the forces on it.",
    },
    "Pulleys": {
      points: [
        "Over a smooth pulley, a light inextensible string has the same tension on both sides, and the two particles have the same size of acceleration. Write $F = ma$ for each particle in its own direction of motion.",
        "Example: 2 kg and 6 kg particles hang over a pulley. For the 6 kg (down): $6g - T = 6a$. For the 2 kg (up): $T - 2g = 2a$. Adding gives $4g = 8a$, so $a = 4.9$ m s$^{-2}$ and $T = 2(9.8 + 4.9) = 29.4$ N.",
        "On a table: a 2 kg block, with a constant resistance of 4 N, is joined over a pulley at the edge to a hanging 1 kg particle. Then $T - 4 = 2a$ and $g - T = a$, so $9.8 - 4 = 3a$, $a = 1.93$ m s$^{-2}$ and $T = 7.87$ N. On a smooth table, leave out the 4 N.",
        "When the falling particle hits the floor, the string goes slack. The other particle carries on with the speed it had, but with a new acceleration. A hanging particle now moves freely under gravity. The 2 kg block above is slowed by the 4 N resistance alone, so its deceleration is $\\dfrac{4}{2} = 2$ m s$^{-2}$.",
        "The string pulls on the pulley with the tension from each side. If both parts hang vertically, the force on the pulley is $2T$ downwards. If one part is horizontal and one vertical, the two tensions are at right angles, so its size is $\\sqrt{T^2 + T^2} = T\\sqrt{2}$.",
      ],
      watchOut:
        "The tension is not the weight of the hanging particle while it accelerates: in the table example $T = 7.87$ N, not $1 \\times 9.8 = 9.8$ N.",
    },
  },

  "variable-acceleration": {
    "Functions of time": {
      points: [
        "When displacement, velocity or acceleration is a function of $t$, such as $v = 8t - 2t^2$, the acceleration is not constant and the suvat formulae do not apply.",
        "Substitute to find values at a given time: at $t = 1$, $v = 8 - 2 = 6$ m s$^{-1}$. Solve equations for times: the particle is at rest when $v = 2t(4 - t) = 0$, at $t = 0$ and $t = 4$ s.",
        "A model often holds only for a range of times, such as $0 \\leq t \\leq 4$. Sketching the graph of $s$ or $v$ against $t$ helps you see when the particle changes direction.",
      ],
      watchOut:
        "At rest means $v = 0$; back at the starting point means $s = 0$. Mixing these up answers the wrong question.",
    },
    "Using differentiation": {
      points: [
        "Differentiate to go from displacement to velocity to acceleration: $v = \\dfrac{ds}{dt}$ and $a = \\dfrac{dv}{dt} = \\dfrac{d^2s}{dt^2}$.",
        "Example: $s = t^3 - 6t^2 + 9t$ gives $v = 3t^2 - 12t + 9 = 3(t - 1)(t - 3)$, so the particle is at rest at $t = 1$ and $t = 3$, when $s = 4$ m and $s = 0$.",
        "Differentiating again, $a = 6t - 12$: at $t = 1$, $a = -6$ m s$^{-2}$, and the acceleration is zero at $t = 2$.",
      ],
      watchOut:
        "Differentiate first and substitute the value of $t$ afterwards. Substituting first gives a number, and the derivative of a number is 0.",
    },
    "Maxima and minima problems": {
      points: [
        "Displacement has a maximum or minimum when $\\dfrac{ds}{dt} = v = 0$, and velocity has a maximum or minimum when $\\dfrac{dv}{dt} = a = 0$.",
        "Example: $v = 8t - 2t^2$ for $0 \\leq t \\leq 4$. Then $a = 8 - 4t = 0$ at $t = 2$, so the greatest velocity is $16 - 8 = 8$ m s$^{-1}$. Check that it is a maximum with $\\dfrac{d^2v}{dt^2} = -4 < 0$.",
        "Check the ends of the time interval too. For $v = 3t^2 - 12t + 9$ on $0 \\leq t \\leq 4$, $a = 0$ at $t = 2$ gives $v = -3$, the least velocity, but at $t = 4$, $v = 9$, so the greatest speed is 9 m s$^{-1}$.",
      ],
      watchOut:
        "Greatest velocity and greatest speed are different: a large negative velocity is a large speed. Compare the sizes of the stationary values and the end values.",
    },
    "Using integration": {
      points: [
        "Integrate to go from acceleration to velocity to displacement: $v = \\displaystyle\\int a\\,dt$ and $s = \\displaystyle\\int v\\,dt$. Each integration needs a constant, found from the starting conditions.",
        "Example: $a = 6 - 2t$, starting from rest at O. Then $v = 6t - t^2 + c$ with $c = 0$, and $s = 3t^2 - \\dfrac{t^3}{3}$. At $t = 3$: $v = 9$ m s$^{-1}$ and $s = 27 - 9 = 18$ m.",
        "For the distance travelled, find where $v = 0$ and integrate each part separately. With $v = (t - 1)(t - 3)$ from $t = 0$ to $3$: $\\displaystyle\\int_0^1 v\\,dt = \\dfrac{4}{3}$ and $\\displaystyle\\int_1^3 v\\,dt = -\\dfrac{4}{3}$, so the displacement is 0 but the distance is $\\dfrac{8}{3}$ m.",
      ],
      watchOut:
        "Always include the constant of integration and find it from the information given: if $v = 5$ when $t = 0$, the constant in $v$ is 5, not 0.",
    },
  },

  // ── Year 13 · Mechanics ───────────────────────────────────────────────────
  moments: {
    "Moments": {
      points: [
        "The moment of a force about a point P measures its turning effect: force $\\times$ perpendicular distance from P to the line of action of the force. It is measured in N m and is either clockwise or anticlockwise.",
        "Example: a 20 N force at right angles to a spanner, 0.3 m from the bolt, has moment $20 \\times 0.3 = 6$ N m about the bolt. A force whose line of action passes through P has zero moment about P.",
        "For a force at an angle $\\theta$ to a rod, a distance $d$ along it, use the perpendicular component: moment $= F\\sin\\theta \\times d$. With $20$ N at $30^\\circ$ and $d = 0.3$ m, the moment is $20 \\sin 30^\\circ \\times 0.3 = 3$ N m.",
      ],
      watchOut:
        "For a force at an angle, the distance along the rod is not the perpendicular distance. Multiply by $\\sin\\theta$, or resolve the force and use only the component at right angles to the rod.",
    },
    "Resultant moments": {
      points: [
        "The resultant moment about a point is the sum of the moments of all the forces about it. Choose one sense, say anticlockwise, as positive.",
        "Example: on a light horizontal rod AB of length 6 m, forces of 15 N down at 2 m from A, 8 N down at 4 m from A and 10 N up at B. About A: $10 \\times 6 - 15 \\times 2 - 8 \\times 4 = -2$, so the resultant moment is 2 N m clockwise.",
        "The resultant moment usually depends on the point you take moments about, so always say which point you used.",
      ],
      watchOut:
        "Do not leave a resultant moment as a bare negative number: state its size and its sense, such as 2 N m clockwise.",
    },
    "Equilibrium": {
      points: [
        "A rigid body is in equilibrium when the resultant force is zero and the resultant moment about every point is zero. Usually you resolve once and take moments once.",
        "Take moments about the point where an unknown force acts, so that force drops out. Example: a uniform 4 m rod AB of mass 10 kg rests on supports at A and at C, 3 m from A. About A: $3R_C = 10g \\times 2$, so $R_C = 65.3$ N.",
        "Then resolve vertically for the other unknown: $R_A + R_C = 10g$, so $R_A = 98 - 65.3 = 32.7$ N. Taking moments about C as well gives a check.",
        "If a string pulls at an angle, resolve horizontally as well. A uniform 2 m beam of mass 6 kg is hinged to a wall at A and held horizontal by a cable from B to the wall above A, at $30^\\circ$ to the beam. About A: $T\\sin 30^\\circ \\times 2 = 6g \\times 1$, so $T = 58.8$ N.",
        "The force at that hinge has a horizontal part $X = T\\cos 30^\\circ = 50.9$ N and a vertical part $Y = 6g - T\\sin 30^\\circ = 29.4$ N. Its size is $\\sqrt{50.9^2 + 29.4^2} = 58.8$ N, at $\\tan^{-1}\\dfrac{29.4}{50.9} = 30^\\circ$ above the horizontal.",
      ],
      watchOut:
        "Do not forget the weight of the rod itself: it acts at its centre of mass, which for a uniform rod is the midpoint.",
    },
    "Centres of mass": {
      points: [
        "The weight of a body acts at its centre of mass. For a uniform rod this is the midpoint; for a non-uniform rod it is somewhere else, and its distance from one end is often the unknown.",
        "Example: a non-uniform rod AB of length 5 m and mass 8 kg rests horizontally on supports at A and B, and the reaction at B is $3g$ N. Taking moments about A, $8g \\times x = 3g \\times 5$, so the centre of mass is $x = 1.875$ m from A.",
        "If answers are in terms of $g$, it often cancels, so keep $g$ as a letter until the end. Any particles on the rod add their own weights at their own positions.",
      ],
      watchOut:
        "Do not put the weight of a non-uniform rod at its midpoint. Mark its centre of mass at an unknown distance $x$ from one end and solve for $x$.",
    },
    "Tilting": {
      points: [
        "When a rod resting on two supports is on the point of tilting about one support, it is about to lose contact with the other, so the reaction there is zero. It is still in equilibrium, so take moments about the pivot.",
        "Example: a uniform 6 m plank AB of mass 20 kg rests on supports at C and D, where $AC = 1$ m and $AD = 4$ m. A 60 kg person walks towards B. When the plank is about to tilt about D, $R_C = 0$.",
        "Moments about D: $20g \\times 1 = 60g \\times (y - 4)$, so $y = 4.33$ m. The person can stand at most 4.33 m from A, which is 1.67 m from B.",
      ],
      watchOut:
        "Set the reaction to zero at the support the plank is moving away from, not at the pivot it tilts about: the pivot takes the whole load.",
    },
  },

  "forces-friction": {
    "Resolving forces": {
      points: [
        "A force $F$ at an angle $\\theta$ to the horizontal has horizontal component $F\\cos\\theta$ and vertical component $F\\sin\\theta$. The component next to the angle uses $\\cos$.",
        "Example: a 5 kg box on smooth horizontal ground is pulled by a 40 N force at $30^\\circ$ above the horizontal. Horizontally $40\\cos 30^\\circ = 34.6$ N, so $a = \\dfrac{34.6}{5} = 6.93$ m s$^{-2}$; vertically $R + 40\\sin 30^\\circ = 5g$, so $R = 49 - 20 = 29$ N.",
        "To find a resultant, add the components in each direction. A 10 N force along $\\mathbf{i}$ and a 6 N force at $60^\\circ$ to it give $X = 10 + 6\\cos 60^\\circ = 13$ and $Y = 6\\sin 60^\\circ = 5.20$, so the resultant is $\\sqrt{13^2 + 5.20^2} = 14.0$ N at $\\tan^{-1}\\dfrac{5.20}{13} = 21.8^\\circ$ to $\\mathbf{i}$.",
      ],
      watchOut:
        "Check which angle you are given before choosing $\\sin$ or $\\cos$: the component adjacent to the angle is $F\\cos\\theta$, the one opposite is $F\\sin\\theta$.",
    },
    "Inclined planes": {
      points: [
        "On a slope at angle $\\alpha$, resolve parallel and perpendicular to the slope. The weight has component $mg\\sin\\alpha$ down the slope and $mg\\cos\\alpha$ into the slope.",
        "Example: a 5 kg block on a smooth slope at $30^\\circ$. Perpendicular: $R = 5g\\cos 30^\\circ = 42.4$ N. Parallel: $5a = 5g\\sin 30^\\circ$, so $a = 4.9$ m s$^{-2}$ down the slope.",
        "If $\\tan\\alpha = \\dfrac{3}{4}$, a 3-4-5 triangle gives $\\sin\\alpha = \\dfrac{3}{5}$ and $\\cos\\alpha = \\dfrac{4}{5}$ exactly. A horizontal force $P$ on a slope has $P\\cos\\alpha$ along the slope and $P\\sin\\alpha$ perpendicular to it.",
      ],
      watchOut:
        "Swapping $\\sin$ and $\\cos$ for the weight is common. Check with a flat slope: as $\\alpha \\to 0$ the down-slope part must vanish, so it is $mg\\sin\\alpha$.",
    },
    "Friction": {
      points: [
        "Friction acts along the surface and opposes motion, or the motion that would happen without it. It can take any value up to a maximum: $F \\leq \\mu R$, where $\\mu$ is the coefficient of friction.",
        "$F = \\mu R$ when the body is sliding or in limiting equilibrium (about to slide). Example: a 4 kg box on a rough floor with $\\mu = 0.3$ has maximum friction $0.3 \\times 4g = 11.76$ N; pulled by 20 N it moves with $a = \\dfrac{20 - 11.76}{4} = 2.06$ m s$^{-2}$.",
        "Pulled by only 10 N, the same box stays still and the friction is just 10 N. A body on a rough slope that is about to slip down has $F = mg\\sin\\alpha$ and $R = mg\\cos\\alpha$, so $\\mu = \\tan\\alpha$.",
      ],
      watchOut:
        "Do not assume $F = \\mu R$ for a body at rest that is not on the point of moving. Friction is only as large as it needs to be, so find it by resolving.",
    },
  },

  projectiles: {
    "Horizontal projection": {
      points: [
        "A particle projected horizontally with speed $U$ keeps horizontal velocity $U$ throughout, because no horizontal force acts. Its vertical velocity starts at 0 and increases by $g = 9.8$ m s$^{-2}$ downwards.",
        "Example: a ball thrown horizontally at 12 m s$^{-1}$ from a cliff 19.6 m high. Vertically, down positive: $19.6 = \\dfrac{1}{2}(9.8)t^2$, so $t = 2$ s. Horizontally: distance $= 12 \\times 2 = 24$ m.",
        "On landing the vertical velocity is $9.8 \\times 2 = 19.6$ m s$^{-1}$, so the speed is $\\sqrt{12^2 + 19.6^2} = 23.0$ m s$^{-1}$, at $\\tan^{-1}\\dfrac{19.6}{12} = 58.5^\\circ$ below the horizontal.",
      ],
      watchOut:
        "The initial vertical velocity is 0 for horizontal projection: do not use $U$ in the vertical equation, and do not give the horizontal motion an acceleration.",
    },
    "Horizontal and vertical components": {
      points: [
        "Split the initial velocity: speed $u$ at angle $\\alpha$ above the horizontal gives $u\\cos\\alpha$ horizontally and $u\\sin\\alpha$ vertically. For 20 m s$^{-1}$ at $30^\\circ$ these are 17.3 m s$^{-1}$ and 10 m s$^{-1}$.",
        "With $\\tan\\alpha = \\dfrac{3}{4}$, $\\cos\\alpha = \\dfrac{4}{5}$ and $\\sin\\alpha = \\dfrac{3}{5}$, so 25 m s$^{-1}$ splits exactly into 20 m s$^{-1}$ across and 15 m s$^{-1}$ up.",
        "To find the velocity later, recombine. After 2 s: $v_x = 20$ and $v_y = 15 - 9.8 \\times 2 = -4.6$, so the speed is $\\sqrt{20^2 + 4.6^2} = 20.5$ m s$^{-1}$, at $\\tan^{-1}\\dfrac{4.6}{20} = 13.0^\\circ$ below the horizontal.",
      ],
      watchOut:
        "Say whether the direction is above or below the horizontal: the sign of $v_y$ tells you, and here the negative value means the particle is already coming down.",
    },
    "Projection at any angle": {
      points: [
        "Method: split the velocity into components, use suvat vertically with $a = -9.8$ (up positive), and use distance $=$ speed $\\times$ time horizontally. Time links the two.",
        "Example: a ball kicked from the ground at 25 m s$^{-1}$ with $\\tan\\alpha = \\dfrac{3}{4}$, so 20 across and 15 up. It lands when $0 = 15t - 4.9t^2$, at $t = \\dfrac{15}{4.9} = 3.06$ s, a distance $20 \\times 3.06 = 61.2$ m away; its greatest height is $\\dfrac{15^2}{2 \\times 9.8} = 11.5$ m.",
        "Finding when it is 10 m up gives a quadratic, $4.9t^2 - 15t + 10 = 0$, with two roots, $t = 0.981$ s on the way up and $t = 2.08$ s on the way down, so it is above 10 m for 1.10 s.",
        "If it lands below the point of projection, the final vertical displacement is negative, such as $s = -h$ for a ball kicked from a cliff of height $h$.",
        "The model ignores air resistance, wind, and the size and spin of the object, and takes $g$ as constant. To criticise or improve it, name one of these: 'include air resistance' earns the mark, but 'make it more accurate' does not.",
      ],
      watchOut:
        "Do not set the vertical displacement to 0 when the landing point is higher or lower than the launch point; use its actual signed height.",
    },
    "Projectile motion formulae": {
      points: [
        "For a projectile launched and landing on level ground with speed $u$ at angle $\\alpha$: setting $0 = (u\\sin\\alpha)t - \\dfrac{1}{2}gt^2$ gives the time of flight $T = \\dfrac{2u\\sin\\alpha}{g}$.",
        "The range is $u\\cos\\alpha \\times T = \\dfrac{2u^2\\sin\\alpha\\cos\\alpha}{g} = \\dfrac{u^2\\sin 2\\alpha}{g}$, greatest when $\\alpha = 45^\\circ$. At 20 m s$^{-1}$ the greatest range is $\\dfrac{400}{9.8} = 40.8$ m, and angles $\\alpha$ and $90^\\circ - \\alpha$ give the same range.",
        "Setting $v_y = 0$ in $v^2 = u^2 + 2as$ gives the greatest height $H = \\dfrac{u^2\\sin^2\\alpha}{2g}$. Eliminating $t$ gives the path $y = x\\tan\\alpha - \\dfrac{gx^2}{2u^2\\cos^2\\alpha}$.",
      ],
      watchOut:
        "The time of flight and range formulae hold only when the particle lands at the height it was launched from. $H$ is the height above the launch point, and the path equation holds at every point of the path. When a question says 'show that' you must derive them from the components and suvat, not quote them.",
    },
  },

  "applications-forces": {
    "Static particles": {
      points: [
        "A particle in equilibrium has zero resultant force, so resolve in two perpendicular directions and set each total to zero. That gives two equations for up to two unknowns.",
        "Example: a 4 kg particle hangs from two strings at $30^\\circ$ and $60^\\circ$ to the horizontal, tensions $T_1$ and $T_2$. Horizontally $T_1\\cos 30^\\circ = T_2\\cos 60^\\circ$, so $T_2 = \\sqrt{3}\\,T_1$.",
        "Vertically $T_1\\sin 30^\\circ + T_2\\sin 60^\\circ = 4g$, which becomes $\\dfrac{1}{2}T_1 + \\dfrac{3}{2}T_1 = 39.2$, so $T_1 = 19.6$ N and $T_2 = 33.9$ N.",
        "Choosing to resolve at right angles to an unknown force removes it from that equation, which can save solving simultaneous equations.",
      ],
      watchOut:
        "Check each angle before using $\\sin$ or $\\cos$: with angles measured from the horizontal, horizontal components use $\\cos$ and vertical components use $\\sin$.",
    },
    "Modelling with statics": {
      points: [
        "Real objects in equilibrium are modelled with particles, light strings, smooth or rough surfaces and so on. The unknown may be a force, an angle or a mass.",
        "Example: a 2 kg particle rests on a smooth slope at $30^\\circ$, held by a horizontal force $P$. Along the slope: $P\\cos 30^\\circ = 2g\\sin 30^\\circ$, so $P = 2g\\tan 30^\\circ = 11.3$ N.",
        "Perpendicular to the slope, $P$ also pushes into it: $R = 2g\\cos 30^\\circ + P\\sin 30^\\circ = 17.0 + 5.66 = 22.6$ N.",
      ],
      watchOut:
        "$R = mg\\cos\\alpha$ only when no other force has a component perpendicular to the surface. Include every force's perpendicular component when you find $R$.",
    },
    "Friction and static particles": {
      points: [
        "A particle at rest on a rough surface has $F \\leq \\mu R$; in limiting equilibrium $F = \\mu R$. Friction acts against the way the particle would move.",
        "Example: a 3 kg box on a slope at $20^\\circ$ with $\\mu = 0.5$. $R = 3g\\cos 20^\\circ = 27.6$ N, so friction can be up to 13.8 N, while the weight's component down the slope is $3g\\sin 20^\\circ = 10.1$ N. The box stays at rest, with friction 10.1 N up the slope.",
        "A force $P$ up a slope can hold a particle still over a range of values. For 5 kg on a $30^\\circ$ slope with $\\mu = 0.2$: $\\mu R = 0.2 \\times 5g\\cos 30^\\circ = 8.49$ N. About to slide down, $P = 24.5 - 8.49 = 16.0$ N; about to slide up, $P = 24.5 + 8.49 = 33.0$ N.",
      ],
      watchOut:
        "Friction reverses between the two limits: it acts up the slope when the particle is about to slide down, and down the slope when it is about to be pushed up. Draw a diagram for each case.",
    },
    "Static rigid bodies": {
      points: [
        "For a rigid body in equilibrium, such as a ladder, resolve horizontally, resolve vertically and take moments about one point. A smooth wall gives a reaction at right angles to the wall and no friction.",
        "Example: a uniform 4 m ladder of mass 20 kg rests on rough ground against a smooth wall at $60^\\circ$ to the ground, about to slip. Vertically $R = 20g = 196$ N; horizontally $F = S$, the wall's reaction.",
        "Moments about the foot, which removes both $R$ and $F$: $S \\times 4\\sin 60^\\circ = 20g \\times 2\\cos 60^\\circ$, so $S = 56.6$ N. Then $\\mu = \\dfrac{F}{R} = \\dfrac{56.6}{196} = 0.289$.",
        "If the wall is rough, friction also acts on the top of the ladder, up the wall because the top would slide down. Then the vertical equation is $R + F_{\\text{wall}} = W$, and $F_{\\text{wall}}$ has a moment about the foot: $F_{\\text{wall}} \\times L\\cos\\theta$, the same way round as the moment of $S$.",
        "Where a rod rests on a smooth peg, rail or edge, the reaction $N$ is perpendicular to the rod. Example: a uniform 4 m rod of mass 10 kg has its foot on rough ground and rests on a peg 3 m along it, at $30^\\circ$ to the ground. About the foot, $3N = 10g \\times 2\\cos 30^\\circ$, so $N = 56.6$ N. Its parts give $F = N\\sin 30^\\circ = 28.3$ N and $R = 10g - N\\cos 30^\\circ = 49$ N.",
      ],
      watchOut:
        "Use perpendicular distances: for a ladder of length $L$ at angle $\\theta$ to the ground, the wall's reaction has moment $S \\times L\\sin\\theta$ about the foot, not $S \\times L$.",
    },
    "Dynamics and inclined planes": {
      points: [
        "For a body moving on a rough slope, find $R$ by resolving perpendicular to the slope, use $F = \\mu R$ because it is moving, then apply $F = ma$ along the slope with friction against the motion.",
        "Example: a 2 kg block slides down a slope at $30^\\circ$ with $\\mu = 0.25$. $R = 2g\\cos 30^\\circ = 17.0$ N and $F = 4.24$ N, so $2a = 2g\\sin 30^\\circ - 4.24$ and $a = 2.78$ m s$^{-2}$.",
        "Projected up the same slope at 6 m s$^{-1}$, friction acts down the slope: the deceleration is $g(\\sin 30^\\circ + 0.25\\cos 30^\\circ) = 7.02$ m s$^{-2}$, so it travels $\\dfrac{36}{2 \\times 7.02} = 2.56$ m before stopping.",
        "It then slides back only if $mg\\sin\\alpha > \\mu R$, which is $\\tan\\alpha > \\mu$. Here $\\tan 30^\\circ = 0.577 > 0.25$, so it slides back down with acceleration 2.78 m s$^{-2}$.",
      ],
      watchOut:
        "When a body stops and turns round, friction changes direction. Write a new equation of motion for the way back.",
    },
    "Connected particles": {
      points: [
        "When a string passes over a pulley, the particles move in different directions, so write $F = ma$ for each particle separately, along its own direction of motion. The tension and the size of the acceleration are the same for both.",
        "Example: a 4 kg block on a rough table, $\\mu = 0.2$, joined over a smooth pulley at the edge to a hanging 3 kg particle. Block: $T - 0.2 \\times 4g = 4a$. Hanging particle: $3g - T = 3a$.",
        "Adding: $29.4 - 7.84 = 7a$, so $a = 3.08$ m s$^{-2}$ and $T = 29.4 - 3 \\times 3.08 = 20.2$ N.",
        "The string presses on the pulley with both tensions: here one is horizontal and one vertical, so the force on the pulley is $T\\sqrt{2} = 28.5$ N, at $45^\\circ$ below the horizontal.",
      ],
      watchOut:
        "Friction depends only on the reaction of the block that touches the rough surface: use $\\mu \\times 4g$ for the block, not $\\mu$ times the total weight of both particles.",
    },
  },

  "further-kinematics": {
    "Vectors in kinematics": {
      points: [
        "With constant acceleration, two suvat formulae work with vectors: $\\mathbf{v} = \\mathbf{u} + \\mathbf{a}t$ and $\\mathbf{r} = \\mathbf{r}_0 + \\mathbf{u}t + \\dfrac{1}{2}\\mathbf{a}t^2$, where $\\mathbf{r}_0$ is the starting position.",
        "Example: starting at $(2\\mathbf{i} - \\mathbf{j})$ m with $\\mathbf{u} = (3\\mathbf{i} + 4\\mathbf{j})$ m s$^{-1}$ and $\\mathbf{a} = (-\\mathbf{i} + 2\\mathbf{j})$ m s$^{-2}$. At $t = 2$: $\\mathbf{v} = \\mathbf{i} + 8\\mathbf{j}$, speed $\\sqrt{65} = 8.06$ m s$^{-1}$, and $\\mathbf{r} = (2\\mathbf{i} - \\mathbf{j}) + (6\\mathbf{i} + 8\\mathbf{j}) + (-2\\mathbf{i} + 4\\mathbf{j}) = (6\\mathbf{i} + 11\\mathbf{j})$ m.",
        "Here $\\mathbf{v} = (3 - t)\\mathbf{i} + (4 + 2t)\\mathbf{j}$, so the particle moves parallel to $\\mathbf{j}$ when $3 - t = 0$, at $t = 3$ s. Two particles meet if their position vectors are equal at the same time, so both components must match.",
      ],
      watchOut:
        "$v^2 = u^2 + 2as$ does not work with vectors. Find $\\mathbf{v}$ from $\\mathbf{v} = \\mathbf{u} + \\mathbf{a}t$ and then its magnitude for the speed.",
    },
    "Vector methods with projectiles": {
      points: [
        "Take $\\mathbf{i}$ horizontal and $\\mathbf{j}$ vertically up. A projectile then has $\\mathbf{a} = -9.8\\mathbf{j}$ and initial velocity $(u\\cos\\alpha)\\mathbf{i} + (u\\sin\\alpha)\\mathbf{j}$.",
        "Example: from O with $\\mathbf{u} = (10\\mathbf{i} + 19.6\\mathbf{j})$ m s$^{-1}$, $\\mathbf{r} = 10t\\,\\mathbf{i} + (19.6t - 4.9t^2)\\mathbf{j}$. The $\\mathbf{j}$-component is 0 again at $t = 4$, so it lands 40 m away; $\\mathbf{v} = 10\\mathbf{i} + (19.6 - 9.8t)\\mathbf{j}$ gives the top at $t = 2$, height $39.2 - 19.6 = 19.6$ m.",
        "At $t = 3$, $\\mathbf{v} = 10\\mathbf{i} - 9.8\\mathbf{j}$, so the speed is $\\sqrt{10^2 + 9.8^2} = 14.0$ m s$^{-1}$, moving at $\\tan^{-1}\\dfrac{9.8}{10} = 44.4^\\circ$ below the horizontal.",
      ],
      watchOut:
        "With $\\mathbf{j}$ pointing up, the acceleration is $-9.8\\mathbf{j}$, not $+9.8\\mathbf{j}$, and it has no $\\mathbf{i}$-component.",
    },
    "Variable acceleration in one dimension": {
      points: [
        "The same links hold as in Year 12, $v = \\dfrac{ds}{dt}$, $a = \\dfrac{dv}{dt}$, $v = \\displaystyle\\int a\\,dt$, $s = \\displaystyle\\int v\\,dt$, but now with any function you can differentiate or integrate: exponentials, trigonometric functions, and the chain and product rules.",
        "Example: $v = 6 - 6e^{-0.5t}$, starting at O. Then $a = 3e^{-0.5t}$, and $s = 6t + 12e^{-0.5t} + c$; $s = 0$ at $t = 0$ gives $c = -12$. As $t$ grows, $e^{-0.5t} \\to 0$, so $v$ approaches 6 m s$^{-1}$ but never reaches it.",
        "Example: $x = 2\\sin 3t$ gives $v = 6\\cos 3t$ and $a = -18\\sin 3t$, so the greatest speed is 6 m s$^{-1}$ and the particle moves back and forth between $x = -2$ and $x = 2$.",
        "Integrating $v$ gives the displacement. For the total distance, first solve $v = 0$, then integrate each part separately and add the sizes. For $v = 2\\cos t$ from $t = 0$ to $t = \\pi$, $v = 0$ at $t = \\dfrac{\\pi}{2}$. The two parts are $2$ and $-2$, so the displacement is 0 but the distance is 4 m.",
      ],
      watchOut:
        "Remember the chain rule factor: $\\dfrac{d}{dt}e^{-0.5t} = -0.5e^{-0.5t}$, and $\\displaystyle\\int e^{-0.5t}\\,dt = -2e^{-0.5t} + c$. Starting at O does not make the constant zero, as the first example shows.",
    },
    "Differentiating vectors": {
      points: [
        "Differentiate a vector by differentiating each component: if $\\mathbf{r} = f(t)\\mathbf{i} + g(t)\\mathbf{j}$, then $\\mathbf{v} = \\dot{\\mathbf{r}} = f'(t)\\mathbf{i} + g'(t)\\mathbf{j}$ and $\\mathbf{a} = \\dot{\\mathbf{v}} = \\ddot{\\mathbf{r}}$.",
        "Example: $\\mathbf{r} = (2t^3 - 6t)\\mathbf{i} + (t^2 + 4t)\\mathbf{j}$ m gives $\\mathbf{v} = (6t^2 - 6)\\mathbf{i} + (2t + 4)\\mathbf{j}$ and $\\mathbf{a} = 12t\\,\\mathbf{i} + 2\\mathbf{j}$. At $t = 1$, $\\mathbf{v} = 6\\mathbf{j}$, so it is moving parallel to $\\mathbf{j}$.",
        "Combine with $\\mathbf{F} = m\\mathbf{a}$: at $t = 2$, $\\mathbf{a} = 24\\mathbf{i} + 2\\mathbf{j}$, so on a 0.5 kg particle the resultant force is $(12\\mathbf{i} + \\mathbf{j})$ N, of magnitude $\\sqrt{145} = 12.0$ N.",
      ],
      watchOut:
        "A particle is at rest only when every component of $\\mathbf{v}$ is zero at the same time. In the example the $\\mathbf{i}$-component is zero at $t = 1$, but the $\\mathbf{j}$-component is not, so it is never at rest.",
    },
    "Integrating vectors": {
      points: [
        "Integrate a vector component by component and add a constant vector $\\mathbf{c} = c_1\\mathbf{i} + c_2\\mathbf{j}$, found from the starting conditions: $\\mathbf{v} = \\displaystyle\\int \\mathbf{a}\\,dt$ and $\\mathbf{r} = \\displaystyle\\int \\mathbf{v}\\,dt$.",
        "Example: $\\mathbf{a} = 6t\\,\\mathbf{i} - 4\\mathbf{j}$, with initial velocity $(2\\mathbf{i} + 3\\mathbf{j})$ m s$^{-1}$, starting at O. Then $\\mathbf{v} = 3t^2\\mathbf{i} - 4t\\,\\mathbf{j} + \\mathbf{c}$ with $\\mathbf{c} = 2\\mathbf{i} + 3\\mathbf{j}$, so $\\mathbf{v} = (3t^2 + 2)\\mathbf{i} + (3 - 4t)\\mathbf{j}$.",
        "Integrating again, $\\mathbf{r} = (t^3 + 2t)\\mathbf{i} + (3t - 2t^2)\\mathbf{j}$, with zero constant because it starts at O. At $t = 2$, $\\mathbf{r} = 12\\mathbf{i} - 2\\mathbf{j}$, a distance $\\sqrt{148} = 12.2$ m from O.",
      ],
      watchOut:
        "The constant of integration is a vector: forgetting it, or giving it only an $\\mathbf{i}$-component, puts the particle in the wrong place.",
    },
  },
};
