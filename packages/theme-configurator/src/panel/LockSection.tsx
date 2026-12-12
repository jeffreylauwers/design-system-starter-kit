import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import {
  Button,
  CheckboxGroup,
  CheckboxOption,
  FormFieldset,
  Paragraph,
} from '@dsn-starter-kit/components-react';
import {
  LOCK_ROLES,
  buildColorGroup,
  checkLock,
  deltaEOK,
  paletteOptions,
  parseToOklch,
  suggestLockColor,
} from '@dsn-starter-kit/theme-engine';
import type {
  ColorGroupSource,
  LockCheck,
  LockRole,
} from '@dsn-starter-kit/theme-engine';

const NUMBER = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 2 });
const WHOLE = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 0 });

/** "4,72:1 op bg-default (eis 4,5:1), APCA Lc 68" for every requirement. */
function describe(check: LockCheck): string {
  return check.requirements
    .map(
      (item) =>
        `${NUMBER.format(item.ratio)}:1 ${item.label} (eis ${NUMBER.format(item.required)}:1), APCA Lc ${WHOLE.format(Math.abs(item.apca))}`
    )
    .join('; ');
}

interface RoleStatus {
  check: LockCheck;
  /** The nearest color that passes, when this one does not. */
  suggestion: string | null;
  /** Where dark mode ends up on a locked role, and how far from the brand. */
  dark?: { hex: string; delta: number };
}

/** Everything the lock section shows, computed from the group's config. */
function roleStatuses(
  name: string,
  source: ColorGroupSource,
  intensity: number
): RoleStatus[] {
  const base = parseToOklch(source.base);
  if (!base) return [];
  const options = paletteOptions(source);
  const dark = source.lock?.length
    ? buildColorGroup(name, name, source.base, base, 'dark', intensity, options)
    : null;

  return LOCK_ROLES.map((role) => {
    const check = checkLock(base, role, intensity, options);
    const darkToken =
      dark && source.lock?.includes(role)
        ? role === 'inverse-bg-default'
          ? dark.inverseTokens['inverse-bg-default']
          : dark.tokens[role]
        : null;
    return {
      check,
      suggestion: check.ok
        ? null
        : suggestLockColor(base, role, intensity, options),
      dark: darkToken
        ? { hex: darkToken.hex, delta: deltaEOK(base, darkToken.oklch) }
        : undefined,
    };
  });
}

export interface LockSectionProps {
  name: string;
  source: ColorGroupSource;
  intensity: number;
  onChange: (lock: LockRole[]) => void;
  /** Replaces the base color, e.g. with a suggestion that passes. */
  onUseColor: (color: string) => void;
}

/**
 * Locking the brand color onto color-default, border-default and
 * inverse-bg-default: exactly in light mode, as one lighter version in dark
 * mode. Every role shows the ratio it reaches
 * and what it needs; a role the color cannot reach is disabled, with the
 * nearest color that does as a one-click suggestion.
 */
export function LockSection({
  name,
  source,
  intensity,
  onChange,
  onUseColor,
}: LockSectionProps) {
  // The group's config object only changes when the group changes.
  const statuses = useMemo(
    () => roleStatuses(name, source, intensity),
    [name, source, intensity]
  );
  const locked = new Set(source.lock ?? []);

  function toggle(role: LockRole, checked: boolean) {
    onChange(
      LOCK_ROLES.filter((item) => (item === role ? checked : locked.has(item)))
    );
  }

  if (statuses.length === 0) return null;

  return (
    <FormFieldset
      legend="Zet huisstijlkleur vast op"
      description="In light mode komt de basiskleur exact op die rol. Dark mode maakt de basiskleur lichter, met dezelfde tint en chroma, tot hij genoeg contrast heeft, en zet die ene kleur op dezelfde rollen. Hover en active worden in beide modi ervan afgeleid."
    >
      <CheckboxGroup>
        {statuses.map(({ check, suggestion, dark }) => {
          const id = `lock-${name}-${check.role}`;
          const isLocked = locked.has(check.role);
          return (
            <div key={check.role} className="tc-lock">
              <CheckboxOption
                id={id}
                label={check.role}
                checked={isLocked}
                disabled={!check.ok && !isLocked}
                aria-describedby={`${id}-feedback`}
                onChange={(event) => toggle(check.role, event.target.checked)}
              />
              <Paragraph variant="small-print" id={`${id}-feedback`}>
                {check.ok ? 'Voldoet: ' : 'Haalt de eis niet: '}
                {describe(check)}.
                {dark &&
                  ` In dark mode: ${dark.hex} (ΔE ${NUMBER.format(dark.delta)}).`}
              </Paragraph>
              {suggestion && (
                <div className="tc-lock__suggestion">
                  <span
                    className="tc-lock__chip"
                    aria-hidden="true"
                    style={{ '--tc-chip-color': suggestion } as CSSProperties}
                  />
                  <Button
                    variant="default"
                    size="small"
                    onClick={() => onUseColor(suggestion)}
                  >
                    Gebruik {suggestion}
                    <span className="dsn-visually-hidden">
                      {' '}
                      als basiskleur van {name}
                    </span>
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </CheckboxGroup>
    </FormFieldset>
  );
}
