# Svelte + Vite

A Svelte app built with JavaScript and Vite.

## Development

```sh
npm install
npm run dev
```

## Production

```sh
npm run build
npm run preview
```

Build output is written to `dist/`.

## CSV imports and tests

Guest CSV files must include these five column names:

1. `Contact Email Address`
2. `How many are attending including yourself?`
3. `Full Name`
4. `Phone number`
5. `Any Comments`

Column order, capitalization, and whitespace do not affect matching. Extra columns are allowed. Imports are rejected if any required column is missing. Quoted CSV headers and a UTF-8 BOM are supported.

Run the CSV parser unit tests with `npm test` (Node's built-in test runner).

## Editor

Use VS Code with the Svelte extension recommended in `.vscode/extensions.json`.
