import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { timingSafeStringEqual, verifyTotpCode } from '@/lib/totp';

export const runtime = 'nodejs';

const SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'v3ry_s3cur3_s3cr3t');

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // STEP 2: Verify PIN + 2FA TOTP code using the short-lived challenge token
    if (body.challengeToken) {
      const { challengeToken, pin, totpCode } = body;

      const expectedPin = process.env.ADMIN_LOGIN_PIN?.trim();
      const totpSecret = process.env.ADMIN_TOTP_SECRET?.trim();

      if (!expectedPin || !totpSecret) {
        return NextResponse.json(
          { error: 'Admin 2FA / PIN is not configured on the server.' },
          { status: 503 }
        );
      }

      let userId: number;
      try {
        const { payload } = await jwtVerify(challengeToken, SECRET);
        if (payload.purpose !== 'admin_2fa_challenge' || !payload.sub) {
          return NextResponse.json({ error: 'Invalid or expired verification session.' }, { status: 401 });
        }
        userId = parseInt(payload.sub as string, 10);
        if (Number.isNaN(userId)) {
          return NextResponse.json({ error: 'Invalid verification session.' }, { status: 401 });
        }
      } catch {
        return NextResponse.json(
          { error: 'Verification session expired. Please log in again.' },
          { status: 401 }
        );
      }

      const pinStr = typeof pin === 'string' ? pin.trim() : '';
      const codeStr = typeof totpCode === 'string' ? totpCode.trim() : '';

      const pinValid = pinStr.length > 0 && timingSafeStringEqual(pinStr, expectedPin);
      const totpValid = codeStr.length > 0 && verifyTotpCode(totpSecret, codeStr, 1);

      if (!pinValid || !totpValid) {
        return NextResponse.json({ error: 'Invalid PIN or 2FA code' }, { status: 401 });
      }

      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) {
        return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
      }

      const token = await new SignJWT({
        sub: user.id.toString(),
        role: user.role,
        permissions: user.permissions,
        mfaVerified: true,
      })
        .setProtectedHeader({ alg: 'HS256' })
        .setExpirationTime('5m')
        .sign(SECRET);

      const response = NextResponse.json({ success: true });
      response.cookies.set('adminToken', token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 5,
        path: '/',
      });

      return response;
    }

    // STEP 1: Verify email + password, then require PIN + 2FA
    const { email, password } = body;
    if (!email || !password) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const userCount = await prisma.user.count();
    if (userCount === 0) {
      const hashedPassword = await bcrypt.hash('AnnLight2026', 10);
      await prisma.user.create({
        data: {
          email: 'admin@annlights.com',
          password: hashedPassword,
          role: 'SUPERADMIN',
          permissions: JSON.stringify(['overview', 'leads', 'projects', 'products', 'settings', 'security', 'users']),
        },
      });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });

    const challengeToken = await new SignJWT({
      sub: user.id.toString(),
      purpose: 'admin_2fa_challenge',
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('5m')
      .sign(SECRET);

    return NextResponse.json({
      requiresVerification: true,
      challengeToken,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
