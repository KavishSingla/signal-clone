export interface User {
  id: number;
  username: string;
  phone: string;
  display_name: string;
  avatar_url?: string;
  status: 'online' | 'offline' | 'away';
  last_seen: string;
  created_at: string;
}

export interface MessagePreview {
  id: number;
  sender_id: number;
  content: string;
  msg_type: 'text' | 'image' | 'file' | 'system';
  created_at: string;
}

export interface Conversation {
  id: number;
  name?: string;
  is_group: boolean;
  avatar_url?: string;
  disappearing_timer: number;
  updated_at: string;
  unread_count: number;
  last_message?: MessagePreview;
  other_member?: User;
}

export interface MessageReaction {
  id: number;
  message_id: number;
  user_id: number;
  emoji: string;
  user?: {
    id: number;
    display_name: string;
  };
}

// Lightweight preview structure for quoted parent messages
export interface MessageReplyPreview {
  id: number;
  sender_id: number;
  content: string;
  msg_type: 'text' | 'image' | 'file' | 'system';
}

export interface Message {
  id: number;
  conversation_id: number;
  sender_id: number;
  content: string;
  msg_type: 'text' | 'image' | 'file' | 'system';
  attachment_url?: string;
  reply_to_id?: number;
  replied_to?: MessageReplyPreview | null; // Nested quoted details
  is_disappearing: boolean;
  disappearing_timer: number;
  created_at: string;
  status: 'sending' | 'sent' | 'delivered' | 'read';
  reactions?: MessageReaction[];
}

export interface GroupMember {
  id: number;
  user_id: number;
  role: 'admin' | 'member';
  joined_at: string;
  user: User;
}
