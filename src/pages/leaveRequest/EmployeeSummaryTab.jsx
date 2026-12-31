/**
 * Content of the "Employee Summary" tab (approvers): every active employee with their leave, Loss of
 * Pay, work from home, optional holiday and early leaving numbers of one year. A click on a row opens
 * that employee's requests.
 *
 *   <EmployeeSummaryTab openCount={n} />   openCount goes up each time the tab is clicked, which
 *                                          loads fresh numbers (nothing is loaded before the first click)
 */
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import moment from 'moment';
import api from '../../api/client';
import { TableSkeleton } from '../../components/skeleton/Skeleton';
import TableExportButtons from '../../components/exportButtons/TableExportButtons';
import { getLeaveTypeLabel } from '../../lib/shared/leaveRequests';
import { requestListHelpers } from './utils';
import { fmtDays } from './useLeavePolicy';
import LeaveTypeBadge from './LeaveTypeBadge';
import DayTypeBadge from './DayTypeBadge';
import RequestStatusBadge from './RequestStatusBadge';
import './employeeSummary.css';

const { formatDate } = requestListHelpers;

const COLUMNS = [
  { key: 'name', label: 'Employee' },
  { key: 'taken', label: 'Leave taken', title: 'Approved flexi leave days, including Loss of Pay days' },
  { key: 'pending', label: 'Awaiting', title: 'Flexi leave days requested and not approved yet' },
  { key: 'balance', label: 'Balance', title: 'Flexi leave days left this year' },
  { key: 'lopDays', label: 'LOP', title: 'Loss of Pay: approved leave days beyond the yearly flexi leave' },
  { key: 'halfDays', label: 'Half days', title: 'Approved half-day leaves (already part of Leave taken)' },
  { key: 'wfhDays', label: 'WFH', title: 'Approved work from home days' },
  { key: 'wfhPending', label: 'WFH awaiting', title: 'Work from home days not approved yet' },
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

const thisYear = moment().year();
const YEARS = [1, 0, -1, -2, -3].map((offset) => thisYear + offset);

const sumOf = (list, key) => list.reduce((total, employee) => total + (Number(employee[key]) || 0), 0);

function Requests({ requests, year }) {
  if (!requests.length) return <p className="text-muted mb-0">No leave or WFH requests in {year}</p>;
  return (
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
            <td><RequestStatusBadge status={request.status} isBackdated={request.isBackdated} /></td>
            <td>{request.approvedByName || '-'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function EmployeeSummaryTab({ openCount }) {
  const [year, setYear] = useState(thisYear);
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState('');
  const [onlyLop, setOnlyLop] = useState(false);
  const [sort, setSort] = useState({ key: 'name', descending: false });
  const [openUserId, setOpenUserId] = useState('');
  const latestLoad = useRef(0); // so an older answer arriving late is ignored

  useEffect(() => {
    if (!openCount) return;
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
      setSummary(result);
    });
  }, [openCount, year]);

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

  const exportConfig = {
    columns: EXPORT_COLUMNS,
    rows: () => visible.map((employee) => ({ ...employee, flexiTotal: summary.flexiTotal, defined: summary.defined })),
    fileName: `employee_leave_summary_${year}`,
    title: `Employee Leave Summary ${year}`
  };

  const totals = [
    { label: 'Employees', value: visible.length },
    { label: 'Leave days taken', value: fmtDays(sumOf(visible, 'taken')) },
    { label: 'Leave days awaiting', value: fmtDays(sumOf(visible, 'pending')) },
    { label: 'LOP days', value: fmtDays(sumOf(visible, 'lopDays')), danger: sumOf(visible, 'lopDays') > 0 },
    { label: 'WFH days', value: fmtDays(sumOf(visible, 'wfhDays')) }
  ];

  const ready = !isLoading && !failed && summary;

  return (
    <>
      <div className="es-toolbar">
        <select className="form-select es-year" aria-label="Year" value={year}
          onChange={(event) => { setOpenUserId(''); setYear(Number(event.currentTarget.value)); }}>
          {YEARS.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        <input type="search" className="form-control es-search" placeholder="Search employee..." aria-label="Search employee"
          value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
        <div className="form-check mb-0">
          <input type="checkbox" className="form-check-input" id="employeeSummaryOnlyLop" checked={onlyLop}
            onChange={(event) => setOnlyLop(event.currentTarget.checked)} />
          <label className="form-check-label" htmlFor="employeeSummaryOnlyLop">Only with LOP</label>
        </div>
        {ready && <TableExportButtons scope="employeeSummary" wrapperClass="ms-auto" config={exportConfig} />}
      </div>

      {isLoading && <TableSkeleton rows={8} columns={8} label="Loading employee summary…" />}
      {!isLoading && failed && <p className="text-center text-muted py-5 mb-0">Could not load the summary. Click the tab again to retry.</p>}

      {ready && (
        <>
          <div className="es-totals">
            {totals.map((total) => (
              <div key={total.label} className={total.danger ? 'is-danger' : ''}>
                <strong>{total.value}</strong><span>{total.label}</span>
              </div>
            ))}
          </div>
          {!summary.defined && (
            <div className="alert alert-warning py-2">No holiday calendar is published for {year}, so balance and LOP cannot be calculated.</div>
          )}

          {visible.length === 0 ? <p className="text-center text-muted py-5 mb-0">No employees found</p> : (
            <div className="table-responsive">
              <table className="table table-hover es-table">
                <thead>
                  <tr>
                    {COLUMNS.map((column) => (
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
                        <tr className="es-row" onClick={() => toggle(employee.userId)}>
                          <td>
                            <button type="button" className="es-name" aria-expanded={isOpen}
                              onClick={(event) => { event.stopPropagation(); toggle(employee.userId); }}>
                              <i className={'bx ' + (isOpen ? 'bx-chevron-down' : 'bx-chevron-right')}></i>{employee.name}
                            </button>
                          </td>
                          <td>{fmtDays(employee.taken)}{summary.defined && <small className="text-muted"> / {summary.flexiTotal}</small>}</td>
                          <td>{employee.pending > 0 ? <span className="badge bg-label-warning">{fmtDays(employee.pending)}</span> : 0}</td>
                          <td>{summary.defined ? fmtDays(employee.balance) : '-'}</td>
                          <td>{employee.lopDays > 0 ? <span className="lop-badge ms-0">{fmtDays(employee.lopDays)}</span> : (summary.defined ? 0 : '-')}</td>
                          <td>{employee.halfDays}</td>
                          <td>{fmtDays(employee.wfhDays)}</td>
                          <td>{employee.wfhPending > 0 ? <span className="badge bg-label-warning">{fmtDays(employee.wfhPending)}</span> : 0}</td>
                          <td>{employee.optionalSelected}{summary.defined && <small className="text-muted"> / {summary.optionalAllowed}</small>}</td>
                          <td>{employee.earlyLeaves}{employee.earlyPending > 0 && <small className="text-muted"> (+{employee.earlyPending} awaiting)</small>}</td>
                        </tr>
                        {isOpen && (
                          <tr className="es-detail">
                            <td colSpan={COLUMNS.length}><Requests requests={employee.requests} year={summary.year} /></td>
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
