import { defineConfig } from 'vitest/config';
import path from 'node:path';
export default defineConfig({ resolve: { alias: { '@shared': path.resolve(__dirname, '../shared'), '@server': path.resolve(__dirname, 'src') } }, test: { environment: 'node' } });
