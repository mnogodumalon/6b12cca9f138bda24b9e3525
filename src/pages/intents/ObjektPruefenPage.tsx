/**
 * Objekt prüfen — Wizard zum Eintragen einer Prüfung.
 * Steps: 1) Objekt wählen → 2) Bei Privatbesitz Zustimmung bestätigen → 3) Prüfzeitpunkt → 4) Prüfen & eintragen.
 * Reads: denkmalobjekte. Writes: denkmalobjekte (zustimmung_eigentuemer, zuletzt_geprueft = jetzt).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { format } from 'date-fns';
import { IconClockCheck, IconBuildingBank, IconLock } from '@tabler/icons-react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldLookup } from '@/lib/journey';
import { useObjektPruefenFlow } from '@/lib/journey/flows/ObjektPruefen';
import { tx } from '@/i18n';

export default function ObjektPruefenPage() {
  const [step, setStep] = useState(1);
  const flow = useObjektPruefenFlow({
    steps: { denkmalobjekte: 1, zustimmung_eigentuemer: 2 },
    items: {
      denkmalobjekte: r => ({
        id: r.id,
        title: fieldText(r, 'name'),
        subtitle: [fieldText(r, 'gemeinde'), fieldLookup(r, 'eigentum')?.label].filter(Boolean).join(' · '),
      }),
    },
  });

  const form = flow.forms.denkmalobjekte;
  const picked = flow.targets.denkmalobjekte.record;
  const eigentumRaw = form.get('eigentum') as unknown;
  const eigentumKey =
    (picked ? fieldLookup(picked, 'eigentum')?.key : null) ??
    (typeof eigentumRaw === 'string'
      ? eigentumRaw
      : (eigentumRaw as { key?: string } | null | undefined)?.key);
  const isPrivat = eigentumKey === 'privat';
  const now = new Date();

  return (
    <IntentWizardShell
      title={tx('Objekt prüfen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Ein Denkmalobjekt als geprüft eintragen.'),
        needs: [tx('Das Objekt'), tx('Bei Privatbesitz: Zustimmung des Eigentümers')],
      }}
    >
      <WizardStep label={tx('Objekt')} description={tx('Welches Objekt hast du geprüft?')}>
        <EntitySelectStep
          {...flow.picks.denkmalobjekte.select}
          {...flow.pick('denkmalobjekte')}
          searchPlaceholder={tx('Name oder Gemeinde …')}
        />
      </WizardStep>

      <WizardStep
        label={tx('Zustimmung')}
        description={tx('Bei Privatbesitz muss der Eigentümer der Veröffentlichung zustimmen.')}
        needs={['denkmalobjekte']}
      >
        <div className="space-y-4">
          {isPrivat ? (
            <>
              <div className="flex items-start gap-3 rounded-xl border border-border bg-amber-100 p-4 text-amber-800">
                <IconLock size={20} className="mt-0.5 shrink-0" />
                <p className="min-w-0 text-sm">
                  {tx('Dieses Objekt ist in Privatbesitz. Bestätige, dass der Eigentümer zugestimmt hat.')}
                </p>
              </div>
              <Bound form={form} name="zustimmung_eigentuemer" />
            </>
          ) : (
            <div className="flex items-start gap-3 rounded-xl border border-border bg-muted p-4 text-muted-foreground">
              <IconBuildingBank size={20} className="mt-0.5 shrink-0" />
              <p className="min-w-0 text-sm">
                {tx('Dieses Objekt ist in öffentlichem Besitz — eine Zustimmung ist nicht nötig.')}
              </p>
            </div>
          )}
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => {
              if (isPrivat && form.get('zustimmung_eigentuemer') !== true) {
                return tx('Bitte bestätige die Zustimmung des Eigentümers.');
              }
              return flow.validateStep(2);
            }}
            nextStepLabel={tx('Prüfzeitpunkt')}
          />
        </div>
      </WizardStep>

      <WizardStep
        label={tx('Zeitpunkt')}
        description={tx('Die Prüfung wird mit dem aktuellen Zeitpunkt eingetragen.')}
        needs={['denkmalobjekte']}
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
            <IconClockCheck size={28} className="shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">{tx('Zuletzt geprüft am')}</p>
              <p className="text-lg font-semibold text-foreground">{format(now, 'dd.MM.yyyy HH:mm')}</p>
            </div>
          </div>
          <StepNav onBack={() => setStep(2)} nextStepLabel={tx('Prüfen')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'zuletzt_geprueft', label: tx('Zuletzt geprüft am'), value: format(now, 'dd.MM.yyyy HH:mm') }]}
            whatHappensNext={tx('Das Objekt gilt ab jetzt als geprüft.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          next={[
            { label: tx('Weiteres Objekt prüfen'), onClick: () => { flow.reset(); setStep(1); } },
            { label: tx('Denkmalobjekt erfassen'), href: '#/intents/objekt-erfassen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
