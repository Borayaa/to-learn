---
title: Statistics
part: merah
when: Tuesday, 17:05
moment: Sari rates the lesson with five stars. Rina has 2 ratings; another tutor has 101.
can:
  - choose between mean and median for fees and pay
  - say how far a small sample can be from the truth, and why a large biased survey is still wrong
  - rank tutors with few ratings in a fair way
  - plan an A/B test and say why you must not stop it on the first good day
  - find a confounder before you say "cause"
---
## Five stars from two ratings

It is Tuesday, 17:05. The lesson is over. Sari, the mother of Dimas, rates Rina with five stars. Rina has now 2 ratings, and both are good. Another tutor has 101 ratings, and 100 of them are good. As before, all people and numbers are invented.

Rina has 100 % good ratings. The other tutor has 99 %. Would you choose Rina with more confidence? Few people would. Statistics explains why. It also gives a number for "how sure".

{{Statistics}} is the study of how to collect data, analyze it and draw conclusions from it [@statistics-ims-2e].

## Data: rows and columns

{{Data}} are recorded observations. Put them in a table. Each row is one case, for example one lesson. Each column is one {{variable}}, for example the price [@statistics-ims-2e].

A numerical variable is a number that you can add or average, such as the fee or the travel time. A categorical variable is a label, such as the subject or the school level [@statistics-ims-2e]. A telephone area code looks like a number, but its average has no meaning [@statistics-ims-2e].

Inference: a tutoring marketplace needs one row for each request. The row holds the date, school level, subject, area, price, result and the reason when a request fails. Without these rows, the rest of this chapter cannot help.

## The middle: mean or median?

The {{mean}} is the sum of the values divided by their count. The {{median}} is the middle value after you sort them [@statistics-onlinestatbook].

**Worked example (invented).** Six tutors ask Rp 60.000, Rp 70.000, Rp 75.000, Rp 80.000, Rp 90.000 and Rp 300.000 for a meeting.

- Mean: (60 + 70 + 75 + 80 + 90 + 300) / 6 = 675 / 6 = 112.5, so Rp 112.500.
- Median: the middle of Rp 75.000 and Rp 80.000, so Rp 77.500.
- Five of the six tutors ask less than the mean.

:::widget average

A measure is {{robust}} when one extreme value hardly changes it. The median is robust and the mean is not. In a textbook set of 50 loans, the median stayed at 9.93 when one extreme value changed [@statistics-ims-2e].

Real data show the same effect. In 2024, the mean monthly pay of employees in Indonesia was Rp 2.861.252. The median was Rp 2.302.539 [@data-ilostat-api]. The mean is 24 % higher, because some people earn much more than the rest.

Inference: show families and tutors the median fee in an area. Show the mean only next to it.

## The spread

Two areas can have the same mean fee and still be very different. The {{standard deviation}} tells how far a typical value is from the mean [@statistics-ims-2e].

s = √( Σ (x − mean)² / (n − 1) )

**Worked example.** Five fees: Rp 60.000, 70.000, 80.000, 90.000 and 100.000. The mean is Rp 80.000. The squared distances, in thousands, are 400, 100, 0, 100 and 400. Their sum is 1,000. Divide by n − 1 = 4: 250. The square root is 15.8. So the standard deviation is about Rp 15.800.

Often about 68 % of the values lie within one standard deviation of the mean, and about 95 % within two. These shares fail when the values have a long tail on one side [@statistics-ims-2e]. Fees and pay usually have such a tail.

## Samples, and why size does not repair bias

The {{population}} is the whole group that you want to know about. A {{sample}} is the part that you have data for [@statistics-ims-2e]. In a {{simple random sample}}, each member has the same chance to be chosen [@statistics-onlinestatbook].

Even a fair random sample can be far from the truth when it is small. Try it.

:::widget sample

The range in the widget shrinks with the square root of n. Four times more families make it only half as wide. With 40 families, one sample can easily be ten points away from the truth.

A {{biased}} sample differs from the population in a systematic way. Ratings are a weak sample, because only people who choose to rate are in it [@statistics-ims-2e]. A low response rate can bring bias back into a random sample [@statistics-ims-2e].

**Worked example (invented).** Half of all families are satisfied. Satisfied families answer a survey in 6 % of cases, the others in 3 %. Among the answers, the satisfied share is 0.5 × 0.06 / (0.5 × 0.06 + 0.5 × 0.03) = 0.03 / 0.045 = 67 %. The survey is 17 points too high. One million invitations do not repair this. They only make the wrong answer look more precise.

A real case shows the size of this trap. In May 2021, two very large online surveys estimated how many adults in the United States had a first vaccine dose. One had about 250,000 answers a week [@statistics-bradley-2021]. Both were too high, by 17 and by 14 percentage points [@statistics-bradley-2021]. Their huge samples gave tiny margins of error around wrong numbers [@statistics-bradley-2021].

A small panel of about 1,000 answers a week worked hard against selection bias. Its estimates were reliable [@statistics-bradley-2021]. The authors computed that the largest survey was, in April 2021, worth a random sample of less than 10 people [@statistics-bradley-2021]. This is a strong study with an official benchmark. The authors call it the big data paradox: more data shrinks the error bars but magnifies the bias.

Inference: ask 100 randomly chosen families by chat, and follow up with those who do not answer. This tells more than an open form with 1,000 replies.

## How sure are we? Rank tutors with few ratings

A {{confidence interval}} is a plausible range for the true value. A wide range means that you know little [@statistics-ims-2e].

For a share, such as "good ratings", the Wilson interval works well for nearly all sample sizes [@statistics-nist-handbook]. One well-known article gives a rule for ranking: sort by the lower limit of this interval [@statistics-evanmiller-ratings]. It also shows why two common methods fail. "Good minus bad" favours whoever has the most ratings. The plain average favours whoever has one perfect rating [@statistics-evanmiller-ratings].

**Worked example.** We computed the lower limit of the 95 % Wilson interval with the formula of the handbook.

| Tutor | Good ratings | Share | Lower limit |
|---|---|---|---|
| Rina | 2 of 2 | 100 % | 34 % |
| Other tutor | 100 of 101 | 99 % | 95 % |

The other tutor comes first. This agrees with common sense. The rule is a practical choice, not a law.

Inference: a marketplace with few tutors should show "new tutor" instead of a star average until enough ratings exist. The rule puts new tutors last, so sometimes offer a new tutor as one of the choices. Otherwise new tutors never collect ratings.

## Luck, skill and small numbers

A result that is partly skill and partly luck is usually followed by one closer to the average. This is {{regression toward the mean}} [@statistics-onlinestatbook].

A famous story is about flight instructors. Praise after a very good flight was often followed by a worse one. Shouting after a bad flight was often followed by a better one. The instructors concluded that shouting works. Regression toward the mean explains both [@statistics-onlinestatbook].

Small groups swing more. The top-scoring schools in one study were almost all small schools. Small schools are also among the worst, because a few pupils change the average [@statistics-done-wrong].

Inference: do not give a tutor a bonus or a warning after one month. Compare several months, and write the number of lessons next to each average.

## Tests and p-values

Rina changes her first chat message to families. More families reply. Is the change real, or is it chance?

The {{p-value}} answers one narrow question. If the change did nothing, how often would we see a difference at least this large? A p-value does not measure the size or the importance of an effect [@statistics-asa-pvalue-2016]. Business decisions should not rest only on a limit such as 0.05 [@statistics-asa-pvalue-2016].

When most ideas fail, many "winners" are false. One guide counts 100 tested drugs, of which 10 really work. A test with p below 0.05 then finds about 13 winners, and only 62 % of them are real [@statistics-done-wrong].

Inference: when a test finds a winner, repeat it before you build a whole feature on it.

## A/B tests: how many families, and when to look

In a {{randomized experiment}}, chance decides who gets which version [@statistics-ims-2e]. The groups are then alike in everything else, so a difference can show a cause. On a website or in a chat, this is an {{A/B test}}.

How many families do you need? A rule of thumb is n = 16 σ² / δ² [@statistics-evanmiller-abtest]. For a share p, σ² = p (1 − p). The letter δ is the smallest change that matters, and n counts each group. We checked the 16: it fits a 5 % limit and an 80 % chance to find a real change of size δ.

**Worked example.** Now 20 % of requests become a package. You want to see a rise of 5 points. Then n = 16 × 0.2 × 0.8 / 0.05² = 2.56 / 0.0025 = 1,024 families in each group, so 2,048 in total. With 75 requests a week, the test lasts about 28 weeks. For a rise of 10 points, you need only 256 in each group.

Now the trap. You look at the result every day and stop at the first significant day. Then the 5 % promise breaks. One article gives an example in which the false winners rise to 26.1 % [@statistics-evanmiller-abtest]. Trials that stopped early exaggerated their effects by 29 % on average [@statistics-done-wrong].

Large online firms learned the same rules the hard way. A guide from Microsoft experimenters gives the same formula, n = 16 σ² / δ² [@statistics-kohavi-2009]. In their example, a 5 % change in revenue needs over 409,000 users [@statistics-kohavi-2009]. They advise one {{overall evaluation criterion}}, chosen before the test [@statistics-kohavi-2009]. They also advise an A/A test: both groups get the same version. With a 5 % limit, about 5 % of such tests should look significant [@statistics-kohavi-2009]. If more do, the test system is broken.

Their main point is cultural. Listen to the customers through experiments, not to the highest paid person's opinion [@statistics-kohavi-2009].

:::widget abtest

Inference: a small marketplace can test only large changes. Fix the size of the test before it starts, and look once at the end. For small changes, use judgement and interviews, and say so.

## Cause and confounding

Two things can move together while neither causes the other. A {{confounder}} is a variable that is associated with both the cause that you study and the result [@statistics-ims-2e]. The textbook example: people who use more sunscreen get skin cancer more often. Sun exposure explains both [@statistics-ims-2e].

Tutoring has the same trap. Richer families buy tutoring more often. Their children also score higher for other reasons.

:::widget confounder

When you compare pupils with similar family incomes, most of the false gain disappears. But you can only split by what you measured. A randomized experiment balances also the confounders that nobody measured [@statistics-ims-2e]. That is why the tutoring numbers in the chapter on learning come from randomized trials.

## Watch one number over time

Each week is a little different. A {{control chart}} shows whether a week is unusual. Draw a centre line at the normal average and two limits, usually at three standard deviations [@statistics-nist-handbook].

**Worked example (invented).** A normal week has 40 matches, with a standard deviation of 6. The limits are 40 − 3 × 6 = 22 and 40 + 3 × 6 = 58. A week with 33 matches needs no meeting. A week with 19 needs an answer.

Inference: one chart each for requests, matches and complaints prevents many meetings about normal variation.

## A jump in a chart can be a new source

Look at this series: state spending on education in Indonesia, as a share of the economy.

:::chart idn-se-xpd-totl-gd-zs

The value falls from 3.58 % in 2015 to 1.21 % in 2016 [@data-wdi-education]. Did the state cut its spending on schools by two thirds in one year? No. The notes of the UNESCO data name a different data source from 2016 [@data-uis-api]. Our inference: the later numbers cover a smaller part of the state, probably only the central government. We did not confirm this.

The chart alone suggests a disaster. The footnote says "do not compare". Read the notes under a chart before you believe a jump. This reading keeps the source of each series, so that you can check it.

## Reading an official number

Each official number answers a narrow question. Before you use one, ask four things.

1. **Who was counted?** Pay data of employees leave out people who work for themselves. About 59.4 % of all workers in Indonesia are informal [@economy-wb-iep-2026].
2. **When?** A number of 2012 does not describe 2027.
3. **Mean or median?** The two pay numbers above differ by Rp 558.713 a month.
4. **What changed in the method?** A new survey, a new definition or a new source can move a line more than the world did.

**Worked example.** The average pay in the education sector in 2024 was Rp 20.655 an hour, including staff who do not teach [@data-ilostat-api]. A two-hour visit with travel therefore competes with about 2 × Rp 20.655 = Rp 41.310 of average pay. Rina gets Rp 65.000 for one hour plus her travel. This does not prove that her fee is right. It is one check against a real number, with a known group and year.

## Common mistakes

1. You report a mean when a few high values pull it up. Give the median too.
2. You compare averages and hide the number of cases.
3. You trust a survey because it is large.
4. You read "not significant" as "no effect".
5. You stop a test on the first good day.
6. You say "cause" when you only saw two things move together.
7. You reward or punish after one unusual month.
8. You compare years before and after a change of source.

:::quiz
Q: Six fees are Rp 60.000, 70.000, 75.000, 80.000, 90.000 and 300.000. What are the mean and the median?
A: The mean is Rp 112.500 and the median is Rp 77.500. The median shows the usual fee better.
Q: Rina has 2 good ratings of 2. Another tutor has 100 of 101. Who comes first with the Wilson lower limit, and why?
A: The other tutor (95 % against 34 %). Two ratings say little, so Rina's range is very wide.
Q: Satisfied families answer a survey twice as often as others. Do more invitations fix the result?
A: No. The bias stays. More answers only make the wrong number look more precise. Two vaccine surveys with up to 250,000 answers a week were 14 and 17 points too high.
Q: Why should you not stop an A/B test on the first significant day?
A: Each look is another chance for a false winner. The real rate of false alarms becomes much higher than 5 %.
Q: Tutored pupils score higher. Name a confounder and how to deal with it.
A: Family income. Compare pupils within the same income group, or better, let chance decide who gets tutoring.
Q: A tutor had a very good month. What do you expect next month, and why?
A: A result closer to the average, because part of the good month was luck. This is regression toward the mean.
:::
