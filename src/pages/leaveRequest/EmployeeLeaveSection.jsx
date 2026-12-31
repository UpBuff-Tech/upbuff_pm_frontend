import { fmtDays } from './useLeavePolicy';

const TYPES = [
  { key: 'casual', label: 'Casual Leave' },
  { key: 'sick', label: 'Sick Leave' },
  { key: 'earned', label: 'Earned Leave' }
];

const unit = (count) => (Number(count) === 1 ? 'day' : 'days');

/** Is this request one of the pending days of the summary? (WFH, optional and maternity are counted apart) */
const countsAsPending = (type, newPolicy) => (newPolicy ? TYPES.some(({ key }) => key === type) : type === 'leave');

/**
 * Loss of Pay days of a flexi leave request when it is approved, counted like the server does on approval:
 * the days beyond the year's flexi days, with the employee's other approved and pending leave first.
 */
export function lopIfApproved(request, leave) {
  if (leave.newPolicy || !leave.defined || request.type !== 'leave') return 0;
  const { taken, pending } = leave.employee;
  return Math.max(0, Math.min(request.totalDays, taken + pending - leave.flexiTotal));
}

function Total({ label, value, note, isRed = false }) {
  return (
    <div className={isRed ? 'is-red' : undefined}>
      <dt>{label}</dt>
      <dd>{value === null ? '–' : <>{fmtDays(value)} <small>{unit(value)}</small></>}</dd>
      <span>{note}</span>
    </div>
  );
}

// One leave type: used and pending days out of the year's days
function Balance({ label, total, used, pending, left, isCurrent, isOver = false }) {
  const share = (count) => (total ? Math.min(100, (count / total) * 100) : 0);
  return (
    <li className={isCurrent ? 'is-current' : undefined}>
      <strong>{label}</strong>
      <div className={'ar-meter' + (isOver ? ' is-over' : '')} aria-hidden="true">
        <span className="is-used" style={{ width: share(used) + '%' }}></span>
        <span className="is-pending" style={{ width: Math.min(100 - share(used), share(pending)) + '%' }}></span>
      </div>
      <span>{fmtDays(used)} of {fmtDays(total)} used{pending > 0 && `, ${fmtDays(pending)} pending`} · <b>{fmtDays(left)} left</b></span>
    </li>
  );
}

/**
 * What an approver needs to know about the employee: leave taken, pending and Loss of Pay in the year of the request.
 * `leave` = answer of leaveRequests.getEmployeeLeave, null while it loads; `failed` = it could not be loaded.
 */
export default function EmployeeLeaveSection({ request, leave, failed, onRetry }) {
  if (failed || !leave) {
    return (
      <section className="ar-card">
        <div className="ar-card-head"><h6>Leave record</h6></div>
        {failed ? (
          <div className="ar-state">
            Could not load this employee&apos;s leave.
            <button type="button" className="btn btn-link btn-sm py-0" onClick={onRetry}>Try again</button>
          </div>
        ) : (
          <div className="ar-state" role="status"><span className="spinner-border spinner-border-sm me-2"></span>Loading leave record…</div>
        )}
      </section>
    );
  }

  const { employee, newPolicy, defined, flexiTotal, year } = leave;
  const lopKnown = newPolicy || defined;
  const included = employee.pending > 0 && countsAsPending(request.type, newPolicy);

  return (
    <section className="ar-card" id="detailEmployeeLeave">
      <div className="ar-card-head"><h6>Leave record</h6><small>January – December {year}</small></div>
      <dl className="ar-totals">
        <Total label="Leave taken" value={employee.taken} note="Approved" />
        <Total label="Pending" value={employee.pending} note={included ? 'Includes this request' : 'Waiting for approval'} />
        <Total label="Loss of Pay" value={lopKnown ? employee.lopDays : null} isRed={employee.lopDays > 0}
          note={lopKnown ? 'So far this year' : 'No holiday calendar'} />
        <Total label="Work from home" value={employee.wfhDays}
          note={employee.wfhPending > 0 ? `${fmtDays(employee.wfhPending)} pending` : 'Approved'} />
      </dl>
      {newPolicy && (
        <ul className="ar-balances">
          {TYPES.map(({ key, label }) => {
            const { total, used, pending, available } = employee.types[key];
            return <Balance key={key} label={label} total={total} used={used} pending={pending} left={available} isCurrent={key === request.type} />;
          })}
        </ul>
      )}
      {!newPolicy && defined && (
        <ul className="ar-balances">
          <Balance label="Flexi Leave" total={flexiTotal} used={employee.taken} pending={employee.pending}
            left={Math.max(0, flexiTotal - employee.taken - employee.pending)} isOver={employee.lopDays > 0} isCurrent={request.type === 'leave'} />
        </ul>
      )}
    </section>
  );
}
