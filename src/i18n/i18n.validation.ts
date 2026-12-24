import { ValidationArguments } from 'class-validator';
import { translate } from './i18n.util';

export function i18nValidationMessage(key: string) {
  return (validationArguments: ValidationArguments) => {
    const { property } = validationArguments;
    const fieldKey = `validation.fields.${property}`;
    const fieldName = translate(fieldKey);

    return translate(key, {
      property: fieldName === fieldKey ? property : fieldName,
      value: validationArguments.value,
      constraints: validationArguments.constraints,
    });
  };
}
