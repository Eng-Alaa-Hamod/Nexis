import sodium from 'libsodium-wrappers';

export async function initSodium() {
  await sodium.ready;
}

export function encryptMsg(plainText, keyBase64) {
  const key = sodium.from_base64(keyBase64);
  const nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
  const cipher = sodium.crypto_secretbox_easy(plainText, nonce, key);
  return `enc:s1:${sodium.to_base64(nonce)}:${sodium.to_base64(cipher)}`;
}

export function decryptMsg(content, keyBase64) {
  if (!content?.startsWith('enc:s1:')) return content;
  const [, , nonceB64, cipherB64] = content.split(':');
  const key = sodium.from_base64(keyBase64);
  return sodium.crypto_secretbox_open_easy(
    sodium.from_base64(cipherB64),
    sodium.from_base64(nonceB64),
    key,
    'text'
  );
}
