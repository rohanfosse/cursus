import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src/renderer/src'),
    },
  },
  test: {
    pool: 'forks',
    // Vitest 4+ : les anciennes poolOptions sont des options de premier niveau
    execArgv: ['--experimental-require-module'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'lcov'],
      reportsDirectory: 'coverage',
      include: ['server/**/*.js', 'src/renderer/src/**/*.ts'],
      exclude: ['**/node_modules/**', '**/dist/**', 'server/public/**', '**/*.d.ts'],
      // Seuils recales au passage a Vitest 5 (2026-12-09) : la couverture v8
      // y est calculee sur l'AST, plus finement. A tests identiques, les
      // branches passent de 81 % a 47 % et les instructions de 70 % a 58 %.
      // Seuils juste sous la mesure, a remonter quand la couverture progresse.
      thresholds: {
        statements: 57,
        branches: 46,
        functions: 57,
        lines: 59,
      },
    },
    projects: [
      {
        test: {
          name: 'frontend',
          environment: 'jsdom',
          include: ['tests/frontend/**/*.test.ts'],
          setupFiles: ['./tests/frontend/setup.ts'],
        },
        resolve: {
          alias: { '@': resolve(__dirname, 'src/renderer/src') },
        },
      },
      {
        test: {
          name: 'backend',
          environment: 'node',
          include: ['tests/backend/**/*.test.js'],
          globals: true,
        },
      },
    ],
  },
})
