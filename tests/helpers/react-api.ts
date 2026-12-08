import { existsSync, readdirSync, readFileSync } from 'fs';
import path from 'path';
import ts from 'typescript';

/**
 * Reads the API of a React component from its source.
 *
 * With the TypeScript parser, not by importing: it is about the declared
 * type (the order of a union, whether a prop is optional), and that no
 * longer exists at runtime. Used by `tests/manifest-react.test.ts`.
 */

const REACT_SRC = path.resolve(
  __dirname,
  '../../packages/components-react/src'
);
const CORE_TYPES = path.resolve(__dirname, '../../packages/core/src/types');

export type Described =
  { type: string } | { values: (string | number)[] } | { unknown: string };

export interface ReactProp {
  optional: boolean;
  described: Described;
}

export interface ReactApi {
  props: Map<string, ReactProp>;
  defaults: Map<string, unknown>;
}

const parse = (file: string) =>
  ts.createSourceFile(
    file,
    readFileSync(file, 'utf-8'),
    ts.ScriptTarget.Latest,
    true
  );

/**
 * Type aliases from `@dsn-starter-kit/core` (`FormControlInlineSize`). A
 * component imports them from the package; the source is in core/src/types.
 */
let coreAliases: Map<string, { node: ts.TypeNode; source: ts.SourceFile }>;
function getCoreAliases() {
  if (!coreAliases) {
    coreAliases = new Map();
    for (const file of readdirSync(CORE_TYPES)) {
      if (!file.endsWith('.ts')) continue;
      const source = parse(path.join(CORE_TYPES, file));
      source.forEachChild((node) => {
        if (ts.isTypeAliasDeclaration(node)) {
          coreAliases.set(node.name.text, { node: node.type, source });
        }
      });
    }
  }
  return coreAliases;
}

/**
 * The props of `{Name}Props` and the defaults from the destructuring.
 *
 * If the interface extends that of another component
 * (`CheckboxOptionProps extends CheckboxProps`, also through `Omit<...>`),
 * those props count too: they are part of the API, and the manifest lists
 * them without `native`. What comes from the element's React attributes
 * (`disabled` from ButtonHTMLAttributes) is in none of those interfaces;
 * those are the `native` props in the manifest.
 */
export function readReactApi(name: string): ReactApi {
  const own = readOwnApi(name);
  const props = new Map<string, ReactProp>();
  const defaults = new Map<string, unknown>();

  for (const { component, omit } of own.extendsComponents) {
    const parent = readReactApi(component);
    for (const [prop, info] of parent.props) {
      if (!omit.includes(prop)) props.set(prop, info);
    }
    for (const [prop, value] of parent.defaults) {
      if (!omit.includes(prop)) defaults.set(prop, value);
    }
  }
  for (const [prop, info] of own.props) props.set(prop, info);
  for (const [prop, value] of own.defaults) defaults.set(prop, value);

  return { props, defaults };
}

function readOwnApi(name: string) {
  const file = path.join(REACT_SRC, name, `${name}.tsx`);
  const source = parse(file);

  const aliases = new Map<string, { node: ts.TypeNode; source: ts.SourceFile }>(
    getCoreAliases()
  );
  const interfaces = new Set<string>();
  const patterns: ts.ObjectBindingPattern[] = [];
  let propsInterface: ts.InterfaceDeclaration | undefined;
  let propsAlias: ts.TypeNode | undefined;

  // Types from a relatively imported file (`PopoverPlacement` from
  // `../utils/popover`).
  source.forEachChild((node) => {
    if (
      !ts.isImportDeclaration(node) ||
      !ts.isStringLiteral(node.moduleSpecifier) ||
      !node.moduleSpecifier.text.startsWith('.')
    ) {
      return;
    }
    const base = path.resolve(path.dirname(file), node.moduleSpecifier.text);
    const [target] = [
      `${base}.ts`,
      `${base}.tsx`,
      // `../FormFieldStatus`: the folder of a component; the types are in
      // the component file, index.ts only re-exports them.
      path.join(base, `${path.basename(base)}.tsx`),
      path.join(base, 'index.ts'),
    ].filter(existsSync);
    if (!target) return;
    const imported = parse(target);
    imported.forEachChild((child) => {
      if (ts.isTypeAliasDeclaration(child)) {
        aliases.set(child.name.text, { node: child.type, source: imported });
      }
      if (ts.isInterfaceDeclaration(child)) interfaces.add(child.name.text);
    });
  });

  const visit = (node: ts.Node) => {
    if (ts.isTypeAliasDeclaration(node)) {
      aliases.set(node.name.text, { node: node.type, source });
      if (node.name.text === `${name}Props`) propsAlias = node.type;
    }
    if (ts.isInterfaceDeclaration(node)) {
      interfaces.add(node.name.text);
      if (node.name.text === `${name}Props`) propsInterface = node;
    }
    if (ts.isParameter(node) && ts.isObjectBindingPattern(node.name)) {
      patterns.push(node.name);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);

  // An interface (`interface XProps extends A { ... }`) or an alias
  // (`type XProps = A & { ... }`): in both cases its own members, plus the
  // types they build on.
  const members: ts.TypeElement[] = [];
  const bases: { target: string; typeArguments?: ts.NodeArray<ts.TypeNode> }[] =
    [];
  if (propsInterface) {
    members.push(...propsInterface.members);
    for (const clause of propsInterface.heritageClauses ?? []) {
      for (const heritage of clause.types) {
        bases.push({
          target: heritage.expression.getText(source),
          typeArguments: heritage.typeArguments,
        });
      }
    }
  } else if (propsAlias) {
    const parts = ts.isIntersectionTypeNode(propsAlias)
      ? propsAlias.types
      : [propsAlias];
    for (const part of parts) {
      if (ts.isTypeLiteralNode(part)) members.push(...part.members);
      else if (ts.isTypeReferenceNode(part)) {
        bases.push({
          target: part.typeName.getText(source),
          typeArguments: part.typeArguments,
        });
      }
    }
  } else {
    throw new Error(`${name}Props niet gevonden`);
  }

  const literal = (node: ts.TypeNode) => {
    if (!ts.isLiteralTypeNode(node)) return undefined;
    if (ts.isStringLiteral(node.literal)) return node.literal.text;
    if (ts.isNumericLiteral(node.literal)) return Number(node.literal.text);
    return undefined;
  };

  const describeType = (node: ts.TypeNode, from: ts.SourceFile): Described => {
    if (node.kind === ts.SyntaxKind.BooleanKeyword) return { type: 'boolean' };
    if (node.kind === ts.SyntaxKind.StringKeyword) return { type: 'string' };
    if (node.kind === ts.SyntaxKind.NumberKeyword) return { type: 'number' };
    if (ts.isFunctionTypeNode(node)) return { type: 'function' };
    if (ts.isTypeLiteralNode(node)) return { type: 'object' };
    if (ts.isArrayTypeNode(node)) return { type: 'array' };
    if (ts.isParenthesizedTypeNode(node)) return describeType(node.type, from);
    if (ts.isTypeReferenceNode(node)) {
      const ref = node.typeName.getText(from);
      if (ref === 'React.ReactNode' || ref === 'ReactNode') {
        return { type: 'ReactNode' };
      }
      if (/^(React\.)?(Ref|RefObject|MutableRefObject)$/.test(ref)) {
        return { type: 'object' };
      }
      // Exclude<Union, 'a' | 'b'>: the union without those values.
      if (ref === 'Exclude' && node.typeArguments?.length === 2) {
        const [base, removed] = node.typeArguments;
        const described = describeType(base, from);
        if (!('values' in described)) return { unknown: node.getText(from) };
        const drop = (
          ts.isUnionTypeNode(removed) ? removed.types : [removed]
        ).map(literal);
        return {
          values: described.values.filter((value) => !drop.includes(value)),
        };
      }
      const alias = aliases.get(ref);
      if (alias) return describeType(alias.node, alias.source);
      if (interfaces.has(ref)) return { type: 'object' };
    }
    // One literal ('bday') is a list with one value.
    const single = literal(node);
    if (single !== undefined) return { values: [single] };
    if (ts.isUnionTypeNode(node)) {
      const values = node.types.map(literal);
      if (values.every((value) => value !== undefined)) {
        return { values: values as (string | number)[] };
      }
    }
    return { unknown: node.getText(from) };
  };

  const props = new Map<string, ReactProp>();
  for (const member of members) {
    if (!ts.isPropertySignature(member) || !member.type) continue;
    const key = ts.isStringLiteral(member.name)
      ? member.name.text
      : member.name.getText(source);
    props.set(key, {
      optional: Boolean(member.questionToken),
      described: describeType(member.type, source),
    });
  }

  // `CheckboxProps` or `Omit<CheckboxProps, 'id'>`: only interfaces of other
  // components in components-react. React.*Attributes and other types
  // belong to the element, not to the API.
  const extendsComponents: { component: string; omit: string[] }[] = [];
  for (const base of bases) {
    let { target } = base;
    let omit: string[] = [];
    if (target === 'Omit' && base.typeArguments?.length === 2) {
      const [inner, keys] = base.typeArguments;
      target = inner.getText(source);
      omit = (ts.isUnionTypeNode(keys) ? keys.types : [keys])
        .map(literal)
        .filter((key): key is string => typeof key === 'string');
    }
    const component = /^([A-Z]\w*)Props$/.exec(target)?.[1];
    if (
      component &&
      component !== name &&
      existsSync(path.join(REACT_SRC, component, `${component}.tsx`))
    ) {
      extendsComponents.push({ component, omit });
    }
  }

  // The component's destructuring is the pattern that names the most props;
  // a callback further down the file can have one too.
  const overlap = (pattern: ts.ObjectBindingPattern) =>
    pattern.elements.filter((element) =>
      props.has(element.name.getText(source))
    ).length;
  const [pattern] = [...patterns].sort((a, b) => overlap(b) - overlap(a));

  const defaults = new Map<string, unknown>();
  for (const element of pattern?.elements ?? []) {
    const init = element.initializer;
    if (!init) continue;
    const keyNode = element.propertyName ?? element.name;
    const key = ts.isStringLiteral(keyNode)
      ? keyNode.text
      : keyNode.getText(source);
    let value: unknown = `<${init.getText(source)}>`;
    if (ts.isStringLiteral(init)) value = init.text;
    else if (ts.isNumericLiteral(init)) value = Number(init.text);
    else if (init.kind === ts.SyntaxKind.TrueKeyword) value = true;
    else if (init.kind === ts.SyntaxKind.FalseKeyword) value = false;
    defaults.set(key, value);
  }

  return { props, defaults, extendsComponents };
}
