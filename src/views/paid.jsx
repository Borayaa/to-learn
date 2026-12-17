// Tab 4: paid resources. Listed with their scores, never used in the reading.
import { AREA, RES, fmt } from '../lib.jsx';
import { useDetails } from './resources.jsx';

export function PaidView() {
  const [d] = useDetails();
  const rows = RES.rows.filter((r) => r.access === 'paid');
  return (
    <article className="paid" data-testid="paid">
      <h1 tabIndex={-1}>Paid</h1>
      <p>
        These {rows.length} resources cost money. They are listed only: the reading never uses their content, and we did not buy them.
        We saw only their public pages, so all scores here are provisional. A paid item belongs here when it is the standard work of its field,
        or when no free resource covers the same ground as well.
      </p>
      <ol className="paidlist">
        {rows.map((r) => {
          const x = d && d[r.id];
          return (
            <li key={r.id} data-testid="paid-row">
              <h2><a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a></h2>
              <p className="muted">{[r.authors, r.year, AREA[r.area] || r.area, r.type].filter(Boolean).join(', ')}.</p>
              <p className="pscores">
                Overall <b>{fmt(r.overall, 1)}</b> (provisional). Relevancy {r.r}, credibility {r.c}, impact {r.i}.
                {x && x.price ? ' Price: ' + x.price + '.' : ''}
              </p>
              {x && <p>{x.evidence.relevancy || x.note}</p>}
              <p><a href={'#r/' + r.id}>Row in tab 1</a></p>
            </li>
          );
        })}
      </ol>
    </article>
  );
}
