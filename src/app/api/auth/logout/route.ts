import { NextResponse } from 'next/server';
import { clearAuthCookie, getSession } from '@/lib/jwt';
import { db } from '@/lib/store-memory';

export async function POST() {
  try {
    const session = await getSession();
    
    if (session) {
      // Create audit log
      await db.auditLog.create({
        adminId: session.adminId,
        action: 'LOGOUT',
        resource: 'auth',
      });
    }
    
    await clearAuthCookie();
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json({ success: true });
  }
}
