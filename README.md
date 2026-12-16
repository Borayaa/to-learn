# To learn

One long, interactive reading for a person who starts from zero. It follows one hour of home tutoring and explains what must go right for that hour: how people learn, why a price is the price, how a small business lives from it, how to find and keep families and tutors, how to lead a team, what the law asks, and how the software works.

It also holds:

1. a table of each resource reviewed, with scores for credibility, relevancy and impact;
2. the best open resources, word for word;
3. the same words in the order that is easiest to learn;
4. a list of paid resources. Nobody opened them, and the reading does not use them.

The site is under construction.

## Open it

Open `public/index.html` with a double-click. No server is necessary. The published copy is at <https://study.blacksnake.my.id>.

## Build it

```sh
corepack enable && pnpm install --frozen-lockfile
pnpm run build   # writes public/
pnpm run check   # proves the claims of the page: exact copies, scores, citations
pnpm run smoke   # opens the page in a browser and tries each interactive part
```

## Texts of other people

The folder `sources/` holds texts with an open license. `NOTICE.md` names the author, the license and the source of each one.
