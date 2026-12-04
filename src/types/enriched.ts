import type { Denkmalobjekte } from './app';

export type EnrichedDenkmalobjekte = Denkmalobjekte & {
  beteiligte_personenName: string;
  hauptobjektName: string;
};
