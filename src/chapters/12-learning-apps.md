---
title: Games, exams and children's data
part: abu
when: Tuesday, 16:40
moment: Rina gives Dimas ten practice questions on the app. He answers on his phone, and the app keeps the time.
can:
  - say why a quiz teaches, and how strong the evidence for learning games is
  - explain why a game that is only data is safer than a game that carries code
  - say why the server, not the phone, holds the clock of a timed exam
  - read an item response curve and say which question tells more about a student
  - list what Indonesian law asks before an app keeps the data of a child
---
At 16:40, Rina stops explaining. She opens the app and gives Dimas ten questions on linear equations. He has eight minutes. He answers on his own phone, and the app shows a small countdown. At the end, Rina sees which questions he missed. Next week, the app will give him a timed practice exam with three sections.

Behind these ten minutes are five design questions. Why should a quiz teach at all? How can a team add a new game without a new app release? Whose clock counts when time runs out? What does one right answer say about Dimas? And what may a company keep about a boy of 15?

The questions, prices and numbers in this chapter are invented examples, unless a source is named.

## Why a quiz teaches

A test does not only measure. It also changes memory. To pull an answer out of memory makes the memory stronger. This is {{retrieval practice}}.

Roediger and Karpicke gave students short texts to learn. Some students read a text again. Others wrote down all they could remember, with no corrections [@learning-roediger-karpicke-2006]. After 5 minutes, reading again was better: 81 against 75 percent. After one week, the test group remembered 56 percent and the reading group 42 percent [@learning-roediger-karpicke-2006]. In a second experiment, students who read once and recalled three times remembered 61 percent after a week. Students who read four times remembered 40 percent [@learning-roediger-karpicke-2006].

That was a laboratory with university students. Does it hold in schools? A review of 50 classroom experiments with 5,374 learners found that 57 percent of the effects were medium or large [@learnhow-agarwal-2021-classrooms]. Experiments without feedback gave mostly small effects [@learnhow-agarwal-2021-classrooms]. So the app should show the right answer after each question.

### Games and points

To compare studies, researchers use an {{effect size}}: the gain in units of the spread of results. An effect of 0.3 is a moderate gain in education.

A review of digital learning games found that games beat teaching without games by g = 0.33 [@learning-clark-2016]. Better designs of the same game added g = 0.34. A single session of play showed almost no difference; several sessions did [@learning-clark-2016]. A separate review of {{gamification}}, which means points, badges and rankings added to normal tasks, found small positive effects. The effect was g = 0.49 on knowledge and g = 0.36 on motivation [@learning-sailer-homner-2020]. Only the effect on knowledge stayed stable in the most careful studies [@learning-sailer-homner-2020].

Inference: short games that a student plays again over several weeks, with feedback after each step, fit the evidence. A game is a way to deliver retrieval practice. It is not magic.

## A game that is only data

A team that teaches many grades needs many small games: addition for grade 2, fractions for grade 5, equations for grade 9. If each game is new code, each game needs a programmer, a test and a new app release. Phones update slowly, so half of the students would wait weeks.

There is another way. Write the game as data. Nystrom describes the idea in his book on game patterns. If behaviour is defined in data files that the engine loads, the engine decides what each piece of data may do [@learning-gpp]. A related pattern builds each object from independent parts, so a new kind of object is a new combination of parts, not new code [@learning-gpp].

Take this to its safest form. The app has a fixed library of parts: a question maker, a number pad, a set of answer buttons, a score, a number of lives. A game is a short text that names parts and gives them values. There is no instruction set and no script. The data can only choose and tune parts that a programmer already wrote and tested.

The text uses {{JSON}}, a common format for data. A {{schema}} is a second text that says which fields are allowed and which values they may have. JSON Schema is the common language for such rules [@learning-json-schema]. Its specification warns that schemas and documents often come from people you cannot trust. It also warns that nested choices can make a check grow very fast [@learning-json-schema]. Keep the schema flat, and allow no extra fields.

Open projects show that this works. OATutor, an open-source tutoring system, keeps its problems, hints and steps in JSON, apart from the app [@learning-oatutor]. H5P describes each content type with a list of fields, and its editor builds the form from that list [@learning-h5p].

:::widget game

Try the buttons. "Add a script" puts a new field into the text. The server refuses it, because the schema allows no such field. "Add a part this app lacks" is different. The server accepts the game, because a newer app knows the part. This older app hides the game and keeps working. Both rules matter. The server is strict, and the app is tolerant.

Inference: one more rule protects the results. When the game ends, the app sends one result with an id that it made once. If a weak network sends the message twice, the server keeps one result. This is an {{idempotency key}}.

## The exam clock

A practice exam copies a real one. It has a {{blueprint}}: the sections, their order, the number of questions and the minutes for each. QTI, the international standard for test data, builds a test from parts, sections and items [@learning-qti]. It lets a time limit apply to a whole test, a part, a section or one item [@learning-qti]. National exams change their blueprints from year to year. So keep each blueprint as data with a year, not as code.

Now the clock. The phone shows a countdown, but the phone is under the control of the student. Its clock can be wrong. A student can also change it by hand, or put the phone in flight mode and answer later. If the phone decides when time is over, the phone decides the rules.

So the server holds the clock. When Dimas starts a section, the server writes the start time. An answer counts only if the server receives it before the section ends, plus a small grace for a slow network. The phone countdown is only a display. One more rule follows from QTI: the item data keeps the correct answer apart from the question text [@learning-qti]. Inference: the correct answers never travel to the phone before the section ends.

:::widget examclock

Move the error of the phone clock. The phone shows a different time, but the decision of the server does not change. Then tick "offline". An answer that the student wrote in time can arrive after the end, and the server refuses it. That is the price of a fair clock.

Inference: save each answer to the server the moment the student chooses it, not at the end. A lost connection then loses one answer, not a whole section. Tell the student plainly when the app is offline.

## What one answer says

A practice score is often the share of right answers. Dimas got 7 of 10 right, so his score is 70 percent. This is simple and honest. But it treats each question as equal, and questions are not equal.

Each question has parts: the {{stem}} (the question), the {{answer key}} and the {{distractor|distractors}}. Distractors are wrong choices that look right to a student with a typical mistake. The share of students who answer a question right is its plain difficulty.

{{Item response theory}} goes one step further. It models students who each answer some of a group of test questions [@learning-stan-irt]. It puts students and questions on one scale. Each question has a difficulty b. Each student has an ability θ (theta) [@learning-catsim]. The chance of a right answer follows an S-shaped curve. In the two-parameter form it is [@learning-catsim]:

P(right) = 1 / (1 + e^(−a(θ − b)))

The number a is the {{discrimination}}: how sharply the question separates weaker from stronger students [@learning-catsim]. Richer models add a chance to guess right. With a = 1 for every question, the model is the Rasch model [@learning-catsim]. Our sources are the documentation of two open tools, a statistics package and a test simulator, not a textbook.

**Worked example.** Take a = 1.5. An easy question has b = −1.5. A hard one has b = 1.5. Dimas has ability θ = 1. For the easy question, a(θ − b) = 1.5 × 2.5 = 3.75, so P = 1 / (1 + e^(−3.75)) = 0.98. For the hard question, a(θ − b) = 1.5 × (−0.5) = −0.75, so P = 1 / (1 + e^(0.75)) = 0.32. The easy question tells us almost nothing about Dimas: nearly every student at his level gets it right. The hard question tells us more. In general, a question is most informative when its difficulty is close to the ability of the student [@learning-catsim].

:::widget item

Item response theory gives each question a weight from the answers of many students. Our small practice bank has no such data at the start. The weights are hard to learn. The Stan guide reports that its results depended clearly on the prior assumptions, even with 400 students and 100 questions [@learning-stan-irt]. Inference: show the plain share of right answers for each section, and call it a practice score. Do not call it the score of the national exam, and do not predict an official result from it. Later, with thousands of answers, the difficulty of each question can be measured. Then the app can choose the next question near the level of each student. This is {{computerized adaptive testing}}. It updates the estimate of ability after each answer and stops at a fixed number of questions or a small enough error [@learning-catsim].

## Leaderboards

A {{leaderboard}} ranks students by points. It is the most visible part of many learning apps. It is also risky.

The review of gamification found that competition combined with collaboration worked best for behaviour [@learning-sailer-homner-2020]. The authors also warn that competition is a problem between learners of very different skill, because the weaker learners cannot win [@learning-sailer-homner-2020]. A mapping study found 87 papers that report unwanted effects of game elements in education, its abstract says. Badges, leaderboards, competitions and points were the elements most often linked to such effects [@learning-leaderboard-negative]. We read only the abstract, and the study is a map of reports, not a test of effect sizes. The evidence is thin, but it points one way.

Inference: show each student a small window, such as the top three and the five students around them. Let students hide from the list. Show a chosen nickname, never a full name or a school. Prefer team goals and "beat your own best" over one public ranking of all children.

## Children's data in Indonesia

Dimas is 15. In Indonesian law he is a child, and his data needs special care. The following is information, not legal advice.

The personal data protection law is UU 27/2022. It lists the data of children as a specific kind of personal data, next to health and financial data [@law-uu-27-2022-pdp]. Processing of a child's data needs the consent of a parent or guardian [@law-uu-27-2022-pdp]. Many duties run on a clock of 3 × 24 hours. Examples are to correct data, or to stop processing after a parent withdraws consent [@law-uu-27-2022-pdp].

A newer regulation, PP 17/2025, sets duties for electronic systems that children use. Our research could not read a permitted copy of its text, so this reading does not report its details. Read it yourself before you build an app for children: it is in the list "Open these yourself" in tab 1. A research cascade found that operators must comply by 27 March 2027 (stated confidence 93 %). A learning app with chat between students needs special care.

App stores add their own rules. Apps that target only children on Google Play may not request location permission or collect precise location [@learning-play-families].

Inference for the app of Dimas:

- The account belongs to the parent. Sari gives consent before Dimas plays, and she can see and erase his results.
- Keep the home address in the order of the family, for the lessons only. Never put it into the game data or send it to an analytics tool.
- Collect only what teaching needs: answers, times and scores. No device ids, no ads, no profiling for marketing.
- No chat between students. A leaderboard uses nicknames, and a student can leave it.
- Build export, correction and deletion early, so that a request takes minutes, not days.

## Questions drafted by AI

Writing good questions is slow. A {{language model}} can draft them. Is the draft good?

One study compared 651 questions drafted by GPT-4 with 449 questions written by people. The questions covered 246 learning goals of six university Python courses. Its abstract says that the drafted questions had clear language, one correct choice and good distractors [@learning-llm-mcq]. We read only that abstract, and the study is about university programming. It says nothing yet about mathematics for grade 9 in Indonesian.

AI can also harm learning when students use it. Take a high school in Turkey. Some students practised with a plain AI chat. On a later exam without AI, they scored 17 percent lower than students who had only books [@learnhow-bastani-2025-ai-guardrails]. A guarded tutor that gave only hints avoided this harm [@learnhow-bastani-2025-ai-guardrails]. The lesson for drafting is related: a draft that nobody checks teaches nobody.

A drafted question can also copy a source too closely, for example a question from a book. Broder described a fast test for near copies. Cut each text into {{shingle|shingles}}, short runs of words. Then compare the two sets: the shared shingles divided by all shingles [@learning-broder-1997].

**Worked example in rupiah.** A team needs 300 practice questions. A teacher who earns Rp 60.000 an hour writes one good question in 20 minutes. That is Rp 20.000 per question, or Rp 6.000.000 for the bank. With AI drafts, the teacher reviews each draft in 6 minutes: Rp 6.000 per question, or Rp 1.800.000. Suppose one draft in three needs a full rewrite: 100 × Rp 20.000 = Rp 2.000.000 more. The total is Rp 3.800.000. The saving is Rp 2.200.000, and every question still passes a person.

Inference: treat each AI question as a draft. Record who reviewed it and when. Refuse a draft that is too similar to a source question. Publish only reviewed questions, and let students report a wrong one with one tap.

## Common mistakes

- To let the phone decide when time is over.
- To send the answer key to the phone with the questions.
- To put code, scripts or links into a game definition.
- To crash the app on a game part that it does not know.
- To call a practice score the official exam score.
- To show every child a full public ranking with real names.
- To collect location, device ids or ad data in an app for children.
- To publish AI-drafted questions without a human review.

:::quiz
Q: In the study of Roediger and Karpicke, what happened after one week to students who recalled the text instead of reading it again?
A: They remembered more: 56 against 42 percent in the first experiment, and 61 against 40 percent in the second.
Q: Why is a game that is only data safer than a game that carries code?
A: The data can only choose and tune parts that the app already has and that were tested. With a strict schema it cannot carry a script or a link, so it cannot do anything new or harmful.
Q: Why must the server, and not the phone, hold the exam clock?
A: The student controls the phone. Its clock can be wrong or changed, and it can be offline. Only the time at which the server receives an answer is fair for every student.
Q: With a = 1.5, an easy question at b = −1.5 and a hard one at b = 1.5, which question says more about a student with ability 1, and why?
A: The hard one. The student answers the easy one right with about 98 percent chance, so the answer adds almost no information. The hard one is near the level of the student.
Q: Name three things that Indonesian rules ask for when an app keeps the data of a child.
A: For example: consent of a parent or guardian, high privacy as the default, no profiling of the child, no precise location, and an assessment of the risks of the product.
Q: What must happen to a question drafted by AI before students see it?
A: A person reviews it, checks the answer and the distractors, and checks that it is not a near copy of a source question. The review is recorded.
:::
