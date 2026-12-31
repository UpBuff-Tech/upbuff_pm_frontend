/**
 * Holiday Calendar (opened from the header, next to "Who's In"): this year's fixed holidays and
 * the picker for my optional holidays. Admins edit the calendar itself in HolidayCalendarAdmin.
 */
import moment from 'moment';
import ProtectedContent from '../../components/protectedContent/ProtectedContent';
import { hasNewPolicyStarted } from '../../lib/shared/leaveRequests';
import { useLeavePolicy } from '../leaveRequest/useLeavePolicy';
import { HolidayCalendarPanel } from '../leaveRequest/LeavePolicyPanels';

export default function HolidayCalendar() {
  const started = hasNewPolicyStarted();
  // Up to the start of the leave policy this is the calendar of 2026 (optional holidays), as it always was
  const policy = useLeavePolicy(started ? Math.max(moment().year(), 2027) : moment().year());

  const page = (
    <>
      <div className="mb-4">
        <h4 className="fw-bold mb-1">Holiday Calendar</h4>
        <p className="text-muted mb-0">{policy.calendar && policy.calendar.newPolicy ? 'Company holidays and the leave policy' : 'Fixed holidays and your optional holidays'}</p>
      </div>
      <HolidayCalendarPanel policy={policy} />
    </>
  );
  return (
    <div className="container-xxl flex-grow-1 container-p-y">
      {started ? <ProtectedContent>{page}</ProtectedContent> : page}
    </div>
  );
}
