import { useEffect, useState } from 'react';
import { getSyncStatus, subscribeSyncStatus } from '../sync/syncEngine.js';

export function useSyncStatus() {
  const [status, setStatus] = useState(getSyncStatus);

  useEffect(() => {
    return subscribeSyncStatus(setStatus);
  }, []);

  return status;
}
