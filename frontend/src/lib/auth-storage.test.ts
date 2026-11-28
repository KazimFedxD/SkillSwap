import { decodeJwtUser, isTokenExpired } from './auth-storage.ts';

function toBase64Url(obj: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function expectEqual<T>(actual: T, expected: T, label: string): void {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

const futureExp = Math.floor(Date.now() / 1000) + 3600;
const pastExp = Math.floor(Date.now() / 1000) - 60;

const fakeToken = [
  toBase64Url({ alg: 'HS512', typ: 'JWT' }),
  toBase64Url({
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier': '42',
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name': 'Kazim Abbās',
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress': 'kazim@skillswap.local',
    'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': 'Admin',
    exp: futureExp,
  }),
  'signature_stub',
].join('.');

const decoded = decodeJwtUser(fakeToken);
if (!decoded) {
  throw new Error('Expected valid ASP.NET JWT payload to decode');
}
expectEqual(decoded.id, '42', 'id');
expectEqual(decoded.username, 'Kazim Abbās', 'username');
expectEqual(decoded.email, 'kazim@skillswap.local', 'email');
expectEqual(decoded.role, 'Admin', 'role');
expectEqual(decoded.exp, futureExp, 'exp');

expectEqual(isTokenExpired(futureExp), false, 'future token not expired');
expectEqual(isTokenExpired(pastExp), true, 'past token expired');
expectEqual(decodeJwtUser('not-a-jwt'), null, 'invalid token returns null');

console.log('PASS: auth-storage JWT claim decoding and expiry checks');
