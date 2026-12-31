import { requestListHelpers } from './utils';
import { backdatedRowClass } from './leaveRequestHelpers';
import LeaveTypeBadge from './LeaveTypeBadge';
import DayTypeBadge from './DayTypeBadge';
import RequestStatusBadge from './RequestStatusBadge';
import { TableSkeleton } from '../../components/skeleton/Skeleton';

const { formatDate, truncate } = requestListHelpers;

// Content of the "My Requests" tab: the logged-in user's own leave / WFH requests (edited and cancelled in the popup).
export default function MyRequestsTab({ isLoading, requests, onNewRequest, onView }) {
  if (isLoading) {
    return (
      <TableSkeleton rows={5} columns={6} label="Loading requests…" />
    );
  }

  if (requests.length === 0) {
    return (
      <div className="text-center py-5">
        <i className="bx bx-calendar-x text-muted" style={{ fontSize: '48px' }}></i>
        <p className="text-muted mt-3">No leave requests found</p>
        <button type="button" className="btn btn-primary" id="newRequestBtnEmpty" onClick={onNewRequest}>
          <i className="bx bx-plus me-1"></i>Create Request
        </button>
      </div>
    );
  }

  return (
    <div className="table-responsive">
      <table className="table table-hover">
        <thead>
          <tr>
            <th>Type</th>
            <th>Day Type</th>
            <th>From</th>
            <th>To</th>
            <th>Days</th>
            <th>Reason</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {requests.map((request) => (
            <tr key={request._id} className={backdatedRowClass(request)}>
              <td>
                <LeaveTypeBadge type={request.type} />
              </td>
              <td>
                <DayTypeBadge dayType={request.dayType} />
              </td>
              <td>{formatDate(request.fromDate)}</td>
              <td>{formatDate(request.toDate)}</td>
              <td>{request.totalDays}{request.lopDays > 0 && <span className="lop-badge" title="Loss of Pay: days beyond the flexi-holiday balance">{request.lopDays} LOP</span>}</td>
              <td>
                <span title={request.reason}>{truncate(request.reason, 30)}</span>
              </td>
              <td><RequestStatusBadge status={request.status} isBackdated={request.isBackdated} noApprovalNeeded={request.noApprovalNeeded} /></td>
              <td>
                <button type="button" className="btn btn-sm btn-outline-primary text-nowrap viewRequestBtn" data-id={request._id}
                  aria-label={`View the request of ${formatDate(request.fromDate)}`} onClick={(event) => onView(event, request._id)}>
                  View
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
