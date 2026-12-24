import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    q: "Do my tenants need to create an account?",
    a: "They get a magic link. If they want to track payments and submit requests, they can create a free tenant account in one click.",
  },
  {
    q: "Can I import my existing leases and tenants?",
    a: "Yes. Upload a CSV or paste from a spreadsheet. We map the columns for you and flag anything that needs attention.",
  },
  {
    q: "How does rent collection work?",
    a: "Tenants pay via ACH or card from their dashboard. Funds settle to your bank account. Reminders are automatic and customizable.",
  },
  {
    q: "Is my data secure?",
    a: "All data is encrypted in transit and at rest. We never sell your data, and you can export everything at any time.",
  },
  {
    q: "What happens if I cancel?",
    a: "You keep access until the end of your billing period. Your data remains exportable for 90 days.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="py-24 sm:py-32">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">
          Questions, answered
        </h2>

        <Accordion type="single" collapsible className="mt-12">
          {faqs.map((faq, i) => (
            <AccordionItem key={i} value={`item-${i}`}>
              <AccordionTrigger className="text-left text-base font-medium">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}