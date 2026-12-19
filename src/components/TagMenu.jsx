import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Icon, TagOption, TagPicker } from './ui';
import { useData } from '../context/DataContext';
import { useSheets } from '../context/SheetContext';

/**
 * TagPicker chip + its TagMenu dropdown ("27 Add · Tag dropdown"). Search
 * filters the user's tags or offers to create one; tags are private.
 */
export default function TagSelect({ value, onChange, size = 'md', draftTitle, draftMeta, placement = 'auto' }) {
  const { tags } = useData();
  const { openNewTag, openManageTags } = useSheets();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [pos, setPos] = useState(null);
  const anchor = useRef(null);
  const menu = useRef(null);

  const q = query.trim().toLowerCase();
  const filtered = q ? tags.filter((t) => t.name.toLowerCase().includes(q)) : tags;
  const exact = tags.some((t) => t.name.toLowerCase() === q);

  const place = () => {
    const r = anchor.current?.getBoundingClientRect();
    if (!r) return;
    const width = 264;
    const left = Math.min(Math.max(12, r.right - width), window.innerWidth - width - 12);
    const spaceBelow = window.innerHeight - r.bottom;
    const up = placement === 'up' || (placement === 'auto' && spaceBelow < 380);
    setPos(up ? { left, bottom: window.innerHeight - r.top + 8, up } : { left, top: r.bottom + 8, up });
  };

  useLayoutEffect(() => {
    if (open) place();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (!menu.current?.contains(e.target) && !anchor.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    const onResize = () => place();
    document.addEventListener('pointerdown', onDoc);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, true);
    return () => {
      document.removeEventListener('pointerdown', onDoc);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const choose = (tag) => {
    onChange(value && value.name === tag.name ? null : { name: tag.name, color: tag.color });
    setOpen(false);
    setQuery('');
  };

  const create = () => {
    setOpen(false);
    openNewTag({
      initialName: query.trim(),
      draftTitle,
      draftMeta,
      onCreated: (tag) => onChange(tag),
    });
    setQuery('');
  };

  return (
    <>
      <TagPicker
        ref={anchor}
        size={size}
        open={open}
        color={value?.name ? value.color : 'none'}
        label={value?.name || 'Tag'}
        onClick={() => setOpen((o) => !o)}
      />
      {createPortal(
        <AnimatePresence>
          {open && pos && (
            <motion.div
              ref={menu}
              className="tm"
              role="listbox"
              style={{ position: 'fixed', zIndex: 120, ...pos, transformOrigin: pos.up ? 'bottom right' : 'top right' }}
              initial={{ opacity: 0, scale: 0.9, y: pos.up ? 8 : -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: pos.up ? 6 : -6 }}
              transition={{ type: 'spring', stiffness: 520, damping: 34 }}
            >
              <div className="tm-s">
                <Icon name="search-rounded" />
                <input
                  className="tm-q"
                  autoFocus
                  value={query}
                  maxLength={24}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Find or create a tag"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (filtered[0] && (exact || !q)) choose(filtered[0]);
                      else if (q) create();
                    }
                  }}
                />
              </div>
              <div className="tm-opts">
                {filtered.map((t, i) => (
                  <TagOption
                    key={t.name}
                    color={t.color}
                    label={t.name}
                    count={t.count}
                    selected={value?.name === t.name}
                    divider={i < filtered.length - 1}
                    onClick={() => choose(t)}
                  />
                ))}
                {!filtered.length && (
                  <span style={{ padding: '6px 14px 12px', fontSize: 'var(--text-sm)', color: 'var(--color-ink-45)' }}>
                    {tags.length ? 'No tag matches' : 'No tags yet — make your first one'}
                  </span>
                )}
              </div>
              {(!q || !exact) && (
                <button type="button" className="tm-cr tap" onClick={create}>
                  <span className="tm-pl">
                    <Icon name="add-rounded" />
                  </span>
                  <span>{q ? `Create “${query.trim()}”` : 'New tag'}</span>
                </button>
              )}
              <div className="tm-ft">
                <Icon name="lock-outline-rounded" />
                <span>Only you see your tags</span>
                <button
                  type="button"
                  className="tap"
                  onClick={() => {
                    setOpen(false);
                    openManageTags();
                  }}
                >
                  <b>Manage</b>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
