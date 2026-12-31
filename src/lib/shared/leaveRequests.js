/**
 * Leave and work from home requests: the constants and labels of the old
 * imports/api/leaveRequests/leaveRequests.js.
 * @author Claude
 */

// Request types
export const LeaveTypes = {
  LEAVE: 'leave',
  WORK_FROM_HOME: 'wfh',
  OPTIONAL_LEAVE: 'optional',
  // The leave policy from 2027
  CASUAL: 'casual',
  SICK: 'sick',
  EARNED: 'earned',
  MATERNITY: 'maternity'
};

// From this year casual, sick, earned and maternity leave replace flexi leave and optional holidays
// (backend: LeaveRules). VITE_LEAVE_POLICY_FIRST_YEAR is only for trying it earlier on a test system.
const NEW_POLICY_YEAR = Number(import.meta.env.VITE_LEAVE_POLICY_FIRST_YEAR) || 2027;
/** When the policy starts: midnight in India on 1 January (the server's time zone). */
export const NEW_POLICY_START = new Date(`${NEW_POLICY_YEAR}-01-01T00:00:00+05:30`).getTime();
/** False until then: the Policy menu, the header's Holiday Calendar and the notice about the policy wait for it. */
export const hasNewPolicyStarted = () => Date.now() >= NEW_POLICY_START;
export const isNewPolicyYear = (year) => Number(year) >= NEW_POLICY_YEAR;

const NEW_POLICY_TYPES = [LeaveTypes.CASUAL, LeaveTypes.SICK, LeaveTypes.EARNED, LeaveTypes.MATERNITY];
export const isNewPolicyType = (type) => NEW_POLICY_TYPES.includes(type);

/** The types an employee can request for dates in a year. Maternity Leave is only for gender 'Female' (see the Users page). */
export const requestTypesOf = (year, gender) => (isNewPolicyYear(year)
  ? [...NEW_POLICY_TYPES.filter((type) => type !== LeaveTypes.MATERNITY || gender === 'Female'), LeaveTypes.WORK_FROM_HOME]
  : [LeaveTypes.LEAVE, LeaveTypes.WORK_FROM_HOME]);

// Human-readable label for each request type. Single source of truth shared by
// the apply form, list badges, view modals and email notifications.
export const LeaveTypeLabels = {
  [LeaveTypes.LEAVE]: 'Flexi Leave',
  [LeaveTypes.WORK_FROM_HOME]: 'Work From Home',
  [LeaveTypes.OPTIONAL_LEAVE]: 'Optional Leave',
  [LeaveTypes.CASUAL]: 'Casual Leave',
  [LeaveTypes.SICK]: 'Sick Leave',
  [LeaveTypes.EARNED]: 'Earned Leave',
  [LeaveTypes.MATERNITY]: 'Maternity Leave'
};

// Short uppercase tag (badges / email pill) for each request type.
export const LeaveTypeTags = {
  [LeaveTypes.LEAVE]: 'Flexi',
  [LeaveTypes.WORK_FROM_HOME]: 'WFH',
  [LeaveTypes.OPTIONAL_LEAVE]: 'Optional',
  [LeaveTypes.CASUAL]: 'CL',
  [LeaveTypes.SICK]: 'SL',
  [LeaveTypes.EARNED]: 'EL',
  [LeaveTypes.MATERNITY]: 'Maternity'
};

export const getLeaveTypeLabel = (type) => LeaveTypeLabels[type] || LeaveTypeLabels[LeaveTypes.LEAVE];
export const getLeaveTypeTag = (type) => LeaveTypeTags[type] || LeaveTypeTags[LeaveTypes.LEAVE];

// Request status
export const LeaveStatus = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled'
};
