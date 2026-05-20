import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyToken } from '@/lib/auth';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const token = request.cookies.get('token')?.value;
    const payload = verifyToken(token || '');
    if (!payload) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        project: { include: { members: true } },
        assignee: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
      },
    });

    if (!task) return NextResponse.json({ error: 'Task not found' }, { status: 404 });

    const isMember = task.project.members.some(m => m.userId === payload.userId) || task.project.ownerId === payload.userId;
    if (!isMember) return NextResponse.json({ error: 'Access denied' }, { status: 403 });

    return NextResponse.json({ task });
  } catch (error) {
    console.error('Get task error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const token = request.cookies.get('token')?.value;
    const payload = verifyToken(token || '');
    if (!payload) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const task = await prisma.task.findUnique({
      where: { id },
      include: { project: { include: { members: true } } },
    });

    if (!task) return NextResponse.json({ error: 'Task not found' }, { status: 404 });

    const isMember = task.project.members.some(m => m.userId === payload.userId) || task.project.ownerId === payload.userId;
    if (!isMember) return NextResponse.json({ error: 'Access denied' }, { status: 403 });

    const { title, description, status, priority, dueDate, assigneeId } = await request.json();

    if (assigneeId) {
      const assigneeExists = task.project.members.some(m => m.userId === assigneeId) || task.project.ownerId === assigneeId;
      if (!assigneeExists) {
        return NextResponse.json({ error: 'Assignee must be a project member' }, { status: 400 });
      }
    }

    const updated = await prisma.task.update({
      where: { id },
      data: {
        ...(title && { title: title.trim() }),
        ...(description !== undefined && { description }),
        ...(status && { status }),
        ...(priority && { priority }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
        ...(assigneeId !== undefined && { assigneeId: assigneeId || null }),
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ task: updated });
  } catch (error) {
    console.error('Update task error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const token = request.cookies.get('token')?.value;
    const payload = verifyToken(token || '');
    if (!payload) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const task = await prisma.task.findUnique({
      where: { id },
      include: { project: { include: { members: true } } },
    });

    if (!task) return NextResponse.json({ error: 'Task not found' }, { status: 404 });

    const memberRecord = task.project.members.find(m => m.userId === payload.userId);
    const isAdmin = task.project.ownerId === payload.userId || memberRecord?.role === 'ADMIN';
    const isCreator = task.creatorId === payload.userId;

    if (!isAdmin && !isCreator) {
      return NextResponse.json({ error: 'Only admins or task creators can delete tasks' }, { status: 403 });
    }

    await prisma.task.delete({ where: { id } });
    return NextResponse.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Delete task error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
