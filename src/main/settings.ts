/**
 * App settings saved in userData/settings.json. Today that is only the user's Anthropic API key.
 *
 * The key is encrypted with Electron's safeStorage, which on macOS uses a secret kept in the
 * Keychain. The JSON file only ever holds the encrypted bytes (as base64), so copying the file
 * to another machine or account does not reveal the key.
 * Only call these after the app is ready; safeStorage is not available before that.
 */
import { app, safeStorage } from 'electron';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Settings = { apiKey?: string };

const settingsPath = (): string => join(app.getPath('userData'), 'settings.json');

function readSettings(): Settings {
  return existsSync(settingsPath()) ? JSON.parse(readFileSync(settingsPath(), 'utf8')) : {};
}

/**
 * Encrypts the API key and saves it to settings.json, replacing any saved key.
 * @param key - The user's Anthropic API key.
 */
export function saveApiKey(key: string): void {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Secure storage is not available');
  const encrypted = safeStorage.encryptString(key.trim()).toString('base64');
  writeFileSync(settingsPath(), JSON.stringify({ ...readSettings(), apiKey: encrypted }));
}

/**
 * Reads and decrypts the saved API key.
 * @returns The key, or undefined if none is saved or it can no longer be decrypted.
 */
export function loadApiKey(): string | undefined {
  const { apiKey } = readSettings();
  if (!apiKey) return undefined;
  try {
    return safeStorage.decryptString(Buffer.from(apiKey, 'base64'));
  } catch {
    return undefined; // e.g. the Keychain secret was reset; the user can enter the key again
  }
}
