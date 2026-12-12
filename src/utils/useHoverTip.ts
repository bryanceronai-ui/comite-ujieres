import { AppLanguage, useI18n } from './i18n';

export function useHoverTip() {
  const { lang } = useI18n();
  return (
    esText: string,
    enText?: string,
    extra?: Partial<Record<AppLanguage, string>>
  ): string => {
    if (lang === 'es') return esText;
    if (extra?.[lang]) return extra[lang]!;
    if (lang === 'de-AT' && extra?.de) return extra.de;
    return enText || esText;
  };
}
