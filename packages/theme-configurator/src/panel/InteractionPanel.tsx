import { memo, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  Button,
  FormField,
  FormFieldset,
  Heading,
  Note,
  Paragraph,
  Select,
  Stack,
  TextInput,
} from '@dsn-starter-kit/components-react';
import {
  DURATIONS,
  EASINGS,
  EASING_PRESETS,
  FOCUS_LIMITS,
  POINTER_TARGET_MAX,
  POINTER_TARGET_MIN,
  checkFocus,
  isEasing,
  isValidColor,
  oklchToHex,
  parseToOklch,
} from '@dsn-starter-kit/theme-engine';
import type {
  Duration,
  Easing,
  FocusConfig,
  FocusStyle,
  FocusSurfaces,
  MotionConfig,
} from '@dsn-starter-kit/theme-engine';
import { ColorInput } from '../candidates/ColorInput/ColorInput';
import { RangeInput } from '../candidates/RangeInput/RangeInput';
import { SegmentedControl } from '../candidates/SegmentedControl/SegmentedControl';
import { formatNumber } from './NumberField';

const STYLE_LABELS: Record<FocusStyle, string> = {
  solid: 'Doorgetrokken',
  dashed: 'Gestreept',
  dotted: 'Gestippeld',
  double: 'Dubbel',
};

const DURATION_LABELS: Record<Duration, string> = {
  fast: 'Snel (fast)',
  normal: 'Normaal (normal)',
  slow: 'Langzaam (slow)',
  slower: 'Langzamer (slower)',
};

const EASING_LABELS: Record<Easing, string> = {
  default: 'Standaard (default)',
  enter: 'Binnenkomen (enter)',
  exit: 'Weggaan (exit)',
  move: 'Verplaatsen (move)',
};

/** A color typed or picked; only a valid color reaches onChange. */
function ColorField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (color: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [shown, setShown] = useState(value);
  if (value !== shown) {
    setShown(value);
    setDraft(value);
  }
  const invalid = draft.trim() !== '' && !isValidColor(draft);
  const oklch = parseToOklch(value);
  return (
    <FormField
      label={label}
      htmlFor={id}
      error={
        invalid ? 'Dit is geen kleur. Gebruik bijvoorbeeld #ffdd00.' : undefined
      }
    >
      <ColorInput
        id={id}
        value={draft}
        pickerValue={oklch ? oklchToHex(oklch) : '#000000'}
        pickerLabel={`Kleurkiezer voor ${label.toLowerCase()}`}
        invalid={invalid}
        onChange={(next) => {
          setDraft(next);
          if (isValidColor(next)) onChange(next);
        }}
      />
    </FormField>
  );
}

/**
 * The focus indicator. The fields edit a draft; the theme takes it over
 * only when every contrast pair passes, so a step in between (a dark
 * background before a light text) is possible.
 */
function FocusSection({
  focus,
  surfaces,
  onFocusChange,
}: {
  focus: FocusConfig;
  surfaces: FocusSurfaces;
  onFocusChange: (focus: FocusConfig) => void;
}) {
  const [draft, setDraft] = useState(focus);
  const [shown, setShown] = useState(focus);
  if (focus !== shown) {
    setShown(focus);
    setDraft(focus);
  }
  const checks = checkFocus(draft, surfaces);
  const passes = checks.every((check) => check.ok);

  function change(patch: Partial<FocusConfig>) {
    const next = { ...draft, ...patch };
    setDraft(next);
    if (checkFocus(next, surfaces).every((check) => check.ok)) {
      onFocusChange(next);
    }
  }

  const modeField = (
    key: 'outline' | 'inverseOutline',
    mode: 'light' | 'dark',
    label: string
  ) => (
    <ColorField
      id={`focus-${key}-${mode}`}
      label={label}
      value={draft[key][mode]}
      onChange={(color) => change({ [key]: { ...draft[key], [mode]: color } })}
    />
  );

  return (
    <section aria-labelledby="focus-heading">
      <Stack space="xl">
        <Heading level={3} id="focus-heading">
          Focus
        </Heading>
        <Paragraph>
          Een gefocust element krijgt een gekleurde achtergrond met een outline,
          en daarachter een ring in de inverse kleur. Zo is de focus op elke
          ondergrond te zien.
        </Paragraph>
        <ColorField
          id="focus-background"
          label="Achtergrond"
          value={draft.background}
          onChange={(background) => change({ background })}
        />
        <ColorField
          id="focus-text"
          label="Tekst"
          value={draft.text}
          onChange={(text) => change({ text })}
        />
        <FormFieldset legend="Outline">
          <Stack space="md">
            {modeField('outline', 'light', 'Outline, light')}
            {modeField('outline', 'dark', 'Outline, dark')}
          </Stack>
        </FormFieldset>
        <FormFieldset legend="Inverse ring">
          <Stack space="md">
            {modeField('inverseOutline', 'light', 'Inverse ring, light')}
            {modeField('inverseOutline', 'dark', 'Inverse ring, dark')}
          </Stack>
        </FormFieldset>
        <div>
          <ul className="tc-checks">
            {checks.map((check) => (
              <li key={check.id} className="tc-checks__item">
                {check.label}: {formatNumber(check.ratio, 2)}:1,{' '}
                {check.ok
                  ? `voldoet (minimaal ${formatNumber(check.required)}:1)`
                  : `haalt ${formatNumber(check.required)}:1 niet`}
              </li>
            ))}
          </ul>
        </div>
        {!passes && (
          <Note variant="warning" heading="Nog niet toegepast" headingLevel={4}>
            <Paragraph>
              Het voorbeeld houdt de vorige focuskleuren tot elk paar zijn
              contrast haalt.
            </Paragraph>
          </Note>
        )}
        <SegmentedControl<FocusStyle>
          legend="Stijl van de outline"
          options={Object.entries(STYLE_LABELS).map(([value, label]) => ({
            value: value as FocusStyle,
            label,
          }))}
          value={draft.style}
          onChange={(style) => change({ style })}
        />
        <FormField
          label="Dikte van de outline"
          htmlFor="focus-width"
          description="Minimaal 2px (WCAG 2.4.13)."
        >
          <RangeInput
            id="focus-width"
            value={draft.width}
            min={FOCUS_LIMITS.width.min}
            max={FOCUS_LIMITS.width.max}
            step={1}
            formatValue={(value) => `${value}px`}
            onChange={(width) => change({ width })}
          />
        </FormField>
        <FormField label="Afstand tot het element" htmlFor="focus-offset">
          <RangeInput
            id="focus-offset"
            value={draft.offset}
            min={FOCUS_LIMITS.offset.min}
            max={FOCUS_LIMITS.offset.max}
            step={1}
            formatValue={(value) => `${value}px`}
            onChange={(offset) => change({ offset })}
          />
        </FormField>
      </Stack>
    </section>
  );
}

/** Whether the system asks for reduced motion, kept up to date. */
function useReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(
    () => globalThis.matchMedia?.(query).matches ?? false
  );
  useEffect(() => {
    const list = globalThis.matchMedia?.(query);
    if (!list) return;
    const update = () => setReduced(list.matches);
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, []);
  return reduced;
}

function EasingField({
  easing,
  value,
  onChange,
}: {
  easing: Easing;
  value: string;
  onChange: (value: string) => void;
}) {
  const preset = EASING_PRESETS.find((item) => item.value === value);
  const [ownChoice, setOwnChoice] = useState(false);
  const custom = ownChoice || !preset;
  const [draft, setDraft] = useState(value);
  const invalid = custom && !isEasing(draft);
  const id = `motion-easing-${easing}`;
  return (
    <>
      <FormField label={EASING_LABELS[easing]} htmlFor={id}>
        <Select
          id={id}
          value={custom ? 'custom' : value}
          onChange={(event) => {
            const next = event.target.value;
            setOwnChoice(next === 'custom');
            if (next !== 'custom') {
              setDraft(next);
              onChange(next);
            }
          }}
        >
          {EASING_PRESETS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
          <option value="custom">Eigen curve</option>
        </Select>
      </FormField>
      {custom && (
        <FormField
          label={`Eigen curve voor ${easing}`}
          htmlFor={`${id}-custom`}
          description="cubic-bezier(x1, y1, x2, y2), met x1 en x2 van 0 tot en met 1."
          error={invalid ? 'Dit is geen geldige cubic-bezier().' : undefined}
        >
          <TextInput
            id={`${id}-custom`}
            value={draft}
            invalid={invalid}
            onChange={(event) => {
              setDraft(event.target.value);
              if (isEasing(event.target.value)) onChange(event.target.value);
            }}
          />
        </FormField>
      )}
    </>
  );
}

/**
 * Durations and easings, with an example that moves a dot along a track
 * per easing. With reduced motion it does not move.
 */
function MotionSection({
  motion,
  onMotionChange,
}: {
  motion: MotionConfig;
  onMotionChange: (motion: MotionConfig) => void;
}) {
  const reduced = useReducedMotion();
  const [played, setPlayed] = useState(false);
  const [exampleDuration, setExampleDuration] = useState<Duration>('slow');

  return (
    <section aria-labelledby="motion-heading">
      <Stack space="xl">
        <Heading level={3} id="motion-heading">
          Beweging
        </Heading>
        <Paragraph>
          De duur en het snelheidsverloop van overgangen. instant (0 ms) en
          linear liggen vast. Met verminderde beweging in het systeem zijn alle
          duren 0 ms, wat je hier ook instelt.
        </Paragraph>
        {DURATIONS.map((duration) => (
          <FormField
            key={duration}
            label={DURATION_LABELS[duration]}
            htmlFor={`motion-duration-${duration}`}
          >
            <RangeInput
              id={`motion-duration-${duration}`}
              value={motion.durations[duration]}
              min={0}
              max={1000}
              step={10}
              formatValue={(value) => `${value} ms`}
              onChange={(ms) =>
                onMotionChange({
                  ...motion,
                  durations: { ...motion.durations, [duration]: ms },
                })
              }
            />
          </FormField>
        ))}
        {EASINGS.map((easing) => (
          <EasingField
            key={easing}
            easing={easing}
            value={motion.easings[easing]}
            onChange={(value) =>
              onMotionChange({
                ...motion,
                easings: { ...motion.easings, [easing]: value },
              })
            }
          />
        ))}

        <FormFieldset legend="Voorbeeld">
          <Stack space="md">
            {reduced ? (
              <Paragraph>
                Je systeem vraagt om minder beweging. Het voorbeeld beweegt
                daarom niet, net als de componenten.
              </Paragraph>
            ) : (
              <div className="tc-actions tc-actions--end">
                <FormField
                  label="Duur van het voorbeeld"
                  htmlFor="motion-example-duration"
                >
                  <Select
                    id="motion-example-duration"
                    value={exampleDuration}
                    onChange={(event) =>
                      setExampleDuration(event.target.value as Duration)
                    }
                  >
                    {DURATIONS.map((duration) => (
                      <option key={duration} value={duration}>
                        {DURATION_LABELS[duration]},{' '}
                        {motion.durations[duration]} ms
                      </option>
                    ))}
                  </Select>
                </FormField>
                <Button variant="default" onClick={() => setPlayed(!played)}>
                  {played ? 'Terug' : 'Afspelen'}
                </Button>
              </div>
            )}
            <ul className="tc-motion" aria-hidden="true">
              {EASINGS.map((easing) => (
                <li key={easing} className="tc-motion__track">
                  <span className="tc-motion__label">{easing}</span>
                  <span
                    className="tc-motion__dot"
                    data-played={played && !reduced}
                    style={
                      {
                        '--tc-motion-duration': `${motion.durations[exampleDuration]}ms`,
                        '--tc-motion-easing': motion.easings[easing],
                      } as CSSProperties
                    }
                  />
                </li>
              ))}
            </ul>
          </Stack>
        </FormFieldset>
      </Stack>
    </section>
  );
}

export interface InteractionPanelProps {
  focus: FocusConfig;
  /** The page and inverse surfaces of the theme, per mode. */
  surfaces: FocusSurfaces;
  motion: MotionConfig;
  pointerTarget: number;
  onFocusChange: (focus: FocusConfig) => void;
  onMotionChange: (motion: MotionConfig) => void;
  onPointerTargetChange: (size: number) => void;
}

/** Focus, motion and the smallest pointer target. */
export const InteractionPanel = memo(function InteractionPanel({
  focus,
  surfaces,
  motion,
  pointerTarget,
  onFocusChange,
  onMotionChange,
  onPointerTargetChange,
}: InteractionPanelProps) {
  return (
    <Stack space="3xl">
      <FocusSection
        focus={focus}
        surfaces={surfaces}
        onFocusChange={onFocusChange}
      />
      <MotionSection motion={motion} onMotionChange={onMotionChange} />
      <section aria-labelledby="pointer-heading">
        <Stack space="xl">
          <Heading level={3} id="pointer-heading">
            Klikdoel
          </Heading>
          <FormField
            label="Minimale grootte"
            htmlFor="pointer-target"
            description="Hoogte en breedte van knoppen, links in menu's en andere klikdoelen. Kan alleen groter worden dan 3rem (48px)."
          >
            <RangeInput
              id="pointer-target"
              value={pointerTarget}
              min={POINTER_TARGET_MIN}
              max={POINTER_TARGET_MAX}
              step={4}
              formatValue={(value) =>
                `${value}px (${formatNumber(value / 16, 3)}rem)`
              }
              onChange={onPointerTargetChange}
            />
          </FormField>
        </Stack>
      </section>
    </Stack>
  );
});
