import { AlertTriangle, Check, CloudOff, RefreshCw } from 'lucide-react';
import { Badge } from './ui/Badge.jsx';

export function SyncStatus({ status, isGuest }) {
  if (isGuest) {
    return (
      <Badge tone="neutral">
        <CloudOff className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Guest (local only)</span>
      </Badge>
    );
  }

  let tone = 'mint';
  let Icon = Check;
  let text = 'All sweets stored';

  if (status.state === 'offline') {
    tone = 'grape';
    Icon = CloudOff;
    text =
      status.pendingCount > 0
        ? `Offline - ${status.pendingCount} waiting`
        : 'Offline - saved on this device';
  } else if (status.state === 'syncing') {
    tone = 'pink';
    Icon = RefreshCw;
    text = 'Syncing...';
  } else if (status.state === 'error') {
    tone = 'orange';
    Icon = AlertTriangle;
    text = 'Sync problem - retrying';
  } else if (status.pendingCount > 0) {
    tone = 'lemon';
    Icon = RefreshCw;
    text = `${status.pendingCount} ${status.pendingCount === 1 ? 'note' : 'notes'} waiting to sync`;
  }

  return (
    <div aria-live="polite">
      <Badge tone={tone}>
        <Icon
          className={`w-3.5 h-3.5 ${status.state === 'syncing' ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        <span>{text}</span>
      </Badge>
    </div>
  );
}
