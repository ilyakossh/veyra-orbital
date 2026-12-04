import * as Accordion from '@radix-ui/react-accordion';
import { Reveal, RevealWords } from '../ui/Reveal';

const FAQ = [
  {
    q: 'Do I need any training or a medical?',
    a: 'Yes, but no prior experience. A six-week programme starts three months before launch: two weeks at our centre in Lisbon, the rest remote. A flight surgeon clears every guest. If you can climb three flights of stairs comfortably, you are very likely fit to fly.',
  },
  {
    q: 'Is it safe?',
    a: 'Our capsule and launcher have flown crewed missions since 2027, and Veyra Station is maintained by a permanent crew of six. Every system has a backup, and an attached return vehicle can bring everyone home within three hours at any point.',
  },
  {
    q: 'What does the deposit cover, and is it refundable?',
    a: 'A 10% deposit holds your cabin on a specific mission. It is fully refundable until your medical clearance, and transferable to a later mission at any time. The balance is due 90 days before launch.',
  },
  {
    q: 'What about space sickness?',
    a: 'About half of first-time flyers feel unwell for the first day. Your flight surgeon prepares you for it, and the station’s first evening is deliberately quiet. Most guests say it is forgotten by the first sunrise.',
  },
  {
    q: 'Can I bring family or travel with a partner?',
    a: 'Aurora cabins sleep two and the Solstice cabin sleeps four. Every guest must be 18 or older on launch day and complete the programme individually.',
  },
  {
    q: 'Can I stay in touch with home?',
    a: 'Each cabin has a private laser-link connection good enough for video calls on most passes. Or switch it off — many guests do.',
  },
];

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="relative border-t hairline py-28 sm:py-40">
      <div className="mx-auto grid max-w-[1240px] gap-12 px-5 sm:px-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
        <div>
          <Reveal>
            <p className="eyebrow">Questions</p>
          </Reveal>
          <h2 id="faq-title" className="display mt-5 text-[clamp(2.6rem,5.4vw,4.6rem)]">
            <RevealWords text="Before you" /> <RevealWords text="ask." delay={0.12} className="italic text-sun-soft" />
          </h2>
          <Reveal delay={0.2}>
            <p className="mt-6 max-w-xs text-[15px] leading-relaxed text-mist">
              Anything else? Our guest team answers within a day at{' '}
              <a href="mailto:guests@veyra.example" className="text-ivory underline decoration-line-strong underline-offset-4 hover:decoration-sun">
                guests@veyra.example
              </a>
              .
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <Accordion.Root type="single" collapsible className="border-t hairline">
            {FAQ.map((item, i) => (
              <Accordion.Item key={item.q} value={`q${i}`} className="border-b hairline">
                <Accordion.Header>
                  <Accordion.Trigger className="group flex w-full items-center justify-between gap-6 py-6 text-left text-[17px] tracking-[-0.01em] text-ivory transition-colors hover:text-sun-soft sm:text-lg">
                    {item.q}
                    <span
                      aria-hidden
                      className="relative size-4 shrink-0 before:absolute before:left-0 before:top-1/2 before:h-px before:w-4 before:bg-current after:absolute after:left-1/2 after:top-0 after:h-4 after:w-px after:bg-current after:transition-transform after:duration-500 after:ease-out-expo group-data-[state=open]:after:scale-y-0"
                    />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="overflow-hidden data-[state=closed]:animate-[collapse_400ms_cubic-bezier(0.16,1,0.3,1)] data-[state=open]:animate-[expand_500ms_cubic-bezier(0.16,1,0.3,1)]">
                  <p className="max-w-xl pb-7 pr-10 text-[15px] leading-relaxed text-mist">{item.a}</p>
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </Reveal>
      </div>
    </section>
  );
}
