import { useCallback } from 'react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../services/api';
import { haptic } from '../lib/haptics';

/** Delete with a 4.5s undo toast, shared by swipe rows and sheets. */
export function useDeleteWithUndo() {
  const { deleteTask } = useData();
  const toast = useToast();
  return useCallback(
    (task) => {
      haptic.warn();
      const { undo } = deleteTask(task._id, {
        onError: (err) => toast.show({ tone: 'error', message: errorMessage(err, 'Could not delete update') }),
      });
      toast.show({
        message: 'Update deleted',
        icon: 'delete-outline-rounded',
        duration: 4500,
        action: { label: 'Undo', onClick: undo },
      });
    },
    [deleteTask, toast]
  );
}
