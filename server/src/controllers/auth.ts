import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../services/db';
import { AuthenticatedRequest } from '../middleware/auth';
import { z } from 'zod';
import { logger } from '../utils/logger';

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_parksense_aktu_2026_safe';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  // Public registration may only self-assign STUDENT or FACULTY.
  // GUARD/ADMIN accounts are provisioned via seed or OTP flows only.
  role: z.enum(['STUDENT', 'FACULTY']).optional(),
  vehicleNo: z.string().optional(),
});

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validatedData = registerSchema.parse(req.body);
    const { name, email, password, role, vehicleNo } = validatedData;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists.' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: role || 'STUDENT',
        vehicleNo: vehicleNo || null,
      },
    });

    // Generate token
    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Set cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      sameSite: 'lax',
    });

    logger.info(`User registered successfully: ${email}`);

    return res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        vehicleNo: user.vehicleNo,
      },
    });
  } catch (error: any) {
    next(error);
  }
};

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Generate token
    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Set cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: 'lax',
    });

    logger.info(`User logged in: ${email}`);
    
    return res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        vehicleNo: user.vehicleNo,
      },
    });
  } catch (error: any) {
    next(error);
  }
};

export const getMe = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated.' });
    }

    // Support mock or guest user profiles directly without DB hit
    if (req.user.id.startsWith('mock_') || req.user.id.startsWith('guest_')) {
      return res.json({
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        vehicleNo: req.user.role === 'STUDENT' ? 'UP32AB1234' : null,
        createdAt: new Date().toISOString(),
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        vehicleNo: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    return res.json(user);
  } catch (error: any) {
    console.error('getMe error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
};

export const updateProfile = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated.' });
    }

    const { name, vehicleNo } = req.body;

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        name: name !== undefined ? name : undefined,
        vehicleNo: vehicleNo !== undefined ? (vehicleNo ? vehicleNo.trim().toUpperCase() : null) : undefined,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        vehicleNo: true,
        createdAt: true,
      },
    });

    return res.json(user);
  } catch (error: any) {
    console.error('updateProfile error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
};

export const logout = async (req: Request, res: Response) => {
  res.clearCookie('token');
  return res.json({ message: 'Logged out successfully' });
};

export const googleLogin = async (req: Request, res: Response) => {
  try {
    const { token, profile } = req.body;
    
    let email = '';
    let name = '';
    let role = 'STUDENT';
    
    if (token) {
      // Real Google OAuth Verification Flow
      try {
        const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${token}`);
        if (!verifyRes.ok) {
          return res.status(400).json({ error: 'Invalid Google ID token.' });
        }
        const data: any = await verifyRes.json();
        
        // Ensure client ID matches if configured
        const googleClientId = process.env.GOOGLE_CLIENT_ID;
        if (googleClientId && data.aud !== googleClientId) {
          return res.status(400).json({ error: 'Audience mismatch. Invalid Client ID.' });
        }
        
        email = data.email;
        name = data.name || data.given_name || 'Google User';
      } catch (err: any) {
        console.error('Error verifying Google Token:', err);
        return res.status(400).json({ error: 'Google verification service failed.' });
      }
    } else if (profile) {
      // Developer Mode Simulator Flow — allowed in production only when explicitly enabled
      if (process.env.NODE_ENV === 'production' && process.env.ALLOW_GOOGLE_SIMULATOR !== 'true') {
        return res.status(400).json({ error: 'Simulator login not allowed in production.' });
      }
      email = profile.email;
      name = profile.name || 'Google User';
      role = profile.role || 'STUDENT';
    } else {
      return res.status(400).json({ error: 'Google authentication details are missing.' });
    }

    if (!email) {
      return res.status(400).json({ error: 'Email could not be verified from Google account.' });
    }

    // 1. Look up user by email
    let user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      // 2. If user does not exist, automatically register them!
      const randomPassword = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      const hashedPassword = await bcrypt.hash(randomPassword, 10);
      
      // Auto-assign role based on email domain rules:
      if (profile && profile.role) {
        role = profile.role;
      } else if (email.endsWith('@student.college.edu')) {
        role = 'STUDENT';
      } else if (email.endsWith('@faculty.college.edu')) {
        role = 'FACULTY';
      } else if (email.endsWith('@guard.college.edu')) {
        role = 'GUARD';
      } else if (email === 'admin@college.edu' || email === 'director@college.edu' || email.includes('admin')) {
        role = 'ADMIN';
      } else if (email.includes('guard')) {
        role = 'GUARD';
      } else if (email.includes('faculty')) {
        role = 'FACULTY';
      } else {
        role = 'STUDENT';
      }

      user = await prisma.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          role,
          vehicleNo: null,
        },
      });
    }

    // 3. Generate token
    const sessionToken = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // 4. Set Cookie
    res.cookie('token', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      sameSite: 'lax',
    });

    return res.json({
      message: 'Google login successful',
      token: sessionToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        vehicleNo: user.vehicleNo,
      },
    });

  } catch (error: any) {
    console.error('Google Sign-In backend error:', error);
    return res.status(500).json({ error: 'Internal server error during Google login.' });
  }
};

export const sendOtp = async (req: Request, res: Response) => {
  try {
    const { phone } = req.body;

    if (!phone || phone.trim().length < 10) {
      return res.status(400).json({ error: 'A valid 10-digit phone number is required.' });
    }

    const cleanPhone = phone.trim().replace(/\s+/g, '');
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    await prisma.otpCode.upsert({
      where: { phone: cleanPhone },
      update: { code, expiresAt, createdAt: new Date() },
      create: { phone: cleanPhone, code, expiresAt },
    });

    console.log(`=========================================`);
    console.log(`[OTP SERVICE] Issued Code for ${cleanPhone}: ${code}`);
    console.log(`=========================================`);

    return res.json({
      message: 'OTP sent successfully',
      phone: cleanPhone,
      otp: code,
    });
  } catch (error: any) {
    console.error('Send OTP error:', error);
    return res.status(500).json({ error: 'Internal server error while sending OTP.' });
  }
};

export const verifyOtp = async (req: Request, res: Response) => {
  try {
    const { phone, code } = req.body;

    if (!phone || !code) {
      return res.status(400).json({ error: 'Phone number and 6-digit OTP code are required.' });
    }

    const cleanPhone = phone.trim().replace(/\s+/g, '');
    const cleanCode = code.trim();

    const otpRecord = await prisma.otpCode.findUnique({
      where: { phone: cleanPhone },
    });

    if (!otpRecord) {
      return res.status(400).json({ error: 'No OTP code found for this phone number. Please request a new one.' });
    }

    if (otpRecord.code !== cleanCode) {
      return res.status(400).json({ error: 'Invalid security code. Please try again.' });
    }

    if (new Date() > otpRecord.expiresAt) {
      return res.status(400).json({ error: 'Security code expired. Please request a new one.' });
    }

    await prisma.otpCode.delete({
      where: { phone: cleanPhone },
    }).catch(() => {});

    let user = await prisma.user.findUnique({
      where: { phone: cleanPhone },
    });

    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      const email = `${cleanPhone}@parksense.in`;
      
      const existingEmail = await prisma.user.findUnique({
        where: { email },
      });

      if (existingEmail) {
        user = await prisma.user.update({
          where: { email },
          data: { phone: cleanPhone },
        });
      } else {
        const randomPassword = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        const hashedPassword = await bcrypt.hash(randomPassword, 10);
        const placeholderName = `Phone User ${cleanPhone.substring(6)}`;

        user = await prisma.user.create({
          data: {
            name: placeholderName,
            email,
            phone: cleanPhone,
            password: hashedPassword,
            role: 'STUDENT',
            vehicleNo: null,
          },
        });
      }
    }

    const sessionToken = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.cookie('token', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: 'lax',
    });

    return res.json({
      message: 'Login successful',
      token: sessionToken,
      isNewUser,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        vehicleNo: user.vehicleNo,
      },
    });

  } catch (error: any) {
    console.error('Verify OTP error:', error);
    return res.status(500).json({ error: 'Internal server error during OTP verification.' });
  }
};

export const guestLogin = async (req: Request, res: Response) => {
  try {
    const uniqueId = Math.random().toString(36).substring(2, 8);
    const email = `guest_${uniqueId}@parksense.in`;
    const name = `Guest Student ${uniqueId.toUpperCase()}`;
    const randomPassword = Math.random().toString(36).substring(2, 15);
    const hashedPassword = await bcrypt.hash(randomPassword, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: 'STUDENT',
        vehicleNo: 'UP32GUEST',
      },
    });

    const sessionToken = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.cookie('token', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: 'lax',
    });

    return res.json({
      message: 'Guest login successful',
      token: sessionToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        vehicleNo: user.vehicleNo,
      },
    });
  } catch (error: any) {
    console.error('Guest Login error (falling back to mock guest):', error);
    const uniqueId = Math.random().toString(36).substring(2, 8);
    const email = `guest_${uniqueId}@parksense.in`;
    const name = `Guest Student ${uniqueId.toUpperCase()}`;
    const sessionToken = jwt.sign(
      { id: `guest_${uniqueId}`, name, email, role: 'STUDENT' },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.cookie('token', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: 'lax',
    });

    return res.json({
      message: 'Guest login successful (offline fallback)',
      token: sessionToken,
      user: {
        id: `guest_${uniqueId}`,
        name,
        email,
        role: 'STUDENT',
        vehicleNo: 'UP32GUEST',
      },
    });
  }
};

