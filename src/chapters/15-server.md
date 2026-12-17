---
title: Server, data and payments
part: abu
when: Tuesday, 17:05
moment: Sari pays for the next hour. The payment gateway tells the server twice.
can:
  - say what a server program does with one request, and where it keeps data
  - explain why an index makes a query read fewer rows, and why that costs less
  - handle payment notifications that arrive twice, late or false
  - say why a server stores a slow, salted hash and never a password
---
## Five minutes after the lesson

The lesson ends at 17:00. Rina leaves. At 17:05 Sari pays Rp 100.000 for next Tuesday with QRIS on her phone. The money goes to a payment company. A second later, that company sends a message to the server of the marketplace: "order 4711 is paid". Because the network was slow, it sends the same message again ten seconds later.

If the server counts both messages, the books show two payments for one hour. The server might also tell Rina twice that she has a new paid hour. At the end of the month, it might pay her Rp 130.000 for one hour. Nobody stole anything, but the numbers are wrong, and wrong numbers cost trust.

This chapter explains the parts behind such a moment. It covers the server program, the database, the places where data can live, the payment, and the password of each person.

## What a server program does

A {{server}} program waits for a {{request}}. The request has a method, a path, headers and sometimes a body. The program sends a {{response}} with a status code, headers and a body [@server-mdn-http-overview]. HTTP itself remembers nothing between two requests; cookies and tokens add a session on top [@server-mdn-http-overview].

The {{HTTP method|method}} says what the client wants. `GET` reads. `POST` creates something, for example a payment. `PUT` replaces and `DELETE` removes. One property of methods matters a lot for money. A method is {{idempotent}} when many identical requests have the same effect as one. GET, PUT and DELETE are idempotent; POST is not [@server-rfc9110-http-semantics]. A program may repeat an idempotent request by itself after a broken connection. It should not repeat a POST without special protection [@server-rfc9110-http-semantics].

## Cloudflare Workers: a function, not a machine

A classic server is one machine that runs all the time. Somebody must update it, watch it and pay for it when nobody uses it. A {{serverless}} platform such as Cloudflare Workers takes this work away. You write one function that turns a request into a response. Cloudflare runs it in many places around the world.

A Worker runs in an {{isolate}}, a light sandbox inside the V8 engine. One process holds many isolates; there is no separate machine for each program [@server-cf-how-workers-works]. This has a consequence. The platform can remove an isolate at any time. One isolate can also serve several requests at once, and two requests have no guarantee to reach the same isolate. So Cloudflare advises not to keep changing data in global variables [@server-cf-how-workers-works]. Everything that must last goes into storage.

A Worker also has limits. On the free plan, one request may use 10 ms of processor time. On the paid plan the default is 30 seconds. Time spent waiting for the database or another server does not count [@server-cf-workers-limits]. Memory is 128 MB for each isolate, not for each request [@server-cf-workers-limits].

### A small web framework: Hono

A real server has many paths: `/tutors`, `/orders`, `/payments/notify`. A {{web framework}} sends each path to its own function, the handler. Hono is a small one. It uses only web standards such as Request, Response and fetch, so it runs on Workers and on other platforms [@server-hono-docs]. The handler reaches the database and the secrets through `c.env` [@server-hono-docs].

```ts
const app = new Hono();
app.get("/tutors", async (c) => {
  const area = c.req.query("area");
  const { results } = await c.env.DB.prepare(
    "SELECT name, subject FROM tutors WHERE area = ?"
  ).bind(area).all();
  return c.json(results);
});
```

Hono runs {{validation}} as a step before the handler, and it accepts schemas from libraries such as Valibot [@server-hono-docs]. A schema checks data at run time; TypeScript types alone do not run [@server-valibot]. Never trust a value only because the client sent it.

:::widget stack

Follow the story "A parent pays". The payment touches almost every part. Note that the money never passes through the server; only messages about the money do.

## Data: tables, rows and an index

A {{database}} keeps data in tables. A table has columns, such as name, area and subject, and one row for each tutor. You ask with {{SQL}}. SQL says what you want, not how to find it. A part of the database, the {{query planner}}, chooses the way [@server-sqlite-query-planner]. D1, the database of Workers, runs SQLite underneath: it runs a batch of statements in one SQLite transaction [@server-cf-d1-database-api].

Without help, the database reads every row and compares it. This is a {{full table scan}}. It is fine for 7 rows and slow for 7 million [@server-sqlite-query-planner]. An {{index}} is a sorted copy of one or more columns, like the index at the end of a book [@server-use-the-index-luke]. The database finds the place in the sorted copy and reads only the rows that fit [@server-sqlite-query-planner]. The planner needs your help: you must create the indexes [@server-sqlite-query-planner].

Three rules make indexes work:

1. Index the columns that appear in `WHERE` and in `JOIN ... ON` [@server-cf-d1-use-indexes].
2. An index on two columns is sorted by the first, then by the second. A search with only the second column cannot use it [@server-use-the-index-luke] [@server-cf-d1-use-indexes].
3. An index has a cost: the database must update it with every write [@server-use-the-index-luke]. On D1, a write to an indexed column adds at least one more row written [@server-cf-d1-pricing].

The command `EXPLAIN QUERY PLAN` shows whether a query uses an index [@server-sqlite-query-planner]. On D1, look for `USING INDEX` [@server-cf-d1-use-indexes].

Here the index also has a price. D1 bills the rows that a query reads, not the rows that it returns. A full scan of 5,000 rows counts as 5,000 rows read, even for one result [@server-cf-d1-pricing]. On the paid plan, the first 25 billion rows read in a month are included; then each million costs US$ 0.001 [@server-cf-d1-pricing]. Each query also reports how many rows it read, so a test can measure the cost [@server-cf-d1-pricing].

:::widget rows

Start with 100,000 tutors and no index. Each question reads all 100,000 rows to return 2,500. Add the index on (area): the reading falls to the 2,500 that match. Now ask by subject. The index starts with area, so it is useless, and the scan returns.

Two more tools of D1 matter for money. A `batch()` runs several statements in order in one transaction; if one fails, none of them applies [@server-cf-d1-database-api]. And a prepared statement with bound values, the `?` above, is the defence against {{SQL injection}} [@server-cf-d1-database-api].

## Where else data can live

D1 is not the only store. Each one has one job [@server-cf-storage-options]:

| Store | Good for | Watch out |
| --- | --- | --- |
| D1 | Tables that are read often: tutors, orders, lessons | One database holds at most 10 GB |
| KV | Keys read very often and changed rarely | Another place can see an old value for a while |
| Object storage | Files, such as scans and photos | No fee for downloads |
| Durable Objects | One small state with strict order, such as a booking | One instance for each id |
| Queues | Work that can wait a few seconds | A message can arrive more than once |

KV keeps data in a few central stores and caches copies near the users. After a write, other places can serve the old copy until the cache ends; the default is 60 seconds [@server-cf-kv-how-it-works]. All requests for one Durable Object id go to one instance, one at a time [@server-cf-durable-objects]. Queues deliver each message at least once, so the consumer must accept copies [@server-cf-storage-options].

## Payments with a gateway

A {{payment gateway}} stands between the family, the banks and you. In Indonesia, Midtrans is one example. Its guide describes a flow in five steps [@server-midtrans-agent-skills]:

1. The server writes the order with a unique order id and the state "waiting".
2. The server asks the gateway for a payment token, with its secret server key.
3. The browser opens the payment page of the gateway.
4. The browser hears "success", but this is only a hint for the screen.
5. The server marks the order paid only after a verified {{notification}}, or after it asks the gateway for the status itself.

The notification is a request from the gateway to your server, also called a {{webhook}}. Anybody on the internet can send a request to that address. So each notification carries a {{signature}}. In this guide it is SHA-512 of the order id, the status code, the gross amount and a secret key, joined as text [@server-midtrans-agent-skills]. The server computes the same value and compares. The official Node.js client goes one step further: for each notification, it asks the gateway for the status again [@server-midtrans-nodejs-client].

The guide also gives the rules for the states. "settlement" means paid. "deny", "cancel", "expire" and "failure" mean failed. The handler must be idempotent and answer quickly with a 2xx code. A late "pending" must not overwrite "paid" [@server-midtrans-agent-skills].

The official documentation of the gateway adds the details [@server-midtrans-docs]. It may in rare cases send several notifications for the same event, so the handler must be idempotent. It waits up to 15 seconds for an answer, and your server should answer within 5 [@server-midtrans-docs]. If the answer is an error, it tries again. After a 500 it retries once, after a 503 four times, after most other errors five times [@server-midtrans-docs]. The retries spread over several hours. A 2xx answer stops the retries.

The address must be reachable from the public internet. The gateway cannot send to localhost, to a password-protected address or to an address behind a VPN [@server-midtrans-docs]. So test the notification path on a real test server, with the sandbox keys, not only on your laptop.

:::widget payment

Choose "Twice" with all rules off: the books count the hour two times, and Rina gets two messages. Turn on "handle each notification once". Then choose "Late" and "Fake", and find the rule that each case needs.

### Idempotency keys

The same problem exists in the other direction. A father taps "pay" twice because the screen is slow. A POST is not idempotent, so two taps can make two payments. The answer is an {{idempotency key}}. The client makes one random key for this payment and sends it with each try. The server stores the first answer under the key and returns it again for the same key, without a second charge [@server-stripe-idempotency]. If the same key comes with other data, the server answers with an error [@server-stripe-idempotency]. Stripe keeps a key for at least 24 hours [@server-stripe-idempotency]. Never use an e-mail address or other personal data as the key [@server-stripe-idempotency].

### A worked example in rupiah

Sari pays Rp 100.000 for the hour. Rina gets Rp 65.000, so the marketplace keeps Rp 35.000 before costs. The gateway also takes a fee. One Indonesian gateway publishes these prices [@server-midtrans-pricing]:

- Bank transfer: Rp 4.000 for each payment.
- QRIS: 0.7 %.
- Credit card: 2.9 % + Rp 2.000.
- VAT comes on top, except for QRIS, GoPay and ShopeePay.

For one hour of Rp 100.000:

- QRIS: 100,000 × 0.007 = Rp 700.
- Bank transfer: Rp 4.000, plus VAT. That is 4 % of the price.
- Credit card: 100,000 × 0.029 + 2,000 = Rp 4.900, plus VAT.

Where do QRIS and the bank transfer cost the same? 4,000 / 0.007 = about Rp 571.000. Below that price QRIS is cheaper; above it the transfer is cheaper. A package of eight hours, Rp 800.000, costs Rp 5.600 with QRIS and Rp 4.000 by transfer.

Now count the double notification. Without the "once" rule, the books show the payment of Rp 100.000 two times. If the pay of tutors follows the books, Rina gets 2 × 65,000 = Rp 130.000. The marketplace then loses 130,000 − 100,000 = Rp 30.000 on that hour, plus the fee. One missing rule turns a profit of Rp 35.000 into a loss.

The central bank sets the QRIS fee by the type of merchant. Its page lists 0.3 % above Rp 500.000 for micro businesses, 0.7 % for others and 0.6 % for education [@server-bi-qris-mdr]. Which type fits a tutoring marketplace is not clear from the page. Ask the gateway in writing.

## Passwords: hash and salt

Staff and tutors log in with a password. The server must check it, but it must never store it. If the database leaks, every password leaks with it.

The server stores a {{hash}} instead. A hash function turns any text into a fixed-length value. The same text always gives the same value, and a change of one character gives a completely different one. It is easy to compute and very hard to turn back. At login, the server hashes what the person typed and compares.

Two more ideas make this safe. A {{salt}} is a random value, different for each password, stored next to the hash. Without it, two people with the same password have the same hash, and one guess cracks both. A {{slow hash}} takes real time and memory for each guess, so a thief with a leaked table can try far fewer passwords [@server-owasp-password-storage].

OWASP gives the settings. The first choice is Argon2id with at least 19 MiB of memory, 2 passes and 1 lane [@server-owasp-password-storage]. The fallbacks are scrypt, then bcrypt with a work factor of 10 or more [@server-owasp-password-storage]. Never encrypt passwords and never store plain text [@server-owasp-password-storage]. A {{pepper}} adds one more secret, shared by all passwords and kept outside the database [@server-owasp-password-storage]. The standard of Argon2 itself names a setting with 64 MiB and 3 passes for systems with less memory [@server-rfc9106-argon2].

:::widget hash

The widget uses SHA-256, a fast hash, so that you can see the values change at once. A fast hash is the wrong tool for passwords: compare "fast" and "slow" for 8 letters.

### Sessions and tokens

After the login, the server gives the browser a session id. It needs at least 64 bits of entropy from a secure random source [@server-owasp-session-management]. Send it in a cookie marked Secure, HttpOnly and SameSite, and never keep it in `localStorage` [@server-owasp-session-management]. Some systems use a signed token, a {{JWT}}, instead. Old libraries accepted a token whose algorithm field said "none", so an attacker could write any content. The server must name the allowed algorithms itself and refuse all others [@server-rfc8725-jwt-bcp].

## OWASP: the common holes

{{OWASP}} is an open community for web security. Its Top 10 of 2025 lists the main risks. Broken access control is first again: every tested application had some form of it [@server-owasp-top10-2025]. Security misconfiguration is second, and supply chain failures are third [@server-owasp-top10-2025]. Broken access control means, for example, that a parent can read the address of another family by changing a number in the address bar. Check the person and the role on the server for every request.

## The evidence and how strong it is

Most facts in this chapter come from standards and official documentation: the HTTP standard, the SQLite documentation, Cloudflare's pages, OWASP and the gateway's own guide. These are primary sources for "how it works". They are strong for that and silent on "how much it matters for you".

The price numbers are published price lists, read on one day. They change. The fee table of the central bank has no date on its page [@server-bi-qris-mdr]. The OWASP Top 10 rests on data from many tested applications, which is strong for "common", but its order also reflects expert votes. The double-notification problem is documented by the gateway itself [@server-midtrans-agent-skills], but we found no study that counts how often it happens.

## Our conclusions

Inference: for a small marketplace, three rules in one handler are the cheapest protection against money errors. Check the signature, handle each notification once, and never move a paid order back. Each rule is a few lines of code and one test.

Inference: write down the three questions that staff ask most often, for example "free tutors in this area". Make one index for each. Test each query with a realistic number of rows, not with ten.

Inference: keep the server stateless. Put each fact that must survive in D1, and use KV only for data that may be a minute old.

Inference: use QRIS or a transfer, whichever is cheaper at your usual price, and show the fee before Sari pays.

## Common mistakes

- **Trusting the browser's "success".** Only a verified notification or a status lookup proves a payment.
- **Counting each notification.** Copies are normal. Count a payment once, on the move into "paid".
- **Letting a late message move a paid order back.** States move forward only.
- **No index, or an index that starts with the wrong column.** It works on a test with ten rows and fails with real data.
- **Global variables as storage.** The isolate can disappear at any time.
- **A fast hash, or no salt, for passwords.** Use Argon2id, scrypt or bcrypt with a salt for each person.
- **A key that contains personal data.** An idempotency key must be random.

:::quiz
Q: Why may a program repeat a GET by itself, but not a POST?
A: GET is idempotent: many identical requests have the effect of one. POST is not, so a repeat can create a second payment.
Q: A query looks for tutors by subject. The table has an index on (area, subject). Does the query use it?
A: No. The index is sorted by area first. A search with only the second column cannot use it, so the database scans the table.
Q: D1 bills rows read. A full scan of 5,000 rows returns one row. How many rows read are billed?
A: 5,000. The bill counts the rows that the query reads, not the rows that it returns.
Q: The gateway sends "settlement" twice for one order of Rp 100.000. What must the server do with the second message?
A: Answer 200 again and change nothing. The payment is counted once, on the move into "paid".
Q: What is the price of QRIS and of a bank transfer for a payment of Rp 100.000, with the published prices of the chapter?
A: QRIS 0.7 % = Rp 700. Bank transfer Rp 4.000 plus VAT. QRIS is cheaper below about Rp 571.000.
Q: Two people have the same password. Why do their stored hashes differ?
A: Each password gets its own random salt before the hash, so equal passwords give different hashes.
:::
