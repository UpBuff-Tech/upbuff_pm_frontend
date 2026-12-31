/**
 * A small window that stays on top of every browser tab and app, with the task I am working on.
 * Opened with "Floating timer" next to the header timers; a tip explains the button once per browser. The window is the browser's "Document
 * Picture-in-Picture" (Chrome and Edge on computers); other browsers don't get the button.
 * It belongs to this tab: closing or reloading the tab closes it.
 */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import api, { onDataChanged } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { formatClock } from '../../lib/formatClock';
import { clearLegacyTimerShadow } from '../../pages/task/updatedTaskUtils';
import floatingTimerStyles from './floatingTimer.css?inline';

const REFRESH_MS = 30 * 1000;
const TIP_SEEN_KEY = 'fx.floatingTimerTipSeen';
const isSupported = () => 'documentPictureInPicture' in window;

function wasTipSeen() {
  try { return !!localStorage.getItem(TIP_SEEN_KEY); } catch (e) { return true; } // storage blocked: it would come back every time
}

export default function FloatingTimer() {
  const [pipWindow, setPipWindow] = useState(null);
  const pipRef = useRef(null);
  const [showTip, setShowTip] = useState(() => !wasTipSeen());

  // Logging out takes the header away, and the window with it
  useEffect(() => () => { if (pipRef.current) pipRef.current.close(); }, []);

  if (!isSupported()) return null;

  const closeTip = () => {
    setShowTip(false);
    try { localStorage.setItem(TIP_SEEN_KEY, '1'); } catch (e) { /* not remembered - fine */ }
  };

  const toggle = async () => {
    closeTip();
    if (pipRef.current) {
      pipRef.current.close();
      return;
    }
    try {
      const pip = await window.documentPictureInPicture.requestWindow({
        width: 240,
        height: 52, // the smallest Chrome allows
        preferInitialWindowPlacement: true, // this size, not the one the browser remembers from last time
        disallowReturnToOpener: true // no "back to tab" button in the browser's title bar
      });
      const style = pip.document.createElement('style');
      style.textContent = floatingTimerStyles;
      pip.document.head.appendChild(style);
      pip.document.title = 'Fiëro timer';
      pip.document.documentElement.lang = 'en';
      pip.addEventListener('pagehide', () => {
        pipRef.current = null;
        setPipWindow(null);
      });
      pipRef.current = pip;
      setPipWindow(pip);
    } catch (error) {
      toastr.error('The floating timer could not be opened');
    }
  };

  const title = pipWindow ? 'Close the timer window' : 'Open your task timer in a small window that stays on top of every tab and app';
  return (
    <div className="fx-pop">
      <button type="button" className={'fx-whos-in fx-pop-btn' + (pipWindow ? ' active' : '')}
        title={title} aria-label={title} aria-pressed={!!pipWindow} onClick={toggle}>
        <i className="bx bx-window-open"></i>
        <span>{pipWindow ? 'Close timer' : 'Floating timer'}</span>
      </button>
      {showTip && (
        <div className="fx-pop-tip" role="note">
          <strong><em>New</em>Keep your timer in sight</strong>
          <p>Open it in a small window that stays on top while you work in other tabs and apps.</p>
          <div>
            <button type="button" className="btn btn-sm btn-primary" onClick={toggle}>Try it</button>
            <button type="button" className="btn btn-sm btn-link" onClick={closeTip}>Got it</button>
          </div>
        </div>
      )}
      {pipWindow && createPortal(<TimerPanel pip={pipWindow} />, pipWindow.document.body)}
    </div>
  );
}

function TimerPanel({ pip }) {
  const { userCan } = useAuth();
  const navigate = useNavigate();
  const [timer, setTimer] = useState(undefined); // { taskId }, null = no task running, undefined = loading
  const [task, setTask] = useState(null); // the running task's document
  const [projects, setProjects] = useState([]);
  const [today, setToday] = useState(null); // my task hours of today: { totalSeconds, isRunning, loadedAt }
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false); // the last refresh didn't reach the server
  const [stopping, setStopping] = useState(false);
  const [, setTick] = useState(0);

  // The browser slows down the clocks of a tab in the background, so both use the small window's own
  useEffect(() => {
    let active = true;
    const load = () => {
      api.call('projectTasks.getRunningTimers', (error, timers) => {
        if (!active) return;
        setFailed(!!error);
        if (error) return;
        const running = (timers || []).find((t) => t.timerState && t.timerState.isRunning && !t.timerState.isPaused);
        setTimer(running ? { taskId: running.taskId } : null);
      });
      api.call('projectTasks.getMyTodayHours', null, null, (error, result) => {
        if (active && !error && result) {
          setToday({ totalSeconds: result.totalSeconds || 0, isRunning: !!result.isRunning, loadedAt: Date.now() });
        }
      });
    };
    load();
    api.call('project.getAllForDropdown', (error, list) => { if (active && !error) setProjects(list || []); });
    const stopListening = onDataChanged(load);
    const refresh = pip.setInterval(load, REFRESH_MS);
    const tick = pip.setInterval(() => setTick((n) => n + 1), 1000);
    return () => {
      active = false;
      stopListening();
      pip.clearInterval(refresh);
      pip.clearInterval(tick);
    };
  }, [pip]);

  const taskId = timer ? timer.taskId : null;
  useEffect(() => {
    setTask(null);
    if (!taskId) return undefined;
    let active = true;
    api.call('projectTasks.getById', taskId, (error, result) => { if (active && !error) setTask(result || null); });
    return () => { active = false; };
  }, [taskId]);

  /** Shows a page in the app's tab. An open popup there may hold unsaved text, so it is left alone. */
  const openInApp = (path) => {
    window.focus();
    if (document.querySelector('.modal.show')) {
      setMessage('Close the popup in the app first');
      return;
    }
    setMessage('');
    navigate(path);
  };

  /** Stops the timer and shows the Tasks page. What happened is also said in the app, where the user looks now. */
  const stop = () => {
    window.focus(); // the browser only allows this directly on the click
    setStopping(true);
    setMessage('');
    clearLegacyTimerShadow(taskId);
    api.call('projectTasks.stopTimer', taskId, (error, result) => {
      setStopping(false);
      if (error) {
        const reason = error.reason || 'The timer could not be stopped';
        setMessage(reason);
        toastr.error(reason);
        return;
      }
      const done = result && result.success === false ? 'The timer was already stopped' : 'Timer stopped and saved';
      setTimer(null);
      setMessage(done);
      toastr.success(done);
      // An open popup in the app may hold unsaved text, so the page stays then
      if (!document.querySelector('.modal.show')) navigate('/task/list');
    });
  };

  // A message takes the place of the task name for a moment
  useEffect(() => {
    if (!message) return undefined;
    const timeout = pip.setTimeout(() => setMessage(''), 4000);
    return () => pip.clearTimeout(timeout);
  }, [pip, message]);

  const now = Date.now();
  const secondsSince = (time) => Math.max(0, (now - new Date(time).getTime()) / 1000);
  // The same clock as "Tasks" in the header: all my task time of today, not only since the last start
  const taskSeconds = today ? today.totalSeconds + (today.isRunning ? secondsSince(today.loadedAt) : 0) : 0;

  const project = task && projects.find((p) => p._id === task.projectId);
  const details = [task && task.taskId, project && project.name].filter(Boolean).join(' · ');

  const status = failed ? 'Can’t reach the server. Trying again…' : message;

  return (
    <main className="ft">
      <div className="ft-row">
        <span title="Task hours today" className={'ft-clock' + (timer ? ' is-running' : '')}>{formatClock(taskSeconds)}</span>
        {timer && (
          <button type="button" className="ft-btn ft-stop" title="Stop the timer" aria-label="Stop the timer"
            disabled={stopping} onClick={stop}></button>
        )}
        {userCan('task_create') && (
          <button type="button" className="ft-btn ft-new" title="New task" aria-label="New task"
            onClick={() => openInApp('/task/list?new=1')}>+</button>
        )}
      </div>

      <div className="ft-message" role="status">{status}</div>
      {!status && (timer ? (
        <button type="button" className="ft-task" title={[task && task.taskName, details, 'Click to open it in the app'].filter(Boolean).join('\n')}
          onClick={() => openInApp('/task/list?task=' + encodeURIComponent(timer.taskId))}>
          {task ? task.taskName : 'Loading task…'}
        </button>
      ) : (
        <button type="button" className="ft-task ft-none" title="Open my tasks in the app" onClick={() => openInApp('/task/list')}>
          {timer === null ? 'No task running' : 'Loading…'}
        </button>
      ))}
    </main>
  );
}
