import { useState } from 'react';
import Sheet, { SheetHeader } from '../components/Sheet';
import { Button, Card, Icon, IconButton, Toggle } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { reminderLabel, useReminder } from '../hooks/useReminder';

const PRESETS = ['09:00', '09:30', '10:00', '17:30'];

export default function ReminderSheet({ open, onClose }) {
  const [reminder, save] = useReminder();
  const toast = useToast();
  const [on, setOn] = useState(reminder.on);
  const [time, setTime] = useState(reminder.time);

  return (
    <Sheet open={open} onClose={onClose} label="Daily reminder">
      <div className="form-stack" style={{ gap: 18 }}>
        <SheetHeader
          title="Daily reminder"
          subtitle="A gentle nudge if you haven't posted yet"
          action={<IconButton icon="close-rounded" label="Close" onClick={onClose} />}
        />
        <Card>
          <div className="sr" style={{ cursor: 'default' }}>
            <Icon name="alarm-outline-rounded" />
            <span className="sr-lb">Remind me</span>
            <Toggle on={on} onChange={setOn} label="Daily reminder" />
          </div>
        </Card>
        <div className="fgroup" style={{ opacity: on ? 1 : 0.45, transition: 'opacity .2s' }}>
          <span className="lbl">Time</span>
          <label className="due-row tap">
            <span className="due-ic">
              <Icon name="schedule-outline-rounded" />
            </span>
            <b>{reminderLabel(time)}</b>
            <span style={{ flex: 1 }} />
            <Icon name="chevron-right-rounded" style={{ color: 'var(--color-ink-70)', width: 18, height: 18 }} />
            <input
              type="time"
              className="dc-native"
              value={time}
              disabled={!on}
              onChange={(e) => e.target.value && setTime(e.target.value)}
            />
          </label>
          <div className="pill-row hscroll">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                className="cp"
                data-kind="date"
                data-selected={time === p ? 'yes' : 'no'}
                disabled={!on}
                onClick={() => setTime(p)}
              >
                {reminderLabel(p)}
              </button>
            ))}
          </div>
        </div>
        <Button
          onClick={() => {
            save({ on, time });
            if (on && 'Notification' in window && Notification.permission === 'default') {
              Notification.requestPermission().catch(() => {});
            }
            toast.show(on ? `Reminder set for ${reminderLabel(time)}` : 'Reminder off');
            onClose();
          }}
        >
          Save
        </Button>
      </div>
    </Sheet>
  );
}
