import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Team Task Manager',
  description: 'Manage projects, assign tasks, and track progress',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
