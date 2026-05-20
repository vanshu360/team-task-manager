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
  owner: { id: string; name: string; email: string };
  _count: { members: number; tasks: number };
  createdAt: string;
}

export default function ProjectsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Modal states for creating project
  const [showModal, setShowModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        const [meRes, projectsRes] = await Promise.all([
          fetch('/api/auth/me'),
          fetch('/api/projects')
        ]);

        if (!meRes.ok) throw new Error('Not authenticated');
        const meData = await meRes.json();
        setUser(meData.user);

        if (projectsRes.ok) {
          const pData = await projectsRes.json();
          setProjects(pData.projects);
        }
      } catch (err: any) {
        console.error(err);
        setError(err.message || 'Error loading projects');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    setCreating(true);

    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newProjectName, description: newProjectDesc }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create project');
      }

      setProjects([data.project, ...projects]);
      setNewProjectName('');
      setNewProjectDesc('');
      setShowModal(false);
    } catch (err: any) {
      setCreateError(err.message || 'Something went wrong');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#121212', color: '#fff' }}>
        Loading projects...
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

  return (
    <div>
      <Navbar user={user} />
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h1>Projects</h1>
          {/* Allow anyone to create a project - their role in the project will be OWNER / ADMIN */}
          <button className="btn" onClick={() => setShowModal(true)}>
            + New Project
          </button>
        </div>

        {projects.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '50px 20px', color: 'var(--text-muted)' }}>
            <h3 style={{ marginBottom: '10px' }}>No Projects Yet</h3>
            <p style={{ marginBottom: '20px' }}>Get started by creating your first project and inviting team members.</p>
            <button className="btn" onClick={() => setShowModal(true)}>Create Project</button>
          </div>
        ) : (
          <div className="grid">
            {projects.map((project) => (
              <div key={project.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'between' }}>
                <div>
                  <h3 style={{ marginBottom: '10px' }}>
                    <Link href={`/projects/${project.id}`} style={{ color: '#fff' }}>
                      {project.name}
                    </Link>
                  </h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '15px', minHeight: '42px' }}>
                    {project.description || 'No description provided.'}
                  </p>
                </div>
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '10px', marginTop: 'auto' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '5px' }}>
                    <span>Owner: {project.owner.name}</span>
                    <span>Created: {new Date(project.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: '600' }}>
                    <span>Members: {project._count.members}</span>
                    <span>Tasks: {project._count.tasks}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Project Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Create New Project</h3>
              <button className="close-btn" onClick={() => { setShowModal(false); setCreateError(''); }}>&times;</button>
            </div>
            {createError && <div className="alert">{createError}</div>}
            <form onSubmit={handleCreateProject}>
              <div className="form-group">
                <label htmlFor="projectName">Project Name</label>
                <input
                  id="projectName"
                  type="text"
                  className="form-control"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="projectDesc">Description</label>
                <textarea
                  id="projectDesc"
                  className="form-control"
                  rows={3}
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                />
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => { setShowModal(false); setCreateError(''); }}
                  disabled={creating}
                >
                  Cancel
                </button>
                <button type="submit" className="btn" disabled={creating}>
                  {creating ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
