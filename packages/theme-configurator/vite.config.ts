import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base:
    mode === 'production'
      ? '/design-system-starter-kit/theme-configurator/'
      : '/',
  build: {
    outDir: 'dist',
    // One page with React, the components and the color engine: about 930 kB
    // before gzip, 175 kB after. The scenes are Storybook's templates, which
    // between them use nearly every component; each template's own code is
    // split off and loaded when chosen (src/preview/templateScenes.ts), as is
    // Start's token CSS per mode and density (src/preview/previewStyles.ts).
    chunkSizeWarningLimit: 1000,
  },
}));
