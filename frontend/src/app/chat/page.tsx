'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, Smile, Paperclip, MoreVertical, Phone, Video, Info, 
  Check, CheckCheck, Trash2, Eraser, UserCog, X, Users, 
  UserPlus, UserMinus, Shield, LogOut, CornerUpLeft
} from 'lucide-react';
import Sidebar from '../../components/sidebar/Sidebar';
import { useAuth } from '../../context/AuthContext';
import { useWebSocket } from '../../hooks/useWebSocket';
import { api } from '../../services/api';
import { Message, Conversation, GroupMember, User, MessageReaction } from '../../types';

// Built-in Signal Emoji Palette
const EMOJI_LIST = [
  '😀', '😂', '🤣', '😊', '😍', '🥰', '😘', '😎',
  '🤩', '🥳', '😏', '😒', '😞', '😔', '😟', '😕',
  '😭', '😢', '😤', '😠', '🤯', '😳', '🥺', '😱',
  '👍', '👎', '👏', '🙌', '🤝', '🙏', '💪', '✌️',
  '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '💔',
  '🔥', '✨', '🎉', '💯', '🚀', '⚡', '✅', '👀'
];

export default function ChatPage() {
  const { user } = useAuth();
  const [token, setToken] = useState<string | null>(null);

  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [composerText, setComposerText] = useState('');
  const [isContactTyping, setIsContactTyping] = useState(false);
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Emoji Picker State
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const emojiPickerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Reply / Quoted Message State
  const [replyTargetMessage, setReplyTargetMessage] = useState<Message | null>(null);

  // Context Menu & Modal States
  const [showMenu, setShowMenu] = useState(false);
  const [showEditContactModal, setShowEditContactModal] = useState(false);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Group Info Drawer States
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [groupMembers, setGroupMembers] = useState<GroupMember[]>([]);
  const [addMemberSearch, setAddMemberSearch] = useState('');
  const [addMemberResults, setAddMemberResults] = useState<User[]>([]);
  const [groupActionError, setGroupActionError] = useState('');

  // Hover target for Reactions & Reply Actions
  const [hoveredMessageId, setHoveredMessageId] = useState<number | null>(null);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedToken = localStorage.getItem('token');
      if (storedToken) setToken(storedToken);
    }
  }, []);

  // Close 3-dots menu and Emoji Picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(e.target as Node)) {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isContactTyping]);

  const loadActiveConversationDetails = async (convId: number) => {
    try {
      const res = await api.get<Conversation[]>('/conversations/');
      const details = res.data.find(c => c.id === convId);
      if (details) {
        setActiveConv(details);
        setEditName(details.name || '');
        if (details.is_group) {
          loadGroupMembers(convId);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadGroupMembers = async (convId: number) => {
    try {
      const res = await api.get<GroupMember[]>(`/conversations/${convId}/members`);
      setGroupMembers(res.data);
    } catch (err) {
      console.error('Failed to load group members', err);
    }
  };

  const loadMessageHistory = async (convId: number) => {
    try {
      const res = await api.get<Message[]>(`/conversations/${convId}/messages`);
      setMessages(res.data);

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

  const handleSelectConversation = async (convId: number) => {
    setActiveConvId(convId);
    setIsContactTyping(false);
    setShowMenu(false);
    setShowEmojiPicker(false);
    setShowGroupInfo(false);
    setReplyTargetMessage(null); // Reset reply drafts on thread switch
    setGroupActionError('');

    try {
      await api.post(`/conversations/${convId}/read`);
    } catch (err) {
      // Ignore fallback
    }

    loadActiveConversationDetails(convId);
    loadMessageHistory(convId);
  };

  // Search users to add to group (Admin action)
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (addMemberSearch.trim().length >= 2) {
        try {
          const res = await api.get<User[]>(`/contacts/search?q=${encodeURIComponent(addMemberSearch.trim())}`);
          setAddMemberResults(res.data);
        } catch (err) {
          console.error(err);
        }
      } else {
        setAddMemberResults([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [addMemberSearch]);

  // Check if current logged-in user is Admin of this group
  const currentUserRole = groupMembers.find(m => m.user_id === user?.id)?.role;
  const isGroupAdmin = currentUserRole === 'admin';

  // Add emoji reaction
  const handleAddReaction = async (messageId: number, emoji: string) => {
    try {
      const res = await api.post<MessageReaction>(`/messages/${messageId}/reactions`, { emoji });
      
      // Update local state instantly
      setMessages(prev => prev.map(msg => {
        if (msg.id === messageId) {
          const reactions = msg.reactions || [];
          const existingIdx = reactions.findIndex(r => r.user_id === user?.id);
          const updatedReactions = [...reactions];
          
          if (existingIdx !== -1) {
            updatedReactions[existingIdx] = res.data;
          } else {
            updatedReactions.push(res.data);
          }
          return { ...msg, reactions: updatedReactions };
        }
        return msg;
      }));

      // Broadcast reaction change over WebSockets
      sendEvent({
        event: 'reaction',
        conversation_id: activeConvId,
        message_id: messageId,
        reaction: res.data
      });
    } catch (err) {
      console.error('Failed to add reaction', err);
    }
  };

  // Remove emoji reaction
  const handleRemoveReaction = async (messageId: number) => {
    try {
      await api.delete(`/messages/${messageId}/reactions`);
      
      // Update local state
      setMessages(prev => prev.map(msg => {
        if (msg.id === messageId) {
          const reactions = msg.reactions || [];
          return { ...msg, reactions: reactions.filter(r => r.user_id !== user?.id) };
        }
        return msg;
      }));

      // Broadcast removal
      sendEvent({
        event: 'reaction_removed',
        conversation_id: activeConvId,
        message_id: messageId,
        user_id: user?.id
      });
    } catch (err) {
      console.error('Failed to remove reaction', err);
    }
  };

  // Admin Actions
  const handleAddMemberToGroup = async (newUserId: number) => {
    if (!activeConvId) return;
    setGroupActionError('');
    try {
      await api.post(`/conversations/${activeConvId}/members`, {
        user_id: newUserId
      });
      setAddMemberSearch('');
      setAddMemberResults([]);
      await loadGroupMembers(activeConvId);
      await loadMessageHistory(activeConvId);
    } catch (err: any) {
      setGroupActionError(err.response?.data?.detail || 'Failed to add member');
    }
  };

  const handleRemoveMemberFromGroup = async (targetUserId: number, targetName: string) => {
    if (!activeConvId) return;
    const isSelf = targetUserId === user?.id;
    const confirmMsg = isSelf 
      ? 'Are you sure you want to leave this group?' 
      : `Remove ${targetName} from this group?`;

    if (!confirm(confirmMsg)) return;
    setGroupActionError('');

    try {
      await api.delete(`/conversations/${activeConvId}/members/${targetUserId}`);
      if (isSelf) {
        setShowGroupInfo(false);
        setActiveConvId(null);
        setActiveConv(null);
        setMessages([]);
        setRefreshTrigger(prev => prev + 1);
      } else {
        await loadGroupMembers(activeConvId);
        await loadMessageHistory(activeConvId);
      }
    } catch (err: any) {
      setGroupActionError(err.response?.data?.detail || 'Failed to remove member');
    }
  };

  const handleDeleteConversation = async () => {
    if (!activeConvId) return;
    if (!confirm('Are you sure you want to delete this entire conversation?')) return;

    try {
      await api.delete(`/conversations/${activeConvId}`);
      setActiveConvId(null);
      setActiveConv(null);
      setMessages([]);
      setShowMenu(false);
      setShowGroupInfo(false);
      setRefreshTrigger(prev => prev + 1);
    } catch (err) {
      console.error('Failed to delete conversation', err);
    }
  };

  const handleClearMessages = async () => {
    if (!activeConvId) return;
    if (!confirm('Clear all messages in this conversation?')) return;

    try {
      await api.delete(`/conversations/${activeConvId}/messages`);
      setMessages([]);
      setShowMenu(false);
      setRefreshTrigger(prev => prev + 1);
    } catch (err) {
      console.error('Failed to clear messages', err);
    }
  };

  const handleEditContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !activeConv) return;
    setEditError('');

    try {
      if (!activeConv.is_group && activeConv.other_member) {
        await api.put(`/contacts/${activeConv.other_member.id}`, {
          display_name: editName.trim()
        });
      }
      setShowEditContactModal(false);
      setShowMenu(false);
      loadActiveConversationDetails(activeConv.id);
      setRefreshTrigger(prev => prev + 1);
    } catch (err: any) {
      setEditError(err.response?.data?.detail || 'Failed to update contact');
    }
  };

  const handleSetDisappearingTimer = async (seconds: number) => {
    if (!activeConvId) return;
    try {
      await api.put(`/conversations/${activeConvId}/disappearing`, {
        timer_seconds: seconds
      });
      setShowMenu(false);
      loadActiveConversationDetails(activeConvId);
      loadMessageHistory(activeConvId);
    } catch (err) {
      console.error(err);
    }
  };

  // WebSocket message receiver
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
        status: data.sender_id === user?.id ? 'sent' : 'read',
        reply_to_id: data.reply_to_id,
        replied_to: data.replied_to,
        reactions: []
      };

      setMessages(prev => [...prev, newMsg]);

      if (data.sender_id !== user?.id) {
        sendEvent({
          event: 'receipt',
          conversation_id: activeConvId,
          message_id: data.id,
          status: 'read'
        });
      }
    } else if (event === 'reaction') {
      setMessages(prev => prev.map(msg => {
        if (msg.id === data.message_id) {
          const reactions = msg.reactions || [];
          const updated = reactions.filter(r => r.user_id !== data.reaction.user_id);
          updated.push(data.reaction);
          return { ...msg, reactions: updated };
        }
        return msg;
      }));
    } else if (event === 'reaction_removed') {
      setMessages(prev => prev.map(msg => {
        if (msg.id === data.message_id) {
          const reactions = msg.reactions || [];
          return { ...msg, reactions: reactions.filter(r => r.user_id !== data.user_id) };
        }
        return msg;
      }));
    } else if (event === 'typing') {
      if (data.user_id !== user?.id) {
        setIsContactTyping(data.is_typing);
      }
    } else if (event === 'receipt') {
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

  const handleEmojiClick = (emoji: string) => {
    setComposerText(prev => prev + emoji);
    inputRef.current?.focus();
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!composerText.trim() || !activeConvId) return;

    sendEvent({
      event: 'message',
      conversation_id: activeConvId,
      content: composerText,
      msg_type: 'text',
      reply_to_id: replyTargetMessage ? replyTargetMessage.id : null // Bind selected reply target
    });

    setComposerText('');
    setReplyTargetMessage(null); // Close active reply draft panel
    setShowEmojiPicker(false);
    sendEvent({
      event: 'typing',
      conversation_id: activeConvId,
      is_typing: false
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setComposerText(e.target.value);
    if (!activeConvId) return;

    sendEvent({
      event: 'typing',
      conversation_id: activeConvId,
      is_typing: true
    });

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      sendEvent({
        event: 'typing',
        conversation_id: activeConvId,
        is_typing: false
      });
    }, 2000);
  };

  const getSenderName = (senderId: number) => {
    const found = groupMembers.find(m => m.user_id === senderId);
    return found ? found.user.display_name : `User #${senderId}`;
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white dark:bg-zinc-950">
      <Sidebar 
        key={refreshTrigger}
        onSelectConversation={handleSelectConversation} 
        activeConversationId={activeConvId} 
      />

      <div className="flex-1 flex h-full bg-gray-50 dark:bg-zinc-950 overflow-hidden">
        {activeConv ? (
          <>
            {/* Center Chat Message Area */}
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              {/* Chat Header */}
              <div className="flex items-center justify-between px-6 py-3 bg-white dark:bg-zinc-900 border-b border-gray-100 dark:border-zinc-800/80 shadow-sm relative">
                <div 
                  onClick={() => activeConv.is_group && setShowGroupInfo(prev => !prev)}
                  className={`flex items-center space-x-3 ${activeConv.is_group ? 'cursor-pointer' : ''}`}
                >
                  <img 
                    src={activeConv.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${activeConv.name}`} 
                    alt="Avatar" 
                    className="h-10 w-10 rounded-full border dark:border-zinc-800 object-cover bg-zinc-100" 
                  />
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="text-sm font-bold text-gray-900 dark:text-zinc-100">{activeConv.name}</h3>
                      {activeConv.is_group && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-[#2c6bed] font-semibold">
                          {groupMembers.length} members
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-green-500 font-medium">
                      {isContactTyping 
                        ? 'Typing...' 
                        : activeConv.is_group 
                          ? 'Click header to view group members'
                          : (activeConv.other_member?.status === 'online' ? 'Online' : 'Offline')}
                    </p>
                  </div>
                </div>

                {/* Header Actions */}
                <div className="flex items-center space-x-3 text-gray-500 dark:text-zinc-400">
                  <button className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800" title="Voice Call (Coming Soon)">
                    <Phone className="h-5 w-5" />
                  </button>
                  <button className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800" title="Video Call (Coming Soon)">
                    <Video className="h-5 w-5" />
                  </button>
                  <button 
                    onClick={() => setShowGroupInfo(prev => !prev)}
                    className={`p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 ${showGroupInfo ? 'text-[#2c6bed] bg-blue-50 dark:bg-blue-950/30' : ''}`}
                    title="Conversation Info & Members"
                  >
                    <Info className="h-5 w-5" />
                  </button>
                  
                  {/* 3-DOTS CONTEXT TRIGGER */}
                  <div className="relative" ref={menuRef}>
                    <button 
                      onClick={() => setShowMenu(prev => !prev)}
                      className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-600 dark:text-zinc-300"
                    >
                      <MoreVertical className="h-5 w-5" />
                    </button>

                    {/* dropdown options */}
                    {showMenu && (
                      <div className="absolute right-0 top-9 z-50 w-56 rounded-xl bg-white p-1.5 shadow-xl border border-gray-100 dark:bg-zinc-900 dark:border-zinc-800">
                        {activeConv.is_group ? (
                          <button
                            onClick={() => {
                              setShowGroupInfo(true);
                              setShowMenu(false);
                            }}
                            className="flex w-full items-center space-x-2.5 rounded-lg px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                          >
                            <Users className="h-4 w-4 text-[#2c6bed]" />
                            <span>View & Manage Members</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              setEditName(activeConv.name || '');
                              setShowEditContactModal(true);
                              setShowMenu(false);
                            }}
                            className="flex w-full items-center space-x-2.5 rounded-lg px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                          >
                            <UserCog className="h-4 w-4 text-gray-500" />
                            <span>Edit Contact Name</span>
                          </button>
                        )}

                        <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          Disappearing Timer
                        </div>
                        <div className="grid grid-cols-4 gap-1 px-2 pb-2 border-b dark:border-zinc-800">
                          {[0, 30, 86400, 604800].map((t) => (
                            <button
                              key={t}
                              onClick={() => handleSetDisappearingTimer(t)}
                              className="rounded py-1 text-[10px] font-semibold bg-gray-50 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-gray-700 dark:text-zinc-200"
                            >
                              {t === 0 ? 'Off' : t === 30 ? '30s' : t === 86400 ? '1d' : '1w'}
                            </button>
                          ))}
                        </div>

                        <button
                          onClick={handleClearMessages}
                          className="flex w-full items-center space-x-2.5 rounded-lg px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:text-zinc-200 dark:hover:bg-zinc-800 mt-1"
                        >
                          <Eraser className="h-4 w-4 text-gray-500" />
                          <span>Clear Messages</span>
                        </button>

                        <button
                          onClick={handleDeleteConversation}
                          className="flex w-full items-center space-x-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                          <span>Delete Conversation</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Chat Message Lists and Replies */}
              <div className="flex-1 overflow-y-auto p-6 space-y-3">
                {messages.map((msg, index) => {
                  const isMe = msg.sender_id === user?.id;
                  const isHovered = hoveredMessageId === msg.id;

                  if (msg.msg_type === 'system') {
                    return (
                      <div key={msg.id || index} className="flex justify-center my-3">
                        <span className="text-[11px] font-semibold tracking-wide text-gray-500 dark:text-zinc-400 bg-gray-200/50 dark:bg-zinc-800/40 px-3 py-1 rounded-full border dark:border-zinc-800">
                          {msg.content}
                        </span>
                      </div>
                    );
                  }

                  // Group reactions by emoji type
                  const reactionsList = msg.reactions || [];
                  const groupedReactions = reactionsList.reduce((acc, curr) => {
                    acc[curr.emoji] = (acc[curr.emoji] || 0) + 1;
                    return acc;
                  }, {} as Record<string, number>);

                  // Find if current logged-in user reacted with a specific emoji
                  const userReactionEmoji = reactionsList.find(r => r.user_id === user?.id)?.emoji;

                  return (
                    <div 
                      key={msg.id || index} 
                      className={`flex ${isMe ? 'justify-end' : 'justify-start'} relative group`}
                      onMouseEnter={() => setHoveredMessageId(msg.id)}
                      onMouseLeave={() => setHoveredMessageId(null)}
                    >
                      <div className="max-w-[70%] flex flex-col relative">
                        {activeConv.is_group && !isMe && (
                          <span className="text-[11px] font-bold text-[#2c6bed] ml-2 mb-0.5">
                            {getSenderName(msg.sender_id)}
                          </span>
                        )}

                        {/* SIGNAL-STYLE HOVER TOOLBAR (EMOJIS + REPLY BUTTON) */}
                        {isHovered && msg.id && (
                          <div className={`absolute -top-7 z-10 flex items-center space-x-1.5 rounded-full bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 px-2.5 py-1 shadow-md ${
                            isMe ? 'right-0' : 'left-0'
                          }`}>
                            <div className="flex items-center space-x-1 border-r border-gray-150 dark:border-zinc-800 pr-1.5">
                              {['👍', '❤️', '😂', '😮', '😢', '🙏'].map(emoji => (
                                <button
                                  key={emoji}
                                  onClick={() => {
                                    if (userReactionEmoji === emoji) {
                                      handleRemoveReaction(msg.id);
                                    } else {
                                      handleAddReaction(msg.id, emoji);
                                    }
                                  }}
                                  className={`hover:scale-125 transition-transform text-sm px-0.5 rounded ${
                                    userReactionEmoji === emoji ? 'bg-blue-100 dark:bg-blue-950/40' : ''
                                  }`}
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                            {/* HOVER REPLY ICON */}
                            <button
                              type="button"
                              onClick={() => setReplyTargetMessage(msg)}
                              className="text-gray-400 hover:text-[#2c6bed] transition-colors p-0.5"
                              title="Reply to Message"
                            >
                              <CornerUpLeft className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}

                        {/* QUOTED / REPLIED-TO PREVIEW RENDERED ABOVE BUBBLE */}
                        {msg.replied_to && (
                          <div className={`mb-1 p-2 rounded-t-xl text-xs border border-b-0 flex flex-col ${
                            isMe 
                              ? 'bg-blue-600/40 border-blue-400/30 text-white rounded-l-xl self-end' 
                              : 'bg-gray-100 border-gray-200 dark:bg-zinc-800/40 dark:border-zinc-800 text-gray-500 dark:text-zinc-400 rounded-r-xl'
                          }`}>
                            <span className="font-bold text-[10px] text-[#2c6bed]">
                              {msg.replied_to.sender_id === user?.id ? 'You' : getSenderName(msg.replied_to.sender_id)}
                            </span>
                            <span className="truncate max-w-[200px] italic">
                              {msg.replied_to.content}
                            </span>
                          </div>
                        )}

                        {/* Message Bubble */}
                        <div 
                          className={`rounded-2xl px-4 py-2.5 text-sm shadow-sm relative ${
                            isMe 
                              ? 'bg-[#2c6bed] text-white rounded-br-none' 
                              : 'bg-white dark:bg-zinc-800 border border-gray-100 dark:border-zinc-800 text-gray-900 dark:text-zinc-100 rounded-bl-none'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                          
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

                        {/* reactions counts pills */}
                        {reactionsList.length > 0 && (
                          <div className={`flex flex-wrap gap-1 mt-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                            {Object.entries(groupedReactions).map(([emoji, count]) => {
                              const didReact = userReactionEmoji === emoji;
                              return (
                                <button
                                  key={emoji}
                                  onClick={() => didReact ? handleRemoveReaction(msg.id) : handleAddReaction(msg.id, emoji)}
                                  className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-xs font-medium border transition-colors ${
                                    didReact
                                      ? 'bg-blue-50 border-blue-200 text-[#2c6bed] dark:bg-blue-950/30 dark:border-blue-800'
                                      : 'bg-white border-gray-150 text-gray-600 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-300 hover:bg-gray-50'
                                  }`}
                                >
                                  <span>{emoji}</span>
                                  {count > 1 && <span className="text-[10px]">{count}</span>}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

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

              {/* Input Composer with Slide-Up Quoted Preview Bar */}
              <div className="p-4 bg-white dark:bg-zinc-900 border-t border-gray-100 dark:border-zinc-800/80 relative">
                
                {/* ACTIVE REPLY SELECTION PREVIEW DRAWER */}
                {replyTargetMessage && (
                  <div className="flex items-center justify-between bg-blue-50/50 dark:bg-blue-950/10 border border-blue-100 dark:border-blue-900/30 rounded-xl px-4 py-2 mb-3">
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <div className="h-8 w-1 bg-[#2c6bed] rounded-full" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#2c6bed]">
                          Replying to {replyTargetMessage.sender_id === user?.id ? 'yourself' : getSenderName(replyTargetMessage.sender_id)}
                        </p>
                        <p className="text-[11px] text-gray-500 dark:text-zinc-400 truncate max-w-[400px]">
                          {replyTargetMessage.content}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReplyTargetMessage(null)}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {/* EMOJI PICKER POPOVER */}
                {showEmojiPicker && (
                  <div 
                    ref={emojiPickerRef}
                    className="absolute right-14 bottom-16 z-50 w-72 rounded-2xl bg-white dark:bg-zinc-900 p-3 shadow-2xl border border-gray-200 dark:border-zinc-800"
                  >
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-100 dark:border-zinc-800">
                      <span className="text-xs font-bold text-gray-500 dark:text-zinc-400">Emojis</span>
                      <button 
                        type="button"
                        onClick={() => setShowEmojiPicker(false)}
                        className="text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-8 gap-1 max-h-48 overflow-y-auto">
                      {EMOJI_LIST.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => handleEmojiClick(emoji)}
                          className="p-1.5 text-lg hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg transition-transform hover:scale-125 flex items-center justify-center"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <form onSubmit={handleSendMessage} className="flex items-center space-x-3">
                  <button type="button" className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200">
                    <Paperclip className="h-5 w-5" />
                  </button>
                  <div className="flex-1 relative">
                    <input
                      ref={inputRef}
                      type="text"
                      value={composerText}
                      onChange={handleInputChange}
                      placeholder={replyTargetMessage ? "Type your reply..." : "New Message"}
                      className="w-full rounded-full bg-gray-100 dark:bg-zinc-800 pl-4 pr-10 py-2.5 text-sm placeholder-gray-400 focus:outline-none dark:text-zinc-100"
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowEmojiPicker(prev => !prev)}
                      className={`absolute right-3 top-2.5 transition-colors ${
                        showEmojiPicker 
                          ? 'text-[#2c6bed]' 
                          : 'text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200'
                      }`}
                      title="Insert Emoji"
                    >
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
            </div>

            {/* Right-Hand Info Drawer */}
            {showGroupInfo && (
              <div className="w-80 h-full bg-white dark:bg-zinc-900 border-l border-gray-200 dark:border-zinc-800 flex flex-col">
                <div className="flex items-center justify-between px-5 py-3.5 border-b dark:border-zinc-800">
                  <h4 className="text-sm font-bold text-gray-900 dark:text-zinc-100">
                    {activeConv.is_group ? 'Group Info & Members' : 'Contact Info'}
                  </h4>
                  <button 
                    onClick={() => setShowGroupInfo(false)}
                    className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-400"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-6">
                  <div className="flex flex-col items-center text-center">
                    <img
                      src={activeConv.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${activeConv.name}`}
                      alt="Avatar"
                      className="h-20 w-20 rounded-full border dark:border-zinc-700 object-cover bg-zinc-100 mb-3"
                    />
                    <h3 className="text-base font-bold text-gray-900 dark:text-zinc-100">{activeConv.name}</h3>
                    {activeConv.is_group ? (
                      <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
                        Group · {groupMembers.length} {groupMembers.length === 1 ? 'member' : 'members'}
                      </p>
                    ) : (
                      <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
                        @{activeConv.other_member?.username} · {activeConv.other_member?.phone}
                      </p>
                    )}
                  </div>

                  {groupActionError && (
                    <div className="rounded-lg bg-red-50 dark:bg-red-950/30 p-2.5 text-xs text-red-600 dark:text-red-400">
                      {groupActionError}
                    </div>
                  )}

                  {/* Add New Member */}
                  {activeConv.is_group && isGroupAdmin && (
                    <div className="space-y-2 pt-2 border-t dark:border-zinc-800">
                      <label className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center space-x-1">
                        <UserPlus className="h-3.5 w-3.5 text-[#2c6bed]" />
                        <span>Add Member (Admin)</span>
                      </label>
                      <input
                        type="text"
                        value={addMemberSearch}
                        onChange={(e) => setAddMemberSearch(e.target.value)}
                        placeholder="Search user to add..."
                        className="w-full rounded-lg border border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-950 px-3 py-1.5 text-xs focus:border-[#2c6bed] focus:outline-none dark:text-zinc-100"
                      />
                      {addMemberResults.length > 0 && (
                        <div className="rounded-lg border border-gray-100 dark:border-zinc-800 divide-y dark:divide-zinc-800 max-h-36 overflow-y-auto">
                          {addMemberResults.map(candidate => {
                            const alreadyIn = groupMembers.some(m => m.user_id === candidate.id);
                            return (
                              <div key={candidate.id} className="flex items-center justify-between p-2 text-xs">
                                <div className="truncate">
                                  <p className="font-semibold text-gray-800 dark:text-zinc-200 truncate">{candidate.display_name}</p>
                                  <p className="text-[10px] text-gray-400">@{candidate.username}</p>
                                </div>
                                {alreadyIn ? (
                                  <span className="text-[10px] text-gray-400 italic">Joined</span>
                                ) : (
                                  <button
                                    onClick={() => handleAddMemberToGroup(candidate.id)}
                                    className="px-2 py-1 rounded bg-[#2c6bed] text-white text-[10px] font-semibold hover:bg-[#1b72e8]"
                                  >
                                    + Add
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Group Members List */}
                  {activeConv.is_group && (
                    <div className="space-y-2 pt-2 border-t dark:border-zinc-800">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                          Members ({groupMembers.length})
                        </span>
                        {isGroupAdmin && (
                          <span className="text-[10px] text-[#2c6bed] font-semibold">You are Admin</span>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        {groupMembers.map((member) => {
                          const isSelf = member.user_id === user?.id;
                          return (
                            <div
                              key={member.id}
                              className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-800/50"
                            >
                              <div className="flex items-center space-x-2.5 min-w-0">
                                <img
                                  src={member.user.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${member.user.display_name}`}
                                  alt={member.user.display_name}
                                  className="h-8 w-8 rounded-full bg-zinc-100 object-cover flex-shrink-0"
                                />
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-gray-800 dark:text-zinc-200 truncate">
                                    {member.user.display_name} {isSelf && '(You)'}
                                  </p>
                                  <p className="text-[10px] text-gray-400 truncate">@{member.user.username}</p>
                                </div>
                              </div>

                              <div className="flex items-center space-x-1.5 flex-shrink-0">
                                {member.role === 'admin' ? (
                                  <span className="inline-flex items-center space-x-0.5 rounded bg-blue-50 dark:bg-blue-950/50 px-1.5 py-0.5 text-[10px] font-bold text-[#2c6bed] border border-blue-200 dark:border-blue-800">
                                    <Shield className="h-2.5 w-2.5" />
                                    <span>Admin</span>
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-gray-400 px-1">Member</span>
                                )}

                                {isGroupAdmin && !isSelf && (
                                  <button
                                    onClick={() => handleRemoveMemberFromGroup(member.user_id, member.user.display_name)}
                                    title={`Remove ${member.user.display_name}`}
                                    className="p-1 rounded text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                                  >
                                    <UserMinus className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {user && (
                        <button
                          onClick={() => handleRemoveMemberFromGroup(user.id, user.display_name)}
                          className="mt-4 flex w-full items-center justify-center space-x-2 rounded-lg border border-red-200 dark:border-red-900/30 bg-red-50 dark:bg-red-950/20 py-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-100"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Leave Group</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        ) : (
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

      {/* EDIT CONTACT MODAL */}
      {showEditContactModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-zinc-900 border dark:border-zinc-800">
            <div className="flex items-center justify-between pb-3 border-b dark:border-zinc-800">
              <h3 className="text-sm font-bold text-gray-900 dark:text-zinc-100">Edit Contact Name</h3>
              <button onClick={() => setShowEditContactModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleEditContactSubmit} className="mt-4 space-y-4">
              {editError && <p className="text-xs text-red-600 dark:text-red-400">{editError}</p>}
              <div>
                <label className="text-xs font-semibold text-gray-600 dark:text-zinc-400">Display Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full mt-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-[#2c6bed] focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditContactModal(false)}
                  className="w-1/2 rounded-lg border border-gray-200 py-1.5 text-xs font-semibold text-gray-600 dark:border-zinc-800 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 rounded-lg bg-[#2c6bed] py-1.5 text-xs font-semibold text-white hover:bg-[#1b72e8]"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
