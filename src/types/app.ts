import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface BaumeisterUndArchitekten {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    lebensdaten?: string;
    wirkungsort?: string;
    kurzbiografie?: string;
    weiterfuehrender_link?: string;
  };
}

export interface Denkmalobjekte {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    name?: string;
    art?: LookupValue;
    stilepoche?: string;
    gemeinde?: string;
    standort?: GeoLocation; // { lat, long, info }
    lagebeschreibung?: string;
    foto?: string;
    beteiligte_personen?: RecordUrl[];
    wikipedia_link?: string;
    zuletzt_geprueft?: string; // Format: YYYY-MM-DD oder ISO String
    eigentum?: LookupValue;
    zustimmung_eigentuemer?: boolean;
    ist_dublette?: boolean;
    hauptobjekt?: RecordUrl; // applookup -> URL zu 'Denkmalobjekte' Record
  };
}

export const APP_IDS = {
  BAUMEISTER_UND_ARCHITEKTEN: '6b12cc96c61add18a9f3170e',
  DENKMALOBJEKTE: '6b12cc9b324d62067a7dc823',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'denkmalobjekte': {
    art: [{ key: "baudenkmal", get label() { return lookupLabel('denkmalobjekte', 'art', "baudenkmal") ?? "Baudenkmal"; } }, { key: "wegkreuz", get label() { return lookupLabel('denkmalobjekte', 'art', "wegkreuz") ?? "Wegkreuz"; } }, { key: "grenzstein", get label() { return lookupLabel('denkmalobjekte', 'art', "grenzstein") ?? "Grenzstein"; } }, { key: "sonstiges", get label() { return lookupLabel('denkmalobjekte', 'art', "sonstiges") ?? "Sonstiges"; } }],
    eigentum: [{ key: "oeffentlich", get label() { return lookupLabel('denkmalobjekte', 'eigentum', "oeffentlich") ?? "Öffentlich"; } }, { key: "privat", get label() { return lookupLabel('denkmalobjekte', 'eigentum', "privat") ?? "Privatbesitz"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'baumeister_und_architekten': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'lebensdaten': 'string/text',
    'wirkungsort': 'string/text',
    'kurzbiografie': 'string/textarea',
    'weiterfuehrender_link': 'string/url',
  },
  'denkmalobjekte': {
    'name': 'string/text',
    'art': 'lookup/select',
    'stilepoche': 'lookup/choice',
    'gemeinde': 'string/text',
    'standort': 'geo',
    'lagebeschreibung': 'string/textarea',
    'foto': 'file',
    'beteiligte_personen': 'multipleapplookup/select',
    'wikipedia_link': 'string/url',
    'zuletzt_geprueft': 'date/datetimeminute',
    'eigentum': 'lookup/radio',
    'zustimmung_eigentuemer': 'bool',
    'ist_dublette': 'bool',
    'hauptobjekt': 'applookup/select',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateBaumeisterUndArchitekten = StripLookup<BaumeisterUndArchitekten['fields']>;
export type CreateDenkmalobjekte = StripLookup<Denkmalobjekte['fields']>;