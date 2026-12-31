/**
 * "New leave policy" popup: shown once to every employee, at the first login after the policy has
 * started. The server remembers that it was closed (seenNotices of the user).
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { hasNewPolicyStarted } from '../../lib/shared/leaveRequests';
import './leavePolicyNotice.css';

const NOTICE = 'leavePolicy2027';

const DAYS = [
  ['6', 'Casual Leave'],
  ['4', 'Sick Leave'],
  ['14', 'Earned Leave'],
  ['6', 'Holidays'],
];

// The user who closed it on this page: `user` is only read again after a reload
let closedBy = null;

export default function LeavePolicyNotice() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [, setClosed] = useState(false);
  const viewButton = useRef(null);

  const isOpen = !!user && !(user.profile && user.profile.role === 'client')
    && hasNewPolicyStarted()
    && !(user.seenNotices || []).includes(NOTICE)
    && closedBy !== user._id;

  useEffect(() => {
    if (isOpen) viewButton.current.focus();
  }, [isOpen]);

  if (!isOpen) return null;

  const close = () => {
    closedBy = user._id;
    setClosed(true);
    api.call('user.markNoticeSeen', NOTICE).catch(() => {}); // not saved: it is shown again next time
  };

  const viewPolicy = () => {
    close();
    navigate('/policy/leave');
  };

  return (
    <div className="lpn-backdrop">
      <div className="lpn" role="dialog" aria-modal="true" aria-labelledby="lpnTitle">
        <span className="lpn-icon"><i className="bx bx-calendar-check"></i></span>
        <h4 id="lpnTitle">New leave policy available</h4>
        <p>The leave policy has changed from 1 January 2027. Please check it before you plan your leave.</p>
        <div className="lpn-days">
          {DAYS.map(([days, name]) => (
            <div key={name}><b>{days}</b> days<span>{name}</span></div>
          ))}
        </div>
        <div className="lpn-actions">
          <button type="button" className="btn btn-secondary" onClick={close}>Got it</button>
          <button type="button" className="btn btn-primary" ref={viewButton} onClick={viewPolicy}>View Leave Policy</button>
        </div>
      </div>
    </div>
  );
}
