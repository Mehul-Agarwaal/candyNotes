import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { SyncStatus } from '../src/components/SyncStatus.jsx';

describe('SyncStatus', () => {
  test('renders each sync state with accessible text', () => {
    const { rerender } = render(
      <SyncStatus status={{ state: 'synced', pendingCount: 0 }} isGuest={false} />
    );
    expect(screen.getByText('All sweets stored')).toBeInTheDocument();

    rerender(<SyncStatus status={{ state: 'syncing', pendingCount: 1 }} isGuest={false} />);
    expect(screen.getByText('Syncing...')).toBeInTheDocument();

    rerender(<SyncStatus status={{ state: 'offline', pendingCount: 0 }} isGuest={false} />);
    expect(screen.getByText('Offline - saved on this device')).toBeInTheDocument();

    rerender(<SyncStatus status={{ state: 'synced', pendingCount: 3 }} isGuest={false} />);
    expect(screen.getByText('3 notes waiting to sync')).toBeInTheDocument();

    rerender(<SyncStatus status={{ state: 'error', pendingCount: 1 }} isGuest={false} />);
    expect(screen.getByText('Sync problem - retrying')).toBeInTheDocument();

    rerender(<SyncStatus status={{ state: 'synced', pendingCount: 0 }} isGuest={true} />);
    expect(screen.getByText('Guest (local only)')).toBeInTheDocument();
  });
});
