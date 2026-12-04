/**
 * Dublette markieren — 3-Schritt-Wizard.
 * Steps: 1) Doppelt erfasstes Objekt wählen → 2) Hauptobjekt wählen → 3) Prüfen & kennzeichnen.
 * Reads: denkmalobjekte (Auswahl der Dublette und des Hauptobjekts). Writes: denkmalobjekte (ist_dublette, hauptobjekt — Update).
 * Composes: IntentWizardShell, EntitySelectStep, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldLookup, fieldText } from '@/lib/journey';
import { useDubletteMarkierenFlow } from '@/lib/journey/flows/DubletteMarkieren';
import { tx } from '@/i18n';

export default function DubletteMarkierenPage() {
  const [step, setStep] = useState(1);
  const [sameWarning, setSameWarning] = useState(false);

  const flow = useDubletteMarkierenFlow({
    steps: { denkmalobjekte: 1, hauptobjekt: 2 },
    items: {
      denkmalobjekte: r => ({
        id: r.id,
        title: fieldText(r, 'name'),
        subtitle: [fieldText(r, 'gemeinde'), fieldLookup(r, 'art')?.label, fieldLookup(r, 'stilepoche')?.label]
          .filter(Boolean)
          .join(' · '),
      }),
      hauptobjekt: r => ({
        id: r.id,
        title: fieldText(r, 'name'),
        subtitle: [fieldText(r, 'gemeinde'), fieldLookup(r, 'art')?.label, fieldLookup(r, 'stilepoche')?.label]
          .filter(Boolean)
          .join(' · '),
      }),
    },
  });

  const dupPick = flow.pick('denkmalobjekte');
  const mainPick = flow.pick('hauptobjekt');
  const dupId = dupPick.selectedId;
  const dupName = dupId ? flow.picks.denkmalobjekte.labelOf(dupId) : undefined;
  const mainId = mainPick.selectedId;
  const mainName = mainId ? flow.picks.hauptobjekt.labelOf(mainId) : undefined;

  return (
    <IntentWizardShell
      title={tx('Dublette markieren')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Ein doppelt erfasstes Objekt dem Hauptobjekt zuordnen, damit es auf der Karte nur einmal erscheint.'),
        needs: [tx('Name des doppelten Objekts'), tx('Name des Hauptobjekts')],
      }}
    >
      <WizardStep
        label={tx('Dublette')}
        description={tx('Welches Objekt wurde doppelt erfasst? Suche es nach Name.')}
      >
        <EntitySelectStep
          {...flow.picks.denkmalobjekte.select}
          {...dupPick}
          onSelect={id => {
            setSameWarning(false);
            dupPick.onSelect(id);
          }}
          searchPlaceholder={tx('Name des Objekts …')}
        />
      </WizardStep>

      <WizardStep
        label={tx('Hauptobjekt')}
        description={tx('Welches Objekt bleibt auf der Karte? Wähle den Haupteintrag.')}
      >
        {dupId ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {tx`Dublette: ${dupName ?? ''}`}
            </p>
            {sameWarning && (
              <p className="text-sm text-destructive" role="alert">
                {tx('Ein Objekt kann nicht seine eigene Dublette sein — wähle ein anderes Hauptobjekt.')}
              </p>
            )}
            <EntitySelectStep
              {...flow.picks.hauptobjekt.select}
              {...mainPick}
              onSelect={id => {
                if (id === dupId) {
                  setSameWarning(true);
                  return;
                }
                setSameWarning(false);
                mainPick.onSelect(id);
              }}
              searchPlaceholder={tx('Name des Hauptobjekts …')}
            />
          </div>
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
          </StepNav>
        )}
      </WizardStep>

      <WizardStep
        label={tx('Prüfen')}
        description={tx('Kontrolliere die Zuordnung, bevor du die Dublette kennzeichnest.')}
      >
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[
              { key: 'dublette_flag', label: tx('Markierung'), value: tx('Als Dublette gekennzeichnet') },
              ...(mainName ? [{ key: 'hauptobjekt_name', label: tx('Hauptobjekt'), value: mainName }] : []),
            ]}
            confirmLabel={tx('Als Dublette kennzeichnen')}
            whatHappensNext={tx('Die Dublette wird auf der Karte ausgeblendet; das Hauptobjekt bleibt sichtbar.')}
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
            { label: tx('Objekt als geprüft eintragen'), href: '#/intents/objekt-pruefen' },
            { label: tx('Denkmalobjekt erfassen'), href: '#/intents/objekt-erfassen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
          whatHappensNext={tx('Die Dublette erscheint auf der Karte nicht mehr.')}
        />
      )}
    </IntentWizardShell>
  );
}
