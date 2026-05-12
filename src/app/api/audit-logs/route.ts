import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/jwt';
import { db } from '@/lib/store-memory';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const action = searchParams.get('action') || undefined;
    const resource = searchParams.get('resource') || undefined;

    const skip = (page - 1) * limit;

    const where: { action?: string; resource?: string } = {};
    
    if (action && action !== 'all') {
      where.action = action;
    }
    
    if (resource && resource !== 'all') {
      where.resource = resource;
    }

    const [logs, total] = await Promise.all([
      db.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.auditLog.count({ where }),
    ]);

    // Add admin info to logs
    const logsWithAdmin = await Promise.all(
      logs.map(async (log) => {
        const admin = await db.admin.findUnique({ id: log.adminId });
        return {
          ...log,
          admin: admin ? {
            id: admin.id,
            email: admin.email,
            name: admin.name,
          } : null,
        };
      })
    );

    return NextResponse.json({
      logs: logsWithAdmin,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
