'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send, Smile, Paperclip, MoreVertical, Phone, Video, Info, User, Check, CheckCheck } from 'lucide-react';
import Sidebar from '../../components/sidebar/Sidebar';
import { useAuth } from '../../context/AuthContext';
import { useWebSocket } from '../../hooks/useWebSocket';
import { api } from '../../services/api';
import { Message, Conversation } from '../../types';

export default function ChatPage() {
  const { user } = useAuth();
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [composerText, setComposerText] = useState('');
  const [isContactTyping, setIsContactTyping] = useState(false);
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  // Scroll to bottom on new message
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isContactTyping]);

  // Load conversation detail metadata
  const loadActiveConversationDetails = async (convId: number) => {
    try {
      const res = await api.get<Conversation[]>(`/conversations/`);
      const details = res.data.find(c => c.id === convId);
      if (details) {
        setActiveConv(details);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Load messages history
  const loadMessageHistory = async (convId: number) => {
    try {
      const res = await api.get<Message[]>(`/conversations/${convId}/messages`);
      setMessages(res.data);
      
      // Auto-trigger read receipts on WebSocket after fetching unread messages
      res.data.forEach(msg => {
        if (msg.sender_id !== user?.id && msg.status !== 'read') {
          sendEvent({
            event: 'receipt',
            conversation_id: convId,
            message_id: msg.id,
            status: 'read'
          });
        }
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleSelectConversation = (convId: number) => {
    setActiveConvId(convId);
    setIsContactTyping(false);
    loadActiveConversationDetails(convId);
    loadMessageHistory(convId);
  };

  // Listen to WebSocket events
  const handleWebSocketMessage = (data: any) => {
    const { event, conversation_id } = data;

    if (conversation_id !== activeConvId) return;

    if (event === 'message') {
      const newMsg: Message = {
        id: data.id,
        conversation_id: data.conversation_id,
        sender_id: data.sender_id,
        content: data.content,
        msg_type: data.msg_type,
        is_disappearing: false,
        disappearing_timer: 0,
        created_at: data.created_at,
        status: data.sender_id === user?.id ? 'sent' : 'read'
      };

      setMessages(prev => [...prev, newMsg]);

      // If incoming from contact, immediately send a "read" receipt
      if (data.sender_id !== user?.id) {
        sendEvent({
          event: 'receipt',
          conversation_id: activeConvId,
          message_id: data.id,
          status: 'read'
        });
      }
    } 
    else if (event === 'typing') {
      if (data.user_id !== user?.id) {
        setIsContactTyping(data.is_typing);
      }
    } 
    else if (event === 'receipt') {
      setMessages(prev =>
        prev.map(msg => {
          if (msg.id === data.message_id) {
            return { ...msg, status: data.status };
          }
          return msg;
        })
      );
    }
  };

  const { sendEvent } = useWebSocket({ token, onMessageReceived: handleWebSocketMessage });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!composerText.trim() || !activeConvId) return;

    // Send via socket
    sendEvent({
      event: 'message',
      conversation_id: activeConvId,
      content: composerText,
      msg_type: 'text'
    });

    setComposerText('');
    
    // Stop typing state
    sendEvent({
      event: 'typing',
      conversation_id: activeConvId,
      is_typing: false
    });
  };

  // Handle typing state triggers
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setComposerText(e.target.value);

    if (!activeConvId) return;

    // Send start typing event
    sendEvent({
      event: 'typing',
      conversation_id: activeConvId,
      is_typing: true
    });

    // Debounce to trigger stop typing event
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      sendEvent({
        event: 'typing',
        conversation_id: activeConvId,
        is_typing: false
      });
    }, 2000);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white dark:bg-zinc-950">
      
      {/* Sidebar Component */}
      <Sidebar 
        onSelectConversation={handleSelectConversation} 
        activeConversationId={activeConvId} 
      />

      {/* Main Active Conversation Window */}
      <div className="flex-1 flex flex-col h-full bg-gray-50 dark:bg-zinc-950">
        {activeConv ? (
          <>
            {/* Header bar */}
            <div className="flex items-center justify-between px-6 py-3 bg-white dark:bg-zinc-900 border-b border-gray-100 dark:border-zinc-800/80 shadow-sm">
              <div className="flex items-center space-x-3">
                <img 
                  src={activeConv.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${activeConv.name}`} 
                  alt="Recipient Avatar" 
                  className="h-10 w-10 rounded-full border dark:border-zinc-800 object-cover" 
                />
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-zinc-100">{activeConv.name}</h3>
                  <p className="text-xs text-green-500 font-medium">
                    {isContactTyping ? 'Typing...' : (!activeConv.is_group && activeConv.other_member?.status === 'online' ? 'Online' : 'Offline')}
                  </p>
                </div>
              </div>

              {/* Action utilities */}
              <div className="flex items-center space-x-4 text-gray-500 dark:text-zinc-400">
                <Phone className="h-5 w-5 hover:text-gray-700 dark:hover:text-zinc-200 cursor-pointer" />
                <Video className="h-5 w-5 hover:text-gray-700 dark:hover:text-zinc-200 cursor-pointer" />
                <Info className="h-5 w-5 hover:text-gray-700 dark:hover:text-zinc-200 cursor-pointer" />
                <MoreVertical className="h-5 w-5 hover:text-gray-700 dark:hover:text-zinc-200 cursor-pointer" />
              </div>
            </div>

            {/* Chat message streams */}
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {messages.map((msg, index) => {
                const isMe = msg.sender_id === user?.id;

                if (msg.msg_type === 'system') {
                  return (
                    <div key={msg.id || index} className="flex justify-center my-3">
                      <span className="text-[11px] font-semibold tracking-wide text-gray-500 dark:text-zinc-400 bg-gray-200/50 dark:bg-zinc-800/40 px-3 py-1 rounded-full border dark:border-zinc-800">
                        {msg.content}
                      </span>
                    </div>
                  );
                }

                return (
                  <div key={msg.id || index} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className="max-w-[70%] flex flex-col">
                      <div 
                        className={`rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                          isMe 
                            ? 'bg-[#2c6bed] text-white rounded-br-none' 
                            : 'bg-white dark:bg-zinc-800 border border-gray-100 dark:border-zinc-800 text-gray-900 dark:text-zinc-100 rounded-bl-none'
                        }`}
                      >
                        <p>{msg.content}</p>
                        
                        {/* Status elements */}
                        <div className="flex items-center justify-end space-x-1 mt-1 text-[9px] opacity-70">
                          <span>
                            {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {isMe && (
                            <span className="ml-1">
                              {msg.status === 'read' ? (
                                <CheckCheck className="h-3 w-3 text-blue-300" />
                              ) : msg.status === 'delivered' ? (
                                <CheckCheck className="h-3 w-3 text-gray-300" />
                              ) : (
                                <Check className="h-3 w-3 text-gray-300" />
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Typing notification indicator */}
              {isContactTyping && (
                <div className="flex justify-start">
                  <div className="bg-white dark:bg-zinc-800 border dark:border-zinc-800 rounded-2xl px-4 py-2.5 rounded-bl-none">
                    <div className="flex space-x-1">
                      <span className="h-2 w-2 rounded-full bg-gray-400 animate-bounce"></span>
                      <span className="h-2 w-2 rounded-full bg-gray-400 animate-bounce delay-75"></span>
                      <span className="h-2 w-2 rounded-full bg-gray-400 animate-bounce delay-150"></span>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Message input composer footer */}
            <div className="p-4 bg-white dark:bg-zinc-900 border-t border-gray-100 dark:border-zinc-800/80">
              <form onSubmit={handleSendMessage} className="flex items-center space-x-3">
                <button type="button" className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200">
                  <Paperclip className="h-5 w-5" />
                </button>
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={composerText}
                    onChange={handleInputChange}
                    placeholder="New Message"
                    className="w-full rounded-full bg-gray-100 dark:bg-zinc-800 pl-4 pr-10 py-2.5 text-sm placeholder-gray-400 focus:outline-none dark:text-zinc-100"
                  />
                  <button type="button" className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200">
                    <Smile className="h-5 w-5" />
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={!composerText.trim()}
                  className="p-2.5 bg-[#2c6bed] hover:bg-[#1b72e8] text-white rounded-full transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Send className="h-4.5 w-4.5" />
                </button>
              </form>
            </div>
          </>
        ) : (
          // Empty landing state matching Signal Desktop's clean screen
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-white dark:bg-zinc-950">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/20 text-[#2c6bed] mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-12 w-12">
                <path fillRule="evenodd" d="M4.848 2.771A49.144 49.144 0 0112 2.25c2.43 0 4.817.178 7.152.52 1.237.18 2.165 1.242 2.165 2.49v11.478c0 1.248-.928 2.31-2.165 2.49a48.54 48.54 0 01-5.18.397m-4.154-1.802A48.54 48.54 0 0012 18a48.54 48.54 0 003.831-.186m-12.115-.558L3 21l3.582-1.536A47.962 47.962 0 013 16.5V4.761a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 4.761v11.739a2.25 2.25 0 01-2.25 2.25h-1.352" clipRule="evenodd" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-zinc-100">Welcome to Signal</h2>
            <p className="mt-2 text-sm text-gray-500 dark:text-zinc-400 max-w-sm">
              Search globally for users or start a conversation immediately by selecting a contact from the sidebar.
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
