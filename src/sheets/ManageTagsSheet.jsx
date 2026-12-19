import { AnimatePresence, motion } from 'motion/react';
import Sheet, { SheetHeader } from '../components/Sheet';
import { Button, Card, Icon, IconButton } from '../components/ui';
import { useData } from '../context/DataContext';
import { useSheets } from '../context/SheetContext';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../services/api';
import { plural } from '../lib/tasks';

export default function ManageTagsSheet({ open, onClose }) {
  const { tags, deleteTag } = useData();
  const { confirm, openNewTag } = useSheets();
  const toast = useToast();

  const remove = async (tag) => {
    const ok = await confirm({
      title: `Delete “${tag.name}”?`,
      message: tag.count
        ? `It comes off ${plural(tag.count, 'update')}. The updates themselves stay.`
        : 'It is not on any update yet.',
      confirmLabel: 'Delete tag',
      icon: 'delete-outline-rounded',
    });
    if (!ok) return;
    try {
      await deleteTag(tag.name);
      toast.show(`Deleted “${tag.name}”`);
    } catch (err) {
      toast.show({ tone: 'error', message: errorMessage(err) });
    }
  };

  return (
    <Sheet open={open} onClose={onClose} label="Your tags">
      <div className="form-stack" style={{ gap: 16 }}>
        <SheetHeader
          title="Your tags"
          subtitle="Private to you — teammates never see them"
          action={<IconButton icon="close-rounded" label="Close" onClick={onClose} />}
        />
        {tags.length ? (
          <Card>
            <AnimatePresence initial={false} mode="popLayout">
              {tags.map((t, i) => (
                <motion.div
                  key={t.name}
                  layout
                  exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.18 } }}
                  transition={{ type: 'spring', stiffness: 520, damping: 42, mass: 0.7 }}
                  className={`to ${i < tags.length - 1 ? 'row-divider' : ''}`}
                  data-color={t.color}
                  style={{ height: 52 }}
                >
                  <i className="to-d" />
                  <span className="to-l">{t.name}</span>
                  <span className="to-n">{plural(t.count, 'update')}</span>
                  <button type="button" className="icon-ghost tap" aria-label={`Delete ${t.name}`} onClick={() => remove(t)}>
                    <Icon name="delete-outline-rounded" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </Card>
        ) : (
          <div className="empty">
            <span className="empty-ic">
              <Icon name="sell-outline-rounded" />
            </span>
            <b>No tags yet</b>
            <span>Tags group your own updates — by client, project, anything.</span>
          </div>
        )}
        <Button
          tone="secondary"
          onClick={() => {
            openNewTag({});
          }}
        >
          New tag
        </Button>
      </div>
    </Sheet>
  );
}
