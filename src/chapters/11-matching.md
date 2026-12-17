---
title: Matching and maps
part: abu
when: Tuesday, 15:30
moment: Rina rides her motorbike to the home of Dimas. Last week the system chose her from four tutors.
can:
  - say what makes a matching stable, and why the side that asks first gains
  - score tutors by price and ability on a fixed scale, and see why a rank among candidates misleads
  - explain why a travel-time area beats a circle on the map
  - list the risks of a match that no person checks first
---
Last Tuesday, Sari asked the tutoring marketplace for a mathematics tutor for Dimas. Four tutors were free at 16:00. They asked different fees and had different records. Two of them lived across the river. One week later, Rina rides to the lesson. Somebody, or something, chose her.

This chapter is about that choice. It has three questions. Who fits whom? How do we weigh price against ability? Who can really arrive in time? Each question has an old answer from economics or geography, and each answer has a trap.

All names, fees and towns in this chapter are invented examples.

## A market where both sides choose

In a shop, the price does most of the work. The shop does not care who buys the rice. A tutoring marketplace is different. Sari cares who teaches Dimas. Rina also cares whom she teaches: the distance, the grade, the hour. A market in which both sides choose their partner is a {{matching market}}.

The Nobel Prize of 2012 in economics went to Lloyd Shapley and Alvin Roth for work on such markets. The prize text notes that prices cannot do all the work in some markets. Schools may not charge fees, and money for organs is forbidden [@operations-nobel-2012-matching]. Our case is milder: prices exist, but the people still matter.

Roth later named three things that a marketplace must give to work well [@bidding-roth-2008-market-design]:

- {{Thickness}}: enough of the possible buyers and sellers must come to the same place.
- Low {{congestion}}: people need enough time to consider enough options and to arrive at good deals.
- Safety: to take part must be safe and simple. Otherwise people deal outside the market or play costly games.

Keep these three words in mind. Each design choice below helps one of them and can hurt another.

## Stable matching

Imagine four students and four tutors. Each person ranks the other side, best first. We want to pair them. What is a good pairing?

The answer of Gale and Shapley is a {{stable matching}}. A pairing is stable when no student and tutor would both prefer each other to the partners that they got [@operations-nobel-2012-matching]. A student and a tutor who do prefer each other form a {{blocking pair}}. A blocking pair is not only unfair. It is a pair that will leave the platform and agree privately.

Gale and Shapley also gave a method that always finds a stable matching. It is {{deferred acceptance}} [@operations-nobel-2012-matching]:

1. Each person on the asking side asks the first name on their list.
2. Each person on the other side holds the best offer so far and says no to the rest. "Hold" means "not yet yes".
3. Each person who got a no asks the next name on their list.
4. The steps repeat until nobody wants to ask again. Then every held offer becomes a yes.

The method has a surprise. It matters which side asks. The asking side gets a result that is better for it than any other stable matching. The other side gets its worst stable result [@operations-nobel-2012-matching]. Step through it below, then switch the side that asks.

:::widget stable

With the invented lists, the students who ask get on average their choice number 1.75 of 4. When the tutors ask, every tutor gets a first choice in four steps. The students then get on average their choice number 3.5. Both results are stable. They are simply good for different people.

The third method, first come first served, is what many small teams do by hand. Each family in the queue takes the best free tutor. It is fast, but it leaves a blocking pair: Citra and Sigit prefer each other to the partners they got.

The idea works at scale. The United States has matched new doctors to hospitals through a central match since the 1950s. Roth found that the match worked because its results were stable. Its redesign, in use since 1997, matches more than 20,000 positions each year [@operations-nobel-2012-matching].

Inference: a small tutoring marketplace does not need to run the full method for each request. But it should know what a blocking pair is. A blocking pair in our market is a family and a tutor who meet through us and then deal without us. Economists call this {{leakage}}. Tutoring is one of their examples, because the same two people meet again and again [@business-hagiu-wright-leakage-2024]. The same authors advise that the first defence is a real benefit beyond the introduction, such as safe payment [@business-hagiu-wright-leakage-2024].

## Posted price or auction

There are two ways to set the fee of a tutor. In an {{auction}}, tutors bid for each student, and the lowest suitable bid wins. With a {{posted price}}, each tutor states a fee in advance, and the platform ranks the tutors.

Online markets moved from the first to the second. Einav and co-authors studied eBay. Auctions were very popular in the early days, but today most sellers post a price [@bidding-einav-2018-auctions-posted-prices]. Their model explains the choice as a trade-off. An auction discovers the price through competition. A posted price is more convenient. In their data, auction listings sold at a discount but with a higher chance of sale [@bidding-einav-2018-auctions-posted-prices].

Inference: a family that wants a tutor by Tuesday values convenience. A tutor who teaches every week also values a fee that does not change each time. A standing fee for each tutor, with a ranking by the platform, fits this market better than a live auction for each student.

## One score from price and ability

A ranking needs one number for each tutor. But we care about two things: the fee and the ability. A {{scoring rule}} turns both into one score. Economists study {{scoring auction|scoring auctions}}, in which suppliers offer a price and a quality, and the buyer ranks the offers with a known rule. Asker and Cantillon report that such auctions do better than several common alternatives, such as price-only auctions with a minimum quality [@bidding-asker-cantillon-2008].

Here is a simple rule. Give each tutor an ability index from 0 to 100. Put the fee on a {{fixed scale}}. A fee of Rp 50.000 per hour gets the fee value 1. A fee of Rp 90.000 gets 0. Then:

score = w × ability / 100 + (1 − w) × fee value

The weight w says how much ability counts. Take w = 0.6 as an example.

**Worked example.** Rina has ability 80 and asks Rp 75.000 for the hour. Sigit has ability 65 and asks Rp 60.000.

- Fee value of Rina: (90.000 − 75.000) / (90.000 − 50.000) = 15.000 / 40.000 = 0.375.
- Score of Rina: 0.6 × 0.80 + 0.4 × 0.375 = 0.48 + 0.15 = 0.63.
- Fee value of Sigit: (90.000 − 60.000) / 40.000 = 0.75.
- Score of Sigit: 0.6 × 0.65 + 0.4 × 0.75 = 0.39 + 0.30 = 0.69.

Sigit comes first. Rina is 15 ability points better, but she asks Rp 15.000 more. How much is Rp 15.000 worth in ability points? The whole fee range is worth (1 − w) / w × 100 = 0.4 / 0.6 × 100 = 66.7 points. Rp 15.000 is 15.000 / 40.000 = 0.375 of the range, so it is worth 0.375 × 66.7 = 25 points. Rina has 15 points more, but needs 25. If Rina asks Rp 65.000, her fee value becomes 0.625. Her score becomes 0.48 + 0.25 = 0.73, and she comes first. That is the fee she asks in the rest of this reading.

This trade-off is the heart of the rule. Say it in rupiah to the tutors: "With these weights, Rp 10.000 is worth 16.7 ability points."

### A fixed scale against a rank among candidates

There is a tempting second way to make the fee value. Compare each tutor with the other candidates of the same request. The cheapest gets 1, the dearest gets 0, and the others get their {{percentile rank}}. This feels fair. It is a trap.

A rank depends on who else is in the list. Add one new candidate, and the ranks of the others move, although their fees did not change. Decision science calls this a {{rank reversal}}: the order of two options changes when another option comes or goes [@bidding-rank-reversal]. Belton and Gear found it in 1983 in a well-known decision method [@bidding-rank-reversal].

Try it. In the default case, the rank method puts Sigit before Rina. Now let Wati join, with ability 70 and a fee of Rp 55.000. Wati is cheaper than Sigit and better than Sigit, so she pushes Sigit down on both ranks. Rina loses less. The rank method now puts Rina before Sigit. Nothing about Rina or Sigit changed.

:::widget score

On the fixed scale, a score depends only on the tutor. A tutor can then understand it, and the platform can explain it: "your score is 0.63 because of your fee and your index". With a rank, the honest answer is "it depends on who else was free that day".

Inference: use fixed bounds for the fee scale, for example one range for each school level. Publish the bounds and the weights to the tutors. Change them rarely, and keep a record of each change.

## What does "ability" measure?

The score is only as good as the ability index. What predicts good teaching? Here the evidence is uncomfortable.

Teachers differ a lot. Take New York City. Students of a teacher in the top quarter learned more in one year than students of a teacher in the bottom quarter. The gap in mathematics was 33 percent of a standard deviation [@bidding-kane-rockoff-staiger-2008]. A {{standard deviation}} here is a unit for the spread of test results.

But papers explain little of that difference. In the same study, the gaps between teachers with different kinds of certificates were only 1 to 3 percent of a standard deviation [@bidding-kane-rockoff-staiger-2008]. The authors put it simply: certification status matters little for student learning [@bidding-kane-rockoff-staiger-2008]. Indonesia gives a direct test. A national policy doubled the base pay of certified teachers. In a randomised test across 360 schools, student learning did not improve, and the study rules out effects as small as 0.05 standard deviations [@bidding-de-ree-2018-double-for-nothing]. That study is about pay, not about how teachers were chosen, but it shows that a certificate alone did not mark better teaching.

Some signals do help. In North Carolina, experience, test scores and a regular licence each had a positive effect, larger in mathematics than in reading [@bidding-clotfelter-ladd-vigdor-2007]. Early experience matters most: students of third-year teachers scored 6 percent of a standard deviation higher in mathematics than students of first-year teachers [@bidding-kane-rockoff-staiger-2008].

Tutoring itself works. A review of 96 randomised studies found a pooled effect of 0.37 standard deviations [@bidding-nickow-2020-tutoring]. That moves a middle student from rank 50 to nearly rank 66 of 100 [@learnhow-jpal-tutoring-review]. Who tutors matters. Teachers reached 0.50 and trained school staff 0.40. Volunteers reached only 0.21 and parents 0.23 [@bidding-nickow-2020-tutoring].

How strong is this evidence? The New York and North Carolina results are large studies with school data. The Indonesian result is a randomised experiment. All of them are about school teachers, not private home tutors. No study in this reading measures home tutors in Indonesia.

Inference: give certificates and university names a small weight. Give the most weight to what the platform can measure over time. Examples are families that continue after the first month, and progress on the same practice tests. A new tutor has no history, so give a neutral start value, not zero. Otherwise new tutors never get a first student. This is the {{cold start}} problem.

## Offer a choice of two

Should the family see one tutor, two, or ten? A famous study from the year 2000 put out 6 or 24 jams for shoppers to taste. It is often cited as proof that more options stop people from choosing [@operations-chernev-2015-overload]. Later reviews disagree about how general this is. A review of 50 experiments found a mean effect of {{choice overload}} of virtually zero, its abstract says. We read only that abstract [@bidding-scheibehenne-2010-choice-overload]. A later review of 99 observations from 7,202 people found a significant effect, but only under certain conditions. Examples are a complex set of options, a hard task and unclear wishes [@operations-chernev-2015-overload].

Inference: offer two tutors. Do it for clarity and for a fair spread of students among tutors, not because science proved that two is best. For a tired parent on a phone, two clear cards with fee, distance and record are easy to compare. Two also limits {{congestion}}: each tutor gets fewer requests to answer.

A ranking also hands out attention. Singh and Joachims argue that a ranking has a duty to the items that it ranks, not only to its users [@bidding-singh-joachims-2018]. Inference: with fixed scores, the same top tutor wins every request in an area until she is full. Spread the {{exposure}}. Cap the new students for each tutor each week, or break near-ties at random.

## A floor under the fee

What stops tutors from cutting fees to win? A minimum fee, a {{price floor}}. Horton tested floors in an online labour market. Random job posts got a minimum hourly wage. The wages of hired workers rose a lot. Hiring fell somewhat, and hours worked fell a lot. Employers chose more productive workers [@bidding-horton-price-floors].

Inference: a minimum fee protects tutors and the quality of the market. It can also cut the number of matches where tutors are few. Watch the share of requests that get two offers, area by area.

## Few tutors at the start

At the start, the market is thin. A thin market fails in its own way. A study of ride-hailing describes this; we read only its abstract [@bidding-castillo-wild-goose-chase]. When free drivers are too few, the app sends them to far customers. Long pick-up trips take cars off the road, and fewer drivers come. The authors call it a wild goose chase.

The same can happen to tutors. Few tutors means long rides. Long rides mean tired tutors who quit. Inference: start in a small area, and grow when each area has enough tutors for two offers. Thickness first, then size.

## Travel time, not distance

Rina lives 5 km from Dimas in a straight line. But the river between them has only two bridges. On the roads, her ride takes 28 minutes. Another tutor lives 7 km away on the same side of the river, and arrives in 20.

A circle on the map is the wrong tool. The right tool is an {{isochrone}}: the area that a person can reach in a given time on the real roads. Valhalla is an open-source routing engine. It searches outward from the start point and marks a grid with travel times. Then it draws the contours [@bidding-valhalla-docs]. Its isochrone service takes up to four contours by default, each with a time in minutes [@bidding-valhalla-docs]. One option matters for us. With reverse set to true, the area shows from where a person can reach the location in the time [@bidding-valhalla-docs]. The tutor travels to the student, so that is the right direction.

:::widget reach

In the default case, several tutors inside the circle cannot arrive in 30 minutes, because they live across the river. Close one bridge, and the gap grows.

Engines differ in what they offer. Valhalla has a motor scooter model with a default top speed of 45 km/h [@bidding-valhalla-docs]. Openrouteservice has profiles for cars, trucks, bicycles, walking and wheelchairs, but none for a motorcycle [@bidding-ors-docs]. OSRM, another engine, has no isochrone service at all [@bidding-osrm-docs]. GraphHopper has one, with a reverse option, and a motorcycle model [@bidding-graphhopper-docs]. The road map of Indonesia from OpenStreetMap is a file of about 1.6 GB [@bidding-geofabrik-indonesia].

In code, the last step is simple. A {{point in polygon}} test says if the home of a tutor lies inside the area [@bidding-turf-pip-distance]. With many tutors, a grid of hexagon cells such as H3 can filter first, and the exact test runs only on the rest [@bidding-h3-docs].

Inference: in Indonesian towns most tutors ride small motorbikes. Test the speed model of your engine on ten real rides before you trust it. Keep the straight-line distance only as a fallback when the engine is down, and say so on the screen.

## Nobody checks the pair first

In a small team, a person often reads each request and picks the tutor. An automatic match is faster and cheaper. It also removes the person who would notice that something is odd. In the terms of Roth, the market must stay safe and simple to take part in [@bidding-roth-2008-market-design].

Inference: put hard rules before the score. A tutor who does not teach the subject, the grade or the hour is never a candidate, whatever the score. Ask both sides to confirm. Make the first week easy to undo, without blame, for the family and the tutor. Then watch a few numbers each week. Examples are the share of matches that end in the first two weeks, complaints per hundred lessons and ride times. A sudden change in any of them is a reason for a person to look.

## Common mistakes

- To rank tutors by their rank among today's candidates. Use a fixed scale.
- To treat certificates as ability. The evidence says they predict little.
- To give new tutors an ability of zero. They never get a first student.
- To draw a circle and call it "30 minutes". Rivers, bridges and one-way streets change the answer.
- To show the same top tutor to every family. Exposure needs a cap.
- To match by hand in queue order and to ignore blocking pairs. They become leakage.
- To change the weights often and quietly. Tutors then cannot trust the score.

:::quiz
Q: What is a blocking pair, and why does a marketplace fear it?
A: A student and a tutor who both prefer each other to the partners that they got. They have a reason to leave their matches and deal privately, outside the platform.
Q: In deferred acceptance, which side gains from asking first?
A: The asking side. It gets a stable result that is better for it than any other stable matching, and the other side gets its worst stable result.
Q: With score = 0.6 × ability / 100 + 0.4 × fee value and a fee scale from Rp 50.000 to Rp 90.000, how many ability points is Rp 10.000 worth?
A: The whole range is worth 0.4 / 0.6 × 100 = 66.7 points. Rp 10.000 is a quarter of the range, so it is worth about 16.7 points.
Q: Why is a rank among candidates a bad fee scale?
A: A new candidate can change the order of two others, although their fees and abilities did not change. That is a rank reversal. A fixed scale gives each tutor a score that depends only on that tutor.
Q: Why is a travel-time area better than a circle for "within 30 minutes"?
A: The circle ignores roads, rivers, bridges and slow streets. The isochrone follows the real road network, so it shows who can really arrive in time.
Q: Name two checks that replace a person who reads each match first.
A: For example: hard rules for subject, grade and hour before any score; confirmation by both sides; an easy undo in the first week; weekly numbers such as matches that end in two weeks.
:::
