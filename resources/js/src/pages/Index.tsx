import { Link } from 'react-router-dom';
import { ArrowRight, Users, Briefcase, Shield, Zap, DollarSign, Clock, CheckCircle, Target, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

const shiftShowcase = [
  {
    src: '/images/shifts/hospitality-shift.jpg',
    alt: 'Barista smiling behind a cafe espresso counter during a hospitality shift',
    badge: 'Hospitality & Cafés',
    role: 'Baristas, Servers & Kitchen Crew',
    clipClass: 'md:[clip-path:url(#shift-slant-left)]',
  },
  {
    src: '/images/shifts/retail-event-shift.jpg',
    alt: 'Event and retail staff coordinator holding a tablet in a bright venue',
    badge: 'Events & Retail',
    role: 'Brand Ambassadors & Floor Staff',
    clipClass: '',
  },
  {
    src: '/images/shifts/warehouse-shift.jpg',
    alt: 'Warehouse logistics worker wearing a yellow safety hard hat in a modern facility',
    badge: 'Warehouse & Logistics',
    role: 'Pickers, Loaders & Safety Crew',
    clipClass: 'md:[clip-path:url(#shift-slant-right)]',
  },
];

const ambitions = [
  {
    value: '50K+',
    label: 'Active Workers',
    detail: 'Verified professionals ready for on-demand shifts',
    icon: Users,
    progress: 'w-1/3',
  },
  {
    value: '2,500+',
    label: 'Employers',
    detail: 'Hospitality, retail & logistics teams staffed fast',
    icon: Briefcase,
    progress: 'w-2/5',
  },
  {
    value: '1M+',
    label: 'Shifts Filled',
    detail: 'Reliable shift matches completed end-to-end',
    icon: Zap,
    progress: 'w-1/4',
  },
  {
    value: '98%',
    label: 'Satisfaction Rate',
    detail: 'Quality benchmark across workers & businesses',
    icon: CheckCircle,
    progress: 'w-4/5',
  },
];

const features = [
  {
    icon: <Zap className="w-6 h-6" />,
    title: 'Instant Matching',
    description: 'Our AI-powered system matches workers with shifts based on skills, location, and availability.',
  },
  {
    icon: <Shield className="w-6 h-6" />,
    title: 'Verified Workers',
    description: 'All workers are background-checked and verified for certifications and experience.',
  },
  {
    icon: <DollarSign className="w-6 h-6" />,
    title: 'Fast Payments',
    description: 'Workers get paid within 24 hours of shift completion. No waiting, no hassle.',
  },
  {
    icon: <Clock className="w-6 h-6" />,
    title: 'Real-Time Tracking',
    description: 'GPS check-in/out, live shift status, and real-time communication between all parties.',
  },
];

const howItWorks = [
  {
    step: '01',
    title: 'Post Your Shift',
    description: 'Describe the role, set the hours, and specify requirements. It takes less than 5 minutes.',
    forEmployer: true,
  },
  {
    step: '02',
    title: 'Browse & Apply',
    description: 'Workers browse available shifts, filter by location and pay, and apply with one tap.',
    forEmployer: false,
  },
  {
    step: '03',
    title: 'Match & Confirm',
    description: 'Our system matches the best candidates. Employers approve and workers confirm.',
    forEmployer: true,
  },
  {
    step: '04',
    title: 'Work & Get Paid',
    description: 'Workers check in via GPS, complete the shift, and receive payment automatically.',
    forEmployer: false,
  },
];

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-hero" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNCI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
        
        <div className="relative container mx-auto px-4 py-24 lg:py-32">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/20 text-accent mb-6 animate-fade-in">
              <Sparkles className="w-4 h-4" />
              <span className="text-sm font-medium">Built for the future of flexible shift work</span>
            </div>
            
            <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-primary-foreground mb-6 animate-slide-up">
              The Smarter Way to
              <span className="block text-gradient mt-2">Fill Shifts Fast</span>
            </h1>
            
            <p className="text-xl text-primary-foreground/80 mb-10 max-w-2xl mx-auto animate-slide-up" style={{ animationDelay: '0.1s' }}>
              ShiftBridge connects skilled workers with employers who need them. 
              Post shifts, find work, and get paid—all in one platform.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <Link to="/auth?mode=signup&role=worker">
                <Button variant="cta" size="xl" className="w-full sm:w-auto">
                  <Users className="w-5 h-5 mr-2" />
                  Find Work
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
              <Link to="/auth?mode=signup&role=employer">
                <Button variant="hero" size="xl" className="w-full sm:w-auto border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground hover:text-primary">
                  <Briefcase className="w-5 h-5 mr-2" />
                  Hire Workers
                </Button>
              </Link>
            </div>
          </div>

          {/* Hero Shift Showcase (Angled 3-Panel Visual) */}
          <div className="mt-14 max-w-5xl mx-auto animate-fade-in" style={{ animationDelay: '0.22s' }}>
            <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
              <defs>
                <clipPath id="shift-slant-left" clipPathUnits="objectBoundingBox">
                  <path d="M 0,0.05 Q 0,0 0.055,0.012 L 0.945,0.205 Q 1,0.217 1,0.267 L 1,0.955 Q 1,1 0.945,1 L 0.055,1 Q 0,1 0,0.955 Z" />
                </clipPath>
                <clipPath id="shift-slant-right" clipPathUnits="objectBoundingBox">
                  <path d="M 0,0.267 Q 0,0.217 0.055,0.205 L 0.945,0.012 Q 1,0 1,0.05 L 1,0.955 Q 1,1 0.945,1 L 0.055,1 Q 0,1 0,0.955 Z" />
                </clipPath>
              </defs>
            </svg>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
              {shiftShowcase.map((card, idx) => (
                <div
                  key={card.badge}
                  className={`group relative overflow-hidden rounded-2xl shadow-elevated ${card.clipClass} ${
                    idx === 1 ? 'h-[360px] sm:h-[400px] md:h-[420px]' : 'h-[340px] sm:h-[380px] md:h-[400px]'
                  }`}
                >
                  <img
                    src={card.src}
                    alt={card.alt}
                    loading="eager"
                    decoding="async"
                    className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                      idx === 2 ? 'object-center' : 'object-top'
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 text-left">
                    <span className="inline-block px-3 py-1 rounded-full bg-accent/90 text-accent-foreground text-xs font-semibold mb-1.5 shadow-sm">
                      {card.badge}
                    </span>
                    <p className="text-sm font-medium text-primary-foreground/95">
                      {card.role}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Our Ambition */}
          <div className="mt-20 max-w-5xl mx-auto animate-fade-in" style={{ animationDelay: '0.25s' }}>
            <div className="relative rounded-3xl border border-primary-foreground/15 bg-primary-foreground/[0.04] backdrop-blur-md p-6 sm:p-8 shadow-elevated overflow-hidden">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/70 to-transparent" />
              <div className="pointer-events-none absolute -top-24 right-10 h-48 w-48 rounded-full bg-accent/10 blur-3xl" />

              <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cta/15 border border-cta/30 text-cta text-xs font-semibold uppercase tracking-wider mb-2">
                    <Target className="w-3.5 h-3.5" />
                    Our Ambition
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-primary-foreground">
                    The scale we&apos;re building toward
                  </h2>
                </div>
                <p className="text-sm text-primary-foreground/70 max-w-md">
                  These are the milestones driving our roadmap—not our numbers today, but the future we&apos;re building with our early community.
                </p>
              </div>

              <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {ambitions.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="group rounded-2xl border border-primary-foreground/10 bg-primary-foreground/[0.05] p-5 text-left hover:border-accent/50 hover:bg-primary-foreground/[0.09] hover:-translate-y-0.5 transition-all duration-300"
                      style={{ animationDelay: `${0.3 + index * 0.1}s` }}
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className="w-9 h-9 rounded-xl bg-accent/15 border border-accent/25 flex items-center justify-center text-accent group-hover:shadow-glow transition-shadow">
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-primary-foreground/10 text-primary-foreground/75 border border-primary-foreground/10">
                          Goal
                        </span>
                      </div>

                      <div className="text-3xl lg:text-4xl font-display font-bold text-gradient mb-1">
                        {item.value}
                      </div>
                      <div className="font-display font-semibold text-primary-foreground text-sm mb-1">
                        {item.label}
                      </div>
                      <p className="text-xs text-primary-foreground/65 leading-relaxed mb-4">
                        {item.detail}
                      </p>

                      <div className="h-1 w-full rounded-full bg-primary-foreground/10 overflow-hidden">
                        <div className={`h-full ${item.progress} rounded-full bg-gradient-to-r from-accent to-cta opacity-80`} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 lg:py-28">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-4">
              Why Choose ShiftBridge?
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              We've built the most efficient platform for connecting workers with opportunities.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className="bg-card rounded-2xl p-6 border border-border hover:border-accent/50 hover:shadow-elevated transition-all duration-300 group"
              >
                <div className="w-12 h-12 rounded-xl gradient-accent flex items-center justify-center text-accent-foreground mb-4 group-hover:shadow-glow transition-shadow">
                  {feature.icon}
                </div>
                <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground text-sm">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 lg:py-28 bg-secondary/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-4">
              How It Works
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              From posting to payment, we've streamlined every step.
            </p>
          </div>

          <div className="max-w-4xl mx-auto">
            {howItWorks.map((item, index) => (
              <div
                key={item.step}
                className={`flex items-start gap-6 mb-12 last:mb-0 ${
                  index % 2 === 0 ? '' : 'flex-row-reverse text-right'
                }`}
              >
                <div className="flex-shrink-0">
                  <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center">
                    <span className="font-display text-xl font-bold text-primary-foreground">
                      {item.step}
                    </span>
                  </div>
                </div>
                <div className="flex-1">
                  <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mb-2 ${
                    item.forEmployer 
                      ? 'bg-accent/20 text-accent' 
                      : 'bg-cta/20 text-cta'
                  }`}>
                    {item.forEmployer ? (
                      <>
                        <Briefcase className="w-3 h-3" />
                        Employer
                      </>
                    ) : (
                      <>
                        <Users className="w-3 h-3" />
                        Worker
                      </>
                    )}
                  </div>
                  <h3 className="font-display text-xl font-semibold text-foreground mb-2">
                    {item.title}
                  </h3>
                  <p className="text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 lg:py-28">
        <div className="container mx-auto px-4">
          <div className="relative rounded-3xl overflow-hidden">
            <div className="absolute inset-0 gradient-hero" />
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNCI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
            
            <div className="relative p-8 lg:p-16 text-center">
              <h2 className="font-display text-3xl lg:text-4xl font-bold text-primary-foreground mb-6">
                Ready to Get Started?
              </h2>
              <p className="text-primary-foreground/80 text-lg mb-8 max-w-2xl mx-auto">
                Join thousands of workers and employers who trust ShiftBridge. 
                Sign up in minutes and start making connections.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/auth?mode=signup">
                  <Button variant="cta" size="xl">
                    Create Free Account
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
                <Link to="/how-it-works">
                  <Button 
                    variant="outline" 
                    size="xl"
                    className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10"
                  >
                    See How ShiftBridge Works
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Index;
