// Code examples for Introduction.mdx. They live here and not in the MDX,
// because Prettier reformats template literals in MDX as markdown
// (indentation removed, empty lines after every `#` line).

export const installCode = `
# Clone de repository
git clone https://github.com/jeffreylauwers/design-system-starter-kit.git

# Installeer dependencies
pnpm install

# Start Storybook lokaal
pnpm run dev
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
