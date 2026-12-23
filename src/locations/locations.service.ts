import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { Location, Prisma } from '@prisma/client';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { I18nService } from 'src/i18n/i18n.service';
import { CreateLocationDto } from './dto/create-location.dto';
import { LocationResponseDto } from './dto/location-response.dto';
import { UpdateLocationDto } from './dto/update-location.dto';
import { LocationsRepository } from './locations.repository';

const PRISMA_UNIQUE_CONSTRAINT_FAILED = 'P2002';
const PRISMA_FOREIGN_KEY_CONSTRAINT_FAILED = 'P2003';

@Injectable()
export class LocationsService {
  constructor(
    private readonly locationsRepository: LocationsRepository,
    private readonly i18nService: I18nService
  ) {}

  async create(
    createLocationDto: CreateLocationDto
  ): Promise<LocationResponseDto> {
    try {
      const location = await this.locationsRepository.createLocation({
        code: createLocationDto.code,
        name: createLocationDto.name,
        primaryContact: createLocationDto.primaryContact ?? '',
        address: createLocationDto.address ?? '',
        openedAt: toDateOrNull(createLocationDto.openedAt),
      });

      return toLocationResponse(location);
    } catch (error) {
      throw this.mapUniqueCodeError(error, createLocationDto.code);
    }
  }

  async findAll(): Promise<LocationResponseDto[]> {
    const locations = await this.locationsRepository.getLocations();

    return locations.map(toLocationResponse);
  }

  async findOne(id: string): Promise<LocationResponseDto> {
    return toLocationResponse(await this.getExistingLocation(id));
  }

  async update(
    id: string,
    updateLocationDto: UpdateLocationDto
  ): Promise<LocationResponseDto> {
    await this.getExistingLocation(id);

    const data: Prisma.LocationUpdateInput = {};

    if (updateLocationDto.code !== undefined) {
      data.code = updateLocationDto.code;
    }
    if (updateLocationDto.name !== undefined) {
      data.name = updateLocationDto.name;
    }
    if (updateLocationDto.primaryContact !== undefined) {
      data.primaryContact = updateLocationDto.primaryContact;
    }
    if (updateLocationDto.address !== undefined) {
      data.address = updateLocationDto.address;
    }
    if (updateLocationDto.openedAt !== undefined) {
      data.openedAt = toDateOrNull(updateLocationDto.openedAt);
    }

    try {
      const location = await this.locationsRepository.updateLocationById(
        id,
        data
      );

      return toLocationResponse(location);
    } catch (error) {
      throw this.mapUniqueCodeError(error, updateLocationDto.code);
    }
  }

  async remove(id: string): Promise<LocationResponseDto> {
    await this.getExistingLocation(id);

    const references =
      await this.locationsRepository.countLocationReferences(id);

    if (references > 0) {
      throw this.locationInUseError(id);
    }

    try {
      const location = await this.locationsRepository.deleteLocationById(id);

      return toLocationResponse(location);
    } catch (error) {
      if (isPrismaError(error, PRISMA_FOREIGN_KEY_CONSTRAINT_FAILED)) {
        throw this.locationInUseError(id);
      }

      throw error;
    }
  }

  private async getExistingLocation(id: string): Promise<Location> {
    const location = await this.locationsRepository.getLocationById(id);

    if (!location) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.locations.not_found_by_id, { id }),
        HttpStatus.NOT_FOUND
      );
    }

    return location;
  }

  private mapUniqueCodeError(error: unknown, code?: string): unknown {
    if (isPrismaError(error, PRISMA_UNIQUE_CONSTRAINT_FAILED)) {
      return new HttpException(
        this.i18nService.t(I18N_KEYS.errors.locations.already_exists_by_code, {
          code: code ?? '',
        }),
        HttpStatus.CONFLICT
      );
    }

    return error;
  }

  private locationInUseError(id: string): HttpException {
    return new HttpException(
      this.i18nService.t(I18N_KEYS.errors.locations.in_use, { id }),
      HttpStatus.CONFLICT
    );
  }
}

function isPrismaError(error: unknown, code: string): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  );
}

function toDateOrNull(value?: string | null): Date | null {
  return value ? new Date(value) : null;
}

export function toLocationResponse(location: Location): LocationResponseDto {
  return {
    id: location.id,
    code: location.code,
    name: location.name,
    primaryContact: location.primaryContact,
    address: location.address,
    openedAt: location.openedAt
      ? location.openedAt.toISOString().slice(0, 10)
      : null,
    createdAt: location.createdAt,
    updatedAt: location.updatedAt,
  };
}
