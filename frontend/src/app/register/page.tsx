'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '../../services/api';

export default function RegisterPage() {
  const router = useRouter();
  
  // Registration States
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // OTP Dialog Overlay States
  const [showOtpDialog, setShowOtpDialog] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);

  // Generates avatar on-the-fly when typing display name
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setDisplayName(val);
    if (val.trim()) {
      setAvatarUrl(`https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(val.trim())}`);
    } else {
      setAvatarUrl('');
    }
  };

    const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await api.post('/auth/register', {
        username: username,
        phone: phone,
        password: password,
        display_name: displayName,
        avatar_url: avatarUrl || null,
      });
      // Show mock verification dialog
      setShowOtpDialog(true);
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        // Parse and format FastAPI validation errors into a single clean string
        const formattedErrors = detail
          .map((errObj: any) => `${errObj.loc[errObj.loc.length - 1]}: ${errObj.msg}`)
          .join(', ');
        setError(formattedErrors);
      } else if (typeof detail === 'string') {
        setError(detail);
      } else {
        setError('Registration failed. Check if username or phone already exists.');
      }
    } finally {
      setLoading(false);
    }
  };


    const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError('');
    setOtpLoading(true);

    try {
      await api.post('/auth/verify-otp', {
        phone: phone,
        otp: otp,
      });
      // Verification successful! Send to Login
      router.push('/login');
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        const formattedErrors = detail
          .map((errObj: any) => `${errObj.loc[errObj.loc.length - 1]}: ${errObj.msg}`)
          .join(', ');
        setOtpError(formattedErrors);
      } else if (typeof detail === 'string') {
        setOtpError(detail);
      } else {
        setOtpError('Incorrect code. Try "123456"');
      }
    } finally {
      setOtpLoading(false);
    }
  };


  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12 dark:bg-zinc-950 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        <div className="flex flex-col items-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#2c6bed] text-white shadow-md">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-10 w-10">
              <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zM12.75 9a.75.75 0 00-1.5 0v2.25H9a.75.75 0 000 1.5h2.25V15a.75.75 0 001.5 0v-2.25H15a.75.75 0 000-1.5h-2.25V9z" clipRule="evenodd" />
            </svg>
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold tracking-tight text-gray-900 dark:text-zinc-100">
            Create your account
          </h2>
          <p className="mt-2 text-sm text-gray-600 dark:text-zinc-400">
            Get started with our secure messaging platform
          </p>
        </div>

        <form className="mt-8 space-y-4" onSubmit={handleRegisterSubmit}>
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-400">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-600 dark:text-zinc-400">Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g., kavish"
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm placeholder-gray-400 shadow-sm focus:border-[#2c6bed] focus:outline-none focus:ring-1 focus:ring-[#2c6bed] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-600 dark:text-zinc-400">Phone Number</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g., +919999999999"
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm placeholder-gray-400 shadow-sm focus:border-[#2c6bed] focus:outline-none focus:ring-1 focus:ring-[#2c6bed] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-600 dark:text-zinc-400">Display Name</label>
            <input
              type="text"
              required
              value={displayName}
              onChange={handleNameChange}
              placeholder="e.g., Kavish Singla"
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
              placeholder="Minimum 6 characters"
              className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm placeholder-gray-400 shadow-sm focus:border-[#2c6bed] focus:outline-none focus:ring-1 focus:ring-[#2c6bed] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>

          {avatarUrl && (
            <div className="flex flex-col items-center space-y-2 rounded-lg border border-dashed border-gray-200 p-3 dark:border-zinc-800">
              <span className="text-xs text-gray-500 dark:text-zinc-400">Generated Avatar Preview</span>
              <img src={avatarUrl} alt="Avatar Preview" className="h-14 w-14 rounded-full border bg-zinc-100 dark:bg-zinc-800" />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full justify-center rounded-lg bg-[#2c6bed] py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1b72e8] focus:outline-none focus:ring-2 focus:ring-[#2c6bed] focus:ring-offset-2 disabled:opacity-50"
          >
            {loading ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-600 dark:text-zinc-400">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-[#2c6bed] hover:underline">
            Sign in
          </Link>
        </p>
      </div>

      {/* FIXED MOCK OTP DIALOG OVERLAY */}
      {showOtpDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl dark:bg-zinc-900 border dark:border-zinc-800">
            <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100">Enter Verification Code</h3>
            <p className="mt-1.5 text-sm text-gray-500 dark:text-zinc-400">
              We have simulated sending a verification code to <span className="font-medium text-gray-800 dark:text-zinc-200">{phone}</span>.
            </p>
            <div className="mt-3 rounded-lg bg-blue-50/50 p-2 text-xs text-blue-700 border border-blue-100 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/30">
              💡 Use our fixed mock OTP code: <span className="font-bold">123456</span>
            </div>

            <form onSubmit={handleOtpSubmit} className="mt-4 space-y-4">
              {otpError && (
                <div className="text-xs text-red-600 dark:text-red-400">
                  {otpError}
                </div>
              )}

              <input
                type="text"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="123456"
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-center text-lg font-mono tracking-widest focus:border-[#2c6bed] focus:outline-none focus:ring-1 focus:ring-[#2c6bed] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              />

              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setShowOtpDialog(false)}
                  className="w-1/2 rounded-lg border border-gray-200 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={otpLoading}
                  className="w-1/2 rounded-lg bg-[#2c6bed] py-2 text-sm font-semibold text-white hover:bg-[#1b72e8] disabled:opacity-50"
                >
                  {otpLoading ? 'Verifying...' : 'Verify'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
