import { useState, useEffect, useRef } from 'react';
import { Send, MessageCircle, ArrowLeft, User } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { toast } from 'sonner';

interface Conversation {
  id: string;
  participant_one: string;
  participant_two: string;
  shift_id: string | null;
  last_message_at: string;
  other_user_name?: string;
  shift_title?: string;
}

interface Message {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

const EmployerMessages = () => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user) {
      fetchConversations();
    }
  }, [user]);

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation);
      const interval = window.setInterval(() => fetchMessages(selectedConversation), 8000);
      return () => window.clearInterval(interval);
    }
  }, [selectedConversation, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getOtherParticipant = (conv: Conversation) => {
    return conv.participant_one === user?.id ? conv.participant_two : conv.participant_one;
  };

  const fetchConversations = async () => {
    try {
      const data = unwrapData<Conversation[]>(await apiClient.get('/conversations')) || [];
      setConversations(data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (conversation: Conversation) => {
    try {
      const data = unwrapData<Message[]>(await apiClient.get(`/conversations/${conversation.id}/messages`)) || [];
      setMessages(data);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedConversation) return;

    try {
      const created = unwrapData<Message>(await apiClient.post(`/conversations/${selectedConversation.id}/messages`, {
        content: newMessage.trim(),
      }));
      if (created) {
        setMessages((prev) => [...prev, created]);
      }
      setNewMessage('');
    } catch (error: any) {
      console.error('Error sending message:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to send message');
    }
  };

  return (
    <DashboardLayout>
      <div className="h-[calc(100vh-180px)]">
        <Card className="border-border h-full">
          <CardHeader className="border-b border-border">
            <CardTitle className="font-display flex items-center gap-2">
              {selectedConversation ? (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedConversation(null)}
                    className="lg:hidden"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </Button>
                  <div>
                    <span>{selectedConversation.other_user_name}</span>
                    {selectedConversation.shift_title && (
                      <span className="text-sm text-muted-foreground ml-2">
                        • {selectedConversation.shift_title}
                      </span>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <MessageCircle className="w-5 h-5" />
                  Messages
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 h-[calc(100%-80px)]">
            <div className="flex h-full">
              {/* Conversations List */}
              <div className={`w-full lg:w-1/3 border-r border-border ${selectedConversation ? 'hidden lg:block' : ''}`}>
                <ScrollArea className="h-full">
                  {loading ? (
                    <div className="p-4 space-y-3">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="h-16 bg-secondary/50 rounded-xl animate-pulse" />
                      ))}
                    </div>
                  ) : conversations.length > 0 ? (
                    <div className="p-2">
                      {conversations.map((conv) => (
                        <button
                          key={conv.id}
                          onClick={() => setSelectedConversation(conv)}
                          className={`w-full p-4 rounded-xl text-left transition-colors ${
                            selectedConversation?.id === conv.id
                              ? 'bg-accent/10'
                              : 'hover:bg-secondary/50'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                              <User className="w-5 h-5 text-accent" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-foreground truncate">
                                {conv.other_user_name}
                              </p>
                              {conv.shift_title && (
                                <p className="text-sm text-accent truncate">
                                  {conv.shift_title}
                                </p>
                              )}
                              <p className="text-xs text-muted-foreground">
                                {new Date(conv.last_message_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center text-muted-foreground">
                      <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>No conversations yet</p>
                      <p className="text-sm mt-1">
                        Messages from workers will appear here
                      </p>
                    </div>
                  )}
                </ScrollArea>
              </div>

              {/* Messages Area */}
              <div className={`flex-1 flex flex-col ${!selectedConversation ? 'hidden lg:flex' : ''}`}>
                {selectedConversation ? (
                  <>
                    <ScrollArea className="flex-1 p-4">
                      <div className="space-y-4">
                        {messages.map((message) => (
                          <div
                            key={message.id}
                            className={`flex ${
                              message.sender_id === user?.id ? 'justify-end' : 'justify-start'
                            }`}
                          >
                            <div
                              className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                                message.sender_id === user?.id
                                  ? 'bg-accent text-accent-foreground'
                                  : 'bg-secondary text-secondary-foreground'
                              }`}
                            >
                              <p>{message.content}</p>
                              <p className={`text-xs mt-1 ${
                                message.sender_id === user?.id
                                  ? 'text-accent-foreground/70'
                                  : 'text-muted-foreground'
                              }`}>
                                {new Date(message.created_at).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </p>
                            </div>
                          </div>
                        ))}
                        <div ref={messagesEndRef} />
                      </div>
                    </ScrollArea>
                    <form onSubmit={sendMessage} className="p-4 border-t border-border">
                      <div className="flex gap-2">
                        <Input
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          placeholder="Type a message..."
                          className="flex-1"
                        />
                        <Button type="submit" variant="cta" disabled={!newMessage.trim()}>
                          <Send className="w-4 h-4" />
                        </Button>
                      </div>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <MessageCircle className="w-16 h-16 mx-auto mb-4 opacity-50" />
                      <p>Select a conversation to view messages</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default EmployerMessages;