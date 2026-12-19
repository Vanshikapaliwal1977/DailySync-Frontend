import { useRef } from 'react';
import Sheet from '../components/Sheet';
import { Button, Icon } from '../components/ui';

/** Generic confirm used for destructive actions (leave workspace, delete tag…). */
export default function ConfirmSheet({
  open,
  onClose,
  resolve,
  title,
  message,
  confirmLabel = 'Confirm',
  tone = 'danger',
  icon = 'error-outline-rounded',
}) {
  const answered = useRef(false);
  const answer = (value) => {
    if (!answered.current) {
      answered.current = true;
      resolve?.(value);
    }
    onClose();
  };

  return (
    <Sheet open={open} onClose={() => answer(false)} label={title}>
      <div className="confirm">
        <span className="confirm-ic" data-tone={tone}>
          <Icon name={icon} />
        </span>
        <h2 className="sheet-title" style={{ textAlign: 'center' }}>
          {title}
        </h2>
        {message && <p className="confirm-msg">{message}</p>}
        <div className="btn-pair" style={{ width: '100%', marginTop: 8 }}>
          <Button tone="secondary" onClick={() => answer(false)}>
            Cancel
          </Button>
          <Button
            tone="primary"
            style={tone === 'danger' ? { background: 'var(--color-danger)' } : undefined}
            onClick={() => answer(true)}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
