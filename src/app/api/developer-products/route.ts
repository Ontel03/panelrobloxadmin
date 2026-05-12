import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/jwt';
import { db } from '@/lib/store-memory';
import {
  listDeveloperProducts,
  createDeveloperProduct,
  updateDeveloperProduct,
  deleteDeveloperProduct,
} from '@/lib/roblox-api';

export async function GET() {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check if API is configured
    if (!process.env.ROBLOX_API_KEY || !process.env.UNIVERSE_ID) {
      // Return mock products for demo
      const mockProducts = [
        {
          productId: 'prod_1',
          name: '100 Coins',
          description: 'Get 100 coins instantly',
          priceInRobux: 10,
          isForSale: true,
        },
        {
          productId: 'prod_2',
          name: '500 Coins',
          description: 'Get 500 coins instantly',
          priceInRobux: 45,
          isForSale: true,
        },
        {
          productId: 'prod_3',
          name: 'VIP Pass',
          description: 'Unlock VIP features and exclusive items',
          priceInRobux: 150,
          isForSale: true,
        },
        {
          productId: 'prod_4',
          name: 'Starter Pack',
          description: 'Get started with 1000 coins and 50 gems',
          priceInRobux: 100,
          isForSale: true,
        },
        {
          productId: 'prod_5',
          name: 'Double XP (1 Hour)',
          description: 'Double your XP gain for 1 hour',
          priceInRobux: 25,
          isForSale: true,
        },
      ];

      return NextResponse.json({
        developerProducts: mockProducts,
      });
    }

    const products = await listDeveloperProducts();

    // Create audit log
    await db.auditLog.create({
      adminId: session.adminId,
      action: 'LIST_PRODUCTS',
      resource: 'developer-products',
    });

    return NextResponse.json({ developerProducts: products });
  } catch (error) {
    console.error('List products error:', error);
    return NextResponse.json(
      { error: 'Failed to list products' },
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
    const { name, description, priceInRobux, isForSale } = body;

    if (!name || priceInRobux === undefined) {
      return NextResponse.json(
        { error: 'Name and price are required' },
        { status: 400 }
      );
    }

    // Check if API is configured
    if (!process.env.ROBLOX_API_KEY || !process.env.UNIVERSE_ID) {
      return NextResponse.json({
        success: true,
        product: {
          productId: `prod_${Date.now()}`,
          name,
          description: description || '',
          priceInRobux,
          isForSale: isForSale ?? true,
        },
        message: 'Product created (demo mode)',
      });
    }

    const product = await createDeveloperProduct(
      name,
      priceInRobux,
      description || '',
      isForSale ?? true
    );

    // Create audit log
    await db.auditLog.create({
      adminId: session.adminId,
      action: 'CREATE_PRODUCT',
      resource: 'developer-products',
      details: `Name: ${name}, Price: ${priceInRobux} Robux`,
    });

    return NextResponse.json({
      success: true,
      product,
    });
  } catch (error) {
    console.error('Create product error:', error);
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { productId, name, description, priceInRobux, isForSale } = body;

    if (!productId) {
      return NextResponse.json(
        { error: 'Product ID is required' },
        { status: 400 }
      );
    }

    // Check if API is configured
    if (!process.env.ROBLOX_API_KEY || !process.env.UNIVERSE_ID) {
      return NextResponse.json({
        success: true,
        message: 'Product updated (demo mode)',
      });
    }

    const success = await updateDeveloperProduct(
      productId,
      name,
      priceInRobux,
      description,
      isForSale
    );

    // Create audit log
    await db.auditLog.create({
      adminId: session.adminId,
      action: 'UPDATE_PRODUCT',
      resource: 'developer-products',
      resourceId: productId,
      details: `Name: ${name}, Price: ${priceInRobux} Robux`,
    });

    return NextResponse.json({ success });
  } catch (error) {
    console.error('Update product error:', error);
    return NextResponse.json(
      { error: 'Failed to update product' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const productId = searchParams.get('productId');

    if (!productId) {
      return NextResponse.json(
        { error: 'Product ID is required' },
        { status: 400 }
      );
    }

    // Check if API is configured
    if (!process.env.ROBLOX_API_KEY || !process.env.UNIVERSE_ID) {
      return NextResponse.json({
        success: true,
        message: 'Product deleted (demo mode)',
      });
    }

    const success = await deleteDeveloperProduct(productId);

    // Create audit log
    await db.auditLog.create({
      adminId: session.adminId,
      action: 'DELETE_PRODUCT',
      resource: 'developer-products',
      resourceId: productId,
    });

    return NextResponse.json({ success });
  } catch (error) {
    console.error('Delete product error:', error);
    return NextResponse.json(
      { error: 'Failed to delete product' },
      { status: 500 }
    );
  }
}
