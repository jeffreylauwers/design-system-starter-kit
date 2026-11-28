import { useState } from 'react';
import {
  Button,
  Details,
  FormField,
  Icon,
  Paragraph,
  Select,
  Stack,
  TextInput,
} from '@dsn-starter-kit/components-react';
import {
  INVERSE_TOKEN_STEPS,
  TOKEN_STEPS,
  isValidColor,
  oklchToHex,
  parseToOklch,
} from '@dsn-starter-kit/theme-engine';
import type {
  ColorGroupConfig,
  ColorGroupSource,
  LockRole,
  SwatchData,
} from '@dsn-starter-kit/theme-engine';
import { ColorInput } from '../candidates/ColorInput/ColorInput';
import { without } from '../model/theme';
import type { GroupView } from '../model/theme';
import { CurveSection } from './CurveSection';
import { LockSection } from './LockSection';
import { SwatchList } from './SwatchList';
import type { DisplayFormat } from './SwatchList';

export type { DisplayFormat };

const TRACKS = [
  { label: 'Achtergronden', prefix: 'bg-' },
  { label: 'Randen', prefix: 'border-' },
  { label: 'Tekst en iconen', prefix: 'color-' },
];

function pickerValue(color: string): string {
  const oklch = parseToOklch(color);
  return oklch ? oklchToHex(oklch) : '#000000';
}

function list(names: string[]): string {
  return names.length < 2
    ? names.join('')
    : `${names.slice(0, -1).join(', ')} en ${names[names.length - 1]}`;
}

export interface GroupEditorProps {
  group: GroupView;
  /** The group as it is in the config. */
  source: ColorGroupConfig;
  intensity: number;
  /** Groups this one can refer to. */
  targets: string[];
  /** Groups that refer to this one. */
  dependents: string[];
  format: DisplayFormat;
  showInverse: boolean;
  onGroupChange: (name: string, group: ColorGroupConfig) => void;
  /** Returns why the name cannot be used, or null when it was renamed. */
  onRename: (name: string, newName: string) => string | null;
  onDelete: (name: string) => void;
  onCopy: (value: string) => void;
}

/**
 * One color group: where its colors come from (its own base color or
 * another group), locking, curves, its name and all its shades.
 */
export function GroupEditor({
  group,
  source,
  intensity,
  targets,
  dependents,
  format,
  showInverse,
  onGroupChange,
  onRename,
  onDelete,
  onCopy,
}: GroupEditorProps) {
  const [colorDraft, setColorDraft] = useState(group.baseColor);
  const [nameDraft, setNameDraft] = useState(group.name);
  const [nameError, setNameError] = useState<string | null>(null);
  // The content is only rendered while the group is open: ten groups with
  // their lock checks, suggestions and 30 swatches each are too much to
  // recalculate on every change.
  const [open, setOpen] = useState(false);

  // Follow the base color when it changes elsewhere: back to Start, a
  // suggestion that was taken over, a reference that becomes its own color.
  const [shownBase, setShownBase] = useState(group.baseColor);
  if (group.baseColor !== shownBase) {
    setShownBase(group.baseColor);
    setColorDraft(group.baseColor);
  }

  const own: ColorGroupSource | null = 'base' in source ? source : null;
  const colorInvalid = colorDraft.trim() !== '' && !isValidColor(colorDraft);
  const id = `group-${group.name}`;

  function setBase(value: string) {
    setColorDraft(value);
    if (own && isValidColor(value) && value !== own.base) {
      onGroupChange(group.name, { ...own, base: value });
    }
  }

  function setSource(value: string) {
    // Back to a color of its own: start from the color it was following.
    onGroupChange(
      group.name,
      value === '' ? { base: group.baseColor } : { alias: value }
    );
  }

  function setLock(lock: LockRole[]) {
    if (!own) return;
    const rest = without(own, 'lock');
    onGroupChange(group.name, lock.length ? { ...rest, lock } : rest);
  }

  function handleRename() {
    setNameError(onRename(group.name, nameDraft.trim()));
  }

  const tracks = (inverse: boolean) =>
    TRACKS.map(({ label, prefix }) => {
      const steps = inverse ? INVERSE_TOKEN_STEPS : TOKEN_STEPS;
      const tokens = inverse ? group.inverseTokens : group.tokens;
      const swatches = steps
        .filter((step) => step.replace('inverse-', '').startsWith(prefix))
        .map(
          (step) =>
            [
              step.replace('inverse-', ''),
              tokens[step as keyof typeof tokens],
            ] as [string, SwatchData]
        );
      return (
        <SwatchList
          key={`${inverse}-${prefix}`}
          label={inverse ? `Inverse: ${label.toLowerCase()}` : label}
          swatches={swatches}
          format={format}
          onCopy={onCopy}
        />
      );
    });

  return (
    <Details
      summary={
        group.aliasOf ? `${group.name} (volgt ${group.aliasOf})` : group.name
      }
      onToggle={setOpen}
    >
      {open && (
        <Stack space="xl">
          <FormField
            label="Kleuren"
            htmlFor={`${id}-source`}
            description={
              dependents.length
                ? `${list(dependents)} ${dependents.length === 1 ? 'volgt' : 'volgen'} deze groep. Geef ${dependents.length === 1 ? 'die' : 'die groepen'} eerst een eigen kleur, dan kan deze groep zelf een andere volgen.`
                : 'Een eigen basiskleur, of alle kleuren van een andere groep, ook de inverse.'
            }
          >
            <Select
              id={`${id}-source`}
              value={own ? '' : (source as { alias: string }).alias}
              onChange={(event) => setSource(event.target.value)}
            >
              <option value="">Eigen basiskleur</option>
              {dependents.length === 0 &&
                targets.map((target) => (
                  <option key={target} value={target}>
                    Volgt {target}
                  </option>
                ))}
            </Select>
          </FormField>

          {own ? (
            <>
              <FormField
                label="Basiskleur"
                htmlFor={id}
                description="Elke CSS-kleur, bijvoorbeeld #0057b0 of oklch(0.47 0.16 256)."
                error={
                  colorInvalid
                    ? 'Dit is geen kleur. Gebruik bijvoorbeeld #0057b0 of oklch(0.47 0.16 256).'
                    : undefined
                }
              >
                <ColorInput
                  id={id}
                  value={colorDraft}
                  pickerValue={pickerValue(own.base)}
                  pickerLabel={`Kleurkiezer voor ${group.name}`}
                  invalid={colorInvalid}
                  onChange={setBase}
                />
              </FormField>
              <LockSection
                name={group.name}
                source={own}
                intensity={intensity}
                onChange={setLock}
                onUseColor={setBase}
              />
              <CurveSection
                name={group.name}
                source={own}
                tokens={group.tokens}
                onChange={(next) => onGroupChange(group.name, next)}
              />
            </>
          ) : (
            <Paragraph>
              Alle kleuren van deze groep, ook de inverse, verwijzen naar{' '}
              {group.aliasOf}. De export schrijft verwijzingen, zoals{' '}
              <code>{`{dsn.color.${group.aliasOf}.bg-default}`}</code>.
            </Paragraph>
          )}

          {!group.standard && (
            <Stack space="md">
              <FormField
                label="Naam"
                htmlFor={`${id}-name`}
                description="Kleine letters, cijfers en streepjes. Wordt de tokennaam: dsn.color.{naam}."
                error={nameError ?? undefined}
              >
                <TextInput
                  id={`${id}-name`}
                  value={nameDraft}
                  invalid={!!nameError}
                  inlineSize="md"
                  onChange={(event) => setNameDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') handleRename();
                  }}
                />
              </FormField>
              <div className="tc-actions">
                <Button
                  variant="default"
                  size="small"
                  iconStart={<Icon name="pencil" />}
                  onClick={handleRename}
                >
                  Naam wijzigen
                </Button>
                <Button
                  variant="subtle-negative"
                  size="small"
                  iconStart={<Icon name="trash" />}
                  onClick={() => onDelete(group.name)}
                >
                  Groep verwijderen
                </Button>
              </div>
            </Stack>
          )}

          {tracks(false)}
          {showInverse && tracks(true)}
        </Stack>
      )}
    </Details>
  );
}
