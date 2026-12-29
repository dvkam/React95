# Shared behavior

Put state transitions and calculations here when they work without a UI. A separate TypeScript check uses the ES and worker libraries so code can use File and AbortController without depending on a document, CSS or framework. Run `pnpm run typescript` and `pnpm exec vitest run internal/behavior` at the workspace root.

The shared renderers re-export these modules for local development. Each kit build copies each implementation to its matching path in an isolated source tree. TypeScript and Vite then see the same relative imports as an installed consumer. No consumer needs to resolve this private workspace package.
