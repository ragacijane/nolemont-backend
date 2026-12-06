import { INestApplication } from '@nestjs/common/interfaces';
import { ConfigService } from '@nestjs/config';
import {
  DocumentBuilder,
  OpenAPIObject,
  SwaggerCustomOptions,
  SwaggerModule,
} from '@nestjs/swagger';

const SWAGGER_PATH = 'api/docs';
const HTTP_METHOD_ORDER = ['get', 'post', 'patch', 'put', 'delete'];

export function setupSwagger(
  app: INestApplication,
  configService: ConfigService
) {
  const appVersion = configService.get('APP_VERSION');
  const config = new DocumentBuilder()
    .setTitle('Starter API')
    .addBearerAuth()
    .setVersion(appVersion || '1.0.0')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  sortSwaggerDocument(document);

  SwaggerModule.setup(SWAGGER_PATH, app, document, swaggerCustomOptions);
}

const swaggerCustomOptions: SwaggerCustomOptions = {
  swaggerOptions: {
    operationsSorter: (
      first: Map<string, unknown>,
      second: Map<string, unknown>
    ) => {
      const firstMethod = String(first.get('method')).toLowerCase();
      const secondMethod = String(second.get('method')).toLowerCase();

      return (
        HTTP_METHOD_ORDER.indexOf(firstMethod) -
        HTTP_METHOD_ORDER.indexOf(secondMethod)
      );
    },
    tagsSorter: 'alpha',
  },
};

function sortSwaggerDocument(document: OpenAPIObject) {
  if (Array.isArray(document.tags)) {
    document.tags.sort((first, second) =>
      first.name.localeCompare(second.name)
    );
  }

  if (document.components?.schemas) {
    type SwaggerSchemas = NonNullable<
      NonNullable<OpenAPIObject['components']>['schemas']
    >;

    document.components.schemas = Object.fromEntries(
      Object.entries(document.components.schemas)
        .sort(([firstKey], [secondKey]) => firstKey.localeCompare(secondKey))
        .map(([schemaKey, schemaValue]) => [
          schemaKey,
          sortSchemaObject(schemaValue),
        ])
    ) as SwaggerSchemas;
  }
}

function sortSchemaObject(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(item => sortSchemaObject(item));
  }

  if (!value || typeof value !== 'object') {
    return value;
  }

  return Object.keys(value)
    .sort((firstKey, secondKey) => firstKey.localeCompare(secondKey))
    .reduce<Record<string, unknown>>((sortedValue, key) => {
      sortedValue[key] = sortSchemaObject(
        (value as Record<string, unknown>)[key]
      );
      return sortedValue;
    }, {});
}
