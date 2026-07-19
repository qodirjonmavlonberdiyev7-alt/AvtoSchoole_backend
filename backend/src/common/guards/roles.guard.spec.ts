import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@avtoschoole/shared';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  const i18n = { t: (key: string) => key } as any;

  function makeContext(user: { role: Role } | undefined): ExecutionContext {
    return {
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as unknown as ExecutionContext;
  }

  it('allows access when no roles are required', () => {
    const reflector = { getAllAndOverride: () => undefined } as unknown as Reflector;
    const guard = new RolesGuard(reflector, i18n);
    expect(guard.canActivate(makeContext({ role: Role.STUDENT }))).toBe(true);
  });

  it('allows access when the user has one of the required roles', () => {
    const reflector = { getAllAndOverride: () => [Role.TEACHER] } as unknown as Reflector;
    const guard = new RolesGuard(reflector, i18n);
    expect(guard.canActivate(makeContext({ role: Role.TEACHER }))).toBe(true);
  });

  it('denies access when role is not permitted', () => {
    const reflector = { getAllAndOverride: () => [Role.TEACHER] } as unknown as Reflector;
    const guard = new RolesGuard(reflector, i18n);
    expect(() => guard.canActivate(makeContext({ role: Role.STUDENT }))).toThrow(ForbiddenException);
  });
});
