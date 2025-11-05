import Navbar from "@/components/Layout/Navbar";
import { Card } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const FAQ = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-6 py-8">
        <h1 className="text-3xl font-bold mb-8">Frequently Asked Questions</h1>
        <Card className="p-6">
          <Accordion type="single" collapsible>
            <AccordionItem value="item-1">
              <AccordionTrigger>How do I borrow a book?</AccordionTrigger>
              <AccordionContent>Browse the catalog, find your book, and click Reserve. Visit the library to check it out.</AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-2">
              <AccordionTrigger>What is the loan period?</AccordionTrigger>
              <AccordionContent>Books can be borrowed for 14 days with up to 2 renewals.</AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-3">
              <AccordionTrigger>How are fines calculated?</AccordionTrigger>
              <AccordionContent>Overdue books incur $0.50 per day in fines.</AccordionContent>
            </AccordionItem>
          </Accordion>
        </Card>
      </main>
    </div>
  );
};

export default FAQ;