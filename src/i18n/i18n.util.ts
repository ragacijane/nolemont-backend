import { enTranslations } from './translations/en';

export type TranslationArguments = Record<string, unknown>;

const translationsByLocale = {
  en: enTranslations,
} as const;

export type SupportedLocale = keyof typeof translationsByLocale;

export function translate(
  key: string,
  args: TranslationArguments = {},
  locale: SupportedLocale = 'en'
): string {
  const template = getTranslationValue(translationsByLocale[locale], key);

  if (typeof template !== 'string') {
    return key;
  }

  return template.replace(/\{\{(.*?)\}\}/g, (_match, token) => {
    const normalizedToken = String(token).trim();
    const value = getNestedValue(args, normalizedToken);
    return value == null ? `{{${normalizedToken}}}` : String(value);
  });
}

function getTranslationValue(
  translations: Record<string, unknown>,
  key: string
): unknown {
  return key.split('.').reduce<unknown>((currentValue, part) => {
    if (!currentValue || typeof currentValue !== 'object') {
      return undefined;
    }

    return (currentValue as Record<string, unknown>)[part];
  }, translations);
}

function getNestedValue(
  value: TranslationArguments,
  path: string
): unknown | undefined {
  return path.split('.').reduce<unknown>((currentValue, part) => {
    if (!currentValue || typeof currentValue !== 'object') {
      return undefined;
    }

    return (currentValue as Record<string, unknown>)[part];
  }, value);
}
