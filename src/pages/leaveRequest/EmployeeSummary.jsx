/**
 * Employee Summary page (menu: People), only for people who can approve leave: every active employee
 * with their leave, Loss of Pay, work from home, optional holiday and early leaving numbers of one year.
 * A click on a row opens that employee's requests.
 */
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import moment from 'moment';
import { Navigate } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { TableSkeleton } from '../../components/skeleton/Skeleton';
import TableExportButtons from '../../components/exportButtons/TableExportButtons';
import { getLeaveTypeLabel, hasNewPolicyStarted, isNewPolicyYear } from '../../lib/shared/leaveRequests';
import { requestListHelpers } from './utils';
import { fmtDays } from './useLeavePolicy';
import LeaveTypeBadge from './LeaveTypeBadge';
import DayTypeBadge from './DayTypeBadge';
import RequestStatusBadge from './RequestStatusBadge';
import './leavePolicy.css';
import './employeeSummary.css';

const { formatDate } = requestListHelpers;

const COLUMNS = [
  { key: 'name', label: 'Employee' },
  { key: 'taken', label: 'Leave taken', title: 'Approved flexi leave days of the yearly allowance, including Loss of Pay days' },
  { key: 'pending', label: 'Awaiting', title: 'Flexi leave days requested and not approved yet' },
  { key: 'balance', label: 'Balance', title: 'Flexi leave days left this year' },
  { key: 'lopDays', label: 'LOP', title: 'Loss of Pay: approved leave days beyond the yearly flexi leave' },
  { key: 'wfhDays', label: 'WFH', title: 'Approved work from home days' },
  { key: 'optionalSelected', label: 'Optional', title: 'Optional holidays chosen' },
  { key: 'earlyLeaves', label: 'Early leaving', title: 'Approved early leaving requests' }
];

const EXPORT_COLUMNS = [
  { header: 'Employee', value: (e) => e.name },
  { header: 'Flexi total', value: (e) => (e.defined ? e.flexiTotal : '-') },
  { header: 'Leave taken', value: (e) => fmtDays(e.taken) },
  { header: 'Awaiting approval', value: (e) => fmtDays(e.pending) },
  { header: 'Balance', value: (e) => (e.defined ? fmtDays(e.balance) : '-') },
  { header: 'LOP', value: (e) => fmtDays(e.lopDays) },
  { header: 'Half days', value: (e) => e.halfDays },
  { header: 'WFH', value: (e) => fmtDays(e.wfhDays) },
  { header: 'WFH awaiting', value: (e) => fmtDays(e.wfhPending) },
  { header: 'Optional holidays', value: (e) => e.optionalSelected },
  { header: 'Early leaving', value: (e) => e.earlyLeaves }
];

// The same table for the leave policy from 2027
const NEW_COLUMNS = [
  { key: 'name', label: 'Employee' },
  { key: 'casualUsed', label: 'CL', title: 'Casual Leave taken out of 6 days a year' },
  { key: 'sickUsed', label: 'SL', title: 'Sick Leave taken out of 4 days a year' },
  { key: 'earnedUsed', label: 'EL', title: 'Earned Leave taken out of the days credited so far, including days carried forward' },
  { key: 'pending', label: 'Awaiting', title: 'Leave days requested and not approved yet' },
  { key: 'lopDays', label: 'LOP', title: 'Loss of Pay: days away on leave that needed approval and did not get it' },
  { key: 'encash', label: 'EL at year end', title: 'What happens to Earned Leave on 31 December if no more is taken: up to 6 days carry forward, the rest are encashed' },
  { key: 'maternityDays', label: 'Maternity', title: 'Maternity Leave, in calendar days' },
  { key: 'wfhDays', label: 'WFH', title: 'Approved work from home days' },
  { key: 'earlyLeaves', label: 'Early leaving', title: 'Approved early leaving requests' }
];

const NEW_EXPORT_COLUMNS = [
  { header: 'Employee', value: (e) => e.name },
  { header: 'CL taken', value: (e) => fmtDays(e.casualUsed) },
  { header: 'CL left', value: (e) => fmtDays(e.types.casual.available) },
  { header: 'SL taken', value: (e) => fmtDays(e.sickUsed) },
  { header: 'SL left', value: (e) => fmtDays(e.types.sick.available) },
  { header: 'EL carried forward', value: (e) => fmtDays(e.types.earned.carried) },
  { header: 'EL credited', value: (e) => fmtDays(e.types.earned.credited) },
  { header: 'EL taken', value: (e) => fmtDays(e.earnedUsed) },
  { header: 'EL left', value: (e) => fmtDays(e.types.earned.available) },
  { header: 'Awaiting approval', value: (e) => fmtDays(e.pending) },
  { header: 'LOP', value: (e) => fmtDays(e.lopDays) },
  { header: 'EL to carry forward', value: (e) => fmtDays(e.types.carryForward) },
  { header: 'EL to encash', value: (e) => fmtDays(e.encash) },
  { header: 'Maternity days', value: (e) => fmtDays(e.maternityDays) },
  { header: 'Half days', value: (e) => e.halfDays },
  { header: 'WFH', value: (e) => fmtDays(e.wfhDays) },
  { header: 'WFH awaiting', value: (e) => fmtDays(e.wfhPending) },
  { header: 'Early leaving', value: (e) => e.earlyLeaves }
];

// The sortable numbers of the 2027 table next to the employee's other ones
const withTypeNumbers = (employee) => ({
  ...employee,
  casualUsed: employee.types.casual.used,
  sickUsed: employee.types.sick.used,
  earnedUsed: employee.types.earned.used,
  maternityDays: employee.types.maternityDays,
  encash: employee.types.encash
});

// Next year too, but the leave policy of 2027 is not shown before it starts
const yearsToChoose = () => [1, 0, -1, -2, -3].map((offset) => moment().year() + offset)
  .filter((year) => hasNewPolicyStarted() || !isNewPolicyYear(year));

const sumOf = (list, key) => list.reduce((total, employee) => total + (Number(employee[key]) || 0), 0);

const plural = (count, word) => `${fmtDays(count)} ${word}${Number(count) === 1 ? '' : 's'}`;

const initialsOf = (name) => (name || '?').split(' ').filter(Boolean).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase();

// A number of the table: zeros are faded so the real numbers stand out; `awaiting` is shown below it
function Count({ value, awaiting = 0 }) {
  return (
    <>
      <span className={Number(value) > 0 ? 'es-num' : 'es-zero'}>{fmtDays(value)}</span>
      {awaiting > 0 && <small className="es-awaiting">+{fmtDays(awaiting)} awaiting</small>}
    </>
  );
}

// Leave taken out of the yearly allowance: used, awaiting approval, and red once it is all used up with Loss of Pay
function LeaveUsage({ employee, summary }) {
  const total = summary.defined ? summary.flexiTotal : 0;
  const used = total ? Math.min(100, (employee.taken / total) * 100) : 0;
  const pending = total ? Math.min(100 - used, (employee.pending / total) * 100) : 0;
  return (
    <div className="es-usage">
      <div>
        <span className={employee.taken > 0 ? 'es-num' : 'es-zero'}>{fmtDays(employee.taken)}</span>
        {total > 0 && <small> of {total}</small>}
        {employee.halfDays > 0 && <small className="es-half">{plural(employee.halfDays, 'half day')}</small>}
      </div>
      {total > 0 && (
        <div className={'es-meter' + (employee.lopDays > 0 ? ' is-over' : '')} aria-hidden="true">
          <span className="is-used" style={{ width: used + '%' }}></span>
          <span className="is-pending" style={{ width: pending + '%' }}></span>
        </div>
      )}
    </div>
  );
}

// Days taken of one leave type (from 2027)
function TypeUsage({ balance }) {
  const { total, used, pending, available } = balance;
  const share = (days) => (total ? Math.min(100, (days / total) * 100) : 0);
  return (
    <div className="es-usage es-type" title={`${fmtDays(available)} left`}>
      <span className={used > 0 ? 'es-num' : 'es-zero'}>{fmtDays(used)}</span><small> of {fmtDays(total)}</small>
      <div className="es-meter" aria-hidden="true">
        <span className="is-used" style={{ width: share(used) + '%' }}></span>
        <span className="is-pending" style={{ width: Math.min(100 - share(used), share(pending)) + '%' }}></span>
      </div>
    </div>
  );
}

function Requests({ requests, year }) {
  if (!requests.length) return <p className="es-none"><i className="bx bx-calendar-check"></i>No leave or WFH requests in {year}</p>;
  return (
    <div className="es-requests">
      <table className="table table-sm mb-0">
      <thead>
        <tr><th>Type</th><th>Day type</th><th>From</th><th>To</th><th>Days</th><th>Reason</th><th>Status</th><th>Processed by</th></tr>
      </thead>
      <tbody>
        {[...requests].reverse().map((request) => (
          <tr key={request._id}>
            <td title={getLeaveTypeLabel(request.type)}><LeaveTypeBadge type={request.type} /></td>
            <td><DayTypeBadge dayType={request.dayType} /></td>
            <td className="text-nowrap">{formatDate(request.fromDate)}</td>
            <td className="text-nowrap">{formatDate(request.toDate)}</td>
            <td className="text-nowrap">{fmtDays(request.days)}{request.lopDays > 0 && <span className="lop-badge">{fmtDays(request.lopDays)} LOP</span>}</td>
            <td className="es-reason">
              {request.reason}
              {request.approverRemarks && <small className="d-block text-muted">Remarks: {request.approverRemarks}</small>}
            </td>
            <td><RequestStatusBadge status={request.status} isBackdated={request.isBackdated} noApprovalNeeded={request.noApprovalNeeded} /></td>
            <td>{request.approvedByName || '-'}</td>
          </tr>
        ))}
      </tbody>
      </table>
    </div>
  );
}

/** The page: approvers only (the server refuses the numbers to anyone else as well). */
export default function EmployeeSummary() {
  const { canApproveLeave } = useAuth();
  if (canApproveLeave === false) return <Navigate to="/leaveRequest/list" replace />;
  return (
    <div className="container-xxl flex-grow-1 container-p-y">
      <div className="mb-4">
        <h4 className="fw-bold mb-1">Employee Summary</h4>
        <p className="text-muted mb-0">Leave, Loss of Pay and work from home of every employee</p>
      </div>
      <div className="card">
        <div className="card-body">
          {canApproveLeave ? <Summary /> : <TableSkeleton rows={8} columns={8} label="Loading employee summary…" />}
        </div>
      </div>
    </div>
  );
}

function Summary() {
  const [attempt, setAttempt] = useState(0); // goes up with "Try again"
  const years = yearsToChoose();
  const [year, setYear] = useState(moment().year());
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState('');
  const [onlyLop, setOnlyLop] = useState(false);
  const [sort, setSort] = useState({ key: 'name', descending: false });
  const [openUserId, setOpenUserId] = useState('');
  const latestLoad = useRef(0); // so an older answer arriving late is ignored

  useEffect(() => {
    const loadId = ++latestLoad.current;
    setIsLoading(true);
    setFailed(false);
    api.call('leaveRequests.getEmployeeSummary', year, (error, result) => {
      if (loadId !== latestLoad.current) return;
      setIsLoading(false);
      if (error || !result) {
        setFailed(true);
        toastr.error((error && error.reason) || 'Failed to load the employee summary');
        return;
      }
      setSummary(result.newPolicy ? { ...result, employees: result.employees.map(withTypeNumbers) } : result);
    });
  }, [attempt, year]);

  const visible = useMemo(() => {
    const text = search.trim().toLowerCase();
    const list = ((summary && summary.employees) || []).filter((employee) =>
      (!text || (employee.name || '').toLowerCase().includes(text)) && (!onlyLop || employee.lopDays > 0));
    const direction = sort.descending ? -1 : 1;
    const byName = (a, b) => (a.name || '').localeCompare(b.name || '');
    return list.sort((a, b) => (sort.key === 'name' ? direction * byName(a, b) : direction * (a[sort.key] - b[sort.key]) || byName(a, b)));
  }, [summary, search, onlyLop, sort]);

  // Numbers start with the highest first, names with A
  const changeSort = (key) => setSort((old) => (old.key === key
    ? { key, descending: !old.descending }
    : { key, descending: key !== 'name' }));

  const toggle = (userId) => setOpenUserId((old) => (old === userId ? '' : userId));

  const changeYear = (next) => {
    setOpenUserId('');
    setYear(next);
  };

  const newPolicy = !!(summary && summary.newPolicy);
  const columns = newPolicy ? NEW_COLUMNS : COLUMNS;

  const exportConfig = {
    columns: newPolicy ? NEW_EXPORT_COLUMNS : EXPORT_COLUMNS,
    rows: () => visible.map((employee) => ({ ...employee, flexiTotal: summary.flexiTotal, defined: summary.defined })),
    fileName: `employee_leave_summary_${year}`,
    title: `Employee Leave Summary ${year}`
  };

  const totals = [
    { label: 'Employees', icon: 'bx-group', tone: 'slate', value: visible.length },
    { label: 'Leave days taken', icon: 'bx-calendar-check', tone: 'indigo', value: fmtDays(sumOf(visible, 'taken')) },
    { label: 'Leave days awaiting', icon: 'bx-time-five', tone: 'amber', value: fmtDays(sumOf(visible, 'pending')) },
    { label: 'Loss of Pay days', icon: 'bx-error-circle', tone: 'red', value: fmtDays(sumOf(visible, 'lopDays')) },
    { label: 'Work from home days', icon: 'bx-home-heart', tone: 'teal', value: fmtDays(sumOf(visible, 'wfhDays')) }
  ];

  const ready = !isLoading && !failed && summary;

  return (
    <>
      <div className="es-toolbar">
        <div className="es-year">
          <button type="button" aria-label="Previous year" disabled={year <= years[years.length - 1]} onClick={() => changeYear(year - 1)}><i className="bx bx-chevron-left"></i></button>
          <strong aria-live="polite">{year}</strong>
          <button type="button" aria-label="Next year" disabled={year >= years[0]} onClick={() => changeYear(year + 1)}><i className="bx bx-chevron-right"></i></button>
        </div>
        <div className="es-search">
          <i className="bx bx-search"></i>
          <input type="search" className="form-control" placeholder="Search employee..." aria-label="Search employee"
            value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
        </div>
        <button type="button" className={'es-chip' + (onlyLop ? ' is-on' : '')} aria-pressed={onlyLop} onClick={() => setOnlyLop((on) => !on)}>
          <i className="bx bx-error-circle"></i>Only with LOP
        </button>
        {ready && <TableExportButtons scope="employeeSummary" size="btn-sm" wrapperClass="ms-auto" config={exportConfig} />}
      </div>

      {isLoading && <TableSkeleton rows={8} columns={8} label="Loading employee summary…" />}
      {!isLoading && failed && (
        <div className="text-center text-muted py-5">
          Could not load the summary.
          <button type="button" className="btn btn-link btn-sm" onClick={() => setAttempt((count) => count + 1)}>Try again</button>
        </div>
      )}

      {ready && (
        <>
          <div className="es-totals">
            {totals.map((total) => (
              <div key={total.label} className={'es-total es-' + total.tone}>
                <i className={'bx ' + total.icon}></i>
                <div><strong>{total.value}</strong><span>{total.label}</span></div>
              </div>
            ))}
          </div>
          {!summary.defined && newPolicy && (
            <div className="alert alert-info py-2">The {year} holiday dates will be updated shortly. Until they are added, holidays are counted as working days.</div>
          )}
          {!summary.defined && !newPolicy && (
            <div className="alert alert-warning py-2">No holiday calendar is published for {year}, so balance and LOP cannot be calculated.</div>
          )}

          {visible.length === 0 ? <p className="text-center text-muted py-5 mb-0">{onlyLop && !search.trim() ? `Nobody has Loss of Pay in ${year}` : 'No employees found'}</p> : (
            <div className="table-responsive es-frame">
              <table className="table table-hover es-table">
                <thead>
                  <tr>
                    {columns.map((column) => (
                      <th key={column.key} title={column.title}
                        aria-sort={sort.key === column.key ? (sort.descending ? 'descending' : 'ascending') : undefined}>
                        <button type="button" onClick={() => changeSort(column.key)}>
                          {column.label}
                          {sort.key === column.key && <i className={'bx ' + (sort.descending ? 'bx-down-arrow-alt' : 'bx-up-arrow-alt')}></i>}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((employee) => {
                    const isOpen = openUserId === employee.userId;
                    return (
                      <Fragment key={employee.userId}>
                        <tr className={'es-row' + (isOpen ? ' is-open' : '') + (employee.lopDays > 0 ? ' has-lop' : '')} onClick={() => toggle(employee.userId)}>
                          <td>
                            <button type="button" className="es-name" aria-expanded={isOpen}
                              onClick={(event) => { event.stopPropagation(); toggle(employee.userId); }}>
                              <i className="bx bx-chevron-right"></i>
                              <span className="es-avatar" aria-hidden="true">{initialsOf(employee.name)}</span>
                              <span>{employee.name}<small>{plural(employee.requests.length, 'request')}</small>
                                {employee.oldFlexiDays > 0 && <small className="es-awaiting" title="Flexi Leave ended with 2026: these requests need a new leave type">{plural(employee.oldFlexiDays, 'old flexi day')}</small>}</span>
                            </button>
                          </td>
                          {newPolicy ? (
                            <>
                              <td><TypeUsage balance={employee.types.casual} /></td>
                              <td><TypeUsage balance={employee.types.sick} /></td>
                              <td><TypeUsage balance={employee.types.earned} /></td>
                            </>
                          ) : <td><LeaveUsage employee={employee} summary={summary} /></td>}
                          <td>{employee.pending > 0 ? <span className="es-pill is-amber">{fmtDays(employee.pending)}</span> : <Count value={0} />}</td>
                          {!newPolicy && <td>{summary.defined ? <Count value={employee.balance} /> : <span className="es-zero">-</span>}</td>}
                          <td>{employee.lopDays > 0 ? <span className="es-pill is-red">{fmtDays(employee.lopDays)}</span> : <span className="es-zero">{summary.defined || newPolicy ? 0 : '-'}</span>}</td>
                          {newPolicy && (
                            <>
                              <td className="text-nowrap">{fmtDays(employee.types.carryForward)} carry<small className="d-block text-muted">{fmtDays(employee.encash)} encash</small></td>
                              <td><Count value={employee.maternityDays} /></td>
                            </>
                          )}
                          <td><Count value={employee.wfhDays} awaiting={employee.wfhPending} /></td>
                          {!newPolicy && <td><Count value={employee.optionalSelected} />{summary.defined && <small className="text-muted"> of {summary.optionalAllowed}</small>}</td>}
                          <td><Count value={employee.earlyLeaves} awaiting={employee.earlyPending} /></td>
                        </tr>
                        {isOpen && (
                          <tr className="es-detail">
                            <td colSpan={columns.length}><Requests requests={employee.requests} year={summary.year} /></td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
