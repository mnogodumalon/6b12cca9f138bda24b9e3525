import { useMemo, useState } from 'react';
import { differenceInDays, parseISO, isValid } from 'date-fns';
import { IconClock, IconLock, IconCopy, IconEye, IconMapPin, IconPlus } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor, countOf } from '@/config/plan';
import type { EnrichedDenkmalobjekte } from '@/types/enriched';
import { formatDate, lookupKey } from '@/lib/formatters';
import { useClock, gruss } from '@/lib/polish';
import { tx, appLabel, lookupLabel } from '@/i18n';
import { Button } from '@/components/ui/button';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatCard, StatCardRow } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { HeroBanner } from '@/components/HeroBanner';
import { MapWidget, type MapMarker, type MapTone } from '@/components/widgets/MapWidget';
import { ChartWidget, type ChartRow } from '@/components/widgets/ChartWidget';

type Filter = 'all' | 'review' | 'consent' | 'dup' | 'public';

// Ab so vielen Tagen ohne Prüfung gilt ein Objekt als lange ungeprüft.
const REVIEW_AFTER_DAYS = 365;

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const clock = useClock();
  const [filter, setFilter] = useState<Filter>('all');

  const isPrivate = (r: EnrichedDenkmalobjekte) => lookupKey(r.fields.eigentum) === 'privat';
  const isDup = (r: EnrichedDenkmalobjekte) => r.fields.ist_dublette === true;
  const needsConsent = (r: EnrichedDenkmalobjekte) => !isDup(r) && isPrivate(r) && r.fields.zustimmung_eigentuemer !== true;
  const isPublic = (r: EnrichedDenkmalobjekte) => !isDup(r) && (!isPrivate(r) || r.fields.zustimmung_eigentuemer === true);
  const reviewAge = (r: EnrichedDenkmalobjekte): number => {
    const raw = r.fields.zuletzt_geprueft;
    const d = raw ? parseISO(raw) : null;
    return d && isValid(d) ? differenceInDays(clock, d) : Number.POSITIVE_INFINITY;
  };
  const needsReview = (r: EnrichedDenkmalobjekte) => !isDup(r) && reviewAge(r) > REVIEW_AFTER_DAYS;

  // Der nächste Arbeitsschritt eines Objekts — gehört dem jeweiligen Ablauf, die Seite schreibt nichts selbst.
  const nextStep = (r: EnrichedDenkmalobjekte): { label: string; onClick: () => void } | undefined => {
    if (isDup(r)) return undefined;
    if (needsConsent(r)) {
      const go = flowActionFor('denkmalobjekte', 'zustimmung_eigentuemer', r.record_id, 'true');
      return go ? { label: tx('Zustimmung eintragen'), onClick: go } : undefined;
    }
    if (needsReview(r)) {
      const go = flowActionFor('denkmalobjekte', 'zuletzt_geprueft', r.record_id);
      return go ? { label: tx('Als geprüft eintragen'), onClick: go } : undefined;
    }
    return undefined;
  };

  const crud = useEntityCrud(data, {
    footer: (top) => (top.type === 'denkmalobjekte' ? nextStep(top.record as EnrichedDenkmalobjekte) : undefined),
  });
  const objekte: EnrichedDenkmalobjekte[] = crud.enriched.denkmalobjekte;

  const total = objekte.length;
  const review = useMemo(
    () => objekte.filter(needsReview).sort((a, b) => reviewAge(b) - reviewAge(a)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [objekte, clock],
  );
  const consent = useMemo(() => objekte.filter(needsConsent), [objekte]);
  const dups = useMemo(() => objekte.filter(isDup), [objekte]);
  const publicCount = useMemo(() => objekte.filter(isPublic).length, [objekte]);
  const nonDups = useMemo(() => objekte.filter(r => !isDup(r)), [objekte]);

  const visible = useMemo(() => {
    switch (filter) {
      case 'review': return review;
      case 'consent': return consent;
      case 'dup': return dups;
      case 'public': return objekte.filter(isPublic);
      default: return objekte;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, objekte, review, consent, dups]);

  const byId = useMemo(() => new Map(objekte.map(r => [r.record_id, r])), [objekte]);

  const toneOf = (r: EnrichedDenkmalobjekte): MapTone => {
    if (isDup(r)) return 'default';
    if (needsConsent(r)) return 'destructive';
    if (needsReview(r)) return 'warning';
    return 'success';
  };

  const markers: MapMarker[] = visible.flatMap(r => {
    const geo = r.fields.standort;
    if (!geo) return [];
    return [{
      id: `denkmal:${r.record_id}`,
      lat: geo.lat,
      long: geo.long,
      title: r.fields.name ?? '—',
      subtitle: [r.fields.gemeinde, r.fields.art?.label].filter(Boolean).join(' · '),
      tone: toneOf(r),
      icon: 'flag' as const,
    }];
  });

  const chartRows: ChartRow<EnrichedDenkmalobjekte>[] = nonDups.map(r => ({ id: `denkmal:${r.record_id}`, data: r }));
  const epocheOf = (r: ChartRow<EnrichedDenkmalobjekte>): string | null => {
    const v = r.data.fields.stilepoche as unknown;
    const key = typeof v === 'string' ? v : (v as { key?: string } | undefined)?.key;
    if (!key) return null;
    return lookupLabel('denkmalobjekte', 'stilepoche', key) ?? key;
  };

  const open = (id: string) => {
    const r = byId.get(id);
    if (r) crud.denkmalobjekte.openDetail(r);
  };

  const startCreate = () => { window.location.hash = '#/intents/objekt-erfassen'; };

  const nameList = (list: EnrichedDenkmalobjekte[]) => {
    const names = list.slice(0, 2).map(r => r.fields.name ?? '—');
    return names.join(' & ') + (list.length > 2 ? ` +${list.length - 2}` : '');
  };

  const sentence = review.length > 0
    ? tx`Am längsten nicht geprüft: ${nameList(review)}.`
    : consent.length > 0
      ? tx`Die Zustimmung des Eigentümers fehlt bei ${nameList(consent)}.`
      : dups.length > 0
        ? tx`Als Dublette ausgeblendet: ${nameList(dups)}.`
        : tx`Alle Objekte sind auf dem aktuellen Stand.`;
  const countLine = tx`${countOf('denkmalobjekte', total, appLabel('denkmalobjekte'))} im Bestand.`;

  const toggle = (f: Filter) => setFilter(cur => (cur === f ? 'all' : f));

  const secondLinePruefung = (r: EnrichedDenkmalobjekte) => {
    const age = reviewAge(r);
    return (
      <>
        <span className="font-medium text-amber-600">
          {Number.isFinite(age) ? tx`vor ${Math.floor(age / 30)} Monaten` : tx`noch nie geprüft`}
        </span>
        <span className="text-muted-foreground"> · {r.fields.gemeinde ?? '—'}{r.fields.zuletzt_geprueft ? ` · ${formatDate(r.fields.zuletzt_geprueft)}` : ''}</span>
      </>
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{total > 0 ? `${sentence} ${countLine}` : tx('Noch keine Denkmalobjekte erfasst.')}</p>
        </div>
        <Button onClick={startCreate} className="w-full sm:w-auto">
          <IconPlus size={16} className="shrink-0" />
          {tx('Objekt erfassen')}
        </Button>
      </div>

      <DashboardGrid
        variant="wide"
        hero={total === 0 ? (
          <HeroBanner
            icon={<IconMapPin size={48} />}
            action={{ label: tx('Erstes Objekt erfassen'), onClick: startCreate }}
          >
            {tx('Lege das erste Baudenkmal, Wegkreuz oder den ersten Grenzstein an — danach erscheint es hier auf der Karte.')}
          </HeroBanner>
        ) : undefined}
        kpis={total > 0 ? (
          <StatCardRow>
            <StatCard
              title={tx('Lange nicht geprüft')}
              value={review.length}
              description={review.length > 0 ? tx('Seit über einem Jahr ohne Prüfung') : tx('Alles geprüft')}
              icon={<IconClock size={18} className="text-muted-foreground" />}
              tone={review.length > 0 ? 'warning' : 'default'}
              onClick={() => toggle('review')}
              active={filter === 'review'}
            />
            <StatCard
              title={tx('Zustimmung fehlt')}
              value={consent.length}
              description={consent.length > 0 ? tx('Privatobjekte, nicht öffentlich') : tx('Alle Privatobjekte freigegeben')}
              icon={<IconLock size={18} className="text-muted-foreground" />}
              tone={consent.length > 0 ? 'destructive' : 'default'}
              onClick={() => toggle('consent')}
              active={filter === 'consent'}
            />
            <StatCard
              title={tx('Dubletten')}
              value={dups.length}
              description={tx('Auf der Karte ausgeblendet')}
              icon={<IconCopy size={18} className="text-muted-foreground" />}
              onClick={() => toggle('dup')}
              active={filter === 'dup'}
            />
            <StatCard
              title={tx('Öffentlich sichtbar')}
              value={`${publicCount} / ${total}`}
              description={tx('Ohne Dubletten und ohne fehlende Zustimmung')}
              icon={<IconEye size={18} className="text-muted-foreground" />}
              tone="primary"
              onClick={() => toggle('public')}
              active={filter === 'public'}
            />
          </StatCardRow>
        ) : undefined}
        primary={
          <MapWidget
            markers={markers}
            legend={[
              { label: tx('In Ordnung'), tone: 'success' },
              { label: tx('Prüfung überfällig'), tone: 'warning' },
              { label: tx('Zustimmung fehlt'), tone: 'destructive' },
              { label: tx('Dublette'), tone: 'default' },
            ]}
            onMarkerClick={m => open(m.id.split(':')[1] ?? '')}
          />
        }
        aside={
          <>
            <WorkList
              title={tx('Prüfung überfällig')}
              items={review.map(r => {
                const step = nextStep(r);
                return {
                  id: r.record_id,
                  title: r.fields.name ?? '—',
                  secondLine: secondLinePruefung(r),
                  action: step,
                };
              })}
              onItemClick={open}
              empty={{ text: tx('Alle Objekte wurden in den letzten 12 Monaten geprüft.') }}
            />
            <WorkList
              title={tx('Zustimmung des Eigentümers fehlt')}
              items={consent.map(r => ({
                id: r.record_id,
                title: r.fields.name ?? '—',
                secondLine: (
                  <>
                    <span className="font-medium text-destructive">{tx('Privatbesitz')}</span>
                    <span className="text-muted-foreground"> · {r.fields.gemeinde ?? '—'}</span>
                  </>
                ),
                action: nextStep(r),
              }))}
              onItemClick={open}
              empty={{ text: tx('Für alle Privatobjekte liegt die Zustimmung vor.') }}
            />
            <WorkList
              title={tx('Als Dublette markiert')}
              items={dups.map(r => {
                const go = r.fields.hauptobjekt ? null : flowActionFor('denkmalobjekte', 'hauptobjekt', r.record_id);
                return {
                  id: r.record_id,
                  title: r.fields.name ?? '—',
                  secondLine: r.fields.hauptobjekt
                    ? <span className="text-muted-foreground">{tx('Hauptobjekt')}: {r.hauptobjektName || '—'}</span>
                    : <span className="font-medium text-destructive">{tx('Hauptobjekt fehlt')}</span>,
                  action: go ? { label: tx('Hauptobjekt wählen'), onClick: go } : undefined,
                };
              })}
              onItemClick={open}
              empty={{ text: tx('Keine Dubletten markiert.') }}
            />
            <ChartWidget<EnrichedDenkmalobjekte>
              title={tx('Objekte je Art')}
              rows={chartRows}
              dimension={{ kind: 'category', accessor: r => r.data.fields.art, label: tx('Art'), mark: 'donut' }}
            />
            <ChartWidget<EnrichedDenkmalobjekte>
              title={tx('Objekte je Epoche')}
              rows={chartRows}
              dimension={{ kind: 'category', accessor: epocheOf, label: tx('Epoche') }}
            />
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
