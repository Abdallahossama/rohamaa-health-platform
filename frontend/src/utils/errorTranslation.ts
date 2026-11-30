import { TFunction } from "i18next";

/**
 * Translates backend error messages to user-friendly localized messages
 * @param errorMessage - The error message from the backend
 * @param t - The translation function from i18next
 * @param data - Optional data for interpolation (e.g., waitingNumber)
 * @returns Translated error message
 */
export function translateError(
  errorMessage: string,
  t: TFunction,
  data?: Record<string, any>
): string {
  // Check if the error message is a translation key
  const errorKey = `patient.errors.${errorMessage}`;
  
  // Try to translate the error key
  let translated = t(errorKey, data || {});
  
  // If translation exists and is different from the key
  if (translated !== errorKey) {
    // Fallback: If interpolation failed (contains {{variable}}), manually replace
    if (data && translated.includes('{{')) {
      Object.keys(data).forEach(key => {
        const doubleBreacePattern = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
        const singleBreacePattern = new RegExp(`\\{${key}\\}`, 'g');
        translated = translated.replace(doubleBreacePattern, String(data[key]));
        translated = translated.replace(singleBreacePattern, String(data[key]));
      });
      console.warn('[translateError] Interpolation fallback used for:', errorKey);
    }
    return translated;
  }
  
  // Otherwise, return the original message
  return errorMessage;
}
