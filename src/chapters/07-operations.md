---
title: Operations and supply chain
part: biru
when: Tuesday, 15:20
moment: Rina rides to Dimas. At the office three chats wait for an answer, and another tutor has just cancelled her 16:00 lesson.
can:
  - work out how long families wait for an answer, from chats per hour, minutes per chat and staff
  - find the bottleneck of a process and say why other steps do not matter
  - explain the bullwhip effect and one way to make it smaller
  - size a reserve of standby tutor hours with the normal model
  - say why the order of visits matters and why the best order is hard to find
---
## Twenty minutes before the lesson

At 15:20 Rina rides her motorbike to Dimas. The lesson starts at 16:00. At the same moment, three things happen in the firm. Three families wait for an answer in the chat. A tutor in another part of town cancels her 16:00 lesson because her child is sick. And the staff member who answers chats must also find a replacement.

{{operations}} is the work of organising these steps, so that families get good service at a fair cost. This chapter looks at the firm as a flow of requests through steps. Some words first:

- {{capacity}} is the most work that a person or a team can do in a period.
- {{utilization}} is the share of capacity that is in use.
- {{throughput}} is the number of requests that pass through the whole process in a period.

An open textbook describes operations as the work that turns inputs into products and services, and manages that change [@operations-openstax-business-ch10]. It adds that service firms gain when their operating decisions consider customer satisfaction [@operations-openstax-business-ch10]. For a tutoring firm the inputs are tutor hours, staff time and travel. The output is a lesson that takes place, on time, with the right tutor.

The stock of a tutoring firm is tutor hours. A free hour on Tuesday at 16:00 is lost when Tuesday ends. Goods like this are {{perishable}}: you cannot store them for later. That makes tutoring different from a shop that can keep books on a shelf.

## Waiting in the chat

Chats do not arrive in a neat line. Some minutes bring three, and then nothing comes for ten minutes. A {{queue}} forms whenever requests arrive faster than people can answer them at that moment.

### A worked example

Say that 18 chats arrive in the busy hour after school, and each takes 5 minutes of work. Two people answer. All numbers are invented examples.

- The work in one hour is 18 × 5 = 90 minutes, which is 1.5 hours of chat.
- Two people give 2 hours in that hour.
- Utilization is 1.5 ÷ 2 = 75 %.

Three quarters busy sounds fine. But how long does a family wait? The answer needs a model of random arrivals.

Utilization is the arrival rate divided by the capacity to serve [@operations-mit-15-760-operations-management]. A course on operations shows the key fact: with random arrivals and random work times, waiting grows sharply as utilization comes near 100 % [@operations-mit-15-760-operations-management]. Waiting also grows when work times vary more [@operations-mit-15-760-operations-management].

### The Erlang C model

{{Erlang C}} is a classic formula for a queue with several people who serve. It assumes that requests arrive at random, that the time for each request is random, and that nobody gives up. Call a the work that arrives in one hour, in hours, and c the number of people. Then:

P(wait) = [a<sup>c</sup> ÷ c! × c ÷ (c − a)] ÷ [Σ<sub>k=0..c−1</sub> a<sup>k</sup> ÷ k! + a<sup>c</sup> ÷ c! × c ÷ (c − a)]

average wait = P(wait) × minutes per chat ÷ (c − a)

Here k! means 1 × 2 × … × k, and 0! = 1. This is a simple model, and the formula holds only when a is less than c.

With a = 1.5 and c = 2:

- The sum for k = 0 and 1 is 1 + 1.5 = 2.5.
- The last part is 1.5<sup>2</sup> ÷ 2 × 2 ÷ 0.5 = 1.125 × 4 = 4.5.
- P(wait) = 4.5 ÷ (2.5 + 4.5) = 64 %.
- Average wait = 0.64 × 5 ÷ 0.5 = 6.4 minutes.

Now add a third person. Utilization falls to 50 %. The chance to wait falls to 24 %, and the average wait to 0.8 minutes. One more person cuts the wait by about eight times.

A simulation gives the same lesson. The documentation of an open-source queue simulator models a bank with about 12 customers an hour, 10 minutes of service each and three servers [@operations-ciw-docs]. Over many runs the customers waited 5.62 minutes on average. A fourth server cut the wait to 0.79 minutes [@operations-ciw-docs]. The Erlang C formula gives 4.4 and 0.9 minutes for the same bank. Single simulated days varied from 1.6 to 7.5 minutes [@operations-ciw-docs], so one day of data says little.

The opposite also holds. Near 100 % utilization the wait grows without limit. A team that is always busy is not efficient. It is a team with a long queue.

:::widget queue

The same course lists findings on how people feel a wait. Time with nothing to do feels longer than time with something to do [@operations-mit-15-760-operations-management]. Uncertain and unexplained waits also feel longer [@operations-mit-15-760-operations-management]. A study of customer-service chats advises to keep waits short and to tell people how soon they will get an answer [@sales-nng-live-chat].

Inference: plan the chat team for the busy hour after school, not for the average of the day. Measure the minutes to the first answer each day. When a wait is unavoidable, say how long it will be. The previous chapter shows why these minutes matter for sales.

### Count two numbers, know the third

{{Little’s law}} links three averages of a stable process: L = λ × W [@operations-little-2011-anniversary]. L is the number of open requests, λ (lambda) the number of new requests per day, and W the days that one request stays open. It is a mathematical result, so it needs no survey. When you know two of the three numbers, you can calculate the third [@operations-little-2011-anniversary].

Example: 6 new requests for a tutor arrive each day, and each stays open for 2.5 days. Then 6 × 2.5 = 15 requests are open on an average day. If the firm cuts the time to 1.5 days, only 9 are open. Fewer open requests mean fewer families who wait and fewer messages that ask "any news?".

The law also works the other way. A team method called Kanban requires each team to control the number of work items in progress [@operations-kanban-guide]. By Little's law, fewer open items at the same flow mean less time for each item. Inference: if each staff member holds at most five open requests and finishes them before new ones, families get answers sooner.

Little's own paper gives a staffing example from a hospital. Ten patients arrive each hour, and one doctor treats 2.5 an hour, so the minimum is four doctors [@operations-little-2011-anniversary]. Because arrivals and treatment times vary, the planner in the example adds 10 % to 20 % above that minimum [@operations-little-2011-anniversary].

## The step that limits everything

A new family passes five steps: answer the chat, find a tutor, the tutor confirms, plan the first lesson, check the payment. Each step can handle a number of families a day.

The {{bottleneck}} is the step with the smallest capacity. It sets the throughput of the whole process. Say that the steps can handle 40, 12, 20, 25 and 30 families a day, and 18 new families arrive each day. Only 12 a day pass "find a tutor". Six a day pile up in front of it. After five days 30 families wait.

More capacity at another step changes nothing. A faster chat answer only makes the pile in front of the bottleneck grow faster. The hospital example in Little's paper makes the same point. If one kind of staff is short, it becomes the bottleneck, and extra staff of another kind stand idle [@operations-little-2011-anniversary].

:::widget bottleneck

What can raise the capacity of "find a tutor"? A ride-hailing firm gives one idea. It used to give each request at once to the nearest free driver [@operations-uber-matching]. Now it waits a few seconds and matches a group of requests together [@operations-uber-matching]. In its own picture the total wait falls from 11 to 8 minutes [@operations-uber-matching]. This is the firm's claim, not a study.

Inference: a family can usually wait a few hours for a tutor. Collect the requests and match them in groups, for example at 11:00 and at 17:00. A group match can give each tutor a set of nearby homes, instead of one home far away.

## The supply of tutors is a supply chain

A {{supply chain}} is the chain of steps that brings a product to the customer. A tutoring firm has a chain too. Families ask for hours. The firm asks tutors to keep hours free. And the firm recruits and trains new tutors. Each step has a delay. A new tutor needs weeks of search, an interview, a test and a first lesson with feedback.

Delays plus local forecasts cause a known problem. In the Beer Game, four players pass orders along a chain of beer: retailer, wholesaler, distributor and factory [@operations-mit-beer-game]. Each player sees only the orders of the next player, and deliveries take time [@operations-mit-beer-game]. Average team costs are about ten times the best possible result [@operations-mit-beer-game]. The peak order at the factory is on average more than double the peak at the retailer [@operations-mit-beer-game].

This growth of swings along a chain is the {{bullwhip effect}}. A small crack of the hand makes a large swing at the tip of the whip. An open textbook for small firms explains the cause [@operations-saylor-small-business-supply-chain]. Each level forecasts its own demand and keeps its own safety stock, so swings grow as they move up the chain. An operations course names the lags of information and of delivery as the source [@operations-mit-15-760-operations-management].

In tutoring it can look like this. Before the exams in May, requests rise by 10 %. The service team sees the rise and asks tutors to keep more hours free, a little more than needed, to be safe. The recruiting team sees many requests for hours and starts a large hiring round. When the hiring is done, the exams are over. New tutors wait without work, and some leave.

:::widget bullwhip

The usual cures are simple. Share the real requests of families with every team, not only the orders of the team before. Shorten the delays where you can [@operations-saylor-small-business-supply-chain]. Avoid large rounds: recruit a few tutors each month instead.

Inference: send the tutors a short weekly note with the real number of requests by subject and area. They then plan their free hours from facts, not from rumours.

## Standby tutors: a safety buffer

At 15:20 a tutor cancelled. Who teaches at 16:00? A firm needs a reserve of tutor hours for such moments. Inventory theory calls such a reserve {{safety stock}}: extra stock that prevents running out [@operations-king-safety-stock].

The basic formula is safety stock = Z × the {{standard deviation}} of demand [@operations-king-safety-stock]. The standard deviation measures how far the need usually lies from its average. Z sets the protection. Z = 0 covers 50 % of periods, Z = 1 covers 84 %, and Z = 1.65 covers 95 % [@operations-king-safety-stock]. A fixed rule such as "keep 10 % or 20 % extra" generally performs poorly [@operations-king-safety-stock].

These Z values come from the {{normal distribution}}, the bell curve. For a normal distribution about 0.27 % of values fall more than three standard deviations from the average by chance [@statistics-nist-handbook].

Worked example (invented numbers). On average, families need 10 replacement hours a week, with a standard deviation of 4.

- For 95 % of weeks: 1.65 × 4 = 6.6, so keep 10 + 7 = 17 standby hours.
- For 84 % of weeks: 1 × 4 = 4, so keep 14 hours.
- At Rp 15.000 for each standby hour, the step from 84 % to 95 % costs 3 more hours, or Rp 45.000 a week.

How much protection is worth it? A logistics course teaches the single-period model for goods that must be ordered before demand is known [@operations-mit-esd-260-logistics]. Its rule: order one more unit while the expected margin from selling it is larger than the expected loss of keeping it [@operations-mit-esd-260-logistics]. Standby hours are such goods. The model compares two costs: a standby hour that nobody needs, and the loss when a family gets no tutor. It keeps enough hours to cover this share of weeks: loss ÷ (loss + cost of a standby hour). This share is the {{critical ratio}}. With a loss of Rp 60.000 and a standby cost of Rp 15.000, the share is 60.000 ÷ 75.000 = 80 %.

:::widget buffer

Real needs are counts of hours. They can jump more than a bell curve allows, for example when many tutors are sick in the same week. Treat the normal model as a first guess and check it against your own weeks.

Inference: give standby tutors useful work while they wait, such as writing practice questions. Then a standby hour is not lost, its real cost falls, and a larger reserve becomes affordable.

## Routing: the order of the visits

On Saturday Rina teaches in five homes. She starts at home and returns at the end. In which order should she go? This is {{routing}}. An operations textbook separates two decisions: routing sets the path of the work, and scheduling sets the time of each step [@operations-openstax-business-ch10].

Five homes have 5 × 4 × 3 × 2 × 1 = 120 possible orders. A computer can try them all. Ten homes have 3,628,800 orders. The general problem is called the {{travelling salesman problem}}. Exact answers become slow very fast as the list grows, so real tools use clever search and accept a very good answer.

Open-source routing engines work on real roads. One of them offers services for a route, a table of travel times between many points, and a trip through several points [@bidding-osrm-docs]. Another can draw the area that a person reaches in a given time on a chosen kind of vehicle [@bidding-valhalla-docs]. That area is often far from a circle, because rivers and one-way roads cut it.

:::widget route

A related problem is the choice of who goes where. The assignment problem gives each task to one worker at the lowest total cost [@operations-ortools-assignment]. Free solvers handle it, and the cost can be travel time [@operations-ortools-assignment]. A batch of requests and a set of free tutors is exactly this problem.

Inference: when one tutor teaches several families in a day, check the order with a table of travel times. When the firm matches a tutor, prefer families that sit close together on the tutor's day. Travel time is unpaid time for the tutor, and long trips make tutors leave.

## When the tutor says no

In a marketplace both sides choose, so a tutor can refuse a request. On Airbnb, hosts refused 42 % of booking inquiries up to 2014 [@operations-fradkin-airbnb]. A refusal lowered the chance that the guest booked at all by 43 % to 70 % [@operations-fradkin-airbnb]. Most refusals came from calendars that were out of date and from hosts who screened guests [@operations-fradkin-airbnb]. In the model of the study, search that tracked real availability cut refusals by 59 % [@operations-fradkin-airbnb].

A freelance platform found a related problem. Employers often invited workers who had no time left [@operations-horton-seller-capacity]. So the platform let workers signal free capacity. Those who did got more invitations, refused fewer, asked a lower price and were hired more often [@operations-horton-seller-capacity]. Both are strong studies of large platforms.

A classic queue model adds a cheap trick. Each customer looks at d servers chosen at random and joins the shortest queue. Two choices instead of one give an exponential gain in waiting time. Three are only a constant factor better than two [@operations-mitzenmacher-two-choices]. This is mathematics checked by simulation.

Inference: ask tutors to keep free hours current each week. Lower the rank of a tutor who is full. Offer each request to two free tutors, not one at random.

## Checklists for routine steps

Some errors are slips: a step is forgotten because of hurry or tiredness. Others are mistakes in judgment, caused by a lack of skill [@operations-ahrq-checklists]. A {{checklist}} reduces slips, not mistakes [@operations-ahrq-checklists]. It also needs agreement on the right steps and leaders who support it, or people stop using it [@operations-ahrq-checklists].

Inference: use a short checklist for each first lesson and each change of tutor. For example: the family has the tutor's name and arrival time, the tutor has the address and the school level, and the payment is checked. Use training, not a checklist, for teaching skill.

## How strong is the evidence?

- Erlang C and Little's law are mathematical models [@operations-little-2011-anniversary]. They are exact when their assumptions hold. Real chats are less regular, and people give up when they wait, so measure your own numbers too. A simulation shows how much single days vary [@operations-ciw-docs].
- The Beer Game results come from many classes of students and managers [@operations-mit-beer-game]. It is a game, not a field study, but the same pattern appears in real chains.
- The safety stock formula is a standard tool from an article for practitioners [@operations-king-safety-stock].
- The matching example is a claim of a firm on its own page [@operations-uber-matching].
- The refusal and capacity results come from data of large platforms [@operations-fradkin-airbnb] [@operations-horton-seller-capacity].
- We found no source on the operations of home tutoring firms, or on standby tutors. All tutoring numbers here are invented examples.

## Common mistakes

1. You plan the team for the average hour and forget the busy hour after school.
2. You treat a fully booked team or a full tutor calendar as success, while waiting time grows.
3. You add capacity to a step that is not the bottleneck.
4. You react to each weekly change with a large hiring round.
5. You set the reserve as a fixed 10 % or 20 % without data [@operations-king-safety-stock].
6. You send a tutor to homes in the order in which the families booked.
7. You use a checklist for a problem of skill.
8. You show tutors whose calendars are full, and families collect refusals.

:::quiz
Q: 18 chats arrive in an hour, each takes 5 minutes, and two people answer. What is the utilization?
A: The work is 18 × 5 = 90 minutes, or 1.5 hours. Two people give 2 hours. Utilization = 1.5 ÷ 2 = 75 %.
Q: In the Erlang C example a third person cuts the average wait from about 6.4 to 0.8 minutes. Why is the effect so large?
A: The wait grows faster and faster as utilization nears 100 %. The third person moves the team from 75 % to 50 % busy, far from the steep part of the curve.
Q: Steps can handle 40, 12, 20, 25 and 30 families a day. Will a faster chat answer raise the number of families that start lessons?
A: No. The step with 12 a day is the bottleneck. Only more capacity there raises the flow.
Q: What is the bullwhip effect, and what makes it smaller?
A: Swings in orders grow as they move up a chain. Sharing the real demand with every team, shorter delays and smaller, regular orders make it smaller.
Q: Need for replacement hours averages 10 a week with a standard deviation of 4. How many standby hours cover about 95 % of weeks?
A: 10 + 1.65 × 4 = 16.6, so about 17 hours.
Q: Why is the best order of visits hard to find for many homes?
A: The number of orders grows very fast: 120 for 5 homes, 3,628,800 for 10. Tools use clever search instead of trying all orders.
:::
