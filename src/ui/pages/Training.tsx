import { IconArrowRight, IconEar, IconMic, IconNote, IconPiano, IconTimer } from '../components/icons';

const TOOLS = [
  { href: '#/notenlesen', icon: <IconNote />, title: 'Noten lesen', text: 'Note sehen, Taste spielen – schwache Noten kommen öfter.' },
  { href: '#/gehoer', icon: <IconEar />, title: 'Gehörbildung', text: 'Nachspielen, Intervalle und Dur/Moll erkennen.' },
  { href: '#/improvisieren', icon: <IconPiano />, title: 'Improvisieren', text: 'Frei spielen zur Begleitung der App.' },
  { href: '#/aufnahmen', icon: <IconMic />, title: 'Aufnahmen', text: 'Aufnehmen, anhören, mit der Vorlage vergleichen.' },
  { href: '#/metronom', icon: <IconTimer />, title: 'Metronom', text: 'Zum freien Üben im Takt.' },
];

export function TrainingPage() {
  return (
    <>
      <div class="page-title">
        <h1>Training</h1>
        <div class="t-micro">Werkzeuge für Ohr, Augen und Kreativität – neben dem Lernpfad.</div>
      </div>
      <div class="grid-cards">
        {TOOLS.map((t) => (
          <a class="glass card stack-v song-card training-card" href={t.href} key={t.href}>
            <span class="training-icon">{t.icon}</span>
            <h2 class="t-headline">{t.title}</h2>
            <span class="t-body">{t.text}</span>
            <span class="btn btn-sm glass training-go">
              Öffnen <IconArrowRight />
            </span>
          </a>
        ))}
      </div>
    </>
  );
}
