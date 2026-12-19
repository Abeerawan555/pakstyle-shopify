import { NextResponse } from 'next/server';
import { shopifyFetch } from '../../../lib/shopify';
import { handleCart } from '../../../lib/cart-service.mjs';

const cookieName = 'pak_cart_id';

function reply(body, status, cartId) {
  const response = NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
  if (cartId !== undefined) {
    response.cookies.set(cookieName, cartId ?? '', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/api/cart',
      maxAge: cartId ? 60 * 60 * 24 * 10 : 0,
    });
  }
  return response;
}

export async function POST(request) {
  const origin = request.headers.get('origin');
  if (!origin || URL.canParse(origin) === false || new URL(origin).host !== request.headers.get('host') ||
      request.headers.get('x-pakstyle-cart') !== '1' ||
      !request.headers.get('content-type')?.startsWith('application/json')) {
    return reply({ error: 'INVALID' }, 403);
  }
  if (Number(request.headers.get('content-length')) > 8192) {
    return reply({ error: 'INVALID' }, 413);
  }

  try {
    const input = await request.json();
    const cookie = request.cookies.get(cookieName)?.value;
    const { cart, cartId } = await handleCart(input, cookie, shopifyFetch);
    return reply({ cart }, 200, cartId);
  } catch (error) {
    if (error.code === 'EXPIRED') return reply({ error: 'EXPIRED' }, 409, null);
    if (error instanceof SyntaxError) return reply({ error: 'INVALID' }, 400);
    if (['INVALID', 'USER', 'UNAVAILABLE'].includes(error.code)) {
      return reply({ error: error.code }, 422);
    }
    return reply({ error: 'FAILED' }, 502);
  }
}
