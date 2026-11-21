import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Users, Briefcase } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

const workerFaq = [
  {
    question: 'How do I sign up as a worker?',
    answer: 'Simply click "Find Work" on our homepage and create your free account. You\'ll need to provide basic information, upload your ID for verification, and list your skills and availability.',
  },
  {
    question: 'How much does it cost to use ShiftBridge?',
    answer: 'ShiftBridge is completely free for workers. You keep 100% of your earnings minus standard payment processing fees (around 2-3%).',
  },
  {
    question: 'How quickly do I get paid?',
    answer: 'Once your shift is completed and confirmed, payment is processed within 24 hours directly to your connected bank account via Stripe.',
  },
  {
    question: 'What types of shifts are available?',
    answer: 'We have shifts across various industries including hospitality, events, warehousing, retail, healthcare, and more. Use filters to find shifts that match your skills and preferences.',
  },
  {
    question: 'Can I cancel a shift I\'ve accepted?',
    answer: 'Yes, but please provide as much notice as possible. Frequent last-minute cancellations may affect your rating and future opportunities.',
  },
  {
    question: 'How does the rating system work?',
    answer: 'After each shift, employers rate workers on reliability, professionalism, and skill. Higher ratings lead to priority matching and more shift opportunities.',
  },
  {
    question: 'What is the referral program?',
    answer: 'Earn money by referring friends! When someone signs up using your referral code and completes their first shift, you both receive a bonus.',
  },
];

const employerFaq = [
  {
    question: 'How do I post a shift?',
    answer: 'Create an employer account, then click "Post a Shift." Fill in details like role, hours, location, pay rate, and any requirements. Your shift will be live within minutes.',
  },
  {
    question: 'How much does it cost to post shifts?',
    answer: 'Posting shifts is free. We charge a platform fee (12-15% depending on your plan) only when a worker completes a shift. No hidden fees.',
  },
  {
    question: 'How are workers verified?',
    answer: 'All workers undergo identity verification and background checks. We also verify certifications and track ratings from previous employers.',
  },
  {
    question: 'Can I request specific workers?',
    answer: 'Yes! You can build a favorites list and request specific workers for future shifts. They\'ll be notified first when you post matching shifts.',
  },
  {
    question: 'What if a worker doesn\'t show up?',
    answer: 'No-shows affect worker ratings significantly. You\'re only charged for completed shifts. We can also help you find a last-minute replacement.',
  },
  {
    question: 'How do I pay for shifts?',
    answer: 'Add your payment method to your account. After a shift is completed, we\'ll charge your card and handle payment to the worker automatically.',
  },
  {
    question: 'Can I cancel a shift?',
    answer: 'Yes, you can cancel shifts. To avoid fees, cancel at least 24 hours before the shift starts. Workers who accepted will be notified immediately.',
  },
];

const FAQ = () => {
  const [searchParams] = useSearchParams();
  const type = searchParams.get('type') || 'worker';
  const faqData = type === 'employer' ? employerFaq : workerFaq;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-hero" />
        <div className="relative container mx-auto px-4 py-20 lg:py-28">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-primary-foreground mb-6">
              Frequently Asked Questions
            </h1>
            <p className="text-xl text-primary-foreground/80">
              Everything you need to know about using ShiftBridge.
            </p>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="container mx-auto px-4">
          <div className="flex justify-center gap-4">
            <Link to="/faq?type=worker">
              <Button 
                variant={type === 'worker' ? 'cta' : 'outline'}
                className="gap-2"
              >
                <Users className="w-4 h-4" />
                For Workers
              </Button>
            </Link>
            <Link to="/faq?type=employer">
              <Button 
                variant={type === 'employer' ? 'cta' : 'outline'}
                className="gap-2"
              >
                <Briefcase className="w-4 h-4" />
                For Employers
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto">
            <Accordion type="single" collapsible className="space-y-4">
              {faqData.map((item, index) => (
                <AccordionItem 
                  key={index} 
                  value={`item-${index}`}
                  className="bg-card rounded-xl border border-border px-6"
                >
                  <AccordionTrigger className="text-left font-display font-semibold text-foreground hover:no-underline">
                    {item.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-28 bg-secondary/50">
        <div className="container mx-auto px-4 text-center">
          <h2 className="font-display text-3xl font-bold text-foreground mb-6">
            Still Have Questions?
          </h2>
          <p className="text-muted-foreground text-lg mb-8 max-w-xl mx-auto">
            Our team is here to help. Reach out and we'll get back to you within 24 hours.
          </p>
          <Link to="/contact">
            <Button variant="cta" size="lg">
              Contact Support
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default FAQ;
