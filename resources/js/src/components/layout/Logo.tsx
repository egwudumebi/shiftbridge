import { forwardRef } from 'react';
import { Link } from 'react-router-dom';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'light' | 'dark';
}

export const Logo = forwardRef<HTMLAnchorElement, LogoProps>(
  ({ size = 'md', variant = 'dark' }, ref) => {
    const sizes = {
      sm: 'text-xl',
      md: 'text-2xl',
      lg: 'text-4xl',
    };

    return (
      <Link to="/" ref={ref} className="flex items-center gap-2 group">
        <div className="relative">
          <div className={`
            ${size === 'sm' ? 'w-8 h-8' : size === 'md' ? 'w-10 h-10' : 'w-14 h-14'}
            rounded-xl gradient-accent flex items-center justify-center
            group-hover:shadow-glow transition-all duration-300
          `}>
            <svg 
              viewBox="0 0 24 24" 
              className={`${size === 'sm' ? 'w-5 h-5' : size === 'md' ? 'w-6 h-6' : 'w-8 h-8'} text-accent-foreground`}
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2"
            >
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
          </div>
          <div className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full bg-cta animate-pulse" />
        </div>
        <span className={`
          font-display font-bold ${sizes[size]}
          ${variant === 'light' ? 'text-primary-foreground' : 'text-primary'}
        `}>
          Shift<span className="text-accent">Bridge</span>
        </span>
      </Link>
    );
  }
);

Logo.displayName = 'Logo';