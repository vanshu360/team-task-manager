'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Link from 'next/link';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface Project {
  id: string;
  name: string;
  description: string | null;
  owner: { name: string };
  _count: { members: number; tasks: number };
}

interface Task {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string | null;
  project: { id: string; name: string };
  assignee: { name: string } | null;
}

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchData() {
      try {
        const [meRes, projectsRes, tasksRes] = await Promise.all([
          fetch('/api/auth/me'),
          fetch('/api/projects'),
          fetch('/api/tasks')
        ]);

        if (!meRes.ok) throw new Error('Not authenticated');
        const meData = await meRes.json();
        setUser(meData.user);

        if (projectsRes.ok) {
          const pData = await projectsRes.json();
          setProjects(pData.projects);
        }

        if (tasksRes.ok) {
          const tData = await tasksRes.json();
          setTasks(tData.tasks);
        }
      } catch (err: any) {
        console.error(err);
        setError(err.message || 'Error loading dashboard data');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#121212', color: '#fff' }}>
        Loading dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="container" style={{ marginTop: '50px', textAlign: 'center' }}>
        <div className="alert">{error}</div>
        <Link href="/login" className="btn">Back to Login</Link>
      </div>
    );
  }

  // Calculate statistics
  const totalProjects = projects.length;
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'DONE').length;
  
  const now = new Date();
  const overdueTasks = tasks.filter(t => {
    if (!t.dueDate || t.status === 'DONE') return false;
    return new Date(t.dueDate) < now;
  }).length;

  const inProgressTasks = tasks.filter(t => t.status === 'IN_PROGRESS' || t.status === 'IN_REVIEW').length;
  const todoTasks = tasks.filter(t => t.status === 'TODO').length;

  const recentTasks = tasks.slice(0, 5);

  return (
    <div>
      <Navbar user={user} />
      <div className="container">
        <h1 style={{ marginBottom: '20px' }}>Dashboard</h1>

        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Projects</div>
            <div className="stat-value">{totalProjects}</div>
          </div>
          <div className="stat-card">
            <div style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Total Tasks</div>
            <div className="stat-value">{totalTasks}</div>
          </div>
          <div className="stat-card">
            <div style={{ color: 'var(--status-done)', fontSize: '14px' }}>Completed Tasks</div>
            <div className="stat-value" style={{ color: 'var(--status-done)' }}>{completedTasks}</div>
          </div>
          <div className="stat-card">
            <div style={{ color: 'var(--danger-color)', fontSize: '14px' }}>Overdue Tasks</div>
            <div className="stat-value" style={{ color: 'var(--danger-color)' }}>{overdueTasks}</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '30px', marginTop: '30px' }}>
          {/* Recent Tasks */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h2>Recent Tasks</h2>
            </div>
            {recentTasks.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                No tasks found. Create a project to start adding tasks.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {recentTasks.map(task => (
                  <div key={task.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h3 style={{ fontSize: '16px', marginBottom: '4px' }}>{task.title}</h3>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        Project: <Link href={`/projects/${task.project.id}`}>{task.project.name}</Link> | Assignee: {task.assignee ? task.assignee.name : 'Unassigned'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <span className={`badge badge-${task.status.toLowerCase().replace('_', '')}`}>
                        {task.status.replace('_', ' ')}
                      </span>
                      <span className={`badge badge-${task.priority.toLowerCase()}`}>
                        {task.priority}
                      </span>
                      {task.dueDate && (
                        <span style={{ fontSize: '12px', color: new Date(task.dueDate) < now && task.status !== 'DONE' ? 'var(--danger-color)' : 'var(--text-muted)' }}>
                          Due: {new Date(task.dueDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Projects Access */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h2>Projects</h2>
              <Link href="/projects" className="btn" style={{ padding: '6px 12px', fontSize: '14px' }}>View All</Link>
            </div>
            {projects.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                No projects. <Link href="/projects">Create one</Link>!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {projects.slice(0, 5).map(project => (
                  <div key={project.id} className="card">
                    <h3 style={{ fontSize: '16px', marginBottom: '4px' }}>
                      <Link href={`/projects/${project.id}`}>{project.name}</Link>
                    </h3>
                    <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                      {project.description || 'No description.'}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
                      <span>Members: {project._count.members}</span>
                      <span>Tasks: {project._count.tasks}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
