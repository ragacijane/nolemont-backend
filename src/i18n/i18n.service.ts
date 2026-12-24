import { Injectable } from '@nestjs/common';
import {
  DEFAULT_LOCALE,
  SupportedLocale,
  translate,
  TranslationArguments,
} from './i18n.util';

@Injectable()
export class I18nService {
  t(
    key: string,
    args?: TranslationArguments,
    locale: SupportedLocale = DEFAULT_LOCALE
  ): string {
    return translate(key, args, locale);
  }
}
