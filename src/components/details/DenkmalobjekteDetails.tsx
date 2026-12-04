import type { Denkmalobjekte, BaumeisterUndArchitekten } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MediaThumbnail } from '@/components/widgets/MediaViewer';
import { MapRouteLinks } from '@/components/widgets/MapWidget';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface DenkmalobjekteDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Denkmalobjekte;
  /** N:1-Ziel „BaumeisterUndArchitekten": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  baumeisterUndArchitektenList: BaumeisterUndArchitekten[];
  /** Reserviert — BaumeisterUndArchitekten ist hier nur über ein Mehrfach-Feld verknüpft (Text-Join, keine Einzel-Relation); Übergabe erlaubt, aber ohne Wirkung. */
  onOpenBaumeisterUndArchitekten?: (record: BaumeisterUndArchitekten) => void;
  /** N:1-Ziel „Denkmalobjekte": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  denkmalobjekteList: Denkmalobjekte[];
  /** Klick auf die Denkmalobjekte-Relation → overlay.push auf dessen Detail. */
  onOpenDenkmalobjekte?: (record: Denkmalobjekte) => void;
}

export function DenkmalobjekteDetails({
  record,
  baumeisterUndArchitektenList,
  denkmalobjekteList,
  onOpenDenkmalobjekte,
}: DenkmalobjekteDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const hauptobjektTarget = denkmalobjekteList.find(r => r.record_id === extractRecordId(record.fields.hauptobjekt));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('denkmalobjekte', 'name')} value={record.fields.name} format="text" />
        <RecordField label={fieldLabel('denkmalobjekte', 'art')} value={record.fields.art} format="pill" />
        <RecordField label={fieldLabel('denkmalobjekte', 'stilepoche')} value={record.fields.stilepoche} format="text" />
        <RecordField label={fieldLabel('denkmalobjekte', 'gemeinde')} value={record.fields.gemeinde} format="text" />
        <RecordField label={fieldLabel('denkmalobjekte', 'standort')}>
          {record.fields.standort ? (
            <div className="space-y-1">
              <div>{record.fields.standort.info ?? `${record.fields.standort.lat}, ${record.fields.standort.long}`}</div>
              {/* Directions links — the map popup is hover-fleeting; the overlay
                  is the only mobile-reachable place for navigation. */}
              <MapRouteLinks lat={record.fields.standort.lat} long={record.fields.standort.long} />
            </div>
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('denkmalobjekte', 'lagebeschreibung')} value={record.fields.lagebeschreibung} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('denkmalobjekte', 'foto')} className="md:col-span-2">
          {record.fields.foto ? (
            <MediaThumbnail src={record.fields.foto as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('denkmalobjekte', 'beteiligte_personen')} value={Array.isArray(record.fields.beteiligte_personen) ? record.fields.beteiligte_personen.map((u: unknown) => baumeisterUndArchitektenList.find(t => t.record_id === extractRecordId(u))?.fields.vorname ?? '—').join(', ') : null} format="text" />
        <RecordField label={fieldLabel('denkmalobjekte', 'wikipedia_link')} value={record.fields.wikipedia_link} format="url" />
        <RecordField label={fieldLabel('denkmalobjekte', 'zuletzt_geprueft')} value={record.fields.zuletzt_geprueft} format="datetime" />
        <RecordField label={fieldLabel('denkmalobjekte', 'eigentum')} value={record.fields.eigentum} format="pill" />
        <RecordField label={fieldLabel('denkmalobjekte', 'zustimmung_eigentuemer')} value={record.fields.zustimmung_eigentuemer} format="bool" />
        <RecordField label={fieldLabel('denkmalobjekte', 'ist_dublette')} value={record.fields.ist_dublette} format="bool" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('denkmalobjekte', 'hauptobjekt')}
          name={hauptobjektTarget ? (displayNameOf('denkmalobjekte', hauptobjektTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[hauptobjektTarget?.fields.gemeinde].filter(Boolean).join(' · ') || undefined}
          onClick={hauptobjektTarget && onOpenDenkmalobjekte ? () => onOpenDenkmalobjekte!(hauptobjektTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.DENKMALOBJEKTE} recordId={record.record_id} readOnly={!perms.canWrite('denkmalobjekte')} />
    </>
  );
}
