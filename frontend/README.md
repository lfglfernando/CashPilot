# CashPilot frontend

## Multilingual interface

Seven routes (home, login, registration, dashboard, profile, product profit
calculator, and product comparison) support English (`en`), Spanish (`es`), French (`fr`), and
Portuguese (`pt`). The selector changes visible text, validation messages,
loading/empty states, chart labels, and financial formatting immediately, without
clearing entered form values or calculation results. Navigation and reloads retain
the choice through `cashPilotLanguage` in local storage. English is the default
and fallback. The document's `lang` attribute follows the selection. If browser
storage is blocked, language switching still works for the current page session.

Amounts remain USD; changing languages does not convert currencies. Display
locales are `en-US`, `es-ES`, `fr-FR`, and `pt-BR`. The calculator and product forms accept either a
point or comma as the decimal separator, up to two decimal places. Grouping
separators are not accepted in inputs, avoiding ambiguous financial amounts.

Configuration, dictionaries, and formatting helpers live in `src/i18n/`. Use
`useTranslation` in components and add each new key to all four JSON dictionaries.
Store translation keys for application errors and translate them at render time,
so errors already visible also update when the language changes. User-entered
names, categories, descriptions, and email addresses are not translated.

The existing CSV/PDF export helpers localize labels and transaction types. PDF
amounts and dates use the selected locale; CSV dates and numeric amounts keep
ISO dates and decimal points for machine-readable imports. CSV escaping and
formula protection remain in place. Export helpers capture the selected language
at the start of the export. `ExportReportButton` currently uses sample transactions
even though it is now mounted on the dashboard; connecting it to real transaction reports is separate
product work. Main also adds password recovery, authenticator setup, editable
profiles, and protected transaction CRUD. Those newer screens still contain some
English text; the existing translations are preserved. Login keeps
the two-factor challenge and the functional password recovery link. Transaction
requests wait for the server before reloading and show failures without discarding
the form.

Saved products require login and belong to the current user. The comparison
page ranks products by margin, then profit per unit, and translates its forms,
validation, confirmations, and status messages in all four languages. The
calculator now also requires a valid session, as introduced in the merged feature.

## API configuration

All frontend requests share `VITE_API_BASE_URL` from `src/services/api.ts`. Leave
it empty for local development: Vite proxies `/api`, `/auth`, `/profile/me`
(including photo updates), `/transaction/`, and `/transcat/` to
`http://localhost:5241`. Set it to the API origin
before building for separate hosting, and configure the backend's CORS policies
for the corresponding frontend origin.

## Verification

From `frontend`:

```sh
npm run test:i18n
npm run build
npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

`test:i18n` checks key parity, interpolation placeholders, and source references.
The browser regression suite uses a separate Chrome instance with remote debugging
on port 9223 (never a personal browser profile). For example, on macOS:

```sh
'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' --headless=new --remote-debugging-port=9223 --user-data-dir=/tmp/cashpilot-i18n-chrome --no-first-run --no-default-browser-check about:blank
```

Then, from `frontend`:

```sh
npm run test:i18n:browser
```

The suite checks all seven routes and four languages at 320, 375, 768, and 1280 px;
validation, language persistence, blocked storage, calculator results, and CSV/PDF
exports. API responses are simulated, so the default suite creates no accounts.
It closes only its test tab. Mobile screenshots are saved under `/tmp/cashpilot-*`.
Browser and Vite origins can be passed as the first two script arguments.

For a real local API integration check, start the backend from the repository
root with a disposable database:

```sh
ConnectionStrings__DefaultConnection='Data Source=/tmp/cashpilot-i18n-validation.db' bash scripts/dotnet.sh run --project backend --launch-profile http
```

Then run from `frontend`:

```sh
npm run test:i18n:browser -- http://127.0.0.1:9223 http://127.0.0.1:5174 --real-api
```

The opt-in `--real-api` check creates test accounts in that local database and
checks registration, login, profile, the seeded November 2026 dashboard, and
product-profit calculation and transaction creation, editing, and deletion through
Vite. It also exercises saved-product CRUD, ranking, decimal validation, language
switches with retained form values, and isolation between two users. Use a
disposable backend for this mode.

## Vite template reference

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
