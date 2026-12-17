---
title: Indonesia in numbers
part: akhir
when: Tuesday, 18:00
moment: The lesson is over. Dimas is one of about 14 million pupils in lower secondary school, and Sari is one of millions of parents who decide what an hour of help is worth.
can:
  - read a chart and say who measured the number and how it reached this page
  - turn rupiah of an old year into rupiah of today with the price index
  - say why nominal wages and real wages tell different stories
  - name the limits of each series before you use it in a plan
---

## An everyday situation

At 18:00 the lesson is over. Rina rides home. Sari looks at the bank app and asks herself whether Rp 100.000 for an hour is a lot. Dimas is in grade 9 and thinks about senior high school.

Each of these thoughts rests on a number about the whole country. How many children are there, and is the number growing? How many go to secondary school? What does a normal worker earn? How fast do prices rise? How well do Indonesian pupils learn mathematics?

This chapter shows those numbers as charts of real data. Every chart has a source. Every chart also has a short story of how the number got here: who counted it, who published it, and how we copied it. That story matters, because a number is only as good as the path that brought it.

## How to read a number

A number needs six things before you can use it. They are the value, the unit, the place, the year, the source, and the date when somebody read it. Without them, you cannot compare a figure from 2015 with one from 2025.

Most numbers in this chapter pass through three hands. A national office counts or surveys. An international body collects the figures from many countries and checks them. Then a data service publishes them. We read each number from that service: an {{API}}, a file in a public repository, or a table in a report.

Two words help. A {{series}} is a list of values of one measure over time. A {{break in series}} is a point where the method changed, so the values before and after do not compare well.

Each chart below says where it comes from. A dashed line means that nobody checked the number in the source itself.

## People: fewer children

:::chart idn-children-0-14

The World Bank counts children aged 0 to 14. Indonesia had about 67.1 million in 2005. The number peaked at about 71.1 million in 2019 and fell to about 69.3 million in 2025 [@economy-wb-data].

How the number got here: the statistics office of Indonesia (BPS) counts people in censuses and surveys. The United Nations and the World Bank turn these counts into yearly estimates. We read the values from the open World Bank API, last updated on 11 November 2026 [@economy-wb-data]. The values between censuses are estimates, not counts.

The fall since 2019 is about 1.8 million children, or 2.6%. It is small, but it has a direction.

Inference: the number of school-age children in Indonesia will not grow. A tutoring business grows by winning a larger share of families or by serving more hours, not by riding a wave of new children.

## Pupils: more of them stay in school

:::chart idn-pupils-primary+idn-pupils-lower-secondary+idn-pupils-upper-secondary

The UNESCO Institute for Statistics counts pupils by level. Primary school had about 28.8 million pupils in 2026, almost the same as in 2000 [@data-uis-api]. Lower secondary school (SMP and MTs) grew from 9.4 million to 14.4 million. Upper secondary school (SMA, SMK and MA) grew from 5.3 million to 13.3 million [@data-uis-api].

How the number got here: schools report their pupils to the education ministries. The ministries send the totals to UNESCO. We read them as JSON from the public UIS API [@data-uis-api]. The source gives the same value for upper secondary in 2022 and 2023, which looks like a copy, not a new count.

A second view comes from a scrape of the public school portal of the education ministry, Dapodik. In a 2026 snapshot, SMP schools had about 10.1 million students [@data-dapodik-scrape-2026]. That is less than the UIS figure. The reason is known: the scrape leaves out madrasah, which belong to the ministry of religious affairs [@data-dapodik-scrape-2026].

:::chart dapodik-2026-students-indonesia

The lesson: two good sources can differ because they count different schools. Read the definition before you compare.

So the growth is not in the number of children. It is in the number of children who stay in school longer. That is where the demand for help with exams comes from.

## Who buys tutoring

:::chart idn-tutoring-buyers-by-fifth-2012

A study used the national household survey Susenas of 2012. It had 66,234 observations of households with children at school [@economy-demand-tutoring-idn-2017]. Only about 7% of them spent money on private tutoring [@economy-demand-tutoring-idn-2017]. The richest fifth of households made up 35.8% of the buyers. The poorest fifth made up 12.4% [@economy-demand-tutoring-idn-2017].

How the number got here: BPS ran the survey. The authors of the study analysed it and printed the shares in a table. We read the total row of that table [@economy-demand-tutoring-idn-2017].

This is old data. We found no newer source with the same split that we could open. Treat it as the shape of demand, not as today's size.

## The internet: most people are online

:::chart idn-internet-users

In 2010, about 10.9% of people in Indonesia used the internet. In 2024 it was 72.8% [@data-owid-grapher].

How the number got here: the International Telecommunication Union collects national surveys and estimates. The World Bank publishes them as an indicator. Our World in Data republishes that indicator as a chart, and we downloaded its data file [@data-owid-grapher]. So this number passed through four hands. Each hand can round or revise.

Inference: an app and a chat are the normal way for most families to reach a tutoring service. But about a quarter of people were still offline in 2024. A phone number and a human answer still matter.

## Wages: what a normal worker earns

:::chart idn-earnings-mean-monthly+idn-earnings-median-monthly

The International Labour Organization publishes the earnings of employees in Indonesia. In 2024 the {{mean}} monthly earnings were Rp 2.861.252. The {{median}} was Rp 2.302.539 [@data-ilostat-api].

The mean is above the median because a few people earn very much. Half of all employees earn less than the median.

How the number got here: BPS asks workers about their pay in the labour force survey, Sakernas. The ILO collects the results and publishes them. We downloaded the CSV file from the ILO data service [@data-ilostat-api]. The source marks a break in series in 2008, 2013 and 2021, so a jump in those years can come from a new method. The values are in rupiah of each year, not corrected for price changes [@data-ilostat-api].

Education changes pay. In 2024, employees with only lower secondary education earned Rp 2.142.985 a month on average. Employees with a bachelor's degree earned Rp 4.469.686 [@data-ilostat-api]. This is a comparison of groups, not proof that the degree caused the difference.

A worked example with the running numbers of this reading, which are invented. Rina gets Rp 65.000 for an hour. If she teaches 40 hours a month, she earns 40 × Rp 65.000 = Rp 2.600.000. That is about 91% of the mean monthly earnings of an employee in 2024. But Rina also pays for her own travel and preparation time, and she has no paid leave.

## Prices: what a rupiah is worth

### The price index

:::chart idn-fp-cpi-totl

The {{consumer price index}} (CPI) measures the price of a fixed basket of goods and services that households buy. This series sets 2010 = 100. In 2015 the index was 132.3. In 2025 it was 176.0 [@data-wdi-macro].

How the number got here: BPS collects prices in many cities each month. The World Bank publishes a yearly average as an index. We read it from a public mirror of the World Development Indicators on GitHub [@data-wdi-macro].

### A worked example: the rupiah time machine

Sari paid Rp 100.000 for an hour in 2015. What is that in rupiah of 2025?

Value in 2025 = Rp 100.000 × CPI 2025 ÷ CPI 2015 = Rp 100.000 × 176.0 ÷ 132.3 ≈ Rp 133.000.

So a price that stayed at Rp 100.000 from 2015 to 2025 became about 25% cheaper in real terms: 100 ÷ 133 ≈ 0.75.

### Real wages

The same method separates two stories about wages. From 2015 to 2024 the mean monthly earnings rose from Rp 1.818.033 to Rp 2.861.252 [@data-ilostat-api]. That is 57% more rupiah. Prices rose by 172.7 ÷ 132.3 ≈ 1.31, so 31% [@data-wdi-macro].

Real growth = 1.574 ÷ 1.306 ≈ 1.205.

So the {{real wage}}, the wage after inflation, rose by about 20% in nine years, not by 57%. Note also the break in series in 2021, which can affect the comparison.

### Inflation each year

:::chart idn-inflation-annual

{{Inflation}} is the rise of the price level, usually in percent per year. Indonesia had 10.5% in 2005 and 13.1% in 2006. Since 2016 the yearly rate has stayed below 5%. In 2025 it was 1.9% [@economy-wb-data].

:::chart idn-inflation-monthly-2026

In 2026, Bank Indonesia reported a rate between 2.4% and 4.8% for each month against the same month a year before [@economy-bi-indicators]. The yearly average and the monthly rate measure different things. Do not mix them in one calculation.

Inference: a tutor fee that stayed the same through 2023, 2024 and 2025 lost about 7% of its value. Tutors feel this. Plan a review of fees once a year, and show the price index when you explain it.

## Growth of the economy

:::chart idn-gdp-growth

{{GDP}} (gross domestic product) is the value of all goods and services that a country produces in a year. Its growth rate shows how fast the economy expands, after inflation. Indonesia grew by about 5% a year in most years since 2005. In 2020, the year of the pandemic, it shrank by 2.1%. In 2025 it grew by 5.1% [@economy-wb-data].

How the number got here: BPS computes the national accounts. The World Bank publishes them through its API, where we read them [@economy-wb-data].

:::chart idn-growth-projection-wb

The World Bank's December 2026 report projects growth of 5.3% for 2026, 5.2% for 2027 and 5.3% for 2028 [@economy-wb-iep-2026]. A projection is a forecast with a model. It is not a measure, and later reports often change it.

GDP per person in 2025 was about Rp 83.4 million a year, in prices of that year [@data-wdi-macro]. That is about Rp 6.9 million a month for each person, including children. It is much higher than the mean wage, because GDP also includes profits, taxes and the value of things that firms make, not only pay.

## Education results: the learning gap

:::chart pisa-math-idn+pisa-math-oecd_a23

{{PISA}} is a test of 15-year-old pupils that the OECD runs every few years. Dimas is 15, so this is his age group.

Indonesia scored 360 in mathematics in 2003 and 364 in 2025 [@data-pisa-trend-2025]. The best result was 391 in 2006. The average of 23 OECD countries fell from 502 to 469 over the same years [@data-pisa-trend-2025]. So the gap closed from about 142 to about 106 points, mostly because the OECD average fell.

How the number got here: the OECD tests a sample of pupils in each country and publishes the results in annex tables. A researcher copied these tables into a data file for a replication study. We read that file on GitHub [@data-pisa-trend-2025]. So the path has one extra hand that is not an official body. We checked that its values form a sensible series, but we did not compare each value with the OECD annex.

:::chart pisa-reading-idn

Reading tells the same story: 371 in 2000, a high of 402 in 2009, and 365 in 2025 [@data-pisa-trend-2025].

A PISA score has no simple meaning in grades or months. But a gap of about 100 points is large. It means that most Indonesian 15-year-olds work below the level that the average pupil in rich countries reaches.

Inference: there is a large need for help with the basics of mathematics and reading. The market is not only for exam tricks. It is for pupils who have missed the foundations.

## How strong are these numbers?

The strongest numbers here come from official offices through official services: the World Bank API, the UIS API and the ILO data service. Their weak points are estimates between censuses, changes of method, and revisions.

Two series pass through a private hand: PISA scores copied by a researcher, and school counts from a scrape of a public portal. They are useful, but each step adds a chance of error. The tutoring data is from 2012.

Several numbers that would help a tutoring business were not found in a form that we could open and check. They include the national share of pupils who take courses or tutoring today, household spending on tutoring alone, and the pay of tutors.

## Common mistakes

- You compare rupiah of 2015 with rupiah of 2025 without the price index.
- You read a mean wage as the wage of a normal person. Half of employees earn less than the median, and the median is lower.
- You compare two counts of pupils that count different schools.
- You read a jump in a series as a real change, and it is a break in series.
- You treat a projection as a fact.
- You use a 2012 share of buyers as today's market size.
- You cite the website that showed the chart, not the office that counted the number.

:::quiz
Q: Sari paid Rp 100.000 for an hour in 2015. The price index was 132.3 in 2015 and 176.0 in 2025. What is that amount in rupiah of 2025?
A: Rp 100.000 × 176.0 ÷ 132.3 ≈ Rp 133.000.
Q: Mean monthly earnings rose by 57% from 2015 to 2024, and prices rose by 31%. By how much did real earnings rise?
A: 1.574 ÷ 1.306 ≈ 1.205, so by about 20%.
Q: Why does the 2026 Dapodik count of SMP students show fewer pupils than the UNESCO count of lower secondary pupils?
A: The Dapodik scrape leaves out madrasah, which another ministry runs. The two sources count different schools.
Q: Why is the median wage lower than the mean wage?
A: A few people earn very much, and they pull the mean up. The median is the middle value, so half of employees earn less than it.
:::
