import { Badge } from '@/components/ui/badge';
import { ShieldCheck, ShieldAlert, Clock, ShieldX } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface VerifiedBadgeProps {
  status?: string | null;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const VerifiedBadge = ({ status, showLabel = false, size = 'md' }: VerifiedBadgeProps) => {
  const sizeClasses = {
    sm: 'h-3.5 w-3.5',
    md: 'h-4 w-4',
    lg: 'h-5 w-5',
  };

  const getBadgeContent = () => {
    switch (status) {
      case 'verified':
        return {
          icon: <ShieldCheck className={sizeClasses[size]} />,
          label: 'Verified',
          variant: 'default' as const,
          className: 'bg-green-500 hover:bg-green-600 text-white',
          tooltip: 'Identity verified with background check',
        };
      case 'pending':
        return {
          icon: <Clock className={sizeClasses[size]} />,
          label: 'Pending',
          variant: 'secondary' as const,
          className: 'bg-yellow-500/20 text-yellow-600 border-yellow-500/30',
          tooltip: 'Verification in progress',
        };
      case 'rejected':
        return {
          icon: <ShieldX className={sizeClasses[size]} />,
          label: 'Rejected',
          variant: 'destructive' as const,
          className: '',
          tooltip: 'Verification rejected',
        };
      default:
        return {
          icon: <ShieldAlert className={sizeClasses[size]} />,
          label: 'Unverified',
          variant: 'outline' as const,
          className: 'text-muted-foreground',
          tooltip: 'Not yet verified',
        };
    }
  };

  const content = getBadgeContent();

  if (status === 'verified') {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge className={`${content.className} gap-1`}>
            {content.icon}
            {showLabel && <span>{content.label}</span>}
          </Badge>
        </TooltipTrigger>
        <TooltipContent>
          <p>{content.tooltip}</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  if (!showLabel) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className={`inline-flex items-center ${content.className}`}>
            {content.icon}
          </span>
        </TooltipTrigger>
        <TooltipContent>
          <p>{content.tooltip}</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant={content.variant} className={`${content.className} gap-1`}>
          {content.icon}
          {showLabel && <span>{content.label}</span>}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>
        <p>{content.tooltip}</p>
      </TooltipContent>
    </Tooltip>
  );
};
