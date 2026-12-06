import {
  Controller,
  Post,
  Get,
  Param,
  ParseUUIDPipe,
  UploadedFile,
  UseInterceptors,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PermissionEnum } from '@prisma/client';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { SetPermissions } from 'src/auth/decorators/permissions.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import {
  ApiAutoResponse,
  ApiOperationSummary,
} from 'src/swagger/decorators/response.decorators';
import { ApiUuidParam } from 'src/swagger/decorators/api-uuid-param.decorator';
import { FilesService } from './files.service';

@SetPermissions([PermissionEnum.PERM_FILE_ALL, PermissionEnum.PERM_ALL])
@UseGuards(RolesGuard)
@ApiTags('Files')
@ApiBearerAuth()
@Controller('files')
export class FileController {
  constructor(private readonly fileService: FilesService) {}

  @SetPermissions([PermissionEnum.PERM_FILE_CREATE])
  @ApiOperationSummary('Upload file', 'Requires an authenticated user.')
  @ApiAutoResponse()
  @Post()
  @UseInterceptors(FileInterceptor('file'))
  async saveFile(@UploadedFile() file: any) {
    return this.fileService.saveFile(file);
  }

  @SetPermissions([PermissionEnum.PERM_FILE_READ])
  @ApiOperationSummary('Download file', 'Requires an authenticated user.')
  @ApiAutoResponse({
    errorStatuses: [401, 404, 500],
  })
  @ApiUuidParam('id', 'File UUID.')
  @Get(':id')
  async getFile(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Res() response: Response
  ) {
    const { fileMeta, fileContent } = await this.fileService.getFile(id);

    response.header('Content-Type', fileMeta.mimeType);
    response.send(fileContent);
  }
}
