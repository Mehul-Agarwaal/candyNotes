import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { ConflictDialog } from '../src/components/ConflictDialog.jsx';

describe('ConflictDialog', () => {
  const localNote = {
    noteId: 'n1',
    title: 'My Title',
    content: 'My Content',
    updatedLocallyAt: Date.now(),
  };

  test('calls Keep mine, Keep theirs, and Keep both handlers', () => {
    const onKeepMine = vi.fn();
    const onKeepTheirs = vi.fn();
    const onKeepBoth = vi.fn();

    render(
      <ConflictDialog
        open={true}
        localNote={localNote}
        serverNote={{ noteId: 'n1', title: 'Server Title', content: 'Server Content', deleted: false }}
        onKeepMine={onKeepMine}
        onKeepTheirs={onKeepTheirs}
        onKeepBoth={onKeepBoth}
      />
    );

    expect(screen.getByText('Two versions, one note')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Keep mine'));
    expect(onKeepMine).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('Keep theirs'));
    expect(onKeepTheirs).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('Keep both'));
    expect(onKeepBoth).toHaveBeenCalledTimes(1);
  });

  test('renders tombstone variant with Restore my version and Accept deletion', () => {
    const onKeepMine = vi.fn();
    const onKeepTheirs = vi.fn();

    render(
      <ConflictDialog
        open={true}
        localNote={localNote}
        serverNote={{ noteId: 'n1', deleted: true }}
        onKeepMine={onKeepMine}
        onKeepTheirs={onKeepTheirs}
        onKeepBoth={vi.fn()}
      />
    );

    fireEvent.click(screen.getByText('Restore my version'));
    expect(onKeepMine).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('Accept deletion'));
    expect(onKeepTheirs).toHaveBeenCalledTimes(1);
  });
});
