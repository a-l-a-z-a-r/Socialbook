import { Injectable } from '@nestjs/common';
import * as https from 'https';
import type { IncomingHttpHeaders } from 'http';

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  refresh_expires_in?: number;
  token_type?: string;
  scope?: string;
};

@Injectable()
export class KeycloakAuthService {
  private tokenUrl?: URL;
  private clientId?: string;
  private logoutUrl?: URL;

  private loadConfig() {
    if (this.tokenUrl && this.clientId) {
      return;
    }

    const url = process.env.KEYCLOAK_URL;
    const realm = process.env.KEYCLOAK_REALM || 'myapp';
    const clientId = process.env.KEYCLOAK_PUBLIC_CLIENT_ID;

    if (!url || !clientId) {
      throw new Error('Keycloak public client is not configured');
    }

    this.clientId = clientId;
    this.tokenUrl = new URL(`${url}/realms/${realm}/protocol/openid-connect/token`);
    this.logoutUrl = new URL(`${url}/realms/${realm}/protocol/openid-connect/logout`);
  }

  async loginWithPassword(username: string, password: string): Promise<TokenResponse> {
    this.loadConfig();

    const params = new URLSearchParams({
      grant_type: 'password',
      client_id: this.clientId!,
      username,
      password,
    });

    const result = await this.request(
      'POST',
      this.tokenUrl!,
      { 'Content-Type': 'application/x-www-form-urlencoded' },
      params.toString(),
    );

    if (result.status < 200 || result.status >= 300) {
      const detail = result.body || 'Keycloak login failed';
      const error = new Error(detail);
      (error as any).status = result.status;
      throw error;
    }

    return JSON.parse(result.body || '{}') as TokenResponse;
  }

  async refresh(refreshToken: string): Promise<TokenResponse> {
    this.loadConfig();

    const params = new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: this.clientId!,
      refresh_token: refreshToken,
    });

    const result = await this.request(
      'POST',
      this.tokenUrl!,
      { 'Content-Type': 'application/x-www-form-urlencoded' },
      params.toString(),
    );

    if (result.status < 200 || result.status >= 300) {
      const error = new Error(result.body || 'Session refresh failed');
      (error as any).status = result.status === 400 ? 401 : result.status;
      throw error;
    }

    return JSON.parse(result.body || '{}') as TokenResponse;
  }

  async logout(refreshToken: string): Promise<void> {
    this.loadConfig();

    const params = new URLSearchParams({
      client_id: this.clientId!,
      refresh_token: refreshToken,
    });

    const result = await this.request(
      'POST',
      this.logoutUrl!,
      { 'Content-Type': 'application/x-www-form-urlencoded' },
      params.toString(),
    );

    if (result.status < 200 || result.status >= 300) {
      const error = new Error(result.body || 'Logout failed');
      (error as any).status = result.status;
      throw error;
    }
  }

  private request(
    method: string,
    url: URL,
    headers: Record<string, string>,
    body?: string,
  ) {
    return new Promise<{ status: number; body: string; headers: IncomingHttpHeaders }>(
      (resolve, reject) => {
        const req = https.request(
          url,
          { method, headers },
          (res) => {
            const chunks: Buffer[] = [];
            res.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
            res.on('end', () => {
              resolve({
                status: res.statusCode || 0,
                body: Buffer.concat(chunks).toString('utf8'),
                headers: res.headers,
              });
            });
          },
        );

        req.on('error', reject);
        if (body) {
          req.write(body);
        }
        req.end();
      },
    );
  }
}
