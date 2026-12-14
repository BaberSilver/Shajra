# Shajra (شجرہ)

A private, local-first family registry. Add the people in your family, connect
them, then search any name to see how that person is related to you, in English
or Urdu (chacha, chachi, khala, mamu, nana, dada, ...).

## Features

- **Family registry**: add people, then connect them as parent or spouse. The tree can grow as far as you like.
- **Relation search**: search a name to see what they are to you. For example, "Ahmed is your *Mamu*".
- **Family graph**: an interactive tree you can pan and zoom. Couples sit side by side and children hang under their parents. Search for someone, or tap a person, and the path from you to them is drawn in red with the answer in both languages.
- **English and Urdu**: Urdu is right-to-left and uses the real kinship terms, not just "aunt" and "uncle".
- **Private by design**: data is stored on your device in IndexedDB. Nothing is uploaded.
- **Share**: export your tree to a JSON file. Others can import it and their entries are merged into theirs.
- **Voice search**: speak a name, in browsers that support the Web Speech API.
- **Customizable UI**: a paper-and-ink look in light and dark themes, with four accent colors. Add, connect, share and appearance controls live in a drawer (a bottom sheet on phones).

## Tech stack

| Concern | Choice |
| --- | --- |
| App type | Local-first web app (PWA-ready) |
| UI | React 19 + TypeScript + Vite |
| State | Zustand |
| Storage | Dexie (IndexedDB) |
| Graph | React Flow (`@xyflow/react`) |
| i18n | i18next + react-i18next, with RTL support |
| Theming | CSS variables switched by `data-theme` / `data-accent` |

## Getting started

Requires Node 20.19 or newer.

```bash
npm install
npm run dev       # start the dev server
npm run build     # type-check and build for production
npm test          # run the unit tests (Vitest)
npm run lint
```

## How relations work

Only two kinds of edge are ever stored:

- `parent`: `from` is the parent of `to`
- `spouse`: `from` and `to` are married

Everything else is **derived**. To work out what B is to A:

1. Find the shortest path from A to B over the stored edges (breadth-first search).
2. Describe the path as steps: `P` (up to a parent), `C` (down to a child), `S` (across to a spouse).
3. Look up the step signature in a rule table, using the gender of the people along the way.

| Path | Meaning | English | Urdu |
| --- | --- | --- | --- |
| `P` | parent | Father / Mother | Abbu / Ammi |
| `PC` | parent's child | Brother / Sister | Bhai / Behen |
| `PP` (via father) | father's parent | Paternal grandfather | Dada / Dadi |
| `PP` (via mother) | mother's parent | Maternal grandfather | Nana / Nani |
| `PPC` (via father) | father's sibling | Paternal uncle / aunt | Chacha / Phupho |
| `PPC` (via mother) | mother's sibling | Maternal uncle / aunt | Mamu / Khala |
| `PPCS` | uncle or aunt's spouse | Aunt / uncle by marriage | Chachi, Mumani, Phupha, Khalu |
| `PCC` | sibling's child | Nephew / niece | Bhateeja, Bhanja, ... |
| `SP` | spouse's parent | Father / mother-in-law | Sasur / Saas |
| `SPC` | spouse's sibling | Wife's brother, husband's sister, ... | Sala, Saali, Devar / Jeth, Nand |
| `PS` / `SC` | parent's other spouse, spouse's other child | Stepmother, stepson, ... | Sautele walid, sautela beta |
| `PC` (not all parents shared) | half-sibling | Half-brother / sister | Sautela bhai / behen |
| `PPP` / `CCC` | great-grandparent / great-grandchild | Paternal great-grandfather, ... | Pardada, Parnana, Parpota, Parnawasa |
| `PPPC` | grandparent's sibling | Grandfather's brother, ... | Dada / Nana ke bhai |

The engine returns a language-neutral key (such as `mothersBrother`). The i18n
layer turns that key into text, so the engine never knows about languages.

## Architecture

```
src/
├── domain/          Pure logic, no React or storage
│   ├── types.ts           Person, Relation, KinKey
│   ├── relationEngine.ts  Path finding and the rule table
│   └── layout.ts          Generation rows; couples adjacent, children under parents
├── db/              Persistence
│   ├── db.ts              Dexie schema (versioned)
│   └── familyRepository.ts  The only code that touches storage
├── store/           Zustand state
│   ├── useFamilyStore.ts    People and relations
│   ├── useSelectionStore.ts Who is selected (search result or tapped node)
│   └── useSettingsStore.ts  Language, theme, accent, "me" (localStorage)
├── services/
│   └── exportImport.ts      Share and backup as JSON
├── hooks/
│   └── useVoiceInput.ts     Web Speech API wrapper
├── i18n/
│   ├── index.ts             Setup, and keeps <html lang dir> in sync
│   └── locales/en.json, ur.json
└── components/      UI: Header, SearchPanel, Answer, FamilyGraph, PersonNode,
                     Drawer (PersonForm, RelationForm, DataPanel, AppearancePanel)
```

Data flows in one direction:

```
UI component ──► Zustand store ──► familyRepository ──► IndexedDB
      ▲                │
      └── re-render ◄──┘
UI component ──► relationEngine (pure functions over store data)
```

### Design decisions

- **Domain logic is pure and separate from React.** The relation engine takes people and relations in and returns a key out. That makes it easy to unit test.
- **Storage hides behind a repository.** Moving to another database, or syncing later, means changing one file.
- **Store only base edges.** Storing "uncle" directly would let the data contradict itself. Deriving it from `parent` and `spouse` edges keeps the data consistent.
- **Translations are plain data.** Adding a language means adding one JSON file. No code changes.
- **Theming uses CSS variables.** Colors are tokens on `:root`, so a new theme is a new set of values.

## Extending the app

**Add a language.** Create `src/i18n/locales/<code>.json` with the same keys as `en.json`. Register it in `src/i18n/index.ts` and add it to the `Language` type and the header dropdown. If it is right-to-left, add it to `RTL_LANGUAGES`.

**Add a new kind of relation** (for example, a spouse's sibling).
1. Add a key to `KIN_KEYS` in `src/domain/types.ts`.
2. Add a rule for its step signature in `RULES` in `src/domain/relationEngine.ts`.
3. Add its label to each locale file under `kin`.

**Add a field such as photos.**
1. Add an optional field to `Person` in `src/domain/types.ts` (for example `photo?: Blob`).
2. Add a `this.version(2)` block in `src/db/db.ts`. Add `.upgrade()` only if existing records need migrating.
3. Add the input to `PersonForm` and show it in `FamilyGraph`.

**Change the look.** Edit the tokens at the top of `src/index.css`. Add a new accent with a `:root[data-accent='...']` rule, then list it in `Header.tsx`.

## Privacy

Everything is stored in your browser's IndexedDB and localStorage. The app makes
no network requests for your data. The only external request is Google Fonts,
used for the Urdu typeface. Sharing is manual: you send the exported file
yourself.

## Known limitations

- Relatives further out than the rules above (for example a cousin's child) show as "Relative".
- Half-siblings are detected only when both people have a recorded parent the other lacks; otherwise they show as full siblings.
- Nodes can be dragged but snap back; positions are not saved yet.
- Cousins are not yet split into the specific Urdu terms.
- Importing merges by ID and does not detect duplicate people with different IDs.
- Voice input depends on browser support. Chrome and Edge work, Firefox does not.
