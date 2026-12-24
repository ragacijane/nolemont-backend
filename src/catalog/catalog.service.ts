import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { I18nService } from 'src/i18n/i18n.service';
import {
  isPrismaError,
  PRISMA_FOREIGN_KEY_CONSTRAINT_FAILED,
  PRISMA_RECORD_NOT_FOUND,
  PRISMA_UNIQUE_CONSTRAINT_FAILED,
} from 'src/prisma/prisma-errors';
import { PrismaService } from 'src/prisma/prisma.service';
import { PrismaServiceTransaction } from 'src/types/prisma-transaction';
import { CatalogKind } from './catalog-kind.enum';
import {
  CatalogItemResponseDto,
  CreateCatalogItemDto,
  UpdateCatalogItemDto,
} from './dto/catalog-item.dto';

type CatalogRow = {
  id: string;
  code: string;
  name: string;
  description: string;
  groupId?: string;
};

/** The part of the Prisma delegates that all lookup tables share. */
type CatalogDelegate = {
  findMany(args: object): Promise<CatalogRow[]>;
  findUnique(args: object): Promise<CatalogRow | null>;
  create(args: object): Promise<CatalogRow>;
  update(args: object): Promise<CatalogRow>;
  delete(args: object): Promise<CatalogRow>;
};

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly i18nService: I18nService
  ) {}

  async findAll(kind: CatalogKind): Promise<CatalogItemResponseDto[]> {
    const rows = await this.delegate(kind).findMany({
      orderBy: { name: 'asc' },
    });

    return rows.map(toCatalogItemResponse);
  }

  async create(
    kind: CatalogKind,
    dto: CreateCatalogItemDto
  ): Promise<CatalogItemResponseDto> {
    if (kind === CatalogKind.TOOL_TYPES && !dto.groupId) {
      throw this.error(
        I18N_KEYS.errors.catalog.invalid_reference,
        HttpStatus.BAD_REQUEST
      );
    }

    await this.assertUniqueName(kind, dto.name, dto.groupId);

    try {
      const row = await this.delegate(kind).create({
        data: {
          code: dto.code.toUpperCase(),
          name: dto.name,
          description: dto.description ?? '',
          ...(kind === CatalogKind.TOOL_TYPES ? { groupId: dto.groupId } : {}),
        },
      });

      return toCatalogItemResponse(row);
    } catch (error) {
      throw this.mapWriteError(error);
    }
  }

  async update(
    kind: CatalogKind,
    id: string,
    dto: UpdateCatalogItemDto
  ): Promise<CatalogItemResponseDto> {
    const current = await this.delegate(kind).findUnique({ where: { id } });

    if (!current) {
      throw this.error(
        I18N_KEYS.errors.catalog.not_found,
        HttpStatus.NOT_FOUND
      );
    }

    const groupId =
      kind === CatalogKind.TOOL_TYPES
        ? dto.groupId || current.groupId
        : undefined;

    await this.assertUniqueName(kind, dto.name ?? current.name, groupId, id);

    try {
      const row = await this.prisma.$transaction(async tx => {
        const updated = await this.delegate(
          kind,
          tx as PrismaServiceTransaction
        ).update({
          where: { id },
          data: {
            name: dto.name,
            description: dto.description,
            ...(groupId ? { groupId } : {}),
          },
        });

        // Articles and prefills store both the type and its group.
        if (groupId && groupId !== current.groupId) {
          const change = {
            where: { toolTypeId: id },
            data: { toolGroupId: groupId },
          };
          await tx.article.updateMany(change);
          await tx.articlePrefill.updateMany(change);
        }

        return updated;
      });

      return toCatalogItemResponse(row);
    } catch (error) {
      throw this.mapWriteError(error);
    }
  }

  async remove(kind: CatalogKind, id: string): Promise<CatalogItemResponseDto> {
    try {
      return toCatalogItemResponse(
        await this.delegate(kind).delete({ where: { id } })
      );
    } catch (error) {
      if (isPrismaError(error, PRISMA_RECORD_NOT_FOUND)) {
        throw this.error(
          I18N_KEYS.errors.catalog.not_found,
          HttpStatus.NOT_FOUND
        );
      }
      if (isPrismaError(error, PRISMA_FOREIGN_KEY_CONSTRAINT_FAILED)) {
        throw this.error(I18N_KEYS.errors.catalog.in_use, HttpStatus.CONFLICT);
      }
      throw error;
    }
  }

  /** A tool type is only valid together with the group it belongs to. */
  async assertTypeInGroup(
    toolTypeId?: string | null,
    toolGroupId?: string | null
  ): Promise<void> {
    if (!toolTypeId) return;

    const type = await this.prisma.toolType.findUnique({
      where: { id: toolTypeId },
    });

    if (!type || type.groupId !== toolGroupId) {
      throw this.error(
        I18N_KEYS.errors.catalog.invalid_reference,
        HttpStatus.BAD_REQUEST
      );
    }
  }

  private async assertUniqueName(
    kind: CatalogKind,
    name: string,
    groupId?: string,
    currentId?: string
  ): Promise<void> {
    const rows = await this.delegate(kind).findMany({
      where: kind === CatalogKind.TOOL_TYPES ? { groupId } : {},
    });
    const normalized = name.toLocaleLowerCase('sr');

    if (
      rows.some(
        row =>
          row.id !== currentId &&
          row.name.toLocaleLowerCase('sr') === normalized
      )
    ) {
      throw this.error(
        I18N_KEYS.errors.catalog.already_exists,
        HttpStatus.CONFLICT
      );
    }
  }

  private mapWriteError(error: unknown): unknown {
    if (isPrismaError(error, PRISMA_UNIQUE_CONSTRAINT_FAILED)) {
      return this.error(
        I18N_KEYS.errors.catalog.already_exists,
        HttpStatus.CONFLICT
      );
    }
    if (isPrismaError(error, PRISMA_FOREIGN_KEY_CONSTRAINT_FAILED)) {
      return this.error(
        I18N_KEYS.errors.catalog.invalid_reference,
        HttpStatus.BAD_REQUEST
      );
    }
    return error;
  }

  private error(key: string, status: HttpStatus): HttpException {
    return new HttpException(this.i18nService.t(key), status);
  }

  private delegate(
    kind: CatalogKind,
    tx: PrismaServiceTransaction = this.prisma
  ): CatalogDelegate {
    const delegates = {
      [CatalogKind.BRANDS]: tx.brand,
      [CatalogKind.CATEGORIES]: tx.category,
      [CatalogKind.TOOL_GROUPS]: tx.toolGroup,
      [CatalogKind.TOOL_TYPES]: tx.toolType,
      [CatalogKind.IMPACT_TYPES]: tx.impactType,
      [CatalogKind.POWER_SOURCES]: tx.powerSource,
    };

    return delegates[kind] as unknown as CatalogDelegate;
  }
}

function toCatalogItemResponse(row: CatalogRow): CatalogItemResponseDto {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    ...(row.groupId ? { groupId: row.groupId } : {}),
  };
}
