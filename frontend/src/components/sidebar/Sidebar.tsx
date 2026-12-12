'use client';

import React, { useState, useEffect } from 'react';
import { 
  Search, UserPlus, Users, MessageSquare, Phone, Archive, 
  Check, CheckCheck, X 
} from 'lucide-react';
import { api } from '../../services/api';
import { Conversation, User } from '../../types';
import { useAuth } from '../../context/AuthContext';
import SettingsDrawer from './SettingsDrawer';

interface SidebarProps {
  onSelectConversation: (conversationId: number) => void;
  activeConversationId: number | null;
}

export default function Sidebar({ onSelectConversation, activeConversationId }: SidebarProps) {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Add Contact Modal States
  const [showAddContact, setShowAddContact] = useState(false);
  const [contactQuery, setContactQuery] = useState('');
  const [addError, setAddError] = useState('');

  // Create Group Modal States
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupAvatar, setGroupAvatar] = useState('');
  const [contactsList, setContactsList] = useState<User[]>([]);
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const [memberSearchResults, setMemberSearchResults] = useState<User[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<User[]>([]);
  const [groupError, setGroupError] = useState('');

  // Fetch conversations on load
  const loadConversations = async () => {
    try {
      const res = await api.get<Conversation[]>('/conversations/');
      setConversations(res.data);
    } catch (err) {
      console.error('Failed to load conversations', err);
    }
  };

  useEffect(() => {
    loadConversations();
    const interval = setInterval(loadConversations, 5000);
    return () => clearInterval(interval);
  }, []);

  // Load user's contacts whenever Create Group modal opens
  useEffect(() => {
    if (showCreateGroup) {
      api.get<User[]>('/contacts/')
        .then(res => setContactsList(res.data))
        .catch(err => console.error('Failed to load contacts for group', err));
    }
  }, [showCreateGroup]);

  // Search users inside Create Group Modal
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (memberSearchQuery.trim().length >= 2) {
        try {
          const res = await api.get<User[]>(`/contacts/search?q=${encodeURIComponent(memberSearchQuery.trim())}`);
          setMemberSearchResults(res.data);
        } catch (err) {
          console.error(err);
        }
      } else {
        setMemberSearchResults([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [memberSearchQuery]);

  // Handle live global user search inside sidebar input
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchQuery.trim().length >= 2) {
        setIsSearching(true);
        try {
          const res = await api.get<User[]>(`/contacts/search?q=${encodeURIComponent(searchQuery.trim())}`);
          setSearchResults(res.data);
        } catch (err) {
          console.error(err);
        }
      } else {
        setIsSearching(false);
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const handleAddContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    try {
      const res = await api.post('/contacts/add', { 
        contact_username_or_phone: contactQuery.trim() 
      });
      if (res.data && res.data.id) {
        onSelectConversation(res.data.id);
      }
      setShowAddContact(false);
      setContactQuery('');
      await loadConversations();
    } catch (err: any) {
      setAddError(err.response?.data?.detail || 'Failed to add contact');
    }
  };

  const toggleSelectMember = (candidate: User) => {
    setSelectedMembers(prev => {
      const exists = prev.some(m => m.id === candidate.id);
      if (exists) {
        return prev.filter(m => m.id !== candidate.id);
      } else {
        return [...prev, candidate];
      }
    });
  };

  const handleCreateGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGroupError('');

    if (!groupName.trim()) {
      setGroupError('Please provide a group name');
      return;
    }

    if (selectedMembers.length === 0) {
      setGroupError('Please select at least 1 member to add to the group');
      return;
    }

    try {
      const res = await api.post<Conversation>('/conversations/groups', {
        name: groupName.trim(),
        avatar_url: groupAvatar.trim() || `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(groupName.trim())}`,
        initial_member_ids: selectedMembers.map(m => m.id)
      });

      setShowCreateGroup(false);
      setGroupName('');
      setGroupAvatar('');
      setSelectedMembers([]);
      setMemberSearchQuery('');
      await loadConversations();
      onSelectConversation(res.data.id);
    } catch (err: any) {
      setGroupError(err.response?.data?.detail || 'Failed to create group');
    }
  };

  const handleSearchResultClick = async (recipientId: number) => {
    try {
      const res = await api.post<Conversation>('/conversations', { recipient_id: recipientId });
      onSelectConversation(res.data.id);
      setSearchQuery('');
      setIsSearching(false);
      await loadConversations();
    } catch (err) {
      console.error('Failed to open conversation from search', err);
    }
  };

  // Combine contacts list and search results for the group member picker without duplicates
  const displayedCandidateUsers = memberSearchQuery.trim().length >= 2 
    ? memberSearchResults 
    : contactsList;

  return (
    <div className="flex h-full border-r border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 select-none">
      
      {/* 1. Left-most Mini Navigation Sidebar */}
      <div className="w-[68px] flex flex-col items-center justify-between py-4 border-r border-gray-100 dark:border-zinc-800/80 bg-gray-50 dark:bg-zinc-900/50">
        <div className="flex flex-col items-center space-y-4">
          <div className="p-2.5 text-[#2c6bed] rounded-xl bg-blue-50 dark:bg-blue-950/20 cursor-pointer">
            <MessageSquare className="h-5.5 w-5.5" />
          </div>
          <div className="p-2.5 text-gray-400 rounded-xl hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-not-allowed" title="Calls (Coming Soon)">
            <Phone className="h-5.5 w-5.5" />
          </div>
          <div className="p-2.5 text-gray-400 rounded-xl hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-not-allowed" title="Archive">
            <Archive className="h-5.5 w-5.5" />
          </div>
        </div>

        {/* User profile bubble opens settings drawer */}
        <button 
          onClick={() => setIsSettingsOpen(true)}
          className="relative hover:scale-105 transition-transform"
        >
          <img 
            src={user?.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${user?.display_name || 'Signal'}`} 
            alt="My Profile" 
            className="h-10 w-10 rounded-full border border-gray-200 dark:border-zinc-700 bg-white object-cover" 
          />
          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-green-500 dark:border-zinc-900"></span>
        </button>
      </div>

      {/* 2. Conversational List Sidebar */}
      <div className="w-[312px] flex flex-col h-full">
        {/* Top Search bar */}
        <div className="p-3 border-b border-gray-100 dark:border-zinc-800/50">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search contacts or groups..."
              className="w-full rounded-lg bg-gray-100 dark:bg-zinc-800/60 pl-9 pr-3 py-2 text-sm placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#2c6bed] dark:text-zinc-100"
            />
          </div>

          {/* Quick action buttons */}
          <div className="flex space-x-2 mt-3">
            <button 
              onClick={() => setShowAddContact(true)}
              className="flex-1 flex items-center justify-center space-x-1 py-1.5 text-xs font-semibold rounded-md border border-gray-200 dark:border-zinc-800 text-gray-600 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Add Contact</span>
            </button>
            <button 
              onClick={() => {
                setGroupError('');
                setShowCreateGroup(true);
              }}
              className="flex-1 flex items-center justify-center space-x-1 py-1.5 text-xs font-semibold rounded-md border border-gray-200 dark:border-zinc-800 text-gray-600 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800"
            >
              <Users className="h-3.5 w-3.5" />
              <span>New Group</span>
            </button>
          </div>
        </div>

        {/* Conversational list area */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-50 dark:divide-zinc-800/30">
                    {isSearching ? (
            <div className="p-2 space-y-1">
              <span className="text-[11px] font-bold text-gray-400 px-2 uppercase tracking-wider">Search Results</span>
              {searchResults.length === 0 ? (
                <div className="p-3 text-sm text-gray-400 italic">No contacts found...</div>
              ) : (
                searchResults.map((user_res) => (
                  <div
                    key={user_res.id}
                    onClick={() => handleSearchResultClick(user_res.id)}
                    className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <img src={user_res.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${user_res.display_name}`} className="h-9 w-9 rounded-full bg-zinc-100" />
                    <div>
                      <p className="text-sm font-semibold text-gray-800 dark:text-zinc-200">{user_res.display_name}</p>
                      <p className="text-xs text-gray-400">@{user_res.username}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            conversations.map((conv) => {
              const isActive = activeConversationId === conv.id;
              const hasUnread = conv.unread_count > 0;

              return (
                <div
                  key={conv.id}
                  onClick={() => {
                    // Optimistically set unread_count to 0 locally for instant visual feedback
                    setConversations(prev => 
                      prev.map(c => c.id === conv.id ? { ...c, unread_count: 0 } : c)
                    );
                    onSelectConversation(conv.id);
                  }}
                  className={`flex items-center justify-between p-3 cursor-pointer transition-colors ${
                    isActive 
                      ? 'bg-gray-100 dark:bg-zinc-800/80' 
                      : 'hover:bg-gray-50 dark:hover:bg-zinc-800/40'
                  }`}
                >
                  <div className="flex items-center space-x-3 min-w-0 flex-1">
                    <div className="relative flex-shrink-0">
                      <img 
                        src={conv.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${conv.name}`} 
                        alt="Avatar" 
                        className="h-11 w-11 rounded-full border dark:border-zinc-800 object-cover bg-zinc-100 dark:bg-zinc-800" 
                      />
                      {!conv.is_group && conv.other_member?.status === 'online' && (
                        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-green-500 dark:border-zinc-900"></span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-1.5 truncate">
                          <h4 className={`text-sm truncate ${hasUnread ? 'font-bold text-gray-900 dark:text-zinc-100' : 'font-semibold text-gray-800 dark:text-zinc-200'}`}>
                            {conv.name}
                          </h4>
                          {conv.is_group && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-50 dark:bg-blue-950/40 text-[#2c6bed] font-medium">
                              Group
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-gray-400">
                          {conv.last_message 
                            ? new Date(conv.last_message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                            : ''}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-0.5">
                        <p className={`text-xs truncate ${hasUnread ? 'font-bold text-gray-800 dark:text-zinc-200' : 'text-gray-400'}`}>
                          {conv.last_message ? conv.last_message.content : 'No messages yet'}
                        </p>
                        
                        {!hasUnread && conv.last_message && conv.last_message.sender_id === user?.id && (
                          <span className="text-gray-400 ml-1">
                            {conv.last_message.id ? <CheckCheck className="h-3.5 w-3.5 text-blue-500" /> : <Check className="h-3.5 w-3.5" />}
                          </span>
                        )}

                        {hasUnread && (
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#2c6bed] text-[10px] font-bold text-white">
                            {conv.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}


        </div>
      </div>

      {/* Settings Panel */}
      <SettingsDrawer isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />

      {/* ADD CONTACT MODAL */}
      {showAddContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-zinc-900 border dark:border-zinc-800">
            <h3 className="text-md font-bold text-gray-900 dark:text-zinc-100">Add New Contact</h3>
            <form onSubmit={handleAddContactSubmit} className="mt-4 space-y-4">
              {addError && <p className="text-xs text-red-600 dark:text-red-400">{addError}</p>}
              <input
                type="text"
                required
                value={contactQuery}
                onChange={(e) => setContactQuery(e.target.value)}
                placeholder="Username or Phone number..."
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-[#2c6bed] focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              />
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setShowAddContact(false)}
                  className="w-1/2 rounded-lg border border-gray-200 py-1.5 text-xs font-semibold text-gray-600 dark:border-zinc-800 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 rounded-lg bg-[#2c6bed] py-1.5 text-xs font-semibold text-white hover:bg-[#1b72e8]"
                >
                  Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* UPGRADED CREATE GROUP MODAL WITH MEMBER SELECTION */}
      {showCreateGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-zinc-900 border dark:border-zinc-800">
            <div className="flex items-center justify-between pb-3 border-b dark:border-zinc-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-zinc-100">Create New Group</h3>
              <button 
                onClick={() => setShowCreateGroup(false)}
                className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGroupSubmit} className="mt-4 space-y-4">
              {groupError && (
                <div className="rounded-lg bg-red-50 dark:bg-red-950/30 p-2.5 text-xs text-red-600 dark:text-red-400">
                  {groupError}
                </div>
              )}

              {/* Group Name */}
              <div>
                <label className="text-xs font-semibold text-gray-600 dark:text-zinc-400">Group Name</label>
                <input
                  type="text"
                  required
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="e.g., AI/ML Study Group"
                  className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-[#2c6bed] focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              {/* Selected Member Pills */}
              {selectedMembers.length > 0 && (
                <div>
                  <label className="text-xs font-semibold text-gray-600 dark:text-zinc-400">
                    Selected Members ({selectedMembers.length})
                  </label>
                  <div className="flex flex-wrap gap-1.5 mt-1.5 max-h-24 overflow-y-auto p-1">
                    {selectedMembers.map(member => (
                      <span
                        key={member.id}
                        className="inline-flex items-center space-x-1.5 rounded-full bg-blue-50 dark:bg-blue-950/40 px-2.5 py-1 text-xs font-medium text-[#2c6bed] border border-blue-200 dark:border-blue-800"
                      >
                        <span>{member.display_name}</span>
                        <button
                          type="button"
                          onClick={() => toggleSelectMember(member)}
                          className="hover:text-blue-900 dark:hover:text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Search & Select Members */}
              <div>
                <label className="text-xs font-semibold text-gray-600 dark:text-zinc-400">
                  Add Group Members
                </label>
                <div className="relative mt-1">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-gray-400" />
                  <input
                    type="text"
                    value={memberSearchQuery}
                    onChange={(e) => setMemberSearchQuery(e.target.value)}
                    placeholder="Search users by name, username, or phone..."
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 pl-8 pr-3 py-1.5 text-xs focus:border-[#2c6bed] focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>

                <div className="mt-2 max-h-44 overflow-y-auto rounded-lg border border-gray-100 dark:border-zinc-800 divide-y divide-gray-50 dark:divide-zinc-800/40">
                  {displayedCandidateUsers.length === 0 ? (
                    <p className="p-3 text-xs text-gray-400 text-center">
                      {memberSearchQuery.length >= 2 
                        ? 'No matching users found.' 
                        : 'No saved contacts yet. Type above to search all users!'}
                    </p>
                  ) : (
                    displayedCandidateUsers.map(candidate => {
                      const isSelected = selectedMembers.some(m => m.id === candidate.id);
                      return (
                        <div
                          key={candidate.id}
                          onClick={() => toggleSelectMember(candidate)}
                          className="flex items-center justify-between p-2.5 hover:bg-gray-50 dark:hover:bg-zinc-800/60 cursor-pointer"
                        >
                          <div className="flex items-center space-x-2.5">
                            <img
                              src={candidate.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${candidate.display_name}`}
                              alt={candidate.display_name}
                              className="h-8 w-8 rounded-full bg-zinc-100 object-cover"
                            />
                            <div>
                              <p className="text-xs font-semibold text-gray-800 dark:text-zinc-200">{candidate.display_name}</p>
                              <p className="text-[10px] text-gray-400">@{candidate.username}</p>
                            </div>
                          </div>

                          <div className={`h-4 w-4 rounded flex items-center justify-center border ${
                            isSelected 
                              ? 'bg-[#2c6bed] border-[#2c6bed] text-white' 
                              : 'border-gray-300 dark:border-zinc-700'
                          }`}>
                            {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateGroup(false)}
                  className="w-1/2 rounded-lg border border-gray-200 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 dark:border-zinc-800 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 rounded-lg bg-[#2c6bed] py-2 text-xs font-semibold text-white hover:bg-[#1b72e8]"
                >
                  Create Group ({selectedMembers.length})
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
