import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Shield, Users, BarChart3, Headphones, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

const features = [
  {
    icon: <Building2 className="w-6 h-6" />,
    title: 'Dedicated Account Management',
    description: 'A dedicated team to help you optimize your workforce strategy.',
  },
  {
    icon: <Shield className="w-6 h-6" />,
    title: 'Custom Compliance',
    description: 'Tailored compliance solutions to meet your industry requirements.',
  },
  {
    icon: <Users className="w-6 h-6" />,
    title: 'Volume Workforce',
    description: 'Scale your workforce up or down based on seasonal demand.',
  },
  {
    icon: <BarChart3 className="w-6 h-6" />,
    title: 'Advanced Analytics',
    description: 'Deep insights into workforce performance and optimization.',
  },
  {
    icon: <Headphones className="w-6 h-6" />,
    title: 'Priority Support',
    description: '24/7 dedicated support with guaranteed response times.',
  },
  {
    icon: <Zap className="w-6 h-6" />,
    title: 'API Integration',
    description: 'Seamless integration with your existing HR and scheduling systems.',
  },
];

const Enterprise = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-hero" />
        <div className="relative container mx-auto px-4 py-20 lg:py-28">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-primary-foreground mb-6">
              Enterprise Solutions
            </h1>
            <p className="text-xl text-primary-foreground/80 mb-8">
              Scalable workforce solutions for large organizations with custom needs.
            </p>
            <Link to="/contact">
              <Button variant="cta" size="lg">
                Contact Sales
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-28">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-4">
              Built for Scale
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Everything you need to manage a large, flexible workforce.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {features.map((feature) => (
              <div 
                key={feature.title}
                className="bg-card rounded-2xl border border-border p-6"
              >
                <div className="w-12 h-12 rounded-xl gradient-accent flex items-center justify-center text-accent-foreground mb-4">
                  {feature.icon}
                </div>
                <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-28 bg-secondary/50">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="font-display text-3xl font-bold text-foreground mb-6">
              Trusted by Industry Leaders
            </h2>
            <p className="text-muted-foreground text-lg mb-12">
              Companies across industries rely on ShiftBridge for their workforce needs.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 items-center opacity-60">
              {['Retail Co', 'Hospitality Inc', 'Events Pro', 'Logistics Ltd'].map((company) => (
                <div key={company} className="text-xl font-display font-bold text-foreground">
                  {company}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-28">
        <div className="container mx-auto px-4 text-center">
          <h2 className="font-display text-3xl font-bold text-foreground mb-6">
            Ready to Transform Your Workforce?
          </h2>
          <p className="text-muted-foreground text-lg mb-8 max-w-xl mx-auto">
            Let's discuss how ShiftBridge can help your organization.
          </p>
          <Link to="/contact">
            <Button variant="cta" size="xl">
              Schedule a Demo
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Enterprise;
