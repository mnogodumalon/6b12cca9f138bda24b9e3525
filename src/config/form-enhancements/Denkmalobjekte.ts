// Auto-generated. Per-entity form-enhancements config for "Denkmalobjekte".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["name", {"row": ["art", "eigentum"], "cols": "1fr 1fr"}, "gemeinde", "stilepoche", "zuletzt_geprueft", "zustimmung_eigentuemer", "ist_dublette", "hauptobjekt", "beteiligte_personen", "wikipedia_link", "lagebeschreibung"],
  defaults: {
    'zuletzt_geprueft': { kind: 'today', withTime: true },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
