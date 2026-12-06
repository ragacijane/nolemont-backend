import { Controller, Get, Module, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { ApiAutoResponse, ApiOperationSummary } from './response.decorators';

@Controller('swagger-test')
class SwaggerTestController {
  @ApiOperationSummary('List items')
  @ApiAutoResponse()
  @Get()
  getItems() {
    return [];
  }

  @ApiOperationSummary('Create item')
  @ApiAutoResponse()
  @Post()
  createItem() {
    return {};
  }
}

@Module({
  controllers: [SwaggerTestController],
})
class SwaggerTestModule {}

function getResponseDescription(
  document: OpenAPIObject,
  path: string,
  method: 'get' | 'post',
  statusCode: string
) {
  return (document.paths[path]?.[method]?.responses[statusCode] as any)
    .description;
}

describe('response decorators', () => {
  it('should add standard success and error responses based on HTTP method', async () => {
    const testingModule = await Test.createTestingModule({
      imports: [SwaggerTestModule],
    }).compile();

    const app = testingModule.createNestApplication();
    await app.init();

    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('Test').setVersion('1.0.0').build()
    );

    const getOperation = document.paths['/swagger-test']?.get;
    const postOperation = document.paths['/swagger-test']?.post;

    expect(getOperation?.summary).toBe('List items');
    expect(postOperation?.summary).toBe('Create item');
    expect(
      getResponseDescription(document, '/swagger-test', 'get', '200')
    ).toBe('Successful response.');
    expect(
      getResponseDescription(document, '/swagger-test', 'post', '201')
    ).toBe('Resource created successfully.');
    expect(
      getResponseDescription(document, '/swagger-test', 'get', '400')
    ).toBe('Bad Request.');
    expect(
      getResponseDescription(document, '/swagger-test', 'post', '500')
    ).toBe('Internal Server Error.');

    await app.close();
  });
});
