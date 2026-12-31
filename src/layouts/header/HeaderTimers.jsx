/**
 * Today's two clocks in the top bar, visible on every page: time since I punched in, and my task
 * hours. Same numbers as the "Today's attendance" and "Task hours today" tiles of My Dashboard.
 * A component of its own, so the tick of every second redraws only this and not the whole bar.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import moment from 'moment';
import api, { onDataChanged } from '../../api/client';
import { formatClock } from '../../lib/formatClock';

/** Also picks up what happens elsewhere: another tab, the automatic punch-out, a new day. */
const REFRESH_MS = 60 * 1000;

export default function HeaderTimers({ userId }) {
  const [attendance, setAttendance] = useState(null); // { record }, null until loaded
  const [tasks, setTasks] = useState(null); // { totalSeconds, isRunning, loadedAt }, null until loaded
  const [, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    // When a call fails the clocks keep what they show; the next refresh corrects them
    const load = () => {
      api.call('attendance.getTodayStatus', (error, result) => {
        if (active && !error && result) setAttendance(result);
      });
      api.call('projectTasks.getMyTodayHours', null, null, (error, result) => {
        if (active && !error && result) {
          setTasks({ totalSeconds: result.totalSeconds || 0, isRunning: !!result.isRunning, loadedAt: Date.now() });
        }
      });
    };
    const refresh = () => {
      if (document.visibilityState === 'visible') load();
    };

    load();
    const stopListening = onDataChanged(load); // punching in / out, starting / stopping a task timer
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      stopListening();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [userId]);

  const record = attendance && attendance.record;
  const punchedIn = !!record && record.status === 'punched_in' && !!record.punchInTime;
  const punchedOut = !!record && record.status === 'punched_out';
  const tasksRunning = !!tasks && tasks.isRunning;

  // Tick only while a clock is running
  const isTicking = punchedIn || tasksRunning;
  useEffect(() => {
    if (!isTicking) return undefined;
    const timer = setInterval(() => setTick((tick) => tick + 1), 1000);
    return () => clearInterval(timer);
  }, [isTicking]);

  if (!attendance || !tasks) return null;

  const now = Date.now();
  let punchText = 'Not punched in';
  let punchTitle = 'You have not punched in today';
  if (punchedIn) {
    punchText = formatClock((now - new Date(record.punchInTime).getTime()) / 1000);
    punchTitle = `Punched in at ${moment(record.punchInTime).format('h:mm A')}`;
  } else if (punchedOut) {
    punchText = formatClock(record.totalHours);
    punchTitle = `Punched out at ${moment(record.punchOutTime).format('h:mm A')}`;
  }
  const taskText = formatClock(tasks.totalSeconds + (tasksRunning ? (now - tasks.loadedAt) / 1000 : 0));

  return (
    <div className="fx-timers">
      <Link to="/attendance/list" title={punchTitle}
        className={'fx-timer' + (punchedIn ? ' is-running' : '') + (!record ? ' is-missing' : '')}>
        <i className="bx bx-fingerprint"></i>
        {record && <small>Punch</small>}
        <span>{punchText}</span>
      </Link>
      <Link to="/task/list" title={tasksRunning ? 'Task hours today · a task timer is running' : 'Task hours today · no task timer running'}
        className={'fx-timer' + (tasksRunning ? ' is-running' : '')}>
        <i className="bx bx-stopwatch"></i>
        <small>Tasks</small>
        <span>{taskText}</span>
      </Link>
    </div>
  );
}
