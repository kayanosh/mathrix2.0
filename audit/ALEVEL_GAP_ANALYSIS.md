# A-level Maths: curriculum gap analysis

Written 25 December 2026, before any changes, on branch `a-level-curriculum-audit` (from `main` at 8f33a84).

Checked against Pearson Edexcel **8MA0** (AS, Issue 3, October 2025) and **9MA0** (A level, Issue 4, February 2020), read from Pearson's own PDFs. Each point was matched to the actual lesson text and questions, not to topic titles.

Status: **1** fully implemented · **2** exists but needs content · **3** exists but not working correctly · **4** missing · **5** needs checking against the specification.

## What is already there

- 47 topics (26 Year 12, 21 Year 13) and 231 subtopics. Every subtopic has a written lesson, two worked examples and marked questions.
- 1,702 questions with answers and marks, in three sets (warm-up, practice, exam-style); 188 are kept for exams only.
- Topic exams and board mocks, online (timed, marked by Mr Mathrix) or printed.
- A grade estimate, "Study next", a course map, mistakes to redo, Year 12 and Year 13 check-ins, formulae and past papers.
- Lessons and questions live in code (`lib/alevel/`). Supabase holds the learning record (`learning_events`) and the worked solutions.

## Summary

| Curriculum area | Existing status | Missing or incomplete content | Recommended action |
| --- | --- | --- | --- |
| AS Pure | 2 | Sketching gradient functions; proportional relationships; limits of exponential models are never asked; set notation is taught but never asked | Add 2 subtopics; add questions |
| AS Statistics | 2 | The large data set; cleaning data has one line and no questions; frequency polygons; discrete uniform distribution and acceptance region never asked; p-values not taught with the binomial test | Add 2 subtopics; extend lessons; add questions |
| AS Mechanics | 2 | Deriving the suvat formulae is never asked; g depending on location is not taught | Extend lessons; add questions |
| A-level Pure | 2 | Proof of the addition formulae; families of solution curves; inverse-function derivatives, inflection, increasing/decreasing sequences and cobweb diagrams barely asked; 4 integration subtopics missing a question set | Extend lessons; add questions |
| A-level Statistics | 2 | Choosing binomial or normal; critiquing probability models; histogram and normal curve link | Add 2 subtopics; add questions |
| A-level Mechanics | 1 | Nothing missing from the specification | Challenge questions only |
| Exam preparation | 2 | No 8MA0 paper structure; mocks up to 3 marks off their stated total; no Pure, Statistics or Mechanics diagnostic; no exam technique | Add AS papers, exact totals, diagnostics and a technique page |
| A/A* practice | 4 | No challenge level and no multi-topic questions | Add a Challenge set |
| Student progression | 2 | No mastery level per question set, lesson status, objectives, prerequisites or knowledge check; no GCSE-to-A-level diagnostic | Add them, worked out from existing answers |
| AI tutor integration | 3 | "Teach me" gives A-level students a GCSE Higher lesson; the tutor isn't told year, board, prerequisites, results or the wrong answer given | Fix the level; pass the context |

## Each gap

| # | Section | Specification point | What exists | What is missing | Type | Class | Proposed change | Dependencies and risks |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | AS Pure | 8MA0 P1 7.1: sketch the gradient function | First principles and stationary points | No lesson, no questions | Content | 4 | New subtopic in Differentiation | None |
| 2 | AS Pure | P1 2.7: proportional relationships and graphs | One line under straight-line models | Lesson and questions | Content | 2 | New subtopic in Graphs | None |
| 3 | AS Pure | P1 6.7: limits and refinement of exponential models | One lesson line | Questions | Content | 2 | Questions | None |
| 4 | AS Pure | P1 2.5: answers in set notation | Taught | Questions | Content | 2 | Questions | None |
| 5 | AS Statistics | Large data set requirement | Nothing | Lesson and questions | Content | 4 | New subtopic in Sampling. Edexcel-specific, so labelled as such | Real data must not be quoted from memory: questions use made-up samples and say so |
| 6 | AS Statistics | P2 2.4: clean data, missing data, errors | One line | Lesson and questions | Content | 2 | New subtopic in Data presentation | None |
| 7 | AS Statistics | P2 2.1: frequency polygons | Nothing | Lesson line and questions | Content | 4 | Extend Histograms | None |
| 8 | AS Statistics | P2 4.1: discrete uniform distribution | Taught | Questions | Content | 2 | Questions | None |
| 9 | AS Statistics | P2 5.1: p-value, acceptance region | p-value questions with no lesson; region taught, not asked | The other half of each | Content | 2 | Extend lesson; questions | None |
| 10 | AS Mechanics | P2 7.3: derive the suvat formulae | Taught from graphs | Questions | Content | 2 | Questions | Every Mechanics question needs a drawing |
| 11 | AS Mechanics | P2 8.3: g depends on location | Nothing | Lesson line | Content | 2 | Extend lesson | None |
| 12 | A-level Pure | 9MA0 5.6: geometrical proof of the addition formulae | Formulae and uses | The proof | Content | 4 | Extend lesson; question | None |
| 13 | A-level Pure | 8.7: sketch members of a family of solutions | "General solution" named | Lesson line and question | Content | 2 | Extend lesson; question | None |
| 14 | A-level Pure | 7.1, 7.4, 4.2, 9.2: inflection, dx/dy, types of sequence, cobweb and staircase | Taught | One or two questions each | Content | 2 | Questions | None |
| 15 | A-level Pure | 8.5, 8.6, 8.8, 9.4 | Lessons and some questions | One set empty in each of 4 subtopics | Content | 2 | Questions | None |
| 16 | A-level Statistics | 4.3: choose a distribution | Conditions for each, separately | The choice, and when neither fits | Content | 2 | New subtopic in Normal distribution | None |
| 17 | A-level Statistics | 3.3: modelling with probability | One line | Lesson and questions | Content | 2 | New subtopic in Conditional probability | None |
| 18 | Exams | 8MA0 papers: 100 marks in 2 h; 60 marks in 1 h 15 | A general Year 12 mock: 80 marks, 1 h 30 | The real structure | Assessment | 4 | Add Edexcel AS Papers 1 and 2; keep the general mock | Existing paper addresses must keep working |
| 19 | Exams | Paper totals | 22 of 42 mocks fall 1 to 3 marks short, but the mocks page states the full total | Exact totals | Assessment | 3 | Choose questions to the exact total | Papers already exact must not change: a student may have printed one |
| 20 | Exams | Diagnostics by strand | Check-ins by year | Pure, Statistics, Mechanics | Assessment | 4 | Extend the check-in | None |
| 21 | Exams | Exam technique | Nothing | Timing, "show that", modelling comments | Content | 4 | One page | None |
| 22 | A/A* | Level 4 | "Exam-style" is the top set | Unfamiliar and multi-topic questions | Content | 4 | "Challenge" set | Must not lower a student's grade estimate |
| 23 | Progression | GCSE transition | Nothing for A-level starters | Diagnostic linked to GCSE topics | Assessment | 4 | GCSE-ready check-in | Results belong to GCSE topics |
| 24 | Progression | Lesson structure | Key points, watch-outs, examples | Objectives, prerequisites, knowledge check, status | Functionality | 2 | Add to the revision page | Worked out from existing answers: no new table |
| 25 | Progression | Mastery by level | Counts only | Levels at 70%, 75% and 70% | Functionality | 2 | Show on the topic page | No locking |
| 26 | Tutor | Level of a taught lesson | The saved GCSE tier replaces the A-level instructions | The right level | Functionality | 3 | Ignore the tier at A-level; stop using lessons saved with it | GCSE and KS2 lessons must not change |
| 27 | Tutor | Student context | Topic and subtopic only | Year, board, prerequisites, results, wrong answer | Functionality | 2 | Work it out on the server | Personal answers must not reach the shared answer cache |

## Where the brief and the specification differ

These are in the brief's lists but not where the brief puts them. Nothing should be added for the first group.

**Not in 8MA0 or 9MA0 (Further Maths, or excluded by name)**
- Vector equations of lines and intersections of lines. 9MA0 section 10 stops at position vectors, distance and geometric problems.
- Expectation and variance of a discrete random variable: section 4.1 excludes calculating them.
- Calculating a regression line: section 2.2 excludes it.

**A level only, so correctly in Year 13 here, not AS**
- Proof by contradiction; composite and inverse functions; arithmetic and geometric sequences and series; formal conditional probability; resolving forces at an angle.

**Named differently**
- The specification names the factor theorem, not the remainder theorem. Remainders are covered through division.

## Order of work

1. Specification content (1 to 17), then the empty question sets.
2. Tutor level fix (26), because it affects students today.
3. Challenge questions (22).
4. Papers, diagnostics and technique (18 to 21, 23).
5. Lesson structure and mastery (24, 25), then tutor context (27).
6. Full tests, type check, lint and production build.

No database change is needed, and nothing touches payments.

## Found while implementing

- **28 (class 3, tutor).** "Teach me" matched A-level topics to GCSE lesson plans and pictures by name. "Graphs and transformations" got GCSE shape transformations, "Equations and inequalities" got linear equations and "Constant acceleration" got rates of change. A-level lessons now have their own plan and their own saved copies.

## After implementation

| # | Result |
| --- | --- |
| 1, 2, 5, 6, 16, 17 | Done: six new lessons with worked examples and questions |
| 3, 4, 7 to 15 | Done: lessons extended where needed, questions added. All 237 subtopics have warm-up, practice and exam-style questions |
| 18, 19 | Done: Edexcel AS Papers 1 and 2, three versions each. All 48 mocks match their stated marks and are frozen, so new questions can't change a printed paper |
| 20, 23 | Done: Pure, Statistics and Mechanics diagnostics for each year, and a GCSE-readiness check |
| 21 | Done: `/a-level/exam-technique` |
| 22 | Done: 94 Challenge questions, two a topic, at `/a-level/challenge`. They never count against a grade |
| 24, 25 | Done: objectives, prerequisites, quick check, lesson status and levels, all worked out from existing answers |
| 26, 27, 28 | Done: the level, the plan and the student context; also hints, and help with the student's own wrong answer |

156 questions were added (62 for the gaps, 94 Challenge), 1,858 in all. Each was solved again without sight of the answer, and all 156 agreed.

**Still open**
- A maths teacher has not reviewed the lessons, questions or grade placements.
- `scripts/sql/alevel-exams.sql` has not been run, so exam attempts stay in the browser.
- 73 OCR past papers have no worked answers yet.
- The large data set lesson covers Edexcel's in detail; for other boards it only says that theirs differ.
