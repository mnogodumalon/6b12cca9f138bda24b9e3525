/**
 * Denkmalobjekt erfassen — 5-Schritt-Wizard + Prüfen.
 * Steps: 1) Name, Art, Stilepoche, Gemeinde → 2) Standort, Lage, Foto → 3) Beteiligte Baumeister (Mehrfachauswahl)
 *        → 4) Eigentumsverhältnis & Zustimmung → 5) Wikipedia-Link & letzte Prüfung → 6) Prüfen & anlegen.
 * Reads: baumeister_und_architekten. Writes: denkmalobjekte (via useObjektErfassenFlow).
 * Composes: IntentWizardShell, WizardStep, Bound, Field, EntitySelectStep, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { Field } from '@/components/blocks/Field';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText } from '@/lib/journey';
import { useObjektErfassenFlow } from '@/lib/journey/flows/ObjektErfassen';
import { tx } from '@/i18n';

export default function ObjektErfassenPage() {
  const [step, setStep] = useState(1);
  const flow = useObjektErfassenFlow({
    steps: {
      name: 1, art: 1, stilepoche: 1, gemeinde: 1,
      standort: 2, lagebeschreibung: 2, foto: 2,
      beteiligte_personen: 3,
      eigentum: 4, zustimmung_eigentuemer: 4,
      wikipedia_link: 5, zuletzt_geprueft: 5,
    },
    items: {
      beteiligte_personen: r => ({
        id: r.id,
        title: `${fieldText(r, 'vorname')} ${fieldText(r, 'nachname')}`.trim(),
        subtitle: [fieldText(r, 'lebensdaten'), fieldText(r, 'wirkungsort')].filter(Boolean).join(' · '),
      }),
    },
  });
  const form = flow.forms.denkmalobjekte;
  const isPrivat = form.get('eigentum') === 'privat';

  return (
    <IntentWizardShell
      title={tx('Denkmalobjekt erfassen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Lege ein neues Denkmalobjekt mit allen wichtigen Angaben an.'),
        needs: [tx('Name und Gemeinde'), tx('Standort und Foto'), tx('Eigentumsverhältnis')],
      }}
    >
      <WizardStep label={tx('Objekt')} description={tx('Trage Name, Art, Stilepoche und Gemeinde ein.')}>
        <div className="space-y-4">
          <Bound form={form} name="name" />
          <Bound form={form} name="art" />
          <Bound form={form} name="stilepoche" />
          <Bound form={form} name="gemeinde" />
          <StepNav onNext={() => flow.validateStep(1)} nextStepLabel={tx('Standort')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Standort')} description={tx('Wo steht das Objekt? Ergänze Lage und Foto.')}>
        <div className="space-y-4">
          <Bound form={form} name="standort" />
          <Bound form={form} name="lagebeschreibung" rows={3} />
          <Bound form={form} name="foto" />
          <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Baumeister')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Baumeister')} description={tx('Wähle die beteiligten Baumeister und Architekten — mehrere sind möglich.')}>
        <div className="space-y-4">
          <Field form={form} name="beteiligte_personen">
            <EntitySelectStep
              {...flow.picks.beteiligte_personen.select}
              {...flow.pickMany('beteiligte_personen')}
              searchPlaceholder={tx('Name oder Wirkungsort …')}
            />
          </Field>
          <StepNav onBack={() => setStep(2)} onNext={() => flow.validateStep(3)} nextStepLabel={tx('Eigentum')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Eigentum')} description={tx('Wem gehört das Objekt? Bei Privatbesitz brauchst du die Zustimmung des Eigentümers.')}>
        <div className="space-y-4">
          <Bound form={form} name="eigentum" />
          {isPrivat && <Bound form={form} name="zustimmung_eigentuemer" />}
          <StepNav onBack={() => setStep(3)} onNext={() => flow.validateStep(4)} nextStepLabel={tx('Quellen')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Quellen')} description={tx('Ergänze den Wikipedia-Link und wann das Objekt zuletzt geprüft wurde.')}>
        <div className="space-y-4">
          <Bound form={form} name="wikipedia_link" />
          <Bound form={form} name="zuletzt_geprueft" />
          <StepNav onBack={() => setStep(4)} onNext={() => flow.validateStep(5)} nextStepLabel={tx('Prüfen')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Das Denkmalobjekt wird angelegt und ist sofort in der Objektliste sichtbar.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Dublette markieren'), href: '#/intents/dublette-markieren' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
