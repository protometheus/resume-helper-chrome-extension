export const EXPECTED_EXTENSION_ID = 'hplmfekkgbifcdnghiplkfjbafalnegb';

export function isPlaceholderClientId(clientId) {
  return typeof clientId !== 'string' || clientId === '' || clientId.includes('REPLACE_ME');
}
