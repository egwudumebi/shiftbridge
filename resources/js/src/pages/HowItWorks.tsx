import { Link } from 'react-router-dom';
import { ArrowRight, Users, Briefcase, CheckCircle, Clock, DollarSign, Shield, Smartphone, MapPin, Star, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

const workerSteps = [
  {
    step: '01',
    icon: <Smartphone className="w-6 h-6" />,
    title: 'Create Your Profile',
    description: 'Sign up in minutes. Add your skills, certifications, and availability. Upload your documents for verification.',
  },
  {
    step: '02',
    icon: <MapPin className="w-6 h-6" />,
    title: 'Browse Available Shifts',
    description: 'Filter shifts by location, pay rate, and type. See all the details upfront including requirements and employer ratings.',
  },
  {
    step: '03',
    icon: <CheckCircle className="w-6 h-6" />,
    title: 'Apply & Get Matched',
    description: 'Apply with one tap. Our smart matching system connects you with the right opportunities based on your skills.',
  },
  {
    step: '04',
    icon: <DollarSign className="w-6 h-6" />,
    title: 'Work & Get Paid',
    description: 'Check in via GPS, complete your shift, and receive payment automatically within 24 hours. No invoicing needed.',
  },
];

const employerSteps = [
  {
    step: '01',
    icon: <Briefcase className="w-6 h-6" />,
    title: 'Post Your Shift',
    description: 'Describe the role, set the hours, location, and pay rate. Add any specific requirements or certifications needed.',
  },
  {
    step: '02',
    icon: <Users className="w-6 h-6" />,
    title: 'Review Applicants',
    description: 'Browse verified worker profiles, check ratings and reviews, and select the best candidates for your shift.',
  },
  {
    step: '03',
    icon: <MessageSquare className="w-6 h-6" />,
    title: 'Confirm & Communicate',
    description: 'Approve workers with one click. Use in-app messaging to share details and coordinate logistics.',
  },
  {
    step: '04',
    icon: <Star className="w-6 h-6" />,
    title: 'Track & Rate',
    description: 'Monitor shift progress in real-time. After completion, rate workers to build your trusted network.',
  },
];

const benefits = [
  {
    icon: <Shield className="w-8 h-8" />,
    title: 'Verified & Background Checked',
    description: 'All workers undergo identity verification and background checks for your peace of mind.',
  },
  {
    icon: <Clock className="w-8 h-8" />,
    title: 'Fill Shifts in Hours, Not Days',
    description: 'Our instant matching system connects you with available workers immediately.',
  },
  {
    icon: <DollarSign className="w-8 h-8" />,
    title: 'Transparent Pricing',
    description: 'No hidden fees. Workers see exactly what they\'ll earn, employers see total cost upfront.',
  },
];

const HowItWorks = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-hero" />
        <div className="relative container mx-auto px-4 py-20 lg:py-28">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-primary-foreground mb-6">
              How ShiftBridge Works
            </h1>
            <p className="text-xl text-primary-foreground/80 mb-8">
              Whether you're looking for work or looking to hire, we've made the process simple, 
              fast, and secure.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/auth?mode=signup&role=worker">
                <Button variant="cta" size="lg">
                  <Users className="w-5 h-5 mr-2" />
                  Start as Worker
                </Button>
              </Link>
              <Link to="/auth?mode=signup&role=employer">
                <Button variant="hero" size="lg" className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground hover:text-primary">
                  <Briefcase className="w-5 h-5 mr-2" />
                  Start as Employer
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* For Workers */}
      <section className="py-20 lg:py-28">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cta/20 text-cta mb-4">
              <Users className="w-4 h-4" />
              <span className="text-sm font-medium">For Workers</span>
            </div>
            <h2 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-4">
              Find Work That Fits Your Life
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Browse shifts near you, apply in seconds, and get paid fast.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {workerSteps.map((step) => (
              <div
                key={step.step}
                className="bg-card rounded-2xl p-6 border border-border hover:border-cta/50 transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-cta/20 text-cta flex items-center justify-center mb-4">
                  {step.icon}
                </div>
                <div className="text-sm font-medium text-muted-foreground mb-2">Step {step.step}</div>
                <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                  {step.title}
                </h3>
                <p className="text-muted-foreground text-sm">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* For Employers */}
      <section className="py-20 lg:py-28 bg-secondary/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/20 text-accent mb-4">
              <Briefcase className="w-4 h-4" />
              <span className="text-sm font-medium">For Employers</span>
            </div>
            <h2 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-4">
              Hire Faster, Worry Less
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Post shifts, find verified workers, and manage everything in one place.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {employerSteps.map((step) => (
              <div
                key={step.step}
                className="bg-card rounded-2xl p-6 border border-border hover:border-accent/50 transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-accent/20 text-accent flex items-center justify-center mb-4">
                  {step.icon}
                </div>
                <div className="text-sm font-medium text-muted-foreground mb-2">Step {step.step}</div>
                <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                  {step.title}
                </h3>
                <p className="text-muted-foreground text-sm">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-20 lg:py-28">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-4">
              Why ShiftBridge?
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {benefits.map((benefit) => (
              <div key={benefit.title} className="text-center">
                <div className="w-16 h-16 rounded-2xl gradient-accent flex items-center justify-center text-accent-foreground mx-auto mb-4">
                  {benefit.icon}
                </div>
                <h3 className="font-display text-xl font-semibold text-foreground mb-2">
                  {benefit.title}
                </h3>
                <p className="text-muted-foreground">
                  {benefit.description}
                </p>
              </div>
            ))}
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
            Join thousands of workers and employers already using ShiftBridge.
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

export default HowItWorks;
