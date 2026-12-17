---
title: The web from zero
part: abu
when: Tuesday, 15:30
moment: Sari opens the tutoring site on her phone and books next week's hour for Dimas.
can:
  - say what happens between a typed address and a page on the screen
  - read a small piece of HTML, CSS and JavaScript and say what each part does
  - explain why a React component draws again when its state changes
  - choose a free path to learn the web stack, in a sensible order
---
## Half an hour before the lesson

It is Tuesday, 15:30. Rina will arrive at 16:00. Sari, the mother of Dimas, wants to book the next hour now. She opens the tutoring site on her phone. After about one second she sees a list of meetings and a blue button. She presses it, and the page says: "Booked: Tuesday 16:00, mathematics, Rp 100.000."

To Sari this is one moment. To the people who build the site, it is a chain of small steps. A name becomes a number. A question travels through the air and through cables. A computer far away answers. The phone builds a page from three languages and draws it. Then a small program waits for her finger.

This chapter follows that chain from the start. It assumes no knowledge. Each new word gets a short definition; press the word to see it again. At the end, you can write a few lines of each language yourself.

## From an address to a page

Two computers take part. The {{client}} is the program that asks: here, the {{browser}} on Sari's phone. The {{server}} is a computer that waits for questions and sends answers [@web-mdn-getting-started].

Sari types a name such as `tutor.example`. Computers do not find each other by names. Each one has a number, its {{IP address}}. So the browser first asks {{DNS}}, the address book of the internet, for the number behind the name [@web-mdn-getting-started] [@web-cs50x].

Then the browser sends a {{request}}. It uses {{HTTP}}, a small language that clients and servers share [@web-mdn-getting-started]. A request names a method and a path, for example `GET /tutors`. The server sends back a {{response}}. Its first line holds a {{status code}}:

| Code | Meaning |
| --- | --- |
| 200 | Success: here is the page. |
| 301 | The page moved; ask at the new address. |
| 404 | Not found: the address is wrong, or the page is gone. |
| 500 | The server failed. |

The first digit tells the class. 2 is success and 3 sends you elsewhere. 4 is a mistake of the caller, and 5 is a mistake of the server [@server-rfc9110-http-semantics]. Each request can be understood alone, without the requests before it [@server-rfc9110-http-semantics].

The data does not travel in one piece. It travels in small {{packet|packets}}. Each packet has a header with addresses and a number, and a payload with the data. A lost packet is cheap to send again [@web-mdn-getting-started]. Two rules, together called {{TCP/IP}}, carry the packets. IP carries the address. TCP keeps the order and asks again for a lost packet [@web-cs50x].

{{HTTPS}} is HTTP with encryption, so nobody on the way can read the data [@web-mdn-getting-started]. HTTPS uses port 443 and plain HTTP uses port 80 [@web-cs50x]. You can see a real response yourself: the command `curl -I` followed by an address prints its status and headers [@web-cs50x].

When the page arrives, the browser reads it and builds a tree of the parts in memory, the {{DOM}} [@web-whatwg-html]. Then it applies the look, runs the programs and paints pixels.

:::widget journey

Play with the signal first. On weak 3G, each trip there and back is slow, so the steps that need trips grow. On Wi-Fi, a large page or slow server work matters more. A status 301 adds a second request, so the page arrives later.

## HTML: what is on the page

{{HTML}} describes the content: headings, paragraphs, lists, links, pictures and forms [@web-mdn-getting-started]. It is made of {{element|elements}}. An element starts with a tag and usually ends with a tag. Elements sit inside other elements and must not overlap [@web-whatwg-html]. An {{attribute}} gives an element more information, for example the target of a link [@web-whatwg-html].

```html
<h1>Mathematics with Rina</h1>
<p>Tuesday, 16:00. One hour: Rp 100.000.</p>
<button id="book">Book</button>
```

The browser turns this text into the DOM tree. A script can read and change the tree while the page is open, and the person sees the change at once [@web-whatwg-html] [@web-odin-project].

A form lets people type. People can type anything, including attacks. The HTML standard warns about two of them. In {{XSS}}, a person sends a script and the page runs it in the browsers of other people. In {{SQL injection}}, a person sends a piece of a database command [@web-whatwg-html]. The advice is plain: check each input before you use it, and escape it before you show it. A filter must list what is allowed, because a list of bad inputs always misses something [@web-whatwg-html].

## CSS: how it looks

{{CSS}} gives the look: colours, sizes, spaces and places [@web-mdn-getting-started]. A rule names the elements it applies to and then sets properties:

```css
button {
  background: #1d3f80;
  color: white;
  padding: 8px 16px;
}
```

The most useful idea in CSS is the {{box model}}. Every element is a box with four layers. The content is in the middle. {{padding|Padding}} is space around the content. The border goes around the padding. {{margin|Margin}} is space outside the border, between this box and others [@web-mdn-css-layout].

Here is the trap. In the standard model, `width` sets only the content. MDN gives an example. A box has a width of 350px, padding of 25px and a border of 5px. It takes 350 + 25 + 25 + 5 + 5 = 410px [@web-mdn-css-layout]. With `box-sizing: border-box`, the width includes the padding and the border, so the same box is 350px wide [@web-mdn-css-layout]. Many developers set this for every element [@web-mdn-css-layout].

:::widget box

Set padding to 24px and border to 4px with content-box. The box is 56px wider than its width. On a phone column of 328px, a box of width 300px then overflows. Switch to border-box and it fits.

Two layout tools do most of the work. {{flexbox|Flexbox}} puts items in one row or one column and shares the free space. {{CSS grid|Grid}} puts items in rows and columns at the same time [@web-mdn-css-layout]. Learn the box model, flexbox and grid first. After that, most layout questions become small.

## JavaScript: what the page does

{{JavaScript}} gives behaviour: what happens when a person presses, types or scrolls [@web-mdn-getting-started]. The code listens for an {{event}}, such as a click, and then changes the DOM [@web-mdn-getting-started].

```js
let left = 8;
const button = document.getElementById("done");
button.addEventListener("click", () => {
  left = left - 1;
  document.getElementById("left").textContent = "Meetings left: " + left;
});
```

Most data arrives later, from the server. A {{promise}} is an object for a result that arrives later. The words `async` and `await` are a short way to write code that waits for it. An `await` pauses only that function, not the whole page [@web-javascript-info].

The function {{fetch}} sends an HTTP request from the page. It has one surprise. A 404 or a 500 does not make `fetch()` fail; only a network error does. So the code must check `response.ok` or the status itself [@web-mdn-http-fetch].

```js
const response = await fetch("/api/meetings");
if (!response.ok) throw new Error("Status " + response.status);
const meetings = await response.json();
```

## A worked example in rupiah

Values in JavaScript have types. A number and a piece of text look the same on the screen, but they behave differently. A form field always gives text.

Suppose the page adds a booking fee. The price comes from a form, so it is the text `"100000"`. The fee is the number 5000. The code writes `price + fee`.

- What the programmer expects: 100,000 + 5,000 = Rp 105.000.
- What JavaScript does: text plus a number joins the two as text. The result is `"1000005000"`.
- Read as a price, that is Rp 1.000.005.000, ten thousand times too much.

The fix is one word: `Number(price) + fee`. The fee of Rina has the same risk. Her share is 65 % of the price: 100,000 × 0.65 = 65,000. If the price is text, the multiplication happens to work, because `*` turns text into a number. The addition does not. Code that works for one operation and fails for the next is exactly the kind of mistake that a checker should find.

## TypeScript: mistakes found before the code runs

{{TypeScript}} is JavaScript with types. You write what kind of value each name holds. The checker, `tsc`, checks the types before the code runs and then removes them [@web-ts-handbook]. It finds mistakes that do not crash, too, for example a misspelled property name [@web-ts-handbook].

```ts
function total(price: number, fee: number): number {
  return price + fee;
}
total("100000", 5000); // the checker stops this: text is not a number
```

The handbook recommends strict settings, such as `strictNullChecks`, so the checker also finds values that can be empty [@web-ts-handbook]. A check of types cannot see data from outside, such as a form or a request. That data needs a check at run time too.

## React: components and state

A real page has many parts that change: a list of meetings, a counter, a reminder. Changing the DOM by hand for each part becomes hard. {{React}} offers another way. You describe the page as a set of small functions, the {{component|components}}. Each one returns what its part should look like for the current data.

The guide "Thinking in React" gives five steps. Break the page into a tree of components. Build a static version. Find the smallest set of data that changes, the state. Decide which component owns each piece of state. Then let events flow back up to the component that owns the state [@web-react-learn].

{{state|State}} is the memory of a component. The function `useState` gives the current value and a setter. A call of the setter stores the new value and makes React draw the component again, a new {{render}} [@web-react-learn]. A plain local variable does not work. It does not survive from one drawing to the next, and a change to it does not start a new drawing [@web-react-learn].

```jsx
function Counter() {
  const [left, setLeft] = useState(8);
  return <button onClick={() => setLeft(left - 1)}>Meetings left: {left}</button>;
}
```

When two components need the same value, put the state in their closest common parent. The parent passes the value down as {{props}} [@web-react-learn].

:::widget state

Try the plain variable first. The variable changes, but the screen stays at 8. Then press "Page draws again": the variable starts from 8 again. Now choose state in Counter. The counter works, but the Reminder still says 8. Lift the state to the common parent, and both agree.

## Try it yourself

The best way to learn these three languages is to type them. The box below runs your code in a closed preview. Each task has a small check.

:::widget code

## The evidence and how strong it is

**What is common.** The Stack Overflow survey of 2025 used 49,009 answers from 177 countries [@web-so-survey-2025]. In the last year, 66 % of them used JavaScript and 61.9 % used HTML and CSS. SQL had 58.6 % and TypeScript 43.6 % [@web-so-survey-2025]. Among web tools, Node.js had 48.7 % and React 44.7 % [@web-so-survey-2025]. The State of JavaScript survey of 2025 asked about TypeScript. About 40 % of the people wrote all their code in it, and only about 6 % wrote none [@web-state-of-js-2025]. 84.4 % had used the build tool Vite [@web-state-of-js-2025].

How strong is this? These are large surveys, but the people chose to answer. Stack Overflow found most of them through its own channels [@web-so-survey-2025]. The numbers show what is common among keen developers. They do not show what is better.

**What is true.** The facts about HTTP, the DOM and the box model come from the standards and from MDN. They are primary or near-primary sources, and they describe how browsers really work. This is strong evidence for "how", and no evidence for "which tool to choose".

**Accessibility.** The rules of WCAG 2.2 are testable. For example, a target for a finger or a mouse should be at least 24 by 24 CSS pixels, with some exceptions [@skills-wcag-22]. This is a standard, not a study. It says what to test, not how much a rule helps.

## How to learn the stack

A free path exists for every step. This order builds each step on the one before it.

1. **How the web works, HTML, CSS and JavaScript**: MDN "Getting started" [@web-mdn-getting-started]. Add the lecture and notes of Week 8 of CS50x for the network [@web-cs50x].
2. **Projects**: The Odin Project teaches by building, and it starts with the command line, Git and an editor [@web-odin-project].
3. **The language in depth**: javascript.info, with small tasks and solutions in each chapter [@web-javascript-info].
4. **Types**: the TypeScript Handbook [@web-ts-handbook].
5. **Components**: react.dev "Learn", from the first component to state and effects [@web-react-learn].
6. **Tools**: Vite starts and builds a project quickly, because in development it serves files as they are and bundles only for production [@web-vite].

Inference: a beginner who studies five hours a week can reach step 5 in a few months. We have no study that measures this time, so treat it as a guess. The important part is the order: each step needs the one before it.

Inference: for a small tutoring marketplace, the web stack is a common skill. Many people know it, and free lessons exist for every part. So hiring help or learning it yourself is realistic. Choose the common tools over rare ones, because help is easier to find.

Inference: put most effort into the parts that families touch: the booking page, the price, the payment button. A wrong total in rupiah costs trust at once. Use TypeScript and a test for every price calculation.

## Common mistakes

- **Trusting `fetch()` without a status check.** A 404 arrives as a normal response. Check `response.ok`.
- **Treating text as a number.** Form fields give text. `"100000" + 5000` gives a long text, not Rp 105.000.
- **Forgetting the box model.** A width of 300px with padding becomes wider than 300px, and the phone page scrolls sideways.
- **A plain variable instead of state.** The screen does not change, and the value is lost at the next drawing.
- **State in the wrong place.** Two components show two different numbers for one fact. Lift the state to their common parent.
- **A list of bad inputs.** It always misses one. List what is allowed, check on the server, and escape before you show.
- **Learning tools before basics.** A framework is easier after HTML, CSS and JavaScript, not before.

:::quiz
Q: Sari types the address of the site. What does the browser need before it can send the request, and who gives it?
A: The IP address of the server. DNS translates the name into this number.
Q: The server answers with status 404. Who made the mistake, and does `fetch()` fail?
A: The caller asked for an address that does not exist (a 4xx code is a mistake of the caller). `fetch()` does not fail; the code must check `response.ok`.
Q: A box has width 300px, padding 20px and border 2px, with the standard box model. How wide is the visible box?
A: 300 + 20 + 20 + 2 + 2 = 344px. With box-sizing: border-box it would be 300px.
Q: Why does `"100000" + 5000` not give 105000 in JavaScript?
A: The first value is text. The plus sign then joins two texts, so the result is "1000005000". Convert with Number() first, or let TypeScript stop the mistake.
Q: A component keeps the number of meetings left in a plain variable. The button changes it, but the screen does not change. Why?
A: A change to a plain variable does not make React draw again, and the variable starts from its first value at each drawing. Use useState.
Q: Two components need the number of meetings left. Where should the state live?
A: In their closest common parent, which passes the value down as props.
:::
