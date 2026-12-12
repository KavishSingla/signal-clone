'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export default function LoginPage() {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState(''); // phone or username
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/auth/login', {
        phone_or_username: identifier,
        password: password,
      });
      // Store token and redirect via AuthContext
      await login(res.data.access_token);
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        const formattedErrors = detail
          .map((errObj: any) => `${errObj.loc[errObj.loc.length - 1]}: ${errObj.msg}`)
          .join(', ');
        setError(formattedErrors);
      } else if (typeof detail === 'string') {
        setError(detail);
      } else {
        setError('Invalid username/phone or password');
      }
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12 dark:bg-zinc-950 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        <div className="flex flex-col items-center">
          {/* Signal Blue Logo */}
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#2c6bed] text-white shadow-md">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-10 w-10">
              <path fillRule="evenodd" d="M4.848 2.771A49.144 49.144 0 0112 2.25c2.43 0 4.817.178 7.152.52 1.237.18 2.165 1.242 2.165 2.49v11.478c0 1.248-.928 2.31-2.165 2.49a48.54 48.54 0 01-5.18.397m-4.154-1.802A48.54 48.54 0 0012 18a48.54 48.54 0 003.831-.186m-12.115-.558L3 21l3.582-1.536A47.962 47.962 0 013 16.5V4.761a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 4.761v11.739a2.25 2.25 0 01-2.25 2.25h-1.352" clipRule="evenodd" />
            </svg>
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold tracking-tight text-gray-900 dark:text-zinc-100">
            Sign in to Signal
          </h2>
          <p className="mt-2 text-sm text-gray-600 dark:text-zinc-400">
            Enter your registered username or phone number
          </p>
        </div>

        <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-400">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-600 dark:text-zinc-400">Phone or Username</label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g., +919999999999 or kavish"
              className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm placeholder-gray-400 shadow-sm focus:border-[#2c6bed] focus:outline-none focus:ring-1 focus:ring-[#2c6bed] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-600 dark:text-zinc-400">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm placeholder-gray-400 shadow-sm focus:border-[#2c6bed] focus:outline-none focus:ring-1 focus:ring-[#2c6bed] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full justify-center rounded-lg bg-[#2c6bed] py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1b72e8] focus:outline-none focus:ring-2 focus:ring-[#2c6bed] focus:ring-offset-2 disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-600 dark:text-zinc-400">
          New to Signal?{' '}
          <Link href="/register" className="font-semibold text-[#2c6bed] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
