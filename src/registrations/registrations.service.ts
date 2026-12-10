import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import * as bcrypt from 'bcrypt';

import { PrismaService } from '../prisma/prisma.service.js';
import {
  CreateRegistrationDto,
  RegistrationPortal,
  RegistrationUserType,
} from './dto/create-registration.dto.js';
import { Prisma, RegistrationStatus } from '../generated/prisma/client.js';

@Injectable()
export class RegistrationsService {
  constructor(private readonly prisma: PrismaService) { }

  async create(dto: CreateRegistrationDto) {
    // Validate portal and user type combination.
    const allowedUserTypes: Record<RegistrationPortal, RegistrationUserType[]> = {
      SP: [RegistrationUserType.SP_EMPLOYEE],
      SSO: [
        RegistrationUserType.LICENSING_USER,
        RegistrationUserType.SALES_OPERATIONS_EXECUTIVE,
        RegistrationUserType.REGIONAL_MANAGER,
      ],
    };

    if (!allowedUserTypes[dto.portal]?.includes(dto.userType)) {
      throw new BadRequestException('Invalid portal and user type combination');
    }

    // Validate active bank.
    const bank = await this.prisma.bank.findFirst({
      where: {
        id: dto.bankId,
        isActive: true,
      },
    });

    if (!bank) {
      throw new NotFoundException('Bank not found or inactive');
    }

    // Validate branch only when supplied.
    if (dto.branchId) {
      const branch = await this.prisma.bankBranch.findFirst({
        where: {
          id: dto.branchId,
          bankId: dto.bankId,
          isActive: true,
        },
      });

      if (!branch) {
        throw new BadRequestException('Invalid branch selected for this bank');
      }
    }
    if (!dto.dateOfBirth) {
      throw new BadRequestException("Date of birth is required.");
    }
    const email = dto.email.trim().toLowerCase();
    const employeeId = dto.employeeId?.trim() || null;

    // Check existing user or pending registration.
    const existingRegistration = await this.prisma.rrbRegistration.findFirst({
      where: {
        bankId: dto.bankId,
        email,
        status: 'PENDING',
      },
    });

    if (existingRegistration) {
      throw new ConflictException('A pending registration already exists for this email');
    }

    const existingUser = await this.prisma.rrbUser.findFirst({
      where: {
        bankId: dto.bankId,
        email,
      },
    });

    if (existingUser) {
      throw new ConflictException('This email is already registered');
    }

    // Save registration.
    return this.prisma.rrbRegistration.create({
      data: {
        userType: "SP_EMPLOYEE",
        bankId: dto.bankId,
        branchId: dto.branchId,
        employeeId,
        employeeName: dto?.employeeName?.trim(),
        position: dto?.position?.trim(),
        dateOfBirth: new Date(dto?.dateOfBirth),
        gender: dto.gender,
        mobileNo: dto.mobileNo,
        email: dto.email.trim().toLowerCase(),
      },
      select: {
        id: true,
        email: true,
        status: true,
        createdAt: true,
      },
    });
  }

  //   async approve(registrationId: number, approvedByUserId: number) {
  //   const defaultPassword = process.env.SSO_DEFAULT_PASSWORD;

  //   if (!defaultPassword) {
  //     throw new Error('SSO_DEFAULT_PASSWORD is not configured');
  //   }

  //   return this.prisma.$transaction(async (tx) => {
  //     // 1. Fetch pending registration.
  //     const registration = await tx.rrbRegistration.findFirst({
  //       where: {
  //         id: registrationId,
  //         status: 'PENDING',
  //       },
  //     });

  //     if (!registration) {
  //       throw new NotFoundException(
  //         'Pending registration not found or already processed',
  //       );
  //     }

  //     // 2. Verify bank.
  //     const bank = await tx.bank.findFirst({
  //       where: {
  //         id: registration.bankId,
  //         isActive: true,
  //       },
  //     });

  //     if (!bank) {
  //       throw new BadRequestException('Bank is inactive or unavailable');
  //     }

  //     // 3. Verify optional branch.
  //     if (registration.branchId) {
  //       const branch = await tx.bankBranch.findFirst({
  //         where: {
  //           id: registration.branchId,
  //           bankId: registration.bankId,
  //           isActive: true,
  //         },
  //       });

  //       if (!branch) {
  //         throw new BadRequestException(
  //           'Selected branch is inactive or unavailable',
  //         );
  //       }
  //     }

  //     const email = registration.email.trim().toLowerCase();
  //     const employeeId = registration.employeeId?.trim() || null;

  //     let approvedUserId: number;

  //     // 4. SP registration approval.
  //     if (registration.portal === RegistrationPortal.SP) {
  //       // RrbUser currently requires branchId.
  //       if (!registration.branchId) {
  //         throw new BadRequestException(
  //           'A branch must be assigned before approving an SP registration',
  //         );
  //       }

  //       const user = await tx.rrbUser.create({
  //         data: {
  //           bankId: registration.bankId,
  //           branchId: registration.branchId,
  //           employeeId,
  //           employeeName: registration.employeeName?.trim() || null,
  //           position: registration.position?.trim() || null,
  //           dateOfBirth: registration.dateOfBirth,
  //           gender: registration.gender,
  //           mobileNo: registration.mobileNo,
  //           email,
  //         },
  //         select: {
  //           id: true,
  //         },
  //       });

  //       approvedUserId = user.id;
  //     }

  //     // 5. SSO registration approval.
  //     else if (registration.portal === RegistrationPortal.SSO) {
  //       // Find role using registration userType.
  //       const role = await tx.ssoRole.findFirst({
  //         where: {
  //           roleCode: registration.userType,
  //           isActive: true,
  //         },
  //       });

  //       if (!role) {
  //         throw new BadRequestException(
  //           `Active SSO role not found for ${registration.userType}`,
  //         );
  //       }

  //       // Hash the default password.
  //       const passwordHash = await bcrypt.hash(defaultPassword, 12);

  //       const user = await tx.ssoUser.create({
  //         data: {
  //           bankId: registration.bankId,
  //           branchId: registration.branchId,
  //           roleId: role.id,
  //           employeeId,
  //           employeeName: registration.employeeName?.trim() || null,
  //           position: registration.position?.trim() || null,
  //           dateOfBirth: registration.dateOfBirth,
  //           gender: registration.gender,
  //           mobileNo: registration.mobileNo,
  //           email,
  //           passwordHash,
  //           mustChangePassword: true,
  //         },
  //         select: {
  //           id: true,
  //         },
  //       });

  //       approvedUserId = user.id;
  //     } else {
  //       throw new BadRequestException('Invalid registration portal');
  //     }

  //     // 6. Mark registration as approved.
  //     // Conditional update prevents simultaneous approvals.
  //     const updateResult = await tx.rrbRegistration.updateMany({
  //       where: {
  //         id: registrationId,
  //         status: 'PENDING',
  //       },
  //       data: {
  //         status: 'APPROVED',
  //         approvedRejectDate: new Date(),
  //         approvedRejectUserId: approvedByUserId,
  //       },
  //     });

  //     if (updateResult.count !== 1) {
  //       throw new ConflictException(
  //         'Registration has already been processed',
  //       );
  //     }

  //     return {
  //       message: 'Registration approved successfully',
  //       registrationId,
  //       portal: registration.portal,
  //       userId: approvedUserId,
  //     };
  //   });
  // }

  async getRrbRegistration(id: number, bankId: number) {
    const registration = await this.prisma.rrbRegistration.findFirst({
      where: { id, bankId },
      include: {
        bank: { select: { bankName: true } },
        branch: {
          select: {
            branchCode: true,
            branchName: true,
          },
        },
      },
    });

    if (!registration) {
      throw new NotFoundException('Registration not found');
    }

    return registration;
  }

  async approveRrbRegistration(id: number, bankId: number, userId: number) {
    return this.prisma.$transaction(async (tx) => {
      const registration = await tx.rrbRegistration.findFirst({
        where: { id, bankId, status: 'PENDING' },
      });

      if (!registration) {
        throw new NotFoundException(
          'Pending registration not found',
        );
      }

      const existingUser = await tx.rrbUser.findFirst({
        where: {
          OR: [
            { email: registration.email },
            ...(registration.mobileNo
              ? [{ mobileNo: registration.mobileNo }]
              : []),
            ...(registration.employeeId
              ? [{
                bankId,
                employeeId: registration.employeeId,
              }]
              : []),
          ],
        },
      });

      if (existingUser) {
        throw new ConflictException(
          'A user with this email, mobile number or employee ID already exists',
        );
      }

      const createdUser = await tx.rrbUser.create({
        data: {
          bankId: registration.bankId,
          branchId: registration.branchId,
          employeeId: registration.employeeId,
          employeeName: registration.employeeName,
          position: registration.position,
          dateOfBirth: registration.dateOfBirth,
          gender: registration.gender,
          mobileNo: registration.mobileNo,
          email: registration.email,
        },
      });

      const updated = await tx.rrbRegistration.updateMany({
        where: { id, bankId, status: 'PENDING' },
        data: {
          status: 'APPROVED',
          approvedRejectDate: new Date(),
          approvedRejectUserId: userId,
        },
      });

      await tx.milestoneLog.create({
        data: {
          pfNo: null,
          spUserId: createdUser.id,
          employeeId: createdUser.employeeId || null,
          branchId: registration.branchId,
          registrationRequest: registration.createdAt,
          accountCreate: createdUser.createdAt,
        },
      });

      if (updated.count !== 1) {
        throw new ConflictException(
          'Registration has already been processed',
        );
      }

      return {
        message: 'Registration approved successfully',
      };
    });
  }

  async rejectRrbRegistration(
    id: number,
    bankId: number,
    userId: number,
    reason: string,
  ) {
    const updated = await this.prisma.rrbRegistration.updateMany({
      where: {
        id,
        bankId,
        status: 'PENDING',
      },
      data: {
        status: 'REJECTED',
        rejectReason: reason,
        approvedRejectDate: new Date(),
        approvedRejectUserId: userId,
      },
    });

    if (updated.count !== 1) {
      throw new NotFoundException(
        'Pending registration not found',
      );
    }

    return {
      message: 'Registration rejected successfully',
    };
  }

  async getRrbRegistrations(
    bankId: number,
    page = 1,
    search = '',
    status = 'PENDING',
  ) {
    const limit = 10;
    const currentPage = Math.max(1, Number(page) || 1);
    const searchTerm = search.trim();

    const validStatuses = ['PENDING', 'APPROVED', 'REJECTED'];

    if (!validStatuses.includes(status)) {
      throw new BadRequestException('Invalid registration status');
    }

    const where: Prisma.RrbRegistrationWhereInput = {
      bankId,
      status: status as RegistrationStatus,
      ...(searchTerm
        ? {
          OR: [
            { employeeName: { contains: searchTerm } },
            { employeeId: { contains: searchTerm } },
            { email: { contains: searchTerm } },
            { mobileNo: { contains: searchTerm } },
          ],
        }
        : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.rrbRegistration.findMany({
        where,
        skip: (currentPage - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          bank: { select: { bankName: true } },
          branch: {
            select: {
              branchCode: true,
              branchName: true,
            },
          },
        },
      }),
      this.prisma.rrbRegistration.count({ where }),
    ]);

    return {
      data,
      pagination: {
        page: currentPage,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}