---
title: How this reading was made
part: akhir
when: Tuesday, 17:10
moment: Rina writes two lines about the lesson. She notes what she knows, and what she only guesses.
can:
  - say how each resource got its three scores and its overall score
  - tell an accessible resource from a paid, a blocked and a needs-a-person resource
  - say which facts of this reading are strong, and which are weak
  - check a claim of this reading yourself
---

## Rina's two lines

The lesson is over. Rina sits in her car for two minutes. She writes two lines in her notes. "Dimas can now solve linear equations alone. I think his problem with fractions comes from grade 5, but I have not tested it."

The first line is a fact that she saw. The second line is a guess, and she says so. This chapter does the same for the whole reading. It says what we read, how we scored it, what we could not open, and where we only guess.

## Who made the reading

Software agents made this reading. They are instances of a large language model, Claude, made by Anthropic. One agent planned the work. Other agents read sources, wrote records, wrote the chapters and built the interactive parts. A person asked for the reading and set its rules. Nobody checked each sentence by hand. Keep that in mind when you read.

The work had two stages. In the first stage, on 16 December 2026, agents on a laptop opened web pages and PDF files and saved a copy of each one. In the second stage, on 17 December 2026, agents in a closed cloud computer read those copies. They also read more open texts from GitHub, wrote the chapters and built the site. The cloud computer could reach almost no web sites. That is the main reason why some resources are "blocked" in tab 1.

## A record for each resource

Each book, paper, web page, course, data set or law that we looked at has a {{resource record}}. A record holds the title, the authors, the year, the link and the access kind. It also says how much of it we read. It has three scores, the evidence for each score, the license, the main points and short exact quotes. Tab 1 shows all records.

### Three scores and one overall score

Each record has three scores from 1 to 100.

- **Credibility**: how much you can trust the source. 90 to 100 is an official or primary source, or peer-reviewed work that others confirmed. 70 to 89 is a known institution, an edited textbook or a known expert. 50 to 69 is a practitioner with evidence and a name. 30 to 49 is vendor marketing.
- **Relevancy**: how much a person who runs and builds a small tutoring marketplace in Indonesia needs it. 90 to 100 means "learn this first for one of the tasks", or the official reference of a tool that you use every day. 70 to 89 teaches a concept that a task depends on. 50 to 69 is useful background.
- **Impact**: how much the source changed its field in the world, not only for us. For papers, 90 or more needs roughly 10,000 citations.

The {{overall score}} is a weighted sum:

overall = 0.5 × relevancy + 0.3 × credibility + 0.2 × impact

A worked example: a textbook has relevancy 80, credibility 85 and impact 70. Then overall = 0.5 × 80 + 0.3 × 85 + 0.2 × 70 = 40 + 25.5 + 14 = 79.5. The weights are a choice of the person who asked for the reading. Relevancy has the largest weight, because a famous source that does not help with the task is of little use here.

Inference: a score is a careful opinion, not a measurement. Two careful readers can differ by 5 or 10 points on one resource. Use the scores to find good sources fast, not to rank two sources that are close.

### Four kinds of access

Each record has one of four {{access kind|access kinds}}. All four kinds are in tab 1, with their scores.

| Kind | Meaning |
| --- | --- |
| Accessible | It is free, and its text opened. We read it. |
| Paid | It costs money. We list it in tabs 1 and 4, and we did not use it. |
| Blocked | It is free for people, but the site refused our automatic request, or the closed cloud computer could not reach it, and no legal copy opened elsewhere. |
| Needs a person | A person must act first: sign in, make an account, pass a check, ask the author. Or the site does not permit reading by AI tools. |

The scores of paid, blocked and needs-a-person resources are {{provisional}}. They rest on public information, such as an abstract, a catalogue page or a citation count. The review note of each record gives the reason, for example "403 on 2026-12-16".

We did not try to get around a block. When a site said in its robots.txt file that AI tools may not read it, we stopped. One site of the Indonesian government forbids AI crawlers. An agent saw this only after it had read five texts there. We removed every claim that rests only on those five texts. The list "Open these yourself" in tab 1 names the blocked and needs-a-person resources with the highest scores. You can read them, and then check or extend this reading.

### How much we really read

Each record also says how deeply we read it: in full, the main parts, only the abstract, only the public page, or only search results. A citation of a source that nobody really read looks different in the text. Its number has a dashed line.

The rule for this reading: at least 85 % of the accessible resources must be read in full or in their main parts. The check script of the site counts this on each build. At the time of writing, about 96 % of the accessible resources were read in full or in their main parts.

## The numbers of this reading

On 17 December 2026 the table in tab 1 held 730 resources. The counts below come from the build of that day. Tab 1 always shows the current counts.

| Kind | Resources |
| --- | --- |
| Accessible | 539 |
| Paid | 103 |
| Blocked | 73 |
| Needs a person | 15 |

Of the 539 accessible resources, 517 were read in full or in their main parts. That is 96 %. The other 22 were read only in their abstract or public page. A citation of one of them has a dashed line.

The resources cover 18 areas. The largest areas are the web (56), the server (52), economics (49), and management and leadership (49). Next come operations and supply chain (48), law (45) and marketing (45). Each area has five to seven paid resources. Law has the most resources that need a person (8), because several government sites do not permit AI tools. Economics has the most blocked resources (9), because the statistics agency and several journals refused our requests.

Only 22 resources reached an overall score of 90 or more. Nineteen of them are accessible. Twelve of these have a license that permits a copy, so tab 2 shows their texts. The other seven at 90 or more show as a link.

### One scale for all areas

Nine research agents scored their areas first. Each agent used the same written scale, but they did not see the scores of the others. Then one agent looked at all 730 scores in one table. It found that the documentation of software tools had higher scores than strong sources on management or learning. It lowered 53 scores and raised 5, each with a reason in the record. After this step, 22 resources were at 90 or more, not 45.

Inference: a fair table needs a second look across all areas. An expert in one subject tends to think that this subject is the most important one. The 19 chapters together have about 48,000 words, 49 interactive parts and 107 practice questions.

## Word for word: tabs 2 and 3

The person who asked for the reading wanted the best open texts word for word, without a change. Tab 2 shows the texts of accessible resources with an overall score of 90 or more. It shows a full text only when its license permits a copy. Examples are a Creative Commons license, the MIT or Apache license, and the public domain. Indonesian laws are not protected by copyright, so their texts can be copied too.

A script copied each text and saved it unchanged in the folder "sources". For a web page, the script converts the main part of the page to Markdown. It keeps the same words in the same order and drops menus, buttons and scripts. A second script proves three things on each build:

1. Each part in tab 2 is in the saved file at the recorded place.
2. Tab 3 holds exactly the parts of tab 2, each one time.
3. For a web page, the converted text has the same letters in the same order as the main part of the page.

Tab 3 shows the same parts in an order for learning. It follows the chapters, so you can go from a chapter to the original texts and back. A resource at 90 or more without such a license shows as a link, with the reason and a short exact quote.

## Quotes and numbers

Each quote in a record was checked by a script against the saved copy of the source. A quote that is not in the copy fails the check. Each number in a chapter carries a citation. The agents were told to check each number against the saved text before they wrote it. A script cannot check that rule fully, so some errors can remain.

The statistical series in the charts come from official data sets, such as the World Bank, the ILO and UNESCO. Each chart names its source and says how the numbers got here. A series is marked when nobody saw the number in the source itself.

## The research cascade

Some facts mattered to the reader and were in dispute. For these, we used a {{research cascade}}. It asks one question that has one checkable answer. One model answers with sources. If it is not confident, a second attempt runs. If the two answers differ, a verifier chooses. The tool reports a confidence. In its own test, answers at 90 % confidence or more were right 75 of 78 times.

| Question | Answer | Confidence | Cost |
| --- | --- | --- | --- |
| Are fees of a private tutoring course in Indonesia subject to VAT? | Exempt, if the course holds a nonformal education permit from the regional government (PP 49/2022) | 93 % | $0.82 |
| Which business code (KBLI) covers private tutoring? | 85595, in KBLI 2025 | 96 % | $0.78 |
| Deadline to comply with the 2025 rule on children online (PP 17/2025) | 27 March 2027 | 93 % | $0.75 |
| UTBK-SNBT 2026: items and minutes | 160 items, 195 minutes | 88 % | $0.83 |
| TKA 2026 (grade 12): items and minutes per subject | 30, 25 and 30 items; 75 minutes each | 88 % | $2.86 |
| Share of Indonesian students in courses or tutoring | about 16 % in 2024, from a secondary source | 70 % | $1.43 |

The costs are in US dollars, at the price of the model's interface. A confidence of 70 % is weak. Treat that answer as a guess.

## What is weak

Be honest about the limits.

- **Little local evidence.** Few strong studies measure tutoring markets in Indonesia. The chapters often use studies from other countries. The worked examples use invented round numbers, and the chapters say so.
- **Closed sites.** The statistics agency of Indonesia, many journals and several course sites refused our requests. Their resources are "blocked", with provisional scores.
- **Old data.** The only study of tutoring demand in Indonesia that we read uses data from 2012.
- **Simple models.** Each interactive part uses a simple model. Each one says so next to its formula. A simple model shows a mechanism. It does not predict your numbers.
- **Law changes.** Laws and tax rules change. The law chapter is information, not legal advice. Ask a lawyer or a tax adviser before you decide.
- **Machine authors.** The agents can misread a source. The checks catch false quotes, but they cannot catch every wrong summary.

Inference: read this reading as a map, not as the ground. Where a decision costs a lot of money, open the source yourself.

## Common mistakes when you use the scores

- To read a high overall score as "true". A score says how useful and how trustworthy the source is in general. A good source can still be wrong on one point.
- To ignore a provisional score. A blocked resource can be excellent. Its score is only less certain.
- To compare 84 and 86 as if the difference mattered. It does not.
- To skip the review note. It says exactly what was read.

## How to check this reading yourself

1. Press a citation number. The panel shows the source, how deeply it was read and its link.
2. Open the row in tab 1. Read the review note and the evidence of each score.
3. Open the source. Search for the number or the quote.
4. The code, the records and the saved open texts are public on GitHub. The check script runs on each change.

If you find an error, open an issue in the repository on GitHub.

:::quiz
Q: A record has relevancy 90, credibility 70 and impact 50. What is its overall score?
A: 0.5 × 90 + 0.3 × 70 + 0.2 × 50 = 45 + 21 + 10 = 76.
Q: What is the difference between a blocked resource and one that needs a person?
A: A blocked resource is free for people, but the site refused our automatic request or could not be reached. A resource that needs a person asks for a human step first (sign in, an account, a check), or the site does not permit AI tools.
Q: Why does tab 2 show some resources at 90 or more only as a link?
A: Their license does not permit a copy of the text, so the reading gives the link, the reason and at most a short exact quote.
Q: A cascade answer has a confidence of 70 %. How should you treat it?
A: As a weak answer, close to a guess. Check it in the primary source before you act on it.
Q: Why is relevancy weighted more than impact?
A: The reading is for one task: to run and build a small tutoring marketplace. A famous source that does not help with that task is of little use here.
:::
