import { useState } from 'react';
import {
  Button,
  ColorInput,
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
  ColorMode,
  ColorGroupSource,
  LockRole,
  SwatchData,
} from '@dsn-starter-kit/theme-engine';
import { without } from '../model/theme';
import { useNavigation } from '../navigation';
import { groupPage } from './ColorPanel';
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
  /**
   * The settings the group ends up with through its aliases; a group that
   * stops following starts from these.
   */
  followed: ColorGroupSource | null;
  /** Groups that refer to this one. */
  dependents: string[];
  /** The mode of the preview: the shades shown are those of this mode. */
  mode: ColorMode;
  format: DisplayFormat;
  showInverse: boolean;
  onGroupChange: (name: string, group: ColorGroupConfig) => void;
  /** Returns why the name cannot be used, or null when it was renamed. */
  onRename: (name: string, newName: string) => string | null;
  onDelete: (name: string) => void;
  onCopy: (value: string) => void;
}

/**
 * One color group, on a page of its own: where its colors come from (its
 * own base color or another group), locking, curves, its name and all its
 * shades. Only one group is on screen at a time, so its lock checks,
 * suggestions and swatches are only calculated for that one.
 */
export function GroupEditor({
  group,
  source,
  intensity,
  targets,
  followed,
  dependents,
  mode,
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
  const navigation = useNavigation();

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
    // Back to a color of its own: start from the color it was following,
    // with its locks and curves, so nothing changes until it is edited.
    onGroupChange(
      group.name,
      value === '' ? (followed ?? { base: group.baseColor }) : { alias: value }
    );
  }

  function setLock(lock: LockRole[]) {
    if (!own) return;
    const rest = without(own, 'lock');
    onGroupChange(group.name, lock.length ? { ...rest, lock } : rest);
  }

  function handleRename() {
    const newName = nameDraft.trim();
    const problem = onRename(group.name, newName);
    setNameError(problem);
    // The page moves along with the name.
    if (!problem && newName !== group.name) {
      navigation.replace(groupPage(newName));
    }
  }

  function handleDelete() {
    onDelete(group.name);
    navigation.back();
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
    <Stack space="xl">
      <FormField
        label="Kleuren"
        htmlFor={`${id}-source`}
        description={
          dependents.length
            ? `Een eigen basiskleur, of alle kleuren van een andere groep, ook de inverse. ${list(dependents)} ${dependents.length === 1 ? 'volgt' : 'volgen'} deze groep en ${dependents.length === 1 ? 'gaat' : 'gaan'} mee.`
            : 'Een eigen basiskleur, of alle kleuren van een andere groep, ook de inverse.'
        }
      >
        <Select
          id={`${id}-source`}
          value={own ? '' : (source as { alias: string }).alias}
          onChange={(event) => setSource(event.target.value)}
        >
          <option value="">Eigen basiskleur</option>
          {targets.map((target) => (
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
              onClick={handleDelete}
            >
              Groep verwijderen
            </Button>
          </div>
        </Stack>
      )}

      <Paragraph>
        De schakeringen zijn die van {mode} mode; wissel bij Weergave. Activeer
        een kleur om de waarde te kopiëren.
      </Paragraph>
      {tracks(false)}
      {showInverse && tracks(true)}
    </Stack>
  );
}
