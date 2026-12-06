import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { FilterDto } from 'src/dto/filter.dto';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { I18nService } from 'src/i18n/i18n.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { RolesRepository } from './roles.repository';

@Injectable()
export class RolesService {
  constructor(
    private readonly rolesRepository: RolesRepository,
    private readonly i18nService: I18nService
  ) {}

  async create(createRoleDto: CreateRoleDto) {
    const role = await this.rolesRepository.getRoleByName(createRoleDto.name);

    if (role) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.roles.already_exists_by_name, {
          name: createRoleDto.name,
        }),
        HttpStatus.PRECONDITION_FAILED
      );
    }

    return this.rolesRepository.createRole(createRoleDto);
  }

  findAll(filter: FilterDto) {
    return this.rolesRepository.getRoles(filter);
  }

  async findOne(id: string) {
    const roleWithPermissions = await this.rolesRepository.getRoleById(id);

    if (!roleWithPermissions) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.roles.not_found_by_id, { id }),
        HttpStatus.NOT_FOUND
      );
    }

    return roleWithPermissions;
  }

  async filterAll(filter: FilterDto) {
    const data = await this.rolesRepository.filterRoles(filter);
    const totalCount = await this.rolesRepository.countRoles(filter);

    return { data, totalCount };
  }

  async update(id: string, updateRoleDto: UpdateRoleDto) {
    const role = await this.rolesRepository.getRoleById(id);

    if (!role) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.roles.not_found_by_id, { id }),
        HttpStatus.NOT_FOUND
      );
    }

    return this.rolesRepository.updateRoleById(id, updateRoleDto);
  }

  async remove(id: string) {
    const role = await this.rolesRepository.getRoleById(id);

    if (!role) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.roles.not_found_by_id, { id }),
        HttpStatus.NOT_FOUND
      );
    }

    return this.rolesRepository.deleteRoleById(id);
  }
}
