import moment from 'moment';
import './approvalReview.css';

function SummaryDate({ label, date }) {
  return (
    <div className="ar-date">
      <small>{label}</small>
      <strong>{moment(date).format('ddd, D MMM YYYY')}</strong>
    </div>
  );
}

/** Card with the dates, length and reason of a request, shared by the request popups. */
export default function RequestSummary({ request }) {
  const isOneDay = moment(request.fromDate).isSame(request.toDate, 'day');
  return (
    <section className="ar-card">
      <div className="ar-period">
        <SummaryDate label={isOneDay ? 'Date' : 'From'} date={request.fromDate} />
        {!isOneDay && (
          <>
            <i className="bx bx-right-arrow-alt ar-arrow" aria-hidden="true"></i>
            <SummaryDate label="To" date={request.toDate} />
          </>
        )}
        <div className="ar-length">
          <strong>{request.totalDays} {request.totalDays === 1 ? 'day' : 'days'}</strong>
          <small>{request.dayType === 'half' ? 'Half day' : 'Full day'}</small>
        </div>
      </div>
      <div className="ar-reason">
        <small>Reason</small>
        <p>{request.reason || 'No reason given'}</p>
      </div>
    </section>
  );
}
