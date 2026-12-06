import { getCurrentUserId } from './user-id.decorator';

describe('CurrentUserId', () => {
  it('should read the user id from request.user.id first', () => {
    const result = getCurrentUserId({
      user: { id: 'user-id', sub: 'jwt-sub' },
    });

    expect(result).toBe('user-id');
  });

  it('should fall back to request.user.sub', () => {
    const result = getCurrentUserId({ user: { sub: 'jwt-sub' } });

    expect(result).toBe('jwt-sub');
  });

  it('should return undefined when the user id is missing', () => {
    const result = getCurrentUserId({ user: {} });

    expect(result).toBeUndefined();
  });
});
