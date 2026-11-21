import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

const Terms = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-hero" />
        <div className="relative container mx-auto px-4 py-20">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="font-display text-4xl md:text-5xl font-bold text-primary-foreground mb-4">
              Terms of Service
            </h1>
            <p className="text-primary-foreground/80">Last updated: December 29, 2024</p>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto prose prose-lg dark:prose-invert">
            <h2 className="font-display text-2xl font-bold text-foreground">1. Acceptance of Terms</h2>
            <p className="text-muted-foreground">
              By accessing or using ShiftBridge, you agree to be bound by these Terms of Service. 
              If you do not agree, please do not use our platform.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-8">2. Platform Description</h2>
            <p className="text-muted-foreground">
              ShiftBridge is a marketplace connecting workers with employers for temporary and 
              flexible work opportunities. We facilitate connections but are not an employer 
              of any worker on the platform.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-8">3. User Accounts</h2>
            <p className="text-muted-foreground">
              You must provide accurate information when creating an account. You are responsible 
              for maintaining the security of your account and all activities under it.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-8">4. Worker Responsibilities</h2>
            <p className="text-muted-foreground">
              Workers agree to arrive on time, perform duties professionally, and comply with 
              employer instructions. Failure to do so may result in account suspension.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-8">5. Employer Responsibilities</h2>
            <p className="text-muted-foreground">
              Employers agree to provide accurate shift details, maintain a safe work environment, 
              and pay workers promptly through the platform.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-8">6. Payments</h2>
            <p className="text-muted-foreground">
              All payments are processed through our secure payment system. Workers receive 
              payment within 24 hours of shift completion. Employers are charged upon shift 
              completion.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-8">7. Limitation of Liability</h2>
            <p className="text-muted-foreground">
              ShiftBridge is not liable for disputes between workers and employers, injuries 
              during shifts, or any indirect damages arising from use of the platform.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-8">8. Changes to Terms</h2>
            <p className="text-muted-foreground">
              We may update these terms at any time. Continued use of the platform constitutes 
              acceptance of updated terms.
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Terms;
