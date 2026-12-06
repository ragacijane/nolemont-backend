import { Body, Controller, Module, Patch, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PermissionEnum } from '@prisma/client';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@Controller('roles')
class RolesSwaggerTestController {
  @Post()
  create(@Body() body: CreateRoleDto) {
    return body;
  }

  @Patch(':id')
  update(@Body() body: UpdateRoleDto) {
    return body;
  }
}

@Module({
  controllers: [RolesSwaggerTestController],
})
class RolesSwaggerTestModule {}

describe('Roles Swagger', () => {
  it('should expose PermissionEnum in OpenAPI schemas', async () => {
    const testingModule = await Test.createTestingModule({
      imports: [RolesSwaggerTestModule],
    }).compile();

    const app = testingModule.createNestApplication();
    await app.init();

    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('Test').setVersion('1.0.0').build()
    );

    expect(document.components?.schemas?.PermissionEnum).toEqual({
      type: 'string',
      enum: Object.values(PermissionEnum),
    });

    expect(
      document.components?.schemas?.CreateRoleDto?.properties?.permissions
    ).toEqual({
      type: 'array',
      items: {
        $ref: '#/components/schemas/PermissionEnum',
      },
    });

    expect(
      document.components?.schemas?.UpdateRoleDto?.properties?.permissions
    ).toEqual({
      type: 'array',
      items: {
        $ref: '#/components/schemas/PermissionEnum',
      },
    });

    await app.close();
  });
});
