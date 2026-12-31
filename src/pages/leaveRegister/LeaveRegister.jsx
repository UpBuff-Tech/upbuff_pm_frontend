/**
 * Leave Register ("Who's In")
 * One column per place a person can be on a day: in office, working from home, on leave, or not
 * checked in. Someone working from home stays in that column all day; whether they have checked in
 * or signed off is written under their name. Leave / WFH requests that are not approved are listed
 * too, marked "(Not approved)" (worked out on the server, see LeaveRegisterService).
 */
import { useEffect, useState } from 'react';
import moment from 'moment';
import api, { onDataChanged } from '../../api/client';
import './leaveRegister.css';

const DAY_FORMAT = 'YYYY-MM-DD';

/** How often the open page re-checks, so other people's check-ins show up without a refresh. */
const REFRESH_MS = 60 * 1000;

/** The columns of the page. `label` can depend on whether the day is past, today or still to come. */
const COLUMNS = [
  { key: 'office', icon: 'bx-buildings', tone: 'green', label: { past: 'In office', today: 'In office', future: 'Expected in' }, empty: 'No one in the office' },
  { key: 'wfh', icon: 'bx-home-heart', tone: 'blue', label: 'Working from home', empty: 'No one is working from home' },
  { key: 'leave', icon: 'bx-calendar-x', tone: 'rose', label: 'On leave', empty: 'No one is on leave' },
  { key: 'notIn', icon: 'bx-time-five', tone: 'slate', label: { past: 'No attendance', today: 'Not checked in', future: 'Not checked in' }, empty: 'Everyone has checked in' },
];

/** The column a person belongs in, from the status the server worked out. */
function columnOf(person) {
  if (person.status === 'leave' || person.status === 'half') return 'leave';
  if (person.status === 'wfh' || person.plannedStatus === 'wfh') return 'wfh';
  if (person.status === 'notIn') return 'notIn';
  return 'office';
}

const NOT_APPROVED = '(Not approved)';

function initialsOf(name) {
  return (name || '?').split(' ').filter(Boolean).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase();
}

function formatTime(time) {
  return time ? moment(time, 'HH:mm').format('h:mm A') : '';
}

function formatDay(day) {
  const value = moment(day);
  if (value.isSame(moment(), 'day')) return 'today';
  if (value.isSame(moment().add(1, 'day'), 'day')) return 'tomorrow';
  return value.format('ddd, D MMM');
}

function dateRange(from, to) {
  const start = moment(from);
  const end = moment(to);
  if (start.isSame(end, 'day')) return start.format('ddd, D MMM');
  return start.format('D MMM') + ' – ' + end.format('D MMM');
}

const clock = (date) => moment(date).format('h:mm A');

/** Check-in state of the day: { text, live } (live = checked in right now), or null when there is nothing to say. */
function presence(person, when) {
  if (person.punchInTime && person.punchOutTime) {
    return { text: when === 'today' ? `Signed off at ${clock(person.punchOutTime)}` : `${clock(person.punchInTime)} – ${clock(person.punchOutTime)}` };
  }
  if (person.punchInTime) {
    // A past day without a punch-out: they forgot to punch out
    return when === 'today'
      ? { text: `In since ${clock(person.punchInTime)}`, live: true }
      : { text: `In at ${clock(person.punchInTime)} · no punch-out` };
  }
  if (person.plannedStatus && person.status === 'notIn') return { text: when === 'today' ? 'Not checked in yet' : 'No attendance recorded' };
  return null;
}

const LEAVE_NAMES = { optional: 'Optional leave', casual: 'Casual leave', sick: 'Sick leave', earned: 'Earned leave', maternity: 'Maternity leave' };

/** What the person asked for on the day, e.g. "Leave" or "Leaving at 4:00 PM"; null for a normal day. */
function planText(person) {
  const planned = person.plannedStatus || person.status;
  if (planned === 'leave') {
    if (person.leaveType === 'optionalHoliday') return 'Optional holiday';
    return LEAVE_NAMES[person.leaveType] || 'Leave';
  }
  if (planned === 'half') return 'Half day leave';
  if (planned === 'wfh') return person.dayType === 'half' ? 'WFH half day' : 'WFH';
  if (planned === 'early') return `Leaving at ${formatTime(person.leavingTime)}`;
  return null;
}

/** How long the leave / WFH lasts, when it is worth saying. */
function untilText(person) {
  if (person.status === 'leave' && person.backOn) return `Back ${formatDay(person.backOn)}`;
  if (columnOf(person) === 'wfh' && person.toDate && !moment(person.fromDate).isSame(person.toDate, 'day')) return `Until ${formatDay(person.toDate)}`;
  return null;
}

const isNotApproved = (person) => !!(person.notApproved || person.earlyPending);

/** The same soft colour for a person every time, from their name. */
const AVATAR_TONES = 6;
function avatarTone(name) {
  let sum = 0;
  for (const letter of name || '') sum += letter.charCodeAt(0);
  return sum % AVATAR_TONES;
}

function Avatar({ person, live = false }) {
  return (
    <span className="lr-avatar-wrap">
      <span className={'lr-avatar lr-av-' + avatarTone(person.name)}>
        {person.photo ? <img src={person.photo} alt="" /> : initialsOf(person.name)}
      </span>
      {live && <span className="lr-live" title="Checked in now"></span>}
    </span>
  );
}

function PersonCard({ person, when }) {
  const plan = planText(person);
  const notApproved = isNotApproved(person);
  const seen = presence(person, when);
  const details = [seen && seen.text, untilText(person)].filter(Boolean).join(' · ');
  // The column already says "working from home", so the plain WFH label is only needed with "(Not approved)"
  const showPlan = plan && (plan !== 'WFH' || notApproved);
  return (
    <li className="lr-card">
      <Avatar person={person} live={!!(seen && seen.live)} />
      <div className="lr-card-text">
        <strong>{person.name}</strong>
        <span>{details || person.role}</span>
        {showPlan && (
          <span className={'lr-pill' + (notApproved ? ' is-unapproved' : '')}>{plan}{notApproved && ' ' + NOT_APPROVED}</span>
        )}
      </div>
      {person.email && (
        <a className="lr-card-mail" href={'mailto:' + person.email} aria-label={'Email ' + person.name}>
          <i className="bx bx-envelope"></i>
        </a>
      )}
    </li>
  );
}

/** "14 of 26 working today" with a bar split by column. */
function Overview({ people, columns, when }) {
  const counts = columns.map((column) => ({ ...column, count: people.filter((person) => columnOf(person) === column.key).length }));
  // Someone on WFH who has not checked in is not working (yet)
  const working = people.filter((person) => ['office', 'wfh'].includes(columnOf(person)) && person.status !== 'notIn').length;
  const text = { past: 'worked on this day', today: 'working today', future: 'expected to work' }[when];
  return (
    <div className="lr-overview">
      <p><strong>{working}</strong> of {people.length} {text}</p>
      <div className="lr-bar" aria-hidden="true">
        {counts.filter((column) => column.count > 0).map((column) => (
          <span key={column.key} className={'tone-' + column.tone} style={{ flexGrow: column.count }}></span>
        ))}
      </div>
      <ul>
        {counts.map((column) => (
          <li key={column.key} className={'tone-' + column.tone}><i></i>{column.label}<b>{column.count}</b></li>
        ))}
      </ul>
    </div>
  );
}

export default function LeaveRegister() {
  const [day, setDay] = useState(moment().format(DAY_FORMAT));
  const [register, setRegister] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [onlyUnapproved, setOnlyUnapproved] = useState(false);
  const [search, setSearch] = useState('');

  // Load the day, then keep it fresh: after any change made in this browser (e.g. punching in),
  // every minute while the tab is visible, and when the tab comes back into view.
  useEffect(() => {
    let current = true;
    let latestCall = 0;

    // A background refresh keeps the current list on screen and stays quiet about errors.
    const load = (background) => {
      const callNumber = ++latestCall;
      if (!background) {
        setLoading(true);
        setError('');
      }
      api.call('leaveRequests.getRegister', day, (err, result) => {
        if (!current || callNumber !== latestCall) return;
        setLoading(false);
        if (err) {
          if (!background) setError(err.reason || err.message || 'Could not load the leave register');
          return;
        }
        setError('');
        setRegister(result);
      });
    };
    const refresh = () => {
      if (document.visibilityState === 'visible') load(true);
    };

    load(false);
    const stopListening = onDataChanged(refresh);
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      current = false;
      stopListening();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [day]);

  const people = (register && register.people) || [];
  const upcoming = (register && register.upcoming) || [];

  const needle = search.trim().toLowerCase();
  const shown = people.filter((person) => (!onlyUnapproved || isNotApproved(person))
    && (!needle || person.name.toLowerCase().includes(needle) || (person.role || '').toLowerCase().includes(needle)));
  const unapprovedCount = people.filter(isNotApproved).length;

  const selected = moment(day, DAY_FORMAT);
  const isToday = selected.isSame(moment(), 'day');
  // While another day loads, the old day's people are still shown: describe them by their own day
  const shownDay = moment(register ? register.date : day, DAY_FORMAT);
  const when = shownDay.isSame(moment(), 'day') ? 'today' : shownDay.isBefore(moment(), 'day') ? 'past' : 'future';
  // Nobody has checked in on a day to come, so that column is left out
  const columns = COLUMNS.filter((column) => column.key !== 'notIn' || when !== 'future').map((column) => ({
    ...column,
    label: typeof column.label === 'string' ? column.label : column.label[when],
    people: shown.filter((person) => columnOf(person) === column.key),
  }));
  const moveDay = (offset) => setDay(selected.clone().add(offset, 'day').format(DAY_FORMAT));

  return (
    <div className="container-xxl flex-grow-1 container-p-y lr-page">
      {/* Header */}
      <div className="lr-header">
        <div>
          <h4 className="fw-bold mb-1">Who's In</h4>
          <p className="text-muted mb-0">Who is in office, working from home or on leave</p>
        </div>
        <div className="lr-daynav">
          <button type="button" className="lr-daynav-btn" onClick={() => moveDay(-1)} aria-label="Previous day">
            <i className="bx bx-chevron-left"></i>
          </button>
          <label className="lr-daynav-date">
            <i className="bx bx-calendar"></i>
            <span>
              <strong>{isToday ? 'Today' : selected.format('dddd')}</strong>
              <small>{selected.format('D MMMM YYYY')}</small>
            </span>
            <input type="date" value={day} onChange={(e) => e.target.value && setDay(e.target.value)}
              aria-label="Pick a date" />
          </label>
          <button type="button" className="lr-daynav-btn" onClick={() => moveDay(1)} aria-label="Next day">
            <i className="bx bx-chevron-right"></i>
          </button>
          {!isToday && (
            <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setDay(moment().format(DAY_FORMAT))}>
              Today
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {register && register.holiday && (
        <div className="lr-banner tone-rose">
          <i className="bx bx-calendar-star"></i>
          <div><strong>Office holiday — {register.holiday.name}</strong><span>The office is closed; most people won't be reachable.</span></div>
        </div>
      )}
      {register && !register.holiday && register.isWeekend && (
        <div className="lr-banner tone-slate">
          <i className="bx bx-coffee"></i>
          <div><strong>It's the weekend</strong><span>Only reach out if it's urgent.</span></div>
        </div>
      )}

      {people.length > 0 && <Overview people={people} columns={columns} when={when} />}

      <div className="lr-toolbar">
        <div className="lr-search">
          <i className="bx bx-search"></i>
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or role" aria-label="Search people" />
        </div>
        {(unapprovedCount > 0 || onlyUnapproved) && (
          <button type="button" className={'lr-chip' + (onlyUnapproved ? ' is-on' : '')} aria-pressed={onlyUnapproved}
            onClick={() => setOnlyUnapproved((on) => !on)}>
            <i className="bx bx-error-circle"></i>Not approved <b>{unapprovedCount}</b>
          </button>
        )}
        <span className="lr-key"><span className="lr-live"></span>Checked in now</span>
      </div>

      {loading && !register && (
        <div className="lr-loading"><div className="spinner-border text-primary" role="status"></div></div>
      )}

      {register && (
        <div className={'lr-board' + (loading ? ' is-loading' : '')}>
          {columns.map((column) => (
            <section key={column.key} className={'lr-column tone-' + column.tone}>
              <h6 className="lr-column-head">
                <span className="lr-column-icon"><i className={'bx ' + column.icon}></i></span>
                {column.label}
                <span className="lr-column-count">{column.people.length}</span>
              </h6>
              {column.people.length > 0 ? (
                <ul>
                  {column.people.map((person) => <PersonCard key={person.userId} person={person} when={when} />)}
                </ul>
              ) : (
                <p className="lr-column-empty">{needle || onlyUnapproved ? 'No match' : column.empty}</p>
              )}
            </section>
          ))}
        </div>
      )}

      {/* Coming up */}
      {register && (
        <section className="lr-coming">
          <h6>Leave coming up <small>Next two weeks</small></h6>
          {upcoming.length === 0 ? (
            <p className="lr-column-empty">No planned leave</p>
          ) : (
            <ul>
              {upcoming.map((item, index) => (
                <li key={item.userId + index} className="lr-card">
                  <span className="lr-date"><small>{moment(item.fromDate).format('MMM')}</small><b>{moment(item.fromDate).format('D')}</b></span>
                  <div className="lr-card-text">
                    <strong>{item.name}</strong>
                    <span>
                      {dateRange(item.fromDate, item.toDate)}
                      {item.dayType === 'half' ? ' · half day' : ''}
                      {LEAVE_NAMES[item.leaveType] ? ' · ' + LEAVE_NAMES[item.leaveType].toLowerCase() : ''}
                    </span>
                    {item.notApproved && <span className="lr-pill is-unapproved">Leave {NOT_APPROVED}</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
