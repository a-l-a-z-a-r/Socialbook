import { KeycloakAuthService } from '../auth/keycloak-auth.service';

describe('KeycloakAuthService', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('throws when keycloak config is missing', async () => {
    delete process.env.KEYCLOAK_URL;
    delete process.env.KEYCLOAK_PUBLIC_CLIENT_ID;
    const service = new KeycloakAuthService();

    await expect(service.loginWithPassword('user', 'pass')).rejects.toThrow(
      'Keycloak public client is not configured',
    );
  });

  it('throws when login fails', async () => {
    process.env.KEYCLOAK_URL = 'https://keycloak.local';
    process.env.KEYCLOAK_PUBLIC_CLIENT_ID = 'web';
    const service = new KeycloakAuthService();
    jest
      .spyOn(service as any, 'request')
      .mockResolvedValue({ status: 401, body: 'nope', headers: {} });

    await expect(service.loginWithPassword('user', 'pass')).rejects.toMatchObject({
      message: 'nope',
      status: 401,
    });
  });

  it('returns token payload on success', async () => {
    process.env.KEYCLOAK_URL = 'https://keycloak.local';
    process.env.KEYCLOAK_PUBLIC_CLIENT_ID = 'web';
    const service = new KeycloakAuthService();
    jest
      .spyOn(service as any, 'request')
      .mockResolvedValue({ status: 200, body: '{"access_token":"token"}', headers: {} });

    await expect(service.loginWithPassword('user', 'pass')).resolves.toEqual({
      access_token: 'token',
    });
  });

  describe('refresh', () => {
    beforeEach(() => {
      process.env.KEYCLOAK_URL = 'https://keycloak.local';
      process.env.KEYCLOAK_PUBLIC_CLIENT_ID = 'web';
    });

    it('exchanges a refresh token for new tokens', async () => {
      const service = new KeycloakAuthService();
      const request = jest
        .spyOn(service as any, 'request')
        .mockResolvedValue({ status: 200, body: '{"access_token":"next","refresh_token":"r2"}', headers: {} });

      await expect(service.refresh('r1')).resolves.toEqual({ access_token: 'next', refresh_token: 'r2' });
      const [method, url, , body] = request.mock.calls[0] as [string, URL, unknown, string];
      expect(method).toBe('POST');
      expect(url.toString()).toBe('https://keycloak.local/realms/myapp/protocol/openid-connect/token');
      expect(body).toContain('grant_type=refresh_token');
      expect(body).toContain('refresh_token=r1');
    });

    it('maps an invalid refresh token to 401', async () => {
      const service = new KeycloakAuthService();
      jest
        .spyOn(service as any, 'request')
        .mockResolvedValue({ status: 400, body: 'invalid_grant', headers: {} });

      await expect(service.refresh('expired')).rejects.toMatchObject({ status: 401 });
    });
  });

  describe('logout', () => {
    it('posts the refresh token to the logout endpoint', async () => {
      process.env.KEYCLOAK_URL = 'https://keycloak.local';
      process.env.KEYCLOAK_PUBLIC_CLIENT_ID = 'web';
      const service = new KeycloakAuthService();
      const request = jest
        .spyOn(service as any, 'request')
        .mockResolvedValue({ status: 204, body: '', headers: {} });

      await expect(service.logout('r1')).resolves.toBeUndefined();
      const [, url, , body] = request.mock.calls[0] as [string, URL, unknown, string];
      expect(url.toString()).toBe('https://keycloak.local/realms/myapp/protocol/openid-connect/logout');
      expect(body).toContain('refresh_token=r1');
    });
  });
});
