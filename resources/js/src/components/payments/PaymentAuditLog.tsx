import { useState, useEffect } from "react";
import { apiClient, getApiErrorMessage, unwrapData } from "@/api/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { History, ArrowRight, User, DollarSign, Clock } from "lucide-react";
import { format } from "date-fns";

interface AuditLog {
  id: string;
  payment_id: string;
  action: string;
  actor_id: string;
  actor_role: string;
  previous_state: Record<string, any> | null;
  new_state: Record<string, any> | null;
  metadata: Record<string, any>;
  created_at: string;
  actorName?: string;
}

interface PaymentAuditLogProps {
  paymentId?: string;
  showAll?: boolean;
  maxHeight?: string;
}

const actionLabels: Record<string, { label: string; color: string }> = {
  INSERT: { label: 'Created', color: 'bg-green-500/20 text-green-700' },
  UPDATE: { label: 'Updated', color: 'bg-blue-500/20 text-blue-700' },
  DELETE: { label: 'Deleted', color: 'bg-red-500/20 text-red-700' },
};

export function PaymentAuditLog({ paymentId, showAll = false, maxHeight = "400px" }: PaymentAuditLogProps) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAuditLogs();
  }, [paymentId, showAll]);

  const fetchAuditLogs = async () => {
    try {
      const payments = unwrapData<any[]>(await apiClient.get('/payments')) || [];
      const filtered = paymentId
        ? payments.filter((p) => p.id === paymentId)
        : payments;

      const limited = showAll ? filtered : filtered.slice(0, 50);
      const events: AuditLog[] = [];

      limited.forEach((payment) => {
        const pushEvent = (
          action: string,
          createdAt: string | null | undefined,
          previousState: Record<string, any> | null,
          newState: Record<string, any> | null
        ) => {
          if (!createdAt) return;
          events.push({
            id: `${payment.id}-${action}-${createdAt}`,
            payment_id: payment.id,
            action,
            actor_id: payment.employer_id || '',
            actor_role: 'system',
            previous_state: previousState,
            new_state: newState,
            metadata: { payment_id: payment.id, status: payment.status },
            created_at: createdAt,
            actorName: 'System',
          });
        };

        pushEvent('INSERT', payment.created_at, null, {
          amount: payment.amount,
          status: 'pending',
        });

        if (payment.escrow_held_at) {
          pushEvent('UPDATE', payment.escrow_held_at, { status: 'pending', escrow_status: 'none' }, {
            status: payment.status,
            escrow_status: 'held',
            escrow_amount: payment.escrow_amount,
          });
        }

        if (payment.paid_at) {
          pushEvent('UPDATE', payment.paid_at, { status: 'pending' }, { status: 'paid' });
        }

        if (payment.escrow_released_at) {
          pushEvent('UPDATE', payment.escrow_released_at, { escrow_status: 'held' }, {
            escrow_status: 'released',
            status: payment.status,
          });
        }

        if (payment.payout_at) {
          pushEvent('UPDATE', payment.payout_at, { status: 'paid' }, { status: 'transferred' });
        }
      });

      events.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setLogs(events);
    } catch (error) {
      console.error('Error fetching audit logs:', getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const getChangedFields = (prev: Record<string, any> | null, next: Record<string, any> | null) => {
    if (!prev || !next) return [];
    const changes: { field: string; from: any; to: any }[] = [];
    
    Object.keys(next).forEach(key => {
      if (JSON.stringify(prev[key]) !== JSON.stringify(next[key])) {
        changes.push({ field: key, from: prev[key], to: next[key] });
      }
    });
    
    return changes;
  };

  const formatValue = (value: any): string => {
    if (value === null || value === undefined) return 'null';
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (typeof value === 'number') return value.toString();
    if (typeof value === 'string') {
      if (value.match(/^\d{4}-\d{2}-\d{2}/)) {
        try {
          return format(new Date(value), 'MMM d, yyyy h:mm a');
        } catch {
          return value;
        }
      }
      return value;
    }
    return JSON.stringify(value);
  };

  const formatFieldName = (field: string): string => {
    return field
      .replace(/_/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase());
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-muted rounded w-1/4"></div>
            <div className="space-y-2">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-16 bg-muted rounded"></div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <History className="h-5 w-5" />
          Audit Trail
        </CardTitle>
      </CardHeader>
      <CardContent>
        {logs.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No audit logs found</p>
          </div>
        ) : (
          <ScrollArea style={{ maxHeight }}>
            <div className="space-y-4">
              {logs.map((log, index) => {
                const action = actionLabels[log.action] || { label: log.action, color: 'bg-muted' };
                const changes = getChangedFields(log.previous_state, log.new_state);
                
                return (
                  <div key={log.id} className="relative">
                    {index < logs.length - 1 && (
                      <div className="absolute left-3 top-8 bottom-0 w-px bg-border" />
                    )}
                    <div className="flex gap-3">
                      <div className="relative z-10 flex h-6 w-6 items-center justify-center rounded-full bg-background border-2 border-border">
                        <div className="h-2 w-2 rounded-full bg-primary" />
                      </div>
                      <div className="flex-1 space-y-1 pb-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="outline" className={action.color}>
                            {action.label}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(log.created_at), 'MMM d, yyyy h:mm:ss a')}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <User className="h-3 w-3" />
                          <span>{log.actorName}</span>
                          <Badge variant="secondary" className="text-xs ml-1">
                            {log.actor_role}
                          </Badge>
                        </div>

                        {log.action === 'INSERT' && log.new_state && (
                          <div className="mt-2 p-2 bg-muted/50 rounded text-sm">
                            <div className="flex items-center gap-1 text-green-600">
                              <DollarSign className="h-3 w-3" />
                              <span>Payment created: ${log.new_state.amount}</span>
                            </div>
                          </div>
                        )}

                        {log.action === 'UPDATE' && changes.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {changes.slice(0, 5).map((change, i) => (
                              <div key={i} className="flex items-center gap-2 text-xs p-1.5 bg-muted/50 rounded">
                                <span className="font-medium">{formatFieldName(change.field)}:</span>
                                <span className="text-muted-foreground line-through">
                                  {formatValue(change.from)}
                                </span>
                                <ArrowRight className="h-3 w-3" />
                                <span className="text-foreground">
                                  {formatValue(change.to)}
                                </span>
                              </div>
                            ))}
                            {changes.length > 5 && (
                              <span className="text-xs text-muted-foreground">
                                +{changes.length - 5} more changes
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
