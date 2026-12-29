// Code examples for Introduction.mdx. They live here and not in the MDX,
// because Prettier reformats template literals in MDX as markdown
// (indentation removed, empty lines after every `#` line).

export const installCode = `
npm install @dsn-starter-kit/components-react @dsn-starter-kit/core @dsn-starter-kit/design-tokens
`;

export const cssCode = `
import '@dsn-starter-kit/design-tokens/css';
import '@dsn-starter-kit/core/css';
import '@dsn-starter-kit/components-react/css';
`;

export const usageCode = `
import { Button, Icon } from '@dsn-starter-kit/components-react';

function App() {
  return (
    <Button variant="strong" iconEnd={<Icon name="arrow-right" />}>
      Ga verder
    </Button>
  );
}
`;

export const localCode = `
# Clone de repository
git clone https://github.com/jeffreylauwers/design-system-starter-kit.git
cd design-system-starter-kit

# Installeer dependencies
pnpm install

# Bouw alle packages
pnpm build

# Start Storybook lokaal
pnpm dev
`;

export const developmentCode = `
# Build alle packages
pnpm build

# Run tests
pnpm test

# Lint code
pnpm lint

# Format code
pnpm format
`;
