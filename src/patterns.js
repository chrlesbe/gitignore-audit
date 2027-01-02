// Each pattern is tested against the file name, not the full path.
// "*" matches any run of characters. Matching ignores case.
export const patterns = [
  { pattern: '.env', reason: 'environment file' },
  { pattern: '.env.local', reason: 'environment file' },
  { pattern: '.env.*.local', reason: 'environment file' },
  { pattern: '.env.development', reason: 'environment file' },
  { pattern: '.env.production', reason: 'environment file' },
  { pattern: '.env.staging', reason: 'environment file' },
  { pattern: '*.pem', reason: 'PEM key or certificate' },
  { pattern: '*.key', reason: 'private key' },
  { pattern: 'id_rsa', reason: 'SSH private key' },
  { pattern: 'id_ed25519', reason: 'SSH private key' },
  { pattern: 'id_ecdsa', reason: 'SSH private key' },
  { pattern: 'id_dsa', reason: 'SSH private key' },
  { pattern: 'credentials.json', reason: 'API credentials' },
  { pattern: '*.p12', reason: 'PKCS#12 key store' },
  { pattern: 'service-account*.json', reason: 'cloud service account key' },
  { pattern: '.netrc', reason: 'network login credentials' },
  { pattern: '.pgpass', reason: 'PostgreSQL passwords' },
  { pattern: '.pypirc', reason: 'Python package upload credentials' },
];
