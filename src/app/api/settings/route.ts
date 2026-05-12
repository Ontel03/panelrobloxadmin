import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/jwt';
import { db } from '@/lib/store-memory';

export async function GET() {
  try {
    const session = await getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const settings = await db.setting.findMany();
    
    // Convert to object
    const settingsObj: Record<string, string> = {};
    for (const setting of settings) {
      settingsObj[setting.key] = setting.value;
    }

    return NextResponse.json({
      settings: settingsObj,
      config: {
        universeId: process.env.UNIVERSE_ID || '',
        placeId: process.env.PLACE_ID || '',
        hasApiKey: !!process.env.ROBLOX_API_KEY,
      },
    });
  } catch (error) {
    console.error('Get settings error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { key, value } = body;

    if (!key || value === undefined) {
      return NextResponse.json(
        { error: 'Key and value are required' },
        { status: 400 }
      );
    }

    // Upsert setting
    const setting = await db.setting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });

    // Create audit log
    await db.auditLog.create({
      adminId: session.adminId,
      action: 'UPDATE_SETTING',
      resource: 'settings',
      resourceId: key,
      details: `New value: ${value}`,
    });

    return NextResponse.json(setting);
  } catch (error) {
    console.error('Update setting error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
