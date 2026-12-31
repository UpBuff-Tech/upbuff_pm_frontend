/**
 * Holiday Calendar (opened from the header, next to "Who's In"): this year's fixed holidays and
 * the picker for my optional holidays. Admins edit the calendar itself in HolidayCalendarAdmin.
 */
import { useLeavePolicy } from '../leaveRequest/useLeavePolicy';
import { HolidayCalendarPanel } from '../leaveRequest/LeavePolicyPanels';

export default function HolidayCalendar() {
  const policy = useLeavePolicy();

  return (
    <div className="container-xxl flex-grow-1 container-p-y">
      <div className="mb-4">
        <h4 className="fw-bold mb-1">Holiday Calendar</h4>
        <p className="text-muted mb-0">Fixed holidays and your optional holidays</p>
      </div>
      <HolidayCalendarPanel policy={policy} />
    </div>
  );
}
