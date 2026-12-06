import { Injectable } from '@nestjs/common';
import { SupportedLocale, translate, TranslationArguments } from './i18n.util';

@Injectable()
export class I18nService {
  t(
    key: string,
    args?: TranslationArguments,
    locale: SupportedLocale = 'en'
  ): string {
    return translate(key, args, locale);
  }
}
