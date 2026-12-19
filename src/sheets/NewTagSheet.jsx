import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Sheet, { SheetHeader } from '../components/Sheet';
import { Button, Icon, IconButton, TagPill, TagSwatch } from '../components/ui';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { TAG_COLORS } from '../lib/tasks';
import { haptic } from '../lib/haptics';

/** "28 New Tag" */
export default function NewTagSheet({ open, onClose, initialName = '', draftTitle, draftMeta, onCreated }) {
  const { tags, createTag } = useData();
  const toast = useToast();
  const used = new Set(tags.map((t) => t.color));
  const [name, setName] = useState(initialName);
  const [color, setColor] = useState(() => TAG_COLORS.find((c) => !used.has(c)) || 'slate');
  const [error, setError] = useState('');

  const clean = name.trim();

  const submit = () => {
    if (!clean) {
      setError('Give your tag a name');
      haptic.warn();
      return;
    }
    if (tags.some((t) => t.name.toLowerCase() === clean.toLowerCase())) {
      setError('You already have a tag with that name');
      haptic.warn();
      return;
    }
    const tag = createTag(clean, color);
    haptic.success();
    onCreated?.(tag);
    toast.show({ message: `Tag “${tag.name}” created`, icon: 'sell-outline-rounded' });
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} label="New tag">
      <form
        className="form-stack"
        style={{ gap: 20 }}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <SheetHeader
          title="New tag"
          subtitle="Group your own updates your way"
          action={<IconButton icon="close-rounded" label="Close" onClick={onClose} />}
        />
        <div className="fgroup">
          <label className="lbl" htmlFor="nt-name">
            Name
          </label>
          <div className="input input-focusable" data-invalid={error ? 'yes' : 'no'}>
            <input
              id="nt-name"
              autoFocus
              value={name}
              maxLength={24}
              placeholder="e.g. Billing"
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              style={{ fontWeight: 'var(--font-weight-bold)' }}
            />
            <span className="mono" style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-45)' }}>
              {name.length}/24
            </span>
          </div>
          <AnimatePresence>
            {error && (
              <motion.span
                className="field-error"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                {error}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div className="fgroup">
          <span className="lbl">Color</span>
          <div className="swatch-row">
            {TAG_COLORS.map((c) => (
              <TagSwatch key={c} color={c} selected={c === color} onClick={() => setColor(c)} />
            ))}
          </div>
        </div>
        <div className="preview-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
            <b className="ellipsis">{draftTitle || 'Your next update'}</b>
            <span className="preview-meta">
              <motion.span key={color + clean} initial={{ scale: 0.85 }} animate={{ scale: 1 }} style={{ display: 'inline-flex' }}>
                <TagPill color={color} label={clean || 'Tag'} />
              </motion.span>
              <span className="ellipsis">{draftMeta || 'Medium'}</span>
            </span>
          </div>
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-45)' }}>Preview</span>
        </div>
        <p className="lock-note">
          <Icon name="lock-outline-rounded" />
          <span>Only you see this tag. Teammates see your update, never your tags.</span>
        </p>
        <Button type="submit" onClick={() => {}}>
          {onCreated ? 'Create tag and use it' : 'Create tag'}
        </Button>
      </form>
    </Sheet>
  );
}
