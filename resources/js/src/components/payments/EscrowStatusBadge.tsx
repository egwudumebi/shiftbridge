import { Badge } from '@/components/ui/badge';
import { 
  Shield, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  XCircle,
  Loader2 
} from 'lucide-react';

interface EscrowStatusBadgeProps {
  status: string | null;
  showIcon?: boolean;
  size?: 'sm' | 'default';
}

export const EscrowStatusBadge = ({ 
  status, 
  showIcon = true,
  size = 'default' 
}: EscrowStatusBadgeProps) => {
  const getStatusConfig = (escrowStatus: string | null) => {
    switch (escrowStatus) {
      case 'pending':
        return {
          label: 'Awaiting Payment',
          className: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20',
          icon: Clock,
        };
      case 'held':
        return {
          label: 'In Escrow',
          className: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
          icon: Shield,
        };
      case 'released':
        return {
          label: 'Released',
          className: 'bg-green-500/10 text-green-600 border-green-500/20',
          icon: CheckCircle,
        };
      case 'disputed':
        return {
          label: 'Disputed',
          className: 'bg-red-500/10 text-red-600 border-red-500/20',
          icon: AlertTriangle,
        };
      case 'refunded':
        return {
          label: 'Refunded',
          className: 'bg-purple-500/10 text-purple-600 border-purple-500/20',
          icon: XCircle,
        };
      case 'none':
      default:
        return {
          label: 'No Escrow',
          className: 'bg-muted text-muted-foreground',
          icon: null,
        };
    }
  };

  const config = getStatusConfig(status);
  const IconComponent = config.icon;

  return (
    <Badge 
      className={`${config.className} ${size === 'sm' ? 'text-xs px-2 py-0.5' : ''}`}
      variant="outline"
    >
      {showIcon && IconComponent && (
        <IconComponent className={`${size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'} mr-1`} />
      )}
      {config.label}
    </Badge>
  );
};
