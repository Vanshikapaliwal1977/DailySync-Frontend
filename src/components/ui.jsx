// React ports of the DailySync Doop canvas components. Each mirrors the
// component's props (tone, size, selected…) as data-attributes so the CSS in
// styles/components.css stays a straight copy of the design.
import { forwardRef } from 'react';
import { motion } from 'motion/react';
import icons from '../lib/icons';
import { avatarColor, initials, workspaceInitial } from '../lib/people';
import { STATUS_LABEL } from '../lib/tasks';
import { haptic } from '../lib/haptics';

const spring = { type: 'spring', stiffness: 520, damping: 38, mass: 0.8 };

export function Icon({ name, className = '', size, style, ...rest }) {
  const body = icons[name];
  if (!body) return null;
  return (
    <svg
      viewBox="0 0 24 24"
      className={`ic ${className}`}
      style={size ? { width: size, height: size, ...style } : style}
      aria-hidden="true"
      focusable="false"
      // Icon bodies are static strings bundled from Material Symbols.
      dangerouslySetInnerHTML={{ __html: body }}
      {...rest}
    />
  );
}

export function Avatar({ name = '', seed, size = 'md', ring = 'none', className = '' }) {
  return (
    <span
      className={`av ${className}`}
      data-size={size}
      data-ring={ring}
      style={{ background: avatarColor(seed || name) }}
      title={name}
      aria-label={name}
    >
      {initials(name)}
    </span>
  );
}

export const Button = forwardRef(function Button(
  { tone = 'primary', children, icon, loading, className = '', onClick, ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type="button"
      className={`btn ${className}`}
      data-tone={tone}
      onClick={(e) => {
        haptic.tap();
        onClick?.(e);
      }}
      {...rest}
    >
      {loading ? (
        <span className="spinner" />
      ) : (
        <>
          <span>{children}</span>
          {icon && <Icon name={icon} className="btn-arrow" />}
        </>
      )}
    </button>
  );
});

export function Card({ children, className = '', ...rest }) {
  return (
    <div className={`card ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function ChoicePill({ kind = 'pending', selected, label, onClick }) {
  return (
    <button
      type="button"
      className="cp"
      data-kind={kind}
      data-selected={selected ? 'yes' : 'no'}
      aria-pressed={selected}
      onClick={() => {
        haptic.select();
        onClick?.();
      }}
    >
      <i className="cp-dot" />
      <span className="cp-bars">
        <i />
        <i />
        <i />
      </span>
      <span>{label}</span>
    </button>
  );
}

export function CountTile({ tone = 'teammate', count, name, avatar, onClick }) {
  return (
    <motion.button
      type="button"
      className="tile tap"
      data-tone={tone}
      onClick={onClick}
      whileTap={{ scale: 0.95 }}
    >
      <div className="tile-top">
        {avatar}
        <motion.span
          key={count}
          className="tile-n"
          initial={{ y: 6, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={spring}
        >
          {count}
        </motion.span>
      </div>
      <b className="tile-name">{name}</b>
    </motion.button>
  );
}

export function DayHeader({ day, date, count }) {
  return (
    <div className="dh">
      <b>{day}</b>
      <span className="dh-date">{date}</span>
      <span className="dh-count">{count}</span>
    </div>
  );
}

export function DefaultChip({ icon, iconColor, label, picker, open, children, onClick, ...rest }) {
  return (
    <span
      className="dc tap"
      data-picker={picker ? 'yes' : 'no'}
      data-open={open ? 'yes' : 'no'}
      onClick={onClick}
      {...rest}
    >
      {icon && <Icon name={icon} style={{ color: iconColor }} />}
      <span>{label}</span>
      <Icon name="keyboard-arrow-down-rounded" className="dc-chev" />
      {children}
    </span>
  );
}

export function FAB({ label = 'Add update', onClick, className = '' }) {
  return (
    <motion.button
      type="button"
      className={`fab ${className}`}
      onClick={() => {
        haptic.tap();
        onClick?.();
      }}
      initial={{ scale: 0.6, opacity: 0, y: 20 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ scale: 0.6, opacity: 0, y: 20 }}
      whileTap={{ scale: 0.94 }}
      transition={spring}
    >
      <Icon name="add-rounded" />
      <span>{label}</span>
    </motion.button>
  );
}

export function FilterChip({ active, label, count, lead, onClick, layoutGroup = 'fc' }) {
  return (
    <button
      type="button"
      className="fc tap"
      data-active={active ? 'yes' : 'no'}
      aria-pressed={active}
      onClick={() => {
        haptic.select();
        onClick?.();
      }}
    >
      {active && <motion.span layoutId={`${layoutGroup}-bg`} className="fc-bg" transition={spring} />}
      {lead && <span className="fc-lead">{lead}</span>}
      <span>
        {label}
        {count !== undefined && count !== '' && ` · ${count}`}
      </span>
    </button>
  );
}

export function IconButton({ icon, label, badge, onClick, className = '', ...rest }) {
  return (
    <motion.button
      type="button"
      className={`ib ${className}`}
      aria-label={label}
      title={label}
      onClick={(e) => {
        haptic.tap();
        onClick?.(e);
      }}
      whileTap={{ scale: 0.9 }}
      {...rest}
    >
      <Icon name={icon} />
      {badge && <span className="ib-badge" />}
    </motion.button>
  );
}

export function InviteCodeRow({ code, onCopy, onInvite, copied }) {
  return (
    <div className="icr">
      <Icon name="link-rounded" className="icr-lk" />
      <span className="icr-lbl">Invite code</span>
      <b className="icr-code">{code}</b>
      <button type="button" className="icr-copy tap" aria-label="Copy invite code" onClick={onCopy}>
        <motion.span
          key={copied ? 'ok' : 'copy'}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={spring}
          style={{ display: 'inline-flex', color: copied ? 'var(--color-done)' : undefined }}
        >
          <Icon name={copied ? 'check-rounded' : 'content-copy-outline-rounded'} />
        </motion.span>
      </button>
      <button type="button" className="icr-btn tap" onClick={onInvite}>
        <Icon name="person-add-outline-rounded" />
        <span>Invite</span>
      </button>
    </div>
  );
}

export function MemberRow({ you, divider = true, name, role, count, avatar, onClick }) {
  return (
    <button type="button" className={`mr tap ${divider ? 'row-divider' : ''}`} onClick={onClick}>
      {avatar}
      <div className="mr-tx">
        <div className="mr-nm">
          <b>{name}</b>
          {you && <span className="mr-you">You</span>}
        </div>
        <span className="mr-role">{role}</span>
      </div>
      <span className="mr-cnt">
        <span className="mr-n">{count}</span>
        <span className="mr-u">{count === 1 ? 'update' : 'updates'}</span>
        <Icon name="chevron-right-rounded" className="chev" />
      </span>
    </button>
  );
}

export function SectionHeader({ title, link, linkTone = 'accent', onLink, as: As = 'h2' }) {
  return (
    <div className="sh" data-link-tone={linkTone}>
      <As>{title}</As>
      {link &&
        (onLink ? (
          <button type="button" className="sh-link tap" onClick={onLink}>
            {link}
          </button>
        ) : (
          <span className="sh-link">{link}</span>
        ))}
    </div>
  );
}

export function SegmentTabs({ value, onChange, options, layoutId = 'seg' }) {
  return (
    <div className="segtrack" role="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            className="seg"
            data-active={active ? 'yes' : 'no'}
            onClick={() => {
              if (!active) haptic.select();
              onChange(o.value);
            }}
          >
            {active && <motion.span layoutId={layoutId} className="seg-pill" transition={spring} />}
            <span>{o.label}</span>
            {o.count !== undefined && <span className="seg-badge">{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function SettingsRow({ tone = 'default', divider = true, icon, label, value, onClick, trailing }) {
  return (
    <button
      type="button"
      className={`sr tap ${divider ? 'row-divider' : ''}`}
      data-tone={tone}
      onClick={onClick}
    >
      <Icon name={icon} />
      <span className="sr-lb">{label}</span>
      {value !== undefined && <span className="sr-val">{value}</span>}
      {trailing}
      {tone !== 'danger' && !trailing && <Icon name="chevron-right-rounded" className="chev" />}
    </button>
  );
}

export function StatusChip({ status = 'pending', editable, onClick }) {
  const content = (
    <>
      <i className="chip-dot pulse-ring" />
      <motion.span key={status} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
        {STATUS_LABEL[status]}
      </motion.span>
      {editable && <Icon name="unfold-more-rounded" className="chip-more" />}
    </>
  );
  if (!editable) {
    return (
      <span className="chip" data-status={status}>
        {content}
      </span>
    );
  }
  return (
    <motion.button
      type="button"
      layout
      className="chip"
      data-status={status}
      data-editable="yes"
      aria-label={`Status: ${STATUS_LABEL[status]}. Change status`}
      onClick={(e) => {
        e.stopPropagation();
        haptic.tap();
        onClick?.(e);
      }}
      transition={spring}
    >
      {content}
    </motion.button>
  );
}

const TABS = [
  { key: 'home', label: 'Home', off: 'home-outline-rounded', on: 'home-rounded' },
  { key: 'updates', label: 'Updates', off: 'format-list-bulleted-rounded', on: 'format-list-bulleted-rounded' },
  { key: 'team', label: 'Team', off: 'group-outline-rounded', on: 'group-rounded' },
  { key: 'me', label: 'Me', off: 'person-outline-rounded', on: 'person-rounded' },
];

export function TabBar({ active, onSelect }) {
  return (
    <nav className="tb" aria-label="Main">
      <div className="tb-cap">
        {TABS.map((t) => {
          const on = t.key === active;
          return (
            <button
              key={t.key}
              type="button"
              className="tb-tab"
              data-active={on ? 'yes' : 'no'}
              aria-current={on ? 'page' : undefined}
              onClick={() => {
                if (!on) haptic.select();
                onSelect(t.key);
              }}
            >
              {on && <motion.span layoutId="tb-pill" className="tb-pill" transition={spring} />}
              <motion.span
                animate={on ? { scale: [1, 1.18, 1] } : { scale: 1 }}
                transition={{ duration: 0.35 }}
                style={{ display: 'inline-flex' }}
              >
                <Icon name={on ? t.on : t.off} />
              </motion.span>
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function TagFilterChip({ color = 'all', active, label, count, onClick }) {
  return (
    <button
      type="button"
      className="tf tap"
      data-color={color}
      data-active={active ? 'yes' : 'no'}
      aria-pressed={active}
      onClick={() => {
        haptic.select();
        onClick?.();
      }}
    >
      <i className="tf-d" />
      <span>{label}</span>
      <span className="tf-n">{count}</span>
    </button>
  );
}

export function TagOption({ color, selected, divider = true, label, count, onClick }) {
  return (
    <button
      type="button"
      className={`to ${divider ? 'row-divider' : ''}`}
      data-color={color}
      data-selected={selected ? 'yes' : 'no'}
      onClick={() => {
        haptic.select();
        onClick?.();
      }}
    >
      <i className="to-d" />
      <span className="to-l">{label}</span>
      {selected ? <Icon name="check-rounded" className="to-ck" /> : <span className="to-n">{count}</span>}
    </button>
  );
}

export const TagPicker = forwardRef(function TagPicker(
  { color = 'none', open, size = 'md', label = 'Tag', onClick },
  ref
) {
  return (
    <button
      ref={ref}
      type="button"
      className="tk tap"
      data-color={color}
      data-open={open ? 'yes' : 'no'}
      data-size={size}
      aria-haspopup="listbox"
      aria-expanded={open}
      onClick={() => {
        haptic.tap();
        onClick?.();
      }}
    >
      {color === 'none' ? <Icon name="sell-outline-rounded" className="tk-ic" /> : <i className="tk-d" />}
      <span>{label}</span>
      <Icon name="keyboard-arrow-down-rounded" className="tk-chev" />
    </button>
  );
});

export function TagPill({ color = 'slate', label }) {
  return (
    <span className="tp" data-color={color}>
      <i className="tp-d" />
      <span>{label}</span>
    </span>
  );
}

export function TagStat({ color, label, count, done, onClick }) {
  return (
    <button type="button" className="ts tap" data-color={color} onClick={onClick}>
      <div className="ts-h">
        <i className="ts-d" />
        <b>{label}</b>
      </div>
      <div className="ts-m">
        <span className="ts-n">{count}</span>
        <span className="ts-dn">{done}</span>
      </div>
    </button>
  );
}

export function TagSwatch({ color, selected, onClick }) {
  return (
    <button
      type="button"
      className="sw"
      data-color={color}
      data-selected={selected ? 'yes' : 'no'}
      aria-label={color}
      aria-pressed={selected}
      onClick={() => {
        haptic.select();
        onClick?.();
      }}
    >
      <i />
    </button>
  );
}

export function UpdateRow({ divider = true, title, meta, lead, tag, status, onClick, done }) {
  return (
    <div
      className={`ur ${divider ? 'row-divider' : ''} ${onClick ? 'tap' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      style={onClick ? { cursor: 'pointer' } : undefined}
    >
      {lead}
      <div className="ur-tx">
        <b className="ur-title" style={done ? { color: 'var(--color-ink-70)' } : undefined}>
          {title}
        </b>
        <span className="ur-ml">
          {tag}
          <span className="ur-m">{meta}</span>
        </span>
      </div>
      <span className="ur-st">{status}</span>
    </div>
  );
}

export function WorkspaceBadge({ name, color, className = '' }) {
  return (
    <span className={`ws-badge ${className}`} style={{ background: color || 'var(--color-done)' }}>
      {workspaceInitial(name)}
    </span>
  );
}

export function WorkspaceRow({ name, color, meta, trailing = 'chevron', divider = true, onClick }) {
  return (
    <button
      type="button"
      className={`wr tap ${divider ? 'row-divider' : ''}`}
      data-trailing={trailing}
      onClick={onClick}
    >
      <WorkspaceBadge name={name} color={color} />
      <div className="wr-tx">
        <b>{name}</b>
        <span>{meta}</span>
      </div>
      {trailing === 'current' && <Icon name="check-circle-rounded" className="wr-chk" />}
      {trailing === 'chevron' && <Icon name="chevron-right-rounded" className="chev" />}
      {trailing === 'new' && <i className="wr-dot" />}
    </button>
  );
}

export function WorkspaceSwitcher({ name, color, onClick }) {
  return (
    <motion.button type="button" className="wsw" onClick={onClick} whileTap={{ scale: 0.96 }}>
      <WorkspaceBadge name={name} color={color} />
      <b>{name}</b>
      <Icon name="keyboard-arrow-down-rounded" />
    </motion.button>
  );
}

export function Logo({ className = '' }) {
  return (
    <span className={`logo ${className}`}>
      <span className="logo-mark">
        <Icon name="sunny-outline-rounded" />
      </span>
      <span className="logo-word">dailysync</span>
    </span>
  );
}

export function Spinner({ size = 20, style }) {
  return <span className="spinner" style={{ width: size, height: size, ...style }} />;
}

export function Toggle({ on, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className="toggle"
      data-on={on ? 'yes' : 'no'}
      onClick={() => {
        haptic.select();
        onChange(!on);
      }}
    >
      <i />
    </button>
  );
}

/** Text field with leading icon, matching the auth forms. */
export const TextField = forwardRef(function TextField(
  { icon, trailing, invalid, className = '', ...inputProps },
  ref
) {
  return (
    <label className={`field ${className}`} data-invalid={invalid ? 'yes' : 'no'}>
      {icon && <Icon name={icon} />}
      <input ref={ref} {...inputProps} />
      {trailing && <span className="field-trailing">{trailing}</span>}
    </label>
  );
});
