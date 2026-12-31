import moment from 'moment';
import { getLeaveTypeLabel } from '../../lib/shared/leaveRequests';
import { isBackdatedApproved } from './leaveRequestHelpers';
import { DetailHeader, Pill } from '../../components/detailModal/DetailModal';
import { leaveTypeTone } from './ApprovalDetailModal';
import RequestSummary from './RequestSummary';
import { fmtDays } from './useLeavePolicy';

const formatTime = (date) => (date ? moment(date).format('D MMM YYYY, h:mm A') : '');

// Status pill of a request (same colours as RequestStatusBadge; approved backdated entries show "Backdated").
function StatusPill({ request }) {
  if (isBackdatedApproved(request)) return <Pill tone="purple" icon="bx-history">Backdated</Pill>;
  if (request.status === 'pending') return <Pill tone="amber" dot>Pending</Pill>;
  if (request.status === 'approved' && request.noApprovalNeeded) return <Pill tone="cyan" dot>Informed, no approval needed</Pill>;
  if (request.status === 'approved') return <Pill tone="green" dot>Approved</Pill>;
  if (request.status === 'cancelled') return <Pill tone="gray" dot>Cancelled</Pill>;
  return <Pill tone="red" dot>Rejected</Pill>;
}

// What happened to the request, oldest first: [{ tone, title, time, note }]
function stepsOf(request) {
  const steps = [{ tone: 'indigo', title: request.isBackdated ? 'Recorded' : 'Requested', time: formatTime(request.createdAt) }];
  const by = (name) => (name ? ` by ${name}` : '');

  if (request.status === 'pending') {
    steps.push({ tone: 'amber', title: 'Waiting for approval' });
  } else if (request.noApprovalNeeded) {
    steps.push({ tone: 'cyan', title: 'Management informed, no approval needed' });
  } else if (request.approvedBy) {
    const isRejected = request.status === 'rejected';
    steps.push({
      tone: isRejected ? 'red' : 'green',
      title: (isRejected ? 'Rejected' : 'Approved') + by(request.approvedByName),
      time: formatTime(request.approvedAt),
      note: request.approverRemarks
    });
  }
  if (request.status === 'cancelled') {
    steps.push({ tone: 'gray', title: 'Cancelled' + by(request.cancelledByName), time: formatTime(request.cancelledAt), note: request.cancelRemarks });
  }
  return steps;
}

// Loss of Pay only matters while the leave is (or can still be) taken
function LopNote({ request }) {
  if (!(request.lopDays > 0) || !['pending', 'approved'].includes(request.status)) return null;
  const days = `${fmtDays(request.lopDays)} ${request.lopDays === 1 ? 'day' : 'days'}`;
  return (
    <div className="ar-note is-red">
      <i className="bx bx-error-circle" aria-hidden="true"></i>
      <span><strong>{days} of Loss of Pay</strong>{request.status === 'pending' ? ' if this request is approved.' : ' in this request.'} Beyond your Flexi Leave balance.</span>
    </div>
  );
}

/**
 * View Request Modal: details of one of the user's own requests (null until one is opened), with
 * Edit / Cancel while it is pending and Cancel once it is approved.
 */
export default function ViewRequestModal({ request, onEdit, onCancel, onCancelApproved }) {
  const isPending = !!request && request.status === 'pending';
  const isApproved = !!request && request.status === 'approved';

  return (
    <div className="modal fade dm-modal" id="viewRequestModal" tabIndex="-1" aria-hidden="true">
      <div className="modal-dialog modal-dialog-scrollable ar-dialog" role="document">
        <div className="modal-content">
          <DetailHeader icon="bx-calendar" tone={request ? leaveTypeTone(request.type) : 'indigo'} eyebrow="My Request"
            title={<span id="viewType">{request ? getLeaveTypeLabel(request.type) : 'Request'}</span>}
            meta={request && <span id="viewStatus"><StatusPill request={request} /></span>} />

          <div className="modal-body p-0">
            {request && (
              <div className="ar-body">
                <RequestSummary request={request} />
                <LopNote request={request} />
                <section className="ar-card">
                  <div className="ar-card-head"><h6>Progress</h6></div>
                  <ol className="ar-steps">
                    {stepsOf(request).map((step) => (
                      <li key={step.title} className={'dm-tone-' + step.tone}>
                        <div><strong>{step.title}</strong>{step.time && <small>{step.time}</small>}</div>
                        {step.note && <p>{step.note}</p>}
                      </li>
                    ))}
                  </ol>
                </section>
              </div>
            )}
          </div>

          <div className="dm-footer ar-footer">
            <button type="button" className="btn btn-secondary" data-dismiss="modal">Close</button>
            {isPending && (
              <>
                <button type="button" className="btn btn-outline-danger cancelRequestBtn" onClick={(event) => onCancel(event, request._id)}>Cancel Request</button>
                <button type="button" className="btn btn-primary editRequestBtn" onClick={(event) => onEdit(event, request._id)}>
                  <i className="bx bx-edit me-1"></i>Edit
                </button>
              </>
            )}
            {isApproved && (
              <button type="button" className="btn btn-outline-danger cancelMyApprovedBtn" onClick={(event) => onCancelApproved(event, request._id)}>Cancel Request</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
