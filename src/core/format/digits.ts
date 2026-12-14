/** Digit and separator conversion — never Intl (Android v1.0 §12). */
const PERSIAN_ZERO = 0x06f0;
const ARABIC_ZERO = 0x0660;

/** Latin 0–9 → Persian ۰–۹ when `persian`; text otherwise unchanged. Display only. */
export function localize(text: string, persian: boolean): string {
  if (!persian) return text;
  return text.replace(/[0-9]/g, (d) => String.fromCharCode(PERSIAN_ZERO + Number(d)));
}

/** Persian and Arabic-Indic digits → Latin; everything else unchanged. */
export function toLatin(text: string): string {
  return text.replace(/[۰-۹٠-٩]/g, (c) => {
    const code = c.charCodeAt(0);
    return String(code >= PERSIAN_ZERO ? code - PERSIAN_ZERO : code - ARABIC_ZERO);
  });
}

/** Version text (Android v1.4 Y4): Persian replaces "." with «٫» after digit localization. */
export function versionText(version: string, persian: boolean): string {
  return persian ? localize(version, true).replace(/\./g, '٫') : version;
}
