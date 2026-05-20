import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyToken } from '@/lib/auth';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: projectId } = await params;
    const token = request.cookies.get('token')?.value;
    const payload = verifyToken(token || '');
    if (!payload) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { members: true },
    });

    if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 });

    const isMember = project.members.some(m => m.userId === payload.userId) || project.ownerId === payload.userId;
    if (!isMember) return NextResponse.json({ error: 'Access denied' }, { status: 403 });

    const members = await prisma.projectMember.findMany({
      where: { projectId },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ members });
  } catch (error) {
    console.error('Get members error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: projectId } = await params;
    const token = request.cookies.get('token')?.value;
    const payload = verifyToken(token || '');
    if (!payload) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { members: true },
    });

    if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 });

    const memberRecord = project.members.find(m => m.userId === payload.userId);
    const isAdmin = project.ownerId === payload.userId || memberRecord?.role === 'ADMIN';
    if (!isAdmin) return NextResponse.json({ error: 'Only admins can add members' }, { status: 403 });

    const { email, role } = await request.json();
    if (!email) return NextResponse.json({ error: 'Email is required' }, { status: 400 });

    const targetUser = await prisma.user.findUnique({ where: { email } });
    if (!targetUser) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const alreadyMember = project.members.some(m => m.userId === targetUser.id);
    if (alreadyMember) return NextResponse.json({ error: 'User is already a project member' }, { status: 400 });

    const newMember = await prisma.projectMember.create({
      data: {
        projectId,
        userId: targetUser.id,
        role: role === 'ADMIN' ? 'ADMIN' : 'MEMBER',
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ member: newMember }, { status: 201 });
  } catch (error) {
    console.error('Add member error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: projectId } = await params;
    const token = request.cookies.get('token')?.value;
    const payload = verifyToken(token || '');
    if (!payload) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { members: true },
    });

    if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 });

    const memberRecord = project.members.find(m => m.userId === payload.userId);
    const isAdmin = project.ownerId === payload.userId || memberRecord?.role === 'ADMIN';
    if (!isAdmin) return NextResponse.json({ error: 'Only admins can remove members' }, { status: 403 });

    const { userId } = await request.json();
    if (!userId) return NextResponse.json({ error: 'User ID is required' }, { status: 400 });

    if (userId === project.ownerId) {
      return NextResponse.json({ error: 'Cannot remove the project owner' }, { status: 400 });
    }

    const membership = project.members.find(m => m.userId === userId);
    if (!membership) return NextResponse.json({ error: 'User is not a member of this project' }, { status: 404 });

    await prisma.projectMember.delete({ where: { id: membership.id } });

    // Also unassign tasks for this user in this project
    await prisma.task.updateMany({
      where: { projectId, assigneeId: userId },
      data: { assigneeId: null },
    });

    return NextResponse.json({ message: 'Member removed successfully' });
  } catch (error) {
    console.error('Remove member error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
