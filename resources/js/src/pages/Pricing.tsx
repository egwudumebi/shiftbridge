import { Link } from 'react-router-dom';
import { ArrowRight, Check, Users, Briefcase, Zap, Shield, Clock, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

const workerFeatures = [
  'Free to create profile',
  'Browse unlimited shifts',
  'GPS check-in/out',
  'Fast payments within 24 hours',
  'In-app messaging',
  'Build your reputation with ratings',
  'Referral bonuses',
  'Priority matching for top-rated workers',
];

const employerPlans = [
  {
    name: 'Starter',
    description: 'Perfect for small businesses',
    price: '0',
    priceLabel: 'per shift posted',
    platformFee: '15%',
    features: [
      'Up to 5 active shifts',
      'Basic worker matching',
      'In-app messaging',
      'GPS tracking',
      'Standard support',
    ],
    cta: 'Get Started Free',
    popular: false,
  },
  {
    name: 'Professional',
    description: 'For growing businesses',
    price: '0',
    priceLabel: 'per shift posted',
    platformFee: '12%',
    features: [
      'Unlimited active shifts',
      'Priority worker matching',
      'Advanced analytics',
      'Team management',
      'Dedicated support',
      'Custom shift templates',
      'Bulk shift posting',
    ],
    cta: 'Start Free Trial',
    popular: true,
  },
  {
    name: 'Enterprise',
    description: 'For large organizations',
    price: 'Custom',
    priceLabel: '',
    platformFee: 'Volume discounts',
    features: [
      'Everything in Professional',
      'Custom integrations',
      'API access',
      'Dedicated account manager',
      'SLA guarantee',
      'Custom reporting',
      'On-site training',
    ],
    cta: 'Contact Sales',
    popular: false,
  },
];

const faq = [
  {
    question: 'How much does ShiftBridge cost for workers?',
    answer: 'ShiftBridge is completely free for workers. You keep 100% of your earnings minus standard payment processing fees.',
  },
  {
    question: 'How is the platform fee calculated?',
    answer: 'The platform fee is a percentage of the total shift cost and is paid by employers. It covers matching, payments processing, insurance, and support.',
  },
  {
    question: 'When do workers get paid?',
    answer: 'Workers receive payment within 24 hours of shift completion, directly to their connected bank account via Stripe.',
  },
  {
    question: 'Can I cancel my subscription?',
    answer: 'Yes, you can cancel at any time. There are no long-term contracts or cancellation fees.',
  },
];

const Pricing = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-hero" />
        <div className="relative container mx-auto px-4 py-20 lg:py-28">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-primary-foreground mb-6">
              Simple, Transparent Pricing
            </h1>
            <p className="text-xl text-primary-foreground/80">
              No hidden fees. No surprises. Just fair pricing that works for everyone.
            </p>
          </div>
        </div>
      </section>

      {/* Worker Pricing */}
      <section className="py-20 lg:py-28">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cta/20 text-cta mb-4">
                <Users className="w-4 h-4" />
                <span className="text-sm font-medium">For Workers</span>
              </div>
              <h2 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-4">
                Always Free for Workers
              </h2>
              <p className="text-muted-foreground text-lg">
                Create your profile, find shifts, and get paid—without any fees.
              </p>
            </div>

            <div className="bg-card rounded-2xl border border-border p-8 lg:p-12">
              <div className="text-center mb-8">
                <div className="text-5xl font-display font-bold text-foreground mb-2">$0</div>
                <p className="text-muted-foreground">forever free</p>
              </div>
              
              <div className="grid sm:grid-cols-2 gap-4 mb-8">
                {workerFeatures.map((feature) => (
                  <div key={feature} className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-cta/20 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3 h-3 text-cta" />
                    </div>
                    <span className="text-foreground">{feature}</span>
                  </div>
                ))}
              </div>

              <div className="text-center">
                <Link to="/auth?mode=signup&role=worker">
                  <Button variant="cta" size="lg">
                    Start Finding Shifts
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Employer Pricing */}
      <section className="py-20 lg:py-28 bg-secondary/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/20 text-accent mb-4">
              <Briefcase className="w-4 h-4" />
              <span className="text-sm font-medium">For Employers</span>
            </div>
            <h2 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-4">
              Pay Only When You Hire
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Post shifts for free. You only pay a platform fee when a worker completes a shift.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {employerPlans.map((plan) => (
              <div
                key={plan.name}
                className={`bg-card rounded-2xl border p-6 lg:p-8 relative ${
                  plan.popular ? 'border-accent shadow-glow' : 'border-border'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <div className="px-4 py-1 rounded-full bg-accent text-accent-foreground text-sm font-medium">
                      Most Popular
                    </div>
                  </div>
                )}
                
                <div className="text-center mb-6">
                  <h3 className="font-display text-xl font-semibold text-foreground mb-1">
                    {plan.name}
                  </h3>
                  <p className="text-muted-foreground text-sm mb-4">{plan.description}</p>
                  <div className="text-4xl font-display font-bold text-foreground">
                    {plan.price === 'Custom' ? plan.price : `$${plan.price}`}
                  </div>
                  {plan.priceLabel && (
                    <p className="text-muted-foreground text-sm">{plan.priceLabel}</p>
                  )}
                  <div className="mt-2 text-accent font-medium">
                    {plan.platformFee} platform fee
                  </div>
                </div>

                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Check className="w-3 h-3 text-accent" />
                      </div>
                      <span className="text-foreground text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Link to={plan.name === 'Enterprise' ? '/contact' : '/auth?mode=signup&role=employer'}>
                  <Button 
                    variant={plan.popular ? 'cta' : 'outline'} 
                    className="w-full"
                  >
                    {plan.cta}
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 lg:py-28">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto">
            <h2 className="font-display text-3xl lg:text-4xl font-bold text-foreground text-center mb-12">
              Frequently Asked Questions
            </h2>

            <div className="space-y-6">
              {faq.map((item) => (
                <div key={item.question} className="bg-card rounded-xl border border-border p-6">
                  <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                    {item.question}
                  </h3>
                  <p className="text-muted-foreground">{item.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 lg:py-28 bg-secondary/50">
        <div className="container mx-auto px-4 text-center">
          <h2 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-6">
            Ready to Get Started?
          </h2>
          <p className="text-muted-foreground text-lg mb-8 max-w-xl mx-auto">
            Join ShiftBridge today and start connecting with opportunities.
          </p>
          <Link to="/auth?mode=signup">
            <Button variant="cta" size="xl">
              Create Free Account
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Pricing;
