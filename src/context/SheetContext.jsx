import { createContext, lazy, Suspense, useCallback, useContext, useMemo, useState } from 'react';

const SheetContext = createContext(null);

const QuickStatusSheet = lazy(() => import('../sheets/QuickStatusSheet'));
const UpdateFormSheet = lazy(() => import('../sheets/UpdateFormSheet'));
const SwitchWorkspaceSheet = lazy(() => import('../sheets/SwitchWorkspaceSheet'));
const NewTagSheet = lazy(() => import('../sheets/NewTagSheet'));
const NotificationsSheet = lazy(() => import('../sheets/NotificationsSheet'));
const WorkspaceSettingsSheet = lazy(() => import('../sheets/WorkspaceSettingsSheet'));
const AccountSheet = lazy(() => import('../sheets/AccountSheet'));
const ManageTagsSheet = lazy(() => import('../sheets/ManageTagsSheet'));
const ConfirmSheet = lazy(() => import('../sheets/ConfirmSheet'));
const ReminderSheet = lazy(() => import('../sheets/ReminderSheet'));

const REGISTRY = {
  quickStatus: QuickStatusSheet,
  updateForm: UpdateFormSheet,
  switchWorkspace: SwitchWorkspaceSheet,
  newTag: NewTagSheet,
  notifications: NotificationsSheet,
  workspaceSettings: WorkspaceSettingsSheet,
  account: AccountSheet,
  manageTags: ManageTagsSheet,
  confirm: ConfirmSheet,
  reminder: ReminderSheet,
};

/**
 * Sheets are a stack so one can open over another (Add update → New tag).
 * Each entry stays mounted while it animates out.
 */
export function SheetProvider({ children }) {
  const [stack, setStack] = useState([]);

  const open = useCallback((kind, props = {}) => {
    const id = `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setStack((s) => [...s, { id, kind, props, open: true }]);
    return id;
  }, []);

  const close = useCallback((id) => {
    setStack((s) => s.map((e) => (e.id === id ? { ...e, open: false } : e)));
    setTimeout(() => setStack((s) => s.filter((e) => e.id !== id)), 450);
  }, []);

  const closeAll = useCallback(() => {
    setStack((s) => s.map((e) => ({ ...e, open: false })));
    setTimeout(() => setStack([]), 450);
  }, []);

  const api = useMemo(
    () => ({
      open,
      close,
      closeAll,
      openQuickStatus: (task) => open('quickStatus', { task }),
      openUpdateForm: (props) => open('updateForm', props),
      openSwitchWorkspace: () => open('switchWorkspace'),
      openNewTag: (props) => open('newTag', props),
      openNotifications: () => open('notifications'),
      openWorkspaceSettings: () => open('workspaceSettings'),
      openAccount: () => open('account'),
      openManageTags: () => open('manageTags'),
      openReminder: () => open('reminder'),
      confirm: (props) =>
        new Promise((resolve) => {
          open('confirm', { ...props, resolve });
        }),
    }),
    [open, close, closeAll]
  );

  return (
    <SheetContext.Provider value={api}>
      {children}
      <Suspense fallback={null}>
        {stack.map((entry) => {
          const Comp = REGISTRY[entry.kind];
          return (
            <Comp
              key={entry.id}
              {...entry.props}
              open={entry.open}
              onClose={() => close(entry.id)}
            />
          );
        })}
      </Suspense>
    </SheetContext.Provider>
  );
}

export function useSheets() {
  const ctx = useContext(SheetContext);
  if (!ctx) throw new Error('useSheets must be used within SheetProvider');
  return ctx;
}
