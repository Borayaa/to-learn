---
title: Ads and automation
part: abu
when: Tuesday, 17:10
moment: After the lesson, Sari scrolls her phone. An ad of the tutoring marketplace shows a mathematics tutor and the price of a package.
can:
  - explain how an ad auction ranks ads and sets the price of a click
  - set up automated campaigns with a budget, limits and a human approval
  - tell conversions that a platform reports from conversions that the ads caused
  - plan a simple test by region
  - follow the main rules for ads that can reach people under 18
---
Three months ago, Sari searched for "math tutor" on her phone. An ad of the tutoring marketplace was at the top. She tapped it, read the page and wrote to customer service. Today she sees another ad from the same marketplace, this time in a social app.

For the marketplace, each of these moments has a price. Who decided that its ad came first? What did the tap cost? And the hard question: would Sari have found the marketplace without the ad? Her neighbour had told her about it the week before.

All prices, bids and counts in this chapter are invented examples, unless a source is named.

## How an ad auction works

A search page has a few places for ads. Many advertisers want them. The platform sells the places in an {{ad auction}} that runs again for each search, in a fraction of a second.

Each advertiser states a {{bid}}: the highest price that it will pay for one click. In the classic search auction, the highest bid gets the top place. Each winner pays the bid of the advertiser below it, not its own bid. Economists call this the {{generalized second-price auction}} [@marketing-edelman-gsp-2007].

Edelman, Ostrovsky and Schwarz give an example. Two ad places get 200 and 100 clicks an hour. Three advertisers value a click at $10, $4 and $2. If all bid their true value, the two winners pay $800 and $200 an hour [@marketing-edelman-gsp-2007]. The authors also show a surprise. In this auction, a bid of your true value is not always your best bid [@marketing-edelman-gsp-2007].

Platforms do not rank by the bid alone. Varian describes how Google ranks ads by the product of an ad quality measure and the bid [@marketing-varian-position-auctions-2007]. The {{quality score}} estimates how likely people are to click the ad and to find the page useful. So a better ad can win a higher place with a lower bid.

The price follows the same logic. A winner pays just enough to keep its place: the rank score of the next ad, divided by its own quality. A platform also sets a {{reserve price}}, a minimum for any click.

**Worked example.** Three advertisers want two places for "math tutor".

| Advertiser | Bid for a click | Quality | Bid × quality |
| --- | --- | --- | --- |
| Our marketplace | Rp 2.500 | 7 | 17.500 |
| Study app | Rp 2.000 | 8 | 16.000 |
| Course chain | Rp 3.000 | 5 | 15.000 |

The course chain bids the most, but it gets no place. Our marketplace comes first. It pays 16.000 / 7 = Rp 2.286 for a click, not its bid of Rp 2.500. The study app pays 15.000 / 8 = Rp 1.875.

Now follow the money to Sari. Suppose 100 clicks cost 100 × Rp 2.286 = Rp 228.600. Suppose 1 click in 20 ends in a registration. That is 5 registrations, at Rp 228.600 / 5 = Rp 45.720 each. Sari pays Rp 100.000 for an hour, and Rina gets Rp 65.000. The marketplace keeps Rp 35.000 per hour before its other costs. So one registration pays back its ad cost after about 1.3 lessons. That is true only if the ad caused the registration. Hold that thought.

:::widget auction

Raise the quality of your ad and lower the bid. You can keep the first place and pay less. The quality of the ad and of its page is a lever that money cannot simply replace.

## Automation: the platform bids for you

Today an advertiser rarely sets a bid for each search. The platforms sell automated campaigns. The advertiser gives a goal, a budget, the places and the creative material. The system then chooses the audience, the places and the bids.

On Google, a Performance Max campaign takes an {{asset group}}: texts, images, logos and videos on one theme. Google combines them into ads for Search, YouTube, Gmail, Maps and other places [@marketing-google-pmax-asset-groups]. If text customization stays on, Google AI may write new texts itself when it predicts better results [@marketing-google-pmax-asset-groups]. On Meta, a campaign counts as Advantage+ only when three settings are on: campaign budget, audience and placements [@marketing-meta-advantage-plus-api]. Automatic placement is the default in the API [@marketing-meta-advantage-plus-api].

Inference: with automation, the advertiser no longer controls bids. It controls the goal, the budget, the limits, the material and what the system may write by itself. A marketplace that must stand behind each claim should switch off texts that the platform writes, or read each one.

## Budgets, limits and approval

Software can create and change campaigns through the API of each platform. This is powerful and dangerous. One wrong number can spend a month of budget in a day.

The platforms gate this access. Google gives access levels to a cloud project. The Explorer level allows 2,880 operations a day on live accounts, Basic allows 15,000, and Standard has no daily limit [@marketing-google-ads-access-levels]. Standard needs a manual audit of about 10 business days [@marketing-google-ads-access-levels]. On Meta, Full access needs at least 500 calls in the last 15 days and an error rate under 15 percent [@marketing-meta-api-access].

The units are a trap. Google stores a budget in {{micros}}: 50,000,000 micros are 50 units of the account currency [@marketing-google-ads-python]. A program that forgets this can multiply a budget by a million. The official example creates each new campaign as paused, so that no ad shows before a check [@marketing-google-ads-python]. Meta offers a mode that checks a write without making it [@marketing-meta-business-sdk].

Inference: build automation with rules and limits.

1. A person approves each new campaign and each rise of a budget, in rupiah, on one screen.
2. The program creates each campaign paused. It reads the campaign back and compares the budget, in the unit of the platform, with the approved rupiah amount.
3. Only then does it switch the campaign on.
4. A hard cap in the program stops any budget above a set limit, whatever the approval says.
5. A daily check compares the real spend with the plan. A big difference pauses the campaign and alerts a person.
6. After a failed call, the program never repeats a create by itself. A timeout can hide a success. It reads the state first.

The claims in the ad need rules too. Google forbids ads that present an improbable result as the likely outcome, even when that result is possible [@marketing-google-unreliable-claims]. Inference: never promise a rank at school or a passed exam. Show what the tutor does, the price and the first free meeting.

## Reported against caused

Each platform reports {{conversion|conversions}}: registrations that came after a click or a view of an ad. This is {{attribution}}. It says which ad came before the registration. It does not say that the ad caused it.

A link can carry tags that tell where a visitor came from, for example utm_source and utm_campaign [@marketing-google-utm-ga4]. Tags make the reports cleaner. They still show only the path, not the cause.

The question that matters is {{incrementality}}: how many registrations would not exist without the ads? The answer needs an experiment.

The evidence is sobering. eBay stopped its ads on searches for its own name. Free search results brought back 99.5 percent of the clicks [@marketing-blake-nosko-tadelis-2015]. In a wider test, eBay switched off its other search ads for a random part of its traffic. The estimated return was −63 percent, with a 95 percent range from −124 to −3 percent [@marketing-blake-nosko-tadelis-2015]. The authors add a limit: eBay is famous, and the result may not hold for small and new firms [@marketing-blake-nosko-tadelis-2015].

At Facebook, Gordon and co-authors compared 15 large experiments with common methods that use no experiment. In half of the studies, the methods missed the true effect by a factor of three [@marketing-gordon-facebook-2019]. In one study, the experiment showed a lift of 2.4 percent, and the closest method said 1,306 percent [@marketing-gordon-facebook-2019]. Their explanation: the ad system shows ads to people who would probably buy anyway [@marketing-gordon-facebook-2019].

These are strong studies: large, randomised and published. They come from large firms in the United States. A small tutoring marketplace in Indonesia may differ, but no study in this reading shows that it does.

**Worked example.** A month of ads costs Rp 6.000.000. The platform reports 120 registrations, so each costs Rp 50.000. Suppose 60 percent of these families would have come anyway, through friends or search. Then the ads caused 120 × 0.4 = 48 registrations. One caused registration costs Rp 6.000.000 / 48 = Rp 125.000. With Rp 35.000 kept per lesson, that is about 3.6 lessons to pay back, not 1.4.

:::widget caused

Move the share that would come anyway. The reported cost stays the same. The true cost changes a lot. Then shorten the test. With few weeks, the range around the estimate includes zero, and the test cannot tell the effect from chance.

## How to test what the ads cause

The clean method is a {{holdout}}: a random group that sees no ads. The difference between the groups is the effect of the ads. A person-level holdout needs help from the platform.

A small business can run a {{geo experiment}} instead. Switch the ads off in some regions and keep them on in others, then compare registrations. GeoLift, an open tool from Meta, builds the comparison from a weighted mix of the regions without ads. Its guide recommends at least 25 periods of data before the test and 20 or more regions [@marketing-geolift]. It advises a test of at least 15 days with daily data, or 4 to 6 weeks with weekly data [@marketing-geolift]. Meta itself says that a test by person is stronger when it is possible [@marketing-geolift]. GeoLift moved to a legacy repository, and its creator continues it as causewise [@marketing-causewise].

A {{marketing mix model}} is another method. It estimates the effect of each channel from totals over time, with no data about single persons. Meridian, an open tool from Google, is one example [@marketing-meridian]. It needs a long history of spend and results. A young marketplace does not have that yet.

Inference: start simple. Pick 20 districts with similar registrations. Switch the ads off in 10 of them, chosen at random, for six weeks. Keep everything else the same: prices, staff and other promotion. Compare registrations per district per week with the weeks before. Write the plan and the decision rule down before the test starts.

## Ads that can reach children

Many students are under 18, and so are many people who see ads in social apps. The platforms limit ads to them.

Google switches off ad personalisation for users under 18 and restricts sensitive ad categories for them [@marketing-google-minors-protections]. On YouTube content made for kids, personalised ads are forbidden [@marketing-google-minors-protections]. Meta allows advertisers to reach teens by age and location only [@marketing-meta-teen-targeting-2023]. The activity of a teen in its apps does not shape the ads that the teen sees [@marketing-meta-teen-targeting-2023].

Indonesian law adds duties of its own. The data of a child needs the consent of a parent or guardian [@law-uu-27-2022-pdp]. To upload a list of students to an ad platform is processing of that data. A newer regulation on electronic systems that children use, PP 17/2025, adds more duties. We could not read a permitted copy of it, so read it yourself before you target ads near children. This is information, not legal advice.

Ads that recruit tutors are a different case. On Meta, every campaign must send the field for special ad categories. A business outside the United States that reaches people outside the US, Canada and Europe may choose NONE [@marketing-meta-special-ad-category].

Inference:

- Aim ads for students at parents, who are adults. Accept that ads seen by teens reach them by age and place only.
- Never upload lists of students or their phone numbers to an ad platform.
- In material that a teen can see, use no pressure: no countdowns, no "only 2 places left", no fear of failure.
- Keep ads for tutor recruitment separate from ads for families, with their own budget and approval.

## Common mistakes

- To read the cost per reported registration as the cost of growth.
- To raise a budget because the platform reports a low cost, without a test.
- To let a program create live campaigns without a paused step and a check of the units.
- To repeat a failed create call automatically.
- To let the platform write ad texts that nobody reads.
- To promise results that are possible but not likely.
- To target students with personal data, or to upload student lists.
- To end a test early because the first week looks good.

:::quiz
Q: In an ad auction with quality, how does the platform rank the ads, and what does a winner pay?
A: It ranks by bid × quality. A winner pays the smallest price that keeps its place: the rank score of the next ad divided by its own quality, and at least the reserve price.
Q: Our bid is Rp 2.500 and our quality is 7. The next ad has bid × quality = 16.000. What do we pay for a click?
A: 16.000 / 7 = about Rp 2.286, less than our bid.
Q: What is the difference between attribution and incrementality?
A: Attribution says which ad came before a registration. Incrementality says how many registrations would not exist without the ads. Only an experiment measures it.
Q: What did eBay learn when it stopped ads on searches for its own name?
A: Free search results brought back 99.5 percent of the clicks, so the brand ads added almost nothing.
Q: Name four limits that make automated campaigns safe.
A: For example: human approval in rupiah, campaigns created paused, a read-back check of budget and units, a hard cap in code, a daily spend check, and no automatic repeat of a failed create.
Q: How should ads for a tutoring service treat people under 18?
A: Aim at parents. Use no personal data of children and no student lists. Accept that teens are reached by age and place only, and avoid pressure in the material.
:::
