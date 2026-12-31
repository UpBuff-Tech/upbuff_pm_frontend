import { DetailHeader } from '../../components/detailModal/DetailModal';
import './approvalReview.css';

// Cancel Approved Request Modal: asks for an optional reason before cancelling an approved request.
export default function CancelApprovedModal({ requestId, remarks, isCancelling, onRemarksChange, onConfirm }) {
  return (
    <div className="modal fade dm-modal" id="cancelApprovedModal" tabIndex="-1" aria-hidden="true">
      <div className="modal-dialog" role="document">
        <div className="modal-content">
          <DetailHeader icon="bx-calendar-x" tone="red" eyebrow="Approved Request" title="Cancel this request?" />
          <div className="modal-body p-0">
            <input type="hidden" id="cancelApprovedRequestId" value={requestId} />
            <div className="ar-body">
              <div className="ar-note">
                <i className="bx bx-info-circle" aria-hidden="true"></i>
                <span>The approved request will be cancelled. This cannot be undone.</span>
              </div>
              <div className="ar-remarks">
                <label htmlFor="cancelApprovedRemarks">Reason for cancelling <span>(optional)</span></label>
                <textarea className="form-control" id="cancelApprovedRemarks" rows="3" placeholder="Why is it cancelled?"
                  value={remarks} onChange={(event) => onRemarksChange(event.currentTarget.value)}></textarea>
              </div>
            </div>
          </div>
          <div className="dm-footer ar-footer">
            <button type="button" className="btn btn-secondary" data-dismiss="modal">Close</button>
            <button type="button" className="btn btn-danger" id="confirmCancelApprovedBtn" disabled={isCancelling} onClick={onConfirm}>
              {isCancelling && <span className="spinner-border spinner-border-sm me-1" id="cancelApprovedSpinner"></span>}
              Cancel Request
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
