import { Link } from 'react-router-dom';
import { ArrowRight, Users, Target, Heart, Award } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

const values = [
  {
    icon: <Users className="w-6 h-6" />,
    title: 'People First',
    description: 'We believe in empowering workers and employers to build meaningful connections.',
  },
  {
    icon: <Target className="w-6 h-6" />,
    title: 'Transparency',
    description: 'Clear pricing, honest communication, and no hidden fees—ever.',
  },
  {
    icon: <Heart className="w-6 h-6" />,
    title: 'Trust',
    description: 'Every worker is verified, and every transaction is secure.',
  },
  {
    icon: <Award className="w-6 h-6" />,
    title: 'Excellence',
    description: 'We continuously improve to deliver the best experience possible.',
  },
];

const About = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-hero" />
        <div className="relative container mx-auto px-4 py-20 lg:py-28">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-primary-foreground mb-6">
              About ShiftBridge
            </h1>
            <p className="text-xl text-primary-foreground/80">
              Building bridges between talented workers and great opportunities.
            </p>
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-28">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto">
            <h2 className="font-display text-3xl font-bold text-foreground mb-6">Our Mission</h2>
            <p className="text-muted-foreground text-lg mb-6">
              ShiftBridge was founded with a simple mission: make it easier for people to find work 
              and for businesses to find reliable workers. We saw a gap in the market—traditional 
              staffing agencies were slow, expensive, and often left both sides frustrated.
            </p>
            <p className="text-muted-foreground text-lg mb-6">
              Our platform connects verified workers with employers in real-time, enabling shifts 
              to be filled in hours rather than days. We handle the complexity so you can focus on 
              what matters most—getting the job done.
            </p>
            <p className="text-muted-foreground text-lg">
              Our ambition is to empower 50,000+ workers to find flexible opportunities and help 
              2,500+ businesses fill over 1 million shifts reliably—and we&apos;re just getting started.
            </p>
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-28 bg-secondary/50">
        <div className="container mx-auto px-4">
          <h2 className="font-display text-3xl font-bold text-foreground text-center mb-12">Our Values</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
            {values.map((value) => (
              <div key={value.title} className="bg-card rounded-2xl border border-border p-6 text-center">
                <div className="w-12 h-12 rounded-xl gradient-accent flex items-center justify-center text-accent-foreground mx-auto mb-4">
                  {value.icon}
                </div>
                <h3 className="font-display text-lg font-semibold text-foreground mb-2">{value.title}</h3>
                <p className="text-muted-foreground text-sm">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-28">
        <div className="container mx-auto px-4 text-center">
          <h2 className="font-display text-3xl font-bold text-foreground mb-6">Join Our Journey</h2>
          <p className="text-muted-foreground text-lg mb-8 max-w-xl mx-auto">
            Whether you're looking for work or looking to hire, we'd love to have you on board.
          </p>
          <Link to="/auth?mode=signup">
            <Button variant="cta" size="lg">
              Get Started
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default About;
