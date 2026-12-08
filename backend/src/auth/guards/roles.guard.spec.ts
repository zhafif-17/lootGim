import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let reflector: { getAllAndOverride: jest.Mock };
  let guard: RolesGuard;

  const createContext = (user?: { role: Role }): ExecutionContext =>
    ({
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    reflector = { getAllAndOverride: jest.fn() };
    guard = new RolesGuard(reflector as unknown as Reflector);
  });

  it('allows access when no roles metadata is defined', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    expect(guard.canActivate(createContext())).toBe(true);
  });

  it('throws UnauthorizedException when user is missing', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.SELLER]);
    expect(() => guard.canActivate(createContext(undefined))).toThrow(
      UnauthorizedException,
    );
  });

  it('throws ForbiddenException when role does not match', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.ADMIN]);
    expect(() => guard.canActivate(createContext({ role: Role.SELLER }))).toThrow(
      ForbiddenException,
    );
  });

  it('allows access when user role matches required role', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.SELLER, Role.ADMIN]);
    expect(guard.canActivate(createContext({ role: Role.SELLER }))).toBe(true);
    expect(guard.canActivate(createContext({ role: Role.ADMIN }))).toBe(true);
  });
});
