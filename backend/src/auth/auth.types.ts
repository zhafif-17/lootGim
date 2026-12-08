import { Role } from '@prisma/client';

export interface JwtPayload {
  sub: number;
  email: string;
  role: Role;
  sellerId?: number;
  affiliateId?: number;
}

export interface AuthenticatedUser {
  userId: number;
  email: string;
  role: Role;
  sellerId?: number;
  affiliateId?: number;
}
