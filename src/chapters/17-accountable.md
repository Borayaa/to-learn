---
title: Accountable code with AI agents
part: abu
when: Tuesday, 21:00
moment: After a long day, the builder of the marketplace asks an AI agent to change how the fee of a tutor is computed.
can:
  - write a task as testable sentences before an agent starts
  - explain why an approval belongs to exact content
  - check an open-source package with signals that are hard to fake
  - say when a model can grade work, and how to make its grade fairer
  - keep a short record of a decision
---
## Nine in the evening

Dimas is asleep. Rina has marked the lesson done. The person who builds the marketplace sits at a laptop. Today Sari asked for a discount for families with two children. The builder types to an AI agent: "Add a sibling discount to the fee calculation."

Three minutes later the agent answers: 140 changed lines, a new package for dates, and the words "All tests pass."

Is this good work? Nobody knows yet. The agent wrote the code, but the builder is responsible for it. If Rina gets Rp 56.000 instead of Rp 65.000 for an hour, she will not blame the agent. This chapter is about the habits that keep a person accountable when a machine writes much of the code. Write the task first. Give the agent a test. Review exact content. Check outside packages. Use model graders with care. Keep a record of each decision.

## Write the task first

An agent does what you ask, not what you mean. "Add a sibling discount" leaves many questions open. Who gets the discount? How large is it? Does Rina's fee change, or only the price? The answer belongs in the task, before any code.

{{EARS}}, the Easy Approach to Requirements Syntax, gives five sentence patterns for this [@accountable-ears-2009]:

| Kind | Pattern |
| --- | --- |
| Always true | The system shall *response*. |
| While a state lasts | While *state*, the system shall *response*. |
| When something happens | When *trigger*, the system shall *response*. |
| If something goes wrong | If *trigger*, then the system shall *response*. |
| Only with an option | Where *feature is included*, the system shall *response*. |

A requirement has at most one trigger, one system name and one or more responses, always in this order [@accountable-ears-2009]. The author says that the method helps most when people write in English as a second language [@accountable-ears-2009]. That fits many small teams in Indonesia.

For the discount, the task could read:

- When a family pays for a second child, the system shall reduce the price of that child's hour by 10 %.
- The system shall compute the fee of the tutor from the full price, not from the reduced price.
- If the discount makes a price below Rp 50.000, then the system shall refuse the order and show an error.

Each sentence is now a test. Each number in it is invented here, as an example.

## Give the agent a check that says pass or fail

A good guide for coding agents says it directly. Give the agent a check that answers pass or fail, such as a test, a build, a type check or a screenshot. Without one, the person becomes the test [@accountable-claude-code-best-practices]. Ask for evidence: the command and its output, not only "all tests pass" [@accountable-claude-code-best-practices].

The same guide makes a second point. An instruction in a prompt or a notes file is a request. The model usually follows it, but there is no guarantee. A hook, a deny rule or a setting is enforced by the program every time [@accountable-claude-code-best-practices]. So a rule without exceptions, such as "never deploy to production", belongs in the tools, not only in the prompt.

Start simple, too. The advice for agent systems is to find the simplest solution that works and to add complexity only when it is needed [@accountable-anthropic-effective-agents].

## What the evidence says about AI and code

**Speed.** In a randomized trial of early 2025, 16 experienced developers did 246 real tasks. With AI tools, they took 19 % longer. They had expected to be 24 % faster, and afterwards they still believed they had been 20 % faster [@accountable-metr-rct-2025]. Later data from the same group points the other way. Returning developers needed about 18 % less time, but the interval is wide, from −38 % to +9 %. The authors call this weak evidence [@accountable-metr-rct-2025]. The lesson that survives both results: the feeling of speed is not a measure.

Other trials found gains on other work. In one, developers wrote a small web server in JavaScript. The group with an AI assistant finished 55.8 % faster [@accountable-peng-copilot-2023]. That was one short, well-defined task. Three field trials at large companies covered 4,867 developers. Completed tasks rose by 26.08 %, with a standard error of 10.3 % [@accountable-cui-three-experiments-2025]. Less experienced developers gained more [@accountable-cui-three-experiments-2025]. So the effect depends on the task and the person. Expect moderate gains on routine work, and possible losses for experts in a large code base.

**Learning.** Speed can cost skill. In a trial, developers learned a new Python library with or without AI help, then took a quiz. The AI group averaged 50 %, the hand-coding group 67 % [@accountable-ai-skill-formation-2026]. The AI group was only about two minutes faster, and that difference was not significant [@accountable-ai-skill-formation-2026]. Inference: when you learn a new part of the system, ask the agent to explain, then write the code yourself.

**Teams.** The DORA survey of software teams links 25 % more use of AI with 7.5 % better documentation and 3.1 % faster review. It also went with 1.5 % less delivery throughput and 7.2 % less stability [@accountable-dora-2024-2025]. Its 2025 report calls AI an amplifier of existing strengths and weaknesses [@accountable-dora-2024-2025]. These are survey links, not causes.

**Safety.** In one study, a code assistant of 2021 wrote 1,689 programs for 89 risky tasks. About 40 % had a security hole [@accountable-pearce-asleep-2022]. A user study had 47 people. The group with an assistant gave insecure answers more often in four of five tasks. It also believed more often that its code was safe [@accountable-perry-insecure-ai-2023]. Both studies used old models. Newer models can be better, but nobody has shown that a check is no longer needed.

## Review: a person reads exact content

A {{code review}} is a reading of a change by somebody other than the author, before the change is accepted.

**What review gives.** At Microsoft, researchers sorted 570 review comments. Only 78, 14 %, were about defects, and most of those were small logic errors [@accountable-bacchelli-bird-2013]. Review gave more: knowledge transfer, team awareness and better solutions. To understand the change was the hardest part [@accountable-bacchelli-bird-2013].

**Size and speed.** At Google, the median change has 24 lines and one reviewer, and the median review takes under four hours [@accountable-sadowski-google-review-2018]. Google's guide for reviewers says that about 100 lines is usually a reasonable change and 1,000 lines usually too large. A reviewer may reject a change only because it is too large [@accountable-google-eng-practices]. The reviewer must look at every line that is assigned; one who reviews only part must say which part [@accountable-google-eng-practices]. The often-quoted limit of 400 lines comes from a study by a seller of review tools, at one company in 2006 [@accountable-smartbear-cisco-review]. Treat it as a ceiling, not a goal.

**Exact content.** An approval is worth something only for the content that the reviewer read. If one character changes afterwards, the approval no longer covers it. A {{hash}} makes this precise: any change gives a new value, so an approval can store the hash of what it approved. Git already names each object by a checksum of its content [@web-pro-git]. GitHub can dismiss an approval when the diff changes, and can require that somebody other than the last pusher approves [@accountable-github-review-controls]. The supply-chain framework SLSA says the same at its highest source level. Two trusted persons agree to each change, and the approval covers the final revision. A change made during the review needs a new review [@accountable-slsa-spec].

:::widget review

Approve the function. Then press "Agent changes one number": 0.65 becomes 0.56, and the approval is void. Type one space anywhere and see the same.

### A worked example in rupiah

Suppose the agent's change turns 0.65 into 0.56 and nobody notices. Rina gets 100,000 × 0.56 = Rp 56.000 instead of Rp 65.000 for each hour. That is Rp 9.000 less per hour. Suppose the marketplace sells 400 hours a month (an invented number). The error moves 400 × 9,000 = Rp 3.600.000 a month from tutors to the marketplace. Tutors find it on their first pay slip, and trust is gone.

Now the cost of the review. The changed function has 30 lines. At 300 lines an hour, a careful reading takes 30 / 300 × 60 = 6 minutes. The agent's change of 140 lines takes 28 minutes. Split into five changes of about 28 lines, each takes under six minutes, and each is easier to understand.

## Safe open-source packages

The agent also added a package for dates. An {{open-source package}} is code that others wrote and published for anyone to use. Most packages are useful. Some are traps.

**Malicious packages.** One study looked at 174 malicious packages from real attacks. 61 % copied the name of a known package with a small change. 56 % started their harm during installation [@accountable-ohm-backstabber-2020]. A malicious package stayed online for 209 days on average before a public report [@accountable-ohm-backstabber-2020]. The trick with the name is called {{typosquatting}}.

**Invented names.** A code model sometimes names a package that does not exist. An attacker can then publish harmful code under that name. One study generated 576,000 code samples with 16 models [@accountable-package-hallucinations-2025]. At least 5.2 % of the packages from commercial models were invented. For open-source models it was 21.7 % [@accountable-package-hallucinations-2025]. So check that each package an agent names exists, who keeps it and how old it is.

**Stars are cheap.** A study of GitHub data from 2019 to 2024 found about six million suspected fake stars. Sellers offer them in batches [@accountable-he-fake-stars]. Only the abstract of that study was read here, but the warning is simple: stars are a weak signal alone.

**Better signals.** Several open tools give signals that are harder to fake:

- {{OpenSSF Scorecard}} scores checks from 0 to 10. "Maintained" gives the top score for at least one commit a week over 90 days. "Code-Review" does not count reviews by bots, including AI bots. "Pinned-Dependencies" wants a hash, not a version range [@accountable-ossf-scorecard]. Its own README warns that the total score hides which practices a project has [@accountable-ossf-scorecard].
- {{OSV}} is one shared format for vulnerability databases, so one tool can ask all of them whether a version is affected [@accountable-osv-schema].
- {{SPDX}} gives each license a short id, such as MIT or Apache-2.0. A license field can be an expression: "A OR B" lets you choose, "A AND B" binds you to both [@accountable-spdx-licenses].
- {{SLSA}} levels say how a package was built. Level 1 means a record of the build exists. Level 2 means a hosted platform signs it. Level 3 means a hardened platform protects the signing key [@accountable-slsa-spec].

The US framework for secure development asks for the same habit. Review each outside component in its context of use, and keep data on where it came from [@accountable-nist-ssdf].

:::widget package

Look at "reactt-tables" first. It has many stars and a fresh release, so a star limit alone would let it in. The name and the install script give it away. Then try "pay-bridge-mini" and find the license that fails.

## Graders and judges

Sometimes the work has no simple test: a lesson summary, a question for an exam, a reply to a parent. A model can act as a {{model grader|grader}}, also called a judge. Does that work?

Partly. A strong model agreed with human preference in more than 80 % of cases, about as often as people agree with each other [@accountable-zheng-llm-judge-2023]. But the order of two answers matters. When two answers changed places, GPT-4 gave the same verdict in only 65.0 % of cases [@accountable-zheng-llm-judge-2023]. Another study used ChatGPT as the judge. Only by a change of order, a weaker model won against ChatGPT on 66 of 80 questions [@accountable-wang-fair-evaluators-2023]. In mathematics, GPT-4 accepted wrong answers in 14 of 20 cases; with a reference answer, in 3 of 20 [@accountable-zheng-llm-judge-2023].

The fixes are known. Ask for written evidence before the score. Grade both orders and take the average. Send unclear cases to a person [@accountable-wang-fair-evaluators-2023]. Give the grader a fixed rubric and a reference answer [@accountable-zheng-llm-judge-2023].

One more danger is old. {{Goodhart law|Goodhart's law}} says that a measure that becomes a target stops being a good measure. Its adversarial form fits agents well: an actor who knows the measure acts to look good on it [@accountable-goodhart-variants-2018]. An agent that sees the grader can satisfy the grader and miss the goal. Use several checks, change them from time to time, and let a person look at the best scores too.

## Keep a record of each decision

Months later, somebody asks: why does the fee ignore the discount? A {{decision record}} answers. Michael Nygard's template has five parts: title, status, context, decision and consequences [@accountable-adr-nygard]. Good records cover one decision, carry a date and are never edited afterwards. A new record replaces an old one and says so [@accountable-adr-nygard]. Teams often look at a record again one month later, to compare it with what happened [@accountable-adr-nygard].

> **Decision 7: the tutor's fee ignores family discounts.** Status: accepted, 17 December. Context: families ask for sibling discounts; tutors are paid from the price. Decision: the discount reduces the price that the family pays, but the fee of the tutor is computed from the full price. Consequences: the marketplace pays for the discount from its own share.

## The evidence and how strong it is

The evidence here is mixed in strength. The trials on speed are randomized, which is strong design. But they disagree, because the tasks and the people differ [@accountable-metr-rct-2025] [@accountable-cui-three-experiments-2025]. The DORA numbers are survey links [@accountable-dora-2024-2025]. The studies on security used models from 2021 and 2022 [@accountable-pearce-asleep-2022] [@accountable-perry-insecure-ai-2023]. The review studies are large and peer-reviewed, but they describe big companies [@accountable-sadowski-google-review-2018] [@accountable-bacchelli-bird-2013]. The study of malicious packages covers 2015 to 2019 [@accountable-ohm-backstabber-2020]. The tools and standards, such as Scorecard, OSV, SPDX and SLSA, are well documented. But no study shows how much each one lowers the risk for a small team. The guide for coding agents is the advice of a vendor [@accountable-claude-code-best-practices].

## Our conclusions

Inference: for a team of two or three people, small changes are the cheapest protection. A person can read 24 lines in a few minutes and really understand them.

Inference: tie every approval to a hash of the exact content. A change after the approval, by a person or an agent, needs a new approval.

Inference: let agents propose packages, but let a gate and a person decide. Check the exact name, the install scripts, the release history, the license expression and open advisories. Use stars last.

Inference: measure your own speed with and without the agent, including the time of review and rework. The feeling of speed misleads, as the trial showed.

Inference: write a decision record for each rule about money. The fee of tutors and the price for families deserve a written reason.

## Common mistakes

- **Starting the agent before the task is written.** Write testable sentences first.
- **"All tests pass" without the output.** Ask for the command and what it printed.
- **A rule only in the prompt.** Enforce rules without exceptions in the tools.
- **Approving a large change in one piece.** Split it; a reviewer understands 30 lines better than 300.
- **An approval that survives a change.** Store the hash and void the approval when it changes.
- **Trusting stars.** They can be bought. Check names, install scripts and history.
- **One judge, one order.** Grade both orders, with a rubric and a reference answer.
- **No record of why.** The next person, or the next agent, will undo a good decision.

:::quiz
Q: Rewrite "add a sibling discount" as one EARS sentence with a trigger.
A: For example: "When a family pays for a second child, the system shall reduce the price of that child's hour by 10 %." (The number is an example.)
Q: Developers in a randomized trial took 19 % longer with AI tools. How fast did they believe they had been?
A: About 20 % faster. The feeling of speed was wrong, so measure the time.
Q: A reviewer approved a function. Then an agent changed 0.65 to 0.56. Is the approval still valid?
A: No. The approval belongs to the exact content that was read. The hash changed, so the change needs a new review.
Q: In the study of 174 malicious packages, what were the two most common tricks?
A: 61 % copied the name of a known package with a small change (typosquatting), and 56 % started during installation.
Q: Why can a model judge prefer the first of two answers, and what helps?
A: Judges have a position bias: GPT-4 kept its verdict in only 65 % of cases when the order changed. Grade both orders, ask for evidence before the score, and use a rubric with a reference answer.
Q: What are the five parts of a decision record in Nygard's template?
A: Title, status, context, decision and consequences.
:::
