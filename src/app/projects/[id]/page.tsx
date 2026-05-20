'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface Member {
  id: string;
  userId: string;
  role: 'ADMIN' | 'MEMBER';
  user: { id: string; name: string; email: string };
}

interface Task {
  id: string;
  title: string;
  description: string | null;
  status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  dueDate: string | null;
  assigneeId: string | null;
  creatorId: string;
  assignee: { id: string; name: string; email: string } | null;
  creator: { id: string; name: string; email: string };
}

interface Project {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  owner: { id: string; name: string; email: string };
  members: Member[];
  tasks: Task[];
}

export default function ProjectDetailPage() {
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as string;

  const [user, setUser] = useState<User | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Project Admin Check
  const [isAdmin, setIsAdmin] = useState(false);

  // Modal States
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<'ADMIN' | 'MEMBER'>('MEMBER');
  const [memberError, setMemberError] = useState('');

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskError, setTaskError] = useState('');
  
  // Form States for Task (Create & Edit)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null); // Null means create mode
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskStatus, setTaskStatus] = useState<'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE'>('TODO');
  const [taskPriority, setTaskPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskAssigneeId, setTaskAssigneeId] = useState('');

  // Edit Project States
  const [showEditProjectModal, setShowEditProjectModal] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectDesc, setProjectDesc] = useState('');
  const [projectError, setProjectError] = useState('');

  useEffect(() => {
    async function fetchData() {
      try {
        const [meRes, projectRes] = await Promise.all([
          fetch('/api/auth/me'),
          fetch(`/api/projects/${projectId}`)
        ]);

        if (!meRes.ok) throw new Error('Not authenticated');
        const meData = await meRes.json();
        setUser(meData.user);

        if (!projectRes.ok) {
          const errData = await projectRes.json();
          throw new Error(errData.error || 'Failed to load project details');
        }
        const pData = await projectRes.json();
        setProject(pData.project);

        // Check if user is admin or owner
        const memberRecord = pData.project.members.find((m: Member) => m.userId === meData.user.id);
        const isOwnerOrAdmin = pData.project.ownerId === meData.user.id || memberRecord?.role === 'ADMIN';
        setIsAdmin(isOwnerOrAdmin);
      } catch (err: any) {
        console.error(err);
        setError(err.message || 'Something went wrong');
      } finally {
        setLoading(false);
      }
    }

    if (projectId) {
      fetchData();
    }
  }, [projectId]);

  // Project Functions
  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setProjectError('');
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: projectName, description: projectDesc }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update project');
      
      setProject(prev => prev ? { ...prev, name: data.project.name, description: data.project.description } : null);
      setShowEditProjectModal(false);
    } catch (err: any) {
      setProjectError(err.message);
    }
  };

  const handleDeleteProject = async () => {
    if (!window.confirm('Are you absolutely sure you want to delete this project? This will delete all tasks and memberships.')) return;
    try {
      const res = await fetch(`/api/projects/${projectId}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete project');
      }
      router.push('/projects');
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Member Functions
  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemberError('');
    try {
      const res = await fetch(`/api/projects/${projectId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newMemberEmail, role: newMemberRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add member');

      setProject(prev => {
        if (!prev) return null;
        return {
          ...prev,
          members: [...prev.members, data.member]
        };
      });
      setNewMemberEmail('');
      setShowMemberModal(false);
    } catch (err: any) {
      setMemberError(err.message);
    }
  };

  const handleRemoveMember = async (memberUserId: string) => {
    if (!window.confirm('Are you sure you want to remove this member from the project?')) return;
    try {
      const res = await fetch(`/api/projects/${projectId}/members`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: memberUserId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to remove member');

      setProject(prev => {
        if (!prev) return null;
        return {
          ...prev,
          members: prev.members.filter(m => m.userId !== memberUserId),
          tasks: prev.tasks.map(t => t.assigneeId === memberUserId ? { ...t, assigneeId: null, assignee: null } : t)
        };
      });
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Task Functions
  const openCreateTaskModal = () => {
    setSelectedTask(null);
    setTaskTitle('');
    setTaskDesc('');
    setTaskStatus('TODO');
    setTaskPriority('MEDIUM');
    setTaskDueDate('');
    setTaskAssigneeId('');
    setTaskError('');
    setShowTaskModal(true);
  };

  const openEditTaskModal = (task: Task) => {
    setSelectedTask(task);
    setTaskTitle(task.title);
    setTaskDesc(task.description || '');
    setTaskStatus(task.status);
    setTaskPriority(task.priority);
    setTaskDueDate(task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '');
    setTaskAssigneeId(task.assigneeId || '');
    setTaskError('');
    setShowTaskModal(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setTaskError('');
    
    const taskData = {
      title: taskTitle,
      description: taskDesc,
      status: taskStatus,
      priority: taskPriority,
      dueDate: taskDueDate || null,
      assigneeId: taskAssigneeId || null
    };

    try {
      if (selectedTask) {
        // Edit Mode
        const res = await fetch(`/api/tasks/${selectedTask.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(taskData),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to update task');

        setProject(prev => {
          if (!prev) return null;
          return {
            ...prev,
            tasks: prev.tasks.map(t => t.id === selectedTask.id ? data.task : t)
          };
        });
      } else {
        // Create Mode
        const res = await fetch(`/api/projects/${projectId}/tasks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(taskData),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to create task');

        setProject(prev => {
          if (!prev) return null;
          return {
            ...prev,
            tasks: [data.task, ...prev.tasks]
          };
        });
      }
      setShowTaskModal(false);
    } catch (err: any) {
      setTaskError(err.message);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete task');
      }

      setProject(prev => {
        if (!prev) return null;
        return {
          ...prev,
          tasks: prev.tasks.filter(t => t.id !== taskId)
        };
      });
      setShowTaskModal(false);
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#121212', color: '#fff' }}>
        Loading project details...
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="container" style={{ marginTop: '50px', textAlign: 'center' }}>
        <div className="alert">{error || 'Project not found'}</div>
        <Link href="/projects" className="btn">Back to Projects</Link>
      </div>
    );
  }

  const columns: { title: string; status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE' }[] = [
    { title: 'To Do', status: 'TODO' },
    { title: 'In Progress', status: 'IN_PROGRESS' },
    { title: 'In Review', status: 'IN_REVIEW' },
    { title: 'Done', status: 'DONE' },
  ];

  return (
    <div>
      <Navbar user={user} />
      <div className="container">
        {/* Project Header */}
        <div className="project-header">
          <div>
            <h1>{project.name}</h1>
            <p className="project-meta">{project.description || 'No description provided.'}</p>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '8px' }}>
              Created by: <strong>{project.owner.name}</strong> ({project.owner.email})
            </div>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn btn-secondary" onClick={openCreateTaskModal}>
              + Add Task
            </button>
            {isAdmin && (
              <>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setProjectName(project.name);
                    setProjectDesc(project.description || '');
                    setShowEditProjectModal(true);
                  }}
                >
                  Edit Project
                </button>
                {project.ownerId === user?.id && (
                  <button className="btn btn-danger" onClick={handleDeleteProject}>
                    Delete Project
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '25px', marginTop: '20px' }}>
          {/* Kanban Board */}
          <div>
            <div className="board-container">
              {columns.map(col => {
                const colTasks = project.tasks.filter(t => t.status === col.status);
                return (
                  <div key={col.status} className="board-column">
                    <div className="column-header">
                      <span className="column-title">{col.title}</span>
                      <span className="column-count">{colTasks.length}</span>
                    </div>
                    <div className="task-list">
                      {colTasks.length === 0 ? (
                        <div style={{ padding: '20px 0', textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)', border: '1px dashed var(--border-color)', borderRadius: '4px' }}>
                          No tasks
                        </div>
                      ) : (
                        colTasks.map(task => (
                          <div key={task.id} className="task-card" onClick={() => openEditTaskModal(task)}>
                            <h4>{task.title}</h4>
                            {task.description && (
                              <p style={{ fontSize: '12px', color: 'var(--text-muted)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', marginBottom: '8px' }}>
                                {task.description}
                              </p>
                            )}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                              <span className={`badge badge-${task.priority.toLowerCase()}`}>
                                {task.priority}
                              </span>
                            </div>
                            <div className="task-card-meta">
                              <span>Assignee: {task.assignee ? task.assignee.name : 'Unassigned'}</span>
                              {task.dueDate && (
                                <span style={{ color: new Date(task.dueDate) < new Date() && task.status !== 'DONE' ? 'var(--danger-color)' : 'var(--text-muted)' }}>
                                  {new Date(task.dueDate).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Members Sidebar Panel */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h3>Project Team</h3>
              {isAdmin && (
                <button
                  className="btn"
                  style={{ padding: '4px 8px', fontSize: '12px' }}
                  onClick={() => setShowMemberModal(true)}
                >
                  + Add
                </button>
              )}
            </div>
            <div className="card">
              <div className="member-item" style={{ borderBottom: '2px solid var(--border-color)' }}>
                <div className="member-info">
                  <span className="member-name">{project.owner.name} (Owner)</span>
                  <span className="member-email">{project.owner.email}</span>
                </div>
                <span className="badge badge-inprogress">Owner</span>
              </div>
              <div className="members-list">
                {project.members.filter(m => m.userId !== project.ownerId).length === 0 ? (
                  <div style={{ padding: '15px 0', textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)' }}>
                    No other team members.
                  </div>
                ) : (
                  project.members
                    .filter(m => m.userId !== project.ownerId)
                    .map(member => (
                      <div key={member.id} className="member-item">
                        <div className="member-info">
                          <span className="member-name">{member.user.name}</span>
                          <span className="member-email">{member.user.email}</span>
                        </div>
                        <div className="member-actions">
                          <span className="badge" style={{ backgroundColor: '#333' }}>{member.role}</span>
                          {isAdmin && (
                            <button
                              style={{ background: 'none', border: 'none', color: 'var(--danger-color)', cursor: 'pointer', fontSize: '18px' }}
                              onClick={() => handleRemoveMember(member.userId)}
                              title="Remove member"
                            >
                              &times;
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Project Details Modal */}
      {showEditProjectModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Edit Project Settings</h3>
              <button className="close-btn" onClick={() => setShowEditProjectModal(false)}>&times;</button>
            </div>
            {projectError && <div className="alert">{projectError}</div>}
            <form onSubmit={handleUpdateProject}>
              <div className="form-group">
                <label htmlFor="editProjName">Project Name</label>
                <input
                  id="editProjName"
                  type="text"
                  className="form-control"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="editProjDesc">Description</label>
                <textarea
                  id="editProjDesc"
                  className="form-control"
                  rows={3}
                  value={projectDesc}
                  onChange={(e) => setProjectDesc(e.target.value)}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditProjectModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {showMemberModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Invite Member</h3>
              <button className="close-btn" onClick={() => { setShowMemberModal(false); setMemberError(''); }}>&times;</button>
            </div>
            {memberError && <div className="alert">{memberError}</div>}
            <form onSubmit={handleAddMember}>
              <div className="form-group">
                <label htmlFor="memberEmail">User Email Address</label>
                <input
                  id="memberEmail"
                  type="email"
                  className="form-control"
                  placeholder="Enter exact email address"
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="memberRole">Project Role</label>
                <select
                  id="memberRole"
                  className="form-control"
                  value={newMemberRole}
                  onChange={(e) => setNewMemberRole(e.target.value as any)}
                >
                  <option value="MEMBER">Member (Read & Edit tasks)</option>
                  <option value="ADMIN">Admin (Manage members & settings)</option>
                </select>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowMemberModal(false); setMemberError(''); }}>
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Add Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task Create/Edit Modal */}
      {showTaskModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{selectedTask ? 'Edit Task Details' : 'Create New Task'}</h3>
              <button className="close-btn" onClick={() => setShowTaskModal(false)}>&times;</button>
            </div>
            {taskError && <div className="alert">{taskError}</div>}
            <form onSubmit={handleSaveTask}>
              <div className="form-group">
                <label htmlFor="taskTitle">Task Title</label>
                <input
                  id="taskTitle"
                  type="text"
                  className="form-control"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="taskDesc">Description</label>
                <textarea
                  id="taskDesc"
                  className="form-control"
                  rows={3}
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div className="form-group">
                  <label htmlFor="taskStatus">Status</label>
                  <select
                    id="taskStatus"
                    className="form-control"
                    value={taskStatus}
                    onChange={(e) => setTaskStatus(e.target.value as any)}
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="IN_REVIEW">In Review</option>
                    <option value="DONE">Done</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="taskPriority">Priority</label>
                  <select
                    id="taskPriority"
                    className="form-control"
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as any)}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div className="form-group">
                  <label htmlFor="taskAssignee">Assignee</label>
                  <select
                    id="taskAssignee"
                    className="form-control"
                    value={taskAssigneeId}
                    onChange={(e) => setTaskAssigneeId(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    <option value={project.owner.id}>{project.owner.name} (Owner)</option>
                    {project.members
                      .filter(m => m.userId !== project.ownerId)
                      .map(m => (
                        <option key={m.userId} value={m.userId}>
                          {m.user.name} ({m.user.email})
                        </option>
                      ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="taskDueDate">Due Date</label>
                  <input
                    id="taskDueDate"
                    type="date"
                    className="form-control"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                  />
                </div>
              </div>
              
              <div className="modal-footer" style={{ justifyContent: 'space-between', display: 'flex' }}>
                <div>
                  {selectedTask && (isAdmin || selectedTask.creatorId === user?.id) && (
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => handleDeleteTask(selectedTask.id)}
                    >
                      Delete Task
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn">
                    {selectedTask ? 'Save Changes' : 'Create Task'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
