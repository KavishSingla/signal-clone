'use client';

import React from 'react';
import { X, LogOut, Shield, Eye, Palette, Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsDrawer({ isOpen, onClose }: SettingsDrawerProps) {
  const { user, logout } = useAuth();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-start bg-black/40">
      <div className="relative h-full w-80 bg-white p-6 shadow-2xl dark:bg-zinc-900 border-r dark:border-zinc-800 flex flex-col justify-between">
        <div>
          {/* Header */}
          <div className="flex items-center justify-between pb-6 border-b dark:border-zinc-800">
            <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100">Settings</h3>
            <button 
              onClick={onClose} 
              className="rounded-full p-1.5 hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-500 dark:text-zinc-400"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* User Profile Card */}
          <div className="flex items-center space-x-4 py-6 border-b dark:border-zinc-800">
            <img 
              src={user?.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${user?.display_name || 'Signal'}`} 
              alt="Avatar" 
              className="h-14 w-14 rounded-full border dark:border-zinc-700 object-cover bg-zinc-100 dark:bg-zinc-800" 
            />
            <div className="overflow-hidden">
              <h4 className="font-bold text-gray-900 dark:text-zinc-100 truncate">{user?.display_name}</h4>
              <p className="text-xs text-gray-500 dark:text-zinc-400 truncate">{user?.phone || user?.username}</p>
              <span className="inline-flex mt-1 items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                Online
              </span>
            </div>
          </div>

          {/* Signal Preferences Placeholders */}
          <div className="mt-6 space-y-4">
            <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-800/50 cursor-pointer">
              <Shield className="h-5 w-5 text-gray-500 dark:text-zinc-400" />
              <div>
                <p className="text-sm font-semibold text-gray-800 dark:text-zinc-200">Privacy & Security</p>
                <p className="text-[11px] text-gray-400">Blocked contacts, receipts</p>
              </div>
            </div>

            <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-800/50 cursor-pointer">
              <Palette className="h-5 w-5 text-gray-500 dark:text-zinc-400" />
              <div>
                <p className="text-sm font-semibold text-gray-800 dark:text-zinc-200">Appearance</p>
                <p className="text-[11px] text-gray-400">System dark/light preferences</p>
              </div>
            </div>

            <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-800/50 cursor-pointer">
              <Bell className="h-5 w-5 text-gray-500 dark:text-zinc-400" />
              <div>
                <p className="text-sm font-semibold text-gray-800 dark:text-zinc-200">Notifications</p>
                <p className="text-[11px] text-gray-400">Sound, badge properties</p>
              </div>
            </div>
          </div>
        </div>

        {/* Log Out Section */}
        <button
          onClick={logout}
          className="flex w-full items-center justify-center space-x-2 rounded-lg border border-red-200 bg-red-50 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-100 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-400 dark:hover:bg-red-950/40"
        >
          <LogOut className="h-4 w-4" />
          <span>Log Out</span>
        </button>
      </div>
    </div>
  );
}
