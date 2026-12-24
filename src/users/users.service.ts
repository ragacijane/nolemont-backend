import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { I18N_KEYS } from 'src/i18n/i18n.keys';
import { I18nService } from 'src/i18n/i18n.service';
import { RolesHelpers } from 'src/roles/roles.helper';
import { FilterDto } from 'src/dto/filter.dto';
import { RecordStatus } from '@prisma/client';
import {
  isPrismaError,
  PRISMA_FOREIGN_KEY_CONSTRAINT_FAILED,
  PRISMA_UNIQUE_CONSTRAINT_FAILED,
} from 'src/prisma/prisma-errors';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersRepository } from './users.repository';
import { UsersHelpers } from './users.helper';

@Injectable()
export class UsersService {
  constructor(
    private usersRepository: UsersRepository,
    private usersHelper: UsersHelpers,
    private rolesHelper: RolesHelpers,
    private readonly i18nService: I18nService
  ) {}

  async create(createUserDto: CreateUserDto) {
    if (await this.usersHelper.userWithEmailExists(createUserDto.email)) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.users.email_already_exists, {
          email: createUserDto.email,
        }),
        HttpStatus.PRECONDITION_FAILED
      );
    }

    if (!(await this.rolesHelper.roleWithIdExists(createUserDto.roleId))) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.roles.not_found_by_id, {
          id: createUserDto.roleId,
        }),
        HttpStatus.PRECONDITION_FAILED
      );
    }

    const hashedPassword = await argon2.hash(createUserDto.password);

    const userWithHashedPassword = {
      ...createUserDto,
      password: hashedPassword,
    };

    return this.usersRepository.createUser(userWithHashedPassword);
  }

  async findAll() {
    return this.usersRepository.getUsersWithRole();
  }

  async filterAll(filter: FilterDto) {
    const data = await this.usersRepository.filterUsers(filter);
    const totalCount = await this.usersRepository.countUsers(filter);

    return { data, totalCount };
  }

  async findOne(id: string) {
    const user = await this.usersRepository.getUserById(id);

    if (!user) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.users.not_found_by_id, { id }),
        HttpStatus.NOT_FOUND
      );
    }

    return user;
  }

  async findOneByEmail(email: string) {
    const userWithRole =
      await this.usersRepository.getUserWithRoleByEmail(email);

    if (!userWithRole) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.users.not_found_by_email, {
          email,
        }),
        HttpStatus.NOT_FOUND
      );
    }

    return userWithRole;
  }

  async update(
    id: string,
    updateUserDto: UpdateUserDto,
    currentUserId?: string
  ) {
    if (updateUserDto.status === RecordStatus.INACTIVE) {
      this.assertNotOwnAccount(id, currentUserId);
    }

    if (!(await this.usersHelper.userWithIdExists(id))) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.users.not_found_by_id, { id }),
        HttpStatus.NOT_FOUND
      );
    }

    if (
      updateUserDto.roleId &&
      !(await this.rolesHelper.roleWithIdExists(updateUserDto.roleId))
    ) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.roles.not_found_by_id, {
          id: updateUserDto.roleId,
        }),
        HttpStatus.PRECONDITION_FAILED
      );
    }

    const data = updateUserDto.password
      ? {
          ...updateUserDto,
          password: await argon2.hash(updateUserDto.password),
        }
      : updateUserDto;

    try {
      return await this.usersRepository.updateUserById(id, data);
    } catch (error) {
      if (isPrismaError(error, PRISMA_UNIQUE_CONSTRAINT_FAILED)) {
        throw new HttpException(
          this.i18nService.t(I18N_KEYS.errors.users.email_already_exists, {
            email: updateUserDto.email,
          }),
          HttpStatus.PRECONDITION_FAILED
        );
      }
      throw error;
    }
  }

  async remove(id: string, currentUserId?: string) {
    this.assertNotOwnAccount(id, currentUserId);

    if (!(await this.usersHelper.userWithIdExists(id))) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.users.not_found_by_id, { id }),
        HttpStatus.NOT_FOUND
      );
    }

    try {
      return await this.usersRepository.deleteUserById(id);
    } catch (error) {
      if (isPrismaError(error, PRISMA_FOREIGN_KEY_CONSTRAINT_FAILED)) {
        throw new HttpException(
          this.i18nService.t(I18N_KEYS.errors.users.has_records),
          HttpStatus.CONFLICT
        );
      }
      throw error;
    }
  }

  private assertNotOwnAccount(id: string, currentUserId?: string): void {
    if (id === currentUserId) {
      throw new HttpException(
        this.i18nService.t(I18N_KEYS.errors.users.own_account),
        HttpStatus.CONFLICT
      );
    }
  }
}
