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
- **Share and review**: export your tree to a JSON file and send it to family. They can edit it (rename, add people and links) and send it back. When you import a file you see every proposed change and accept or reject each one. A new person can be marked "same person as" someone already in your tree, so a shared tree that includes you attaches to your own entry. Imports only add or edit, never delete.
- **Safe imports**: files are validated, unknown fields are dropped, and links to missing people are removed. Links that would make someone their own ancestor are refused.
- **Names in both scripts**: give a person an Urdu and an English spelling. The app shows the one that matches the interface language, and search finds either.
- **Move people**: drag nodes to arrange the tree. Positions are saved on this device, and "Reset positions" returns to the automatic layout.
- **Edit and delete**: tap a person, then "Edit person". The drawer is split into tabs (Edit, Add, Connect, Share) so each task has its own page.
- **Who are you?**: if a tree has people but none is you (for example after an import), the app asks you to pick yourself instead of adding a duplicate.
- **Made for phones**: touch-sized controls, safe-area padding for notches, a bottom-sheet drawer, and a share sheet for sending your file (WhatsApp, email) where the browser supports it. When you pick someone, the tree zooms to the path between you and them.
- **Installable and offline**: a web manifest and a small service worker let the app be installed and opened without a connection after the first visit.
- **Search bar at the bottom**: the letters you type are echoed, and the closest names appear as chips with the matching letters marked, each with its relation to you.
- **Undo and remove**: the ↶ button in the header undoes the last add, edit, delete, link or import (30 steps; dragging is not counted). "Remove everything" in the Share tab clears the tree, and Undo brings it back.
- **Select several**: press "Select several" (or hold Shift/Ctrl while clicking), tap people to mark them (on a computer you can also drag a rectangle: hold Shift, or just drag while the button is on; the right mouse button then moves the tree), then drag one to move the whole group or delete them together (undoable).
- **Older and younger**: in Connect, choose "Elder sibling" (for example Bilal is the elder sibling of Ali). Answers then say "Elder brother" / "Younger sister", and a father's brother becomes "Taya" (older than your father) or "Chacha" (younger). Without these links the plain words are kept. Real ages may come later.
- **Keyboard shortcuts**: press `?` for the list: `/` search, `Ctrl+Z` undo, `N` add, `C` connect, `S` share, `E` edit, `M` select several, `Ctrl+A` select all, `+` `-` `0` zoom, `Esc` back out.
- **Parents are a couple**: when a child gets a second parent, the two parents are linked as husband and wife automatically (Undo takes it back). Trees you already have are not changed.
- **More than one relation**: if two people are related in several ways (someone is your grandson and also the husband of your granddaughter), the answer card shows the closest one big and the others under "Also".
- **Photos**: add an optional picture to a person. It is shrunk to a small square on your device and shows in the tree and the answer card. Photos travel inside the shared file; an import adds or changes photos but never removes them.
- **Guided start**: the header button reads "Add person", and a short tip shows what to do next (add a relative, connect them, search a name). It goes away on its own.
- **Box colours**: pick a fill colour for male and female boxes in the palette popover.
- **Voice search**: speak a name, in browsers that support the Web Speech API.
- **Customizable UI**: a paper-and-ink look in light and dark themes, with four accent colors. Add, connect and share live in a drawer (a bottom sheet on phones); accent colors and reset positions are in a palette popover in the header.

## Tech stack

| Concern | Choice |
| --- | --- |
| App type | Local-first installable web app (PWA) |
| UI | React 19 + TypeScript + Vite |
| State | Zustand |
| Storage | Dexie (IndexedDB) |
| Graph | React Flow (`@xyflow/react`) |
| i18n | i18next + react-i18next, with RTL support |
| Theming | CSS variables switched by `data-theme` / `data-accent` |
| Fonts | Newsreader and Noto Nastaliq Urdu, bundled with `@fontsource` (no external requests) |
| Hosting | Static files; Netlify config included |

## Getting started

Requires Node 20.19 or newer.

```bash
npm install
npm run dev       # start the dev server
npm run build     # type-check and build for production
npm test          # run the unit tests (Vitest)
npm run lint      # ESLint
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
| `PPPC` | grandparent's sibling | Grandfather / grandmother (same as the grandparent) | Dada / Dadi, Nana / Nani |
| `P`×4+ / `C`×4+ | great-great-grandparent, ... | Great-great-grandfather, ... | 4 pusht upar ke buzurg |
| `S` + any of the above, or any + `S` | spouse's relative, relative's spouse | Spouse's great-grandfather, Spouse of paternal uncle | |

**Everyday naming.** Relatives are named by generation, not by how the family branches, the way people actually speak:

- First cousins are named by the side they come through: Chacha zaad (father's brother's child), Phupho zaad (father's sister's), Mamu zaad (mother's brother's), Khala zaad (mother's sister's), each as bhai or behen. Cousins further out are just "Cousin".
- Your father's cousin is a Chacha (or Phupho), your mother's cousin a Mamu (or Khala).
- Your grandfather's brother is a Dada (Nana on your mother's side), and your great-grandfather's brother is a great-grandfather.
- A cousin's child is a Bhateeja / Bhanja, and a brother's grandchild is a Pota / Nawasa.

The rule behind it: count the generations up to the shared ancestor and back down. The difference says which generation the person belongs to, and the gender of the people on the path picks the term.

The engine returns a language-neutral key (such as `mothersBrother`). The i18n
layer turns that key into text, so the engine never knows about languages.

## Architecture

```
src/
├── domain/          Pure logic, no React or storage
│   ├── types.ts           Person, Relation, KinKey
│   ├── relationEngine.ts  Path finding, the rule table, and generic rules for far-out relatives
│   ├── relationRules.ts   Is a new link valid? (no self, duplicate or ancestor cycle)
│   ├── snapshot.ts        Validate shared files, diff them against yours, apply accepted changes
│   ├── names.ts           Pick the spelling for the language; match either spelling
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
│   ├── useDisplayName.ts    Name spelled for the current language
│   └── useVoiceInput.ts     Web Speech API wrapper
├── i18n/
│   ├── index.ts             Setup, and keeps <html lang dir> in sync
│   ├── kin.ts               Words a relation, including "2nd cousin" style numbers
│   └── locales/en.json, ur.json
├── components/      UI: Header, SearchPanel, Answer, FamilyGraph, PersonNode,
│                    IdentityPrompt, Drawer (PersonEditor, PersonForm, RelationForm,
│                    DataPanel + ImportReview, AppearancePanel)
└── main.tsx         Registers the service worker (production only)
public/              manifest.webmanifest, sw.js, icons
```

Data flows in one direction:

```
UI component ──► Zustand store ──► familyRepository ──► IndexedDB
      ▲                │
      └── re-render ◄──┘
UI component ──► relationEngine (pure functions over store data)
```

### Design decisions

- **Imports are reviewed, not merged blindly.** `snapshot.ts` turns a file into a list of changes the user accepts or rejects. It is pure, so it is unit tested.
- **No extra PWA dependency.** The service worker is about 40 lines in `public/sw.js`: pages are network first, everything else cached first.
- **Domain logic is pure and separate from React.** The relation engine takes people and relations in and returns a key out. That makes it easy to unit test.
- **Storage hides behind a repository.** Moving to another database, or syncing later, means changing one file.
- **Store only base edges.** Storing "uncle" directly would let the data contradict itself. Deriving it from `parent` and `spouse` edges keeps the data consistent.
- **Translations are plain data.** Adding a language means adding one JSON file. No code changes.
- **Theming uses CSS variables.** Colors are tokens on `:root`, so a new theme is a new set of values.

## Putting it online

The app is static files, so any static host works. It is set up for **Netlify**, which serves it from the root of its own address (this project is at `https://shajra-family.netlify.app`).



**Updating the site.** Push to `main` and Netlify rebuilds and redeploys. Each build stamps the service worker with an id derived from the built files (it only changes when the app does), so installed copies pick up the new version the next time they are opened online and old caches are deleted. [netlify.toml](netlify.toml) makes sure `sw.js` is never cached, so devices always check for a new one.

**Checks.** [.github/workflows/ci.yml](.github/workflows/ci.yml) runs lint, tests and a build on every push and pull request. It does not publish anything.

**Other hosts.** Cloudflare Pages and Vercel work the same way: build with `npm run build` and publish `dist/`. To host under a sub-path (for example GitHub Pages project sites), build with `BASE_PATH=/name/`.

**Where the data lives.** Each person's tree stays in their own browser (IndexedDB), under the site's address. Updating the site never touches it, and database changes ship as versioned migrations (`src/db/db.ts`). Two things to know:
- Moving the site to a different address starts every visitor with an empty tree there, so ask people to export first.
- Clearing site data or uninstalling the browser removes the tree. Export a backup now and then.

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

**Change the look.** Edit the tokens at the top of `src/index.css`. Add a new accent with a `:root[data-accent='...']` rule, then list it in `AppearancePanel.tsx`.

## Privacy

Everything is stored in your browser's IndexedDB and localStorage. The app makes
no network requests for your data. The only external request is Google Fonts,
used for the Urdu typeface. Sharing is manual: you send the exported file
yourself.

## Known limitations

- Only unusual paths (for example a relative's spouse's relative, across two marriages) still show as "Relative".
- Relatives more than three generations up or down get a counted description ("great-great-grandfather"). The Urdu wording counts generations ("4 پشت اوپر") because there is no everyday Urdu word for them.
- Half-siblings are detected only when both people have a recorded parent the other lacks; otherwise they show as full siblings.
- Names are not transliterated automatically; you type the second spelling yourself.
- Deleting a person in a returned file does not delete them from yours; reviews only propose additions and edits.
- Fonts are bundled with the app. The Urdu font is split into pieces that load when first needed, so a device that has never shown Urdu while online may fall back to a system font offline.
- Importing merges by ID and does not detect duplicate people with different IDs.
- Voice input depends on browser support. Chrome and Edge work, Firefox does not.
