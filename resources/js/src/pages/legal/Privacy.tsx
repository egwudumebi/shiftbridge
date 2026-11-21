import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

const Privacy = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-hero" />
        <div className="relative container mx-auto px-4 py-20">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="font-display text-4xl md:text-5xl font-bold text-primary-foreground mb-4">
              Privacy Policy
            </h1>
            <p className="text-primary-foreground/80">Last updated: December 29, 2024</p>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto prose prose-lg dark:prose-invert">
            <h2 className="font-display text-2xl font-bold text-foreground">1. Information We Collect</h2>
            <p className="text-muted-foreground">
              We collect information you provide directly, including name, email, phone number, 
              location data, employment history, and payment information. We also collect 
              usage data through cookies and similar technologies.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-8">2. How We Use Your Information</h2>
            <p className="text-muted-foreground">
              We use your information to provide and improve our services, match workers with 
              shifts, process payments, communicate with you, and ensure platform safety.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-8">3. Information Sharing</h2>
            <p className="text-muted-foreground">
              We share information with employers when you apply for shifts, payment processors 
              to complete transactions, and service providers who assist our operations. We do 
              not sell your personal information.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-8">4. Data Security</h2>
            <p className="text-muted-foreground">
              We implement industry-standard security measures to protect your data, including 
              encryption, secure servers, and regular security audits.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-8">5. Your Rights</h2>
            <p className="text-muted-foreground">
              You have the right to access, correct, or delete your personal information. 
              You can also opt out of marketing communications at any time.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-8">6. Contact Us</h2>
            <p className="text-muted-foreground">
              If you have questions about this Privacy Policy, please contact us at 
              privacy@shiftbridge.com.
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Privacy;
