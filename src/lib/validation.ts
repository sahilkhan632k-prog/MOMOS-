/** Clean customer name text (strips control chars and caps length) */
export function sanitizeCustomerName(raw: string): string {
  return raw.replace(/[\u0000-\u001F\u007F<>]/g, "").trim().slice(0, 60);
}

/** Keep only digits and limit to 10 characters while typing */
export function normalizePhoneInput(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 10);
}

/** Optional 10-digit Indian mobile validation (empty string is allowed) */
export function validateOptionalPhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 0) return null;
  if (digits.length !== 10) {
    return "Enter a valid 10-digit mobile number or leave it blank.";
  }
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return "Indian mobile numbers start with 6, 7, 8, or 9.";
  }
  return null;
}
