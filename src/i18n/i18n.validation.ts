import { ValidationArguments } from 'class-validator';
import { translate } from './i18n.util';

export function i18nValidationMessage(key: string) {
  return (validationArguments: ValidationArguments) =>
    translate(key, {
      property: validationArguments.property,
      value: validationArguments.value,
      constraints: validationArguments.constraints,
    });
}
