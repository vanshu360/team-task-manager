'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface NavbarProps {
  user: User | null;
}

export default function Navbar({ user }: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.ok) {
        router.push('/login');
      }
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  return (
    <nav className="navbar">
      <div className="nav-logo">
        <Link href="/dashboard" style={{ color: '#fff', textDecoration: 'none' }}>
          Team Task Manager
        </Link>
      </div>
      <div className="nav-links">
        <Link
          href="/dashboard"
          className={`nav-item ${pathname === '/dashboard' ? 'active' : ''}`}
        >
          Dashboard
        </Link>
        <Link
          href="/projects"
          className={`nav-item ${pathname.startsWith('/projects') ? 'active' : ''}`}
        >
          Projects
        </Link>
      </div>
      <div className="nav-user">
        {user && (
          <>
            <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
              Hello, <strong>{user.name}</strong> ({user.role})
            </span>
            <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '14px' }}>
              Log Out
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
