import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

const Cookies = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-hero" />
        <div className="relative container mx-auto px-4 py-20">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="font-display text-4xl md:text-5xl font-bold text-primary-foreground mb-4">
              Cookie Policy
            </h1>
            <p className="text-primary-foreground/80">Last updated: December 29, 2024</p>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto prose prose-lg dark:prose-invert">
            <h2 className="font-display text-2xl font-bold text-foreground">What Are Cookies?</h2>
            <p className="text-muted-foreground">
              Cookies are small text files stored on your device when you visit a website. 
              They help us remember your preferences and improve your experience.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-8">How We Use Cookies</h2>
            <p className="text-muted-foreground">We use the following types of cookies:</p>
            <ul className="text-muted-foreground list-disc pl-6 space-y-2">
              <li><strong>Essential Cookies:</strong> Required for the platform to function, including authentication and security.</li>
              <li><strong>Preference Cookies:</strong> Remember your settings and preferences.</li>
              <li><strong>Analytics Cookies:</strong> Help us understand how users interact with our platform.</li>
              <li><strong>Marketing Cookies:</strong> Used to deliver relevant advertisements.</li>
            </ul>

            <h2 className="font-display text-2xl font-bold text-foreground mt-8">Managing Cookies</h2>
            <p className="text-muted-foreground">
              You can control cookies through your browser settings. Note that disabling 
              certain cookies may affect platform functionality.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-8">Third-Party Cookies</h2>
            <p className="text-muted-foreground">
              We use third-party services like Google Analytics and Stripe that may set 
              their own cookies. These are governed by their respective privacy policies.
            </p>

            <h2 className="font-display text-2xl font-bold text-foreground mt-8">Contact Us</h2>
            <p className="text-muted-foreground">
              For questions about our cookie policy, contact us at privacy@shiftbridge.com.
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Cookies;
