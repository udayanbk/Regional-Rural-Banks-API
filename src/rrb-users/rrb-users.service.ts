
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Express } from 'express';
import * as XLSX from 'xlsx';
import { PrismaService } from '../prisma/prisma.service.js';
import { SP_STATUS, SP_STATUS_LABELS } from '../common/constants/sp-status.js';

interface BankBranchRecord {
  corporate: string;
  corporateName: string;
  branchCode: string;
  branchName: string | null;
  network: string | null;
  zone: string | null;
  region: string | null;
  sbigBranchId: string | null;
  circle: string | null;
}

@Injectable()
export class RrbUsersService {
  constructor(private readonly prisma: PrismaService) { }

  private normalize(value: string): string {
    return value.trim().replace(/\s+/g, ' ').toLowerCase();
  }

  private isValidValue(value: string): boolean {
    const normalized = value.trim();

    return normalized !== '' && normalized !== '-' && normalized !== '_';
  }

  private getOptionalValue(value: string): string | null {
    return this.isValidValue(value) ? value.trim() : null;
  }

  private validateFile(file?: Express.Multer.File): void {
    if (!file) {
      throw new BadRequestException('Please upload an Excel file.');
    }

    const extension = file.originalname
      .substring(file.originalname.lastIndexOf('.'))
      .toLowerCase();

    if (!['.xlsx', '.xls'].includes(extension)) {
      throw new BadRequestException(
        'Only .xlsx and .xls files are allowed.',
      );
    }

    if (!file.buffer?.length) {
      throw new BadRequestException('Uploaded Excel file is empty.');
    }
  }

  private readExcelRows(file: Express.Multer.File): unknown[][] {
    try {
      const workbook = XLSX.read(file.buffer, { type: 'buffer' });
      const worksheet = workbook.Sheets['Data'];

      if (!worksheet) {
        throw new BadRequestException(
          'Worksheet "Data" not found in the uploaded Excel file.',
        );
      }

      const rows = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        defval: '',
        blankrows: false,
      }) as unknown[][];

      if (!rows.length) {
        throw new BadRequestException('Excel worksheet is empty.');
      }

      return rows;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new BadRequestException(
        'Unable to read the Excel file. Please check that it is valid.',
      );
    }
  }

  private findHeaderRow(
    rows: unknown[][],
    requiredColumns: string[],
  ): number {
    const headerRowIndex = rows.findIndex((row) => {
      const headers = new Set(
        row.map((cell) => this.normalize(String(cell ?? ''))),
      );

      return requiredColumns.every((column) =>
        headers.has(this.normalize(column)),
      );
    });

    if (headerRowIndex === -1) {
      throw new BadRequestException({
        success: false,
        message: 'Could not identify the Excel header row.',
        requiredColumns,
      });
    }

    return headerRowIndex;
  }

  private getColumnIndexes(
    headers: string[],
    requiredColumns: string[],
  ): Map<string, number> {
    const uploadedColumns = new Set(headers.map(this.normalize.bind(this)));

    const missingColumns = requiredColumns.filter(
      (column) => !uploadedColumns.has(this.normalize(column)),
    );

    if (missingColumns.length) {
      throw new BadRequestException({
        success: false,
        message: 'Excel file is missing required columns.',
        missingColumns,
        requiredColumns,
      });
    }

    return new Map(
      headers.map((header, index) => [
        this.normalize(header),
        index,
      ]),
    );
  }

  private getCellValue(
    row: unknown[],
    columnIndexes: Map<string, number>,
    column: string,
  ): string {
    const index = columnIndexes.get(this.normalize(column));

    return index === undefined
      ? ''
      : String(row[index] ?? '').trim();
  }

  // --------------------------------------------------
  // BANK AND BRANCH MASTER UPLOAD
  // POST /api/v1/rrb-users/upload/bank-branches
  // --------------------------------------------------

  async uploadBankBranches(file?: Express.Multer.File) {
    this.validateFile(file);

    const rows = this.readExcelRows(file!);

    const requiredColumns = [
      'Corporate',
      'Corporate Name',
      'Branch Code',
      'Branch Name',
      'Network',
      'Zone',
      'Region',
      'SBI GI Branch',
      'Circle',
    ];

    const headerRowIndex = rows.findIndex((row) => {
      const headers = new Set(
        row.map((cell) => this.normalize(String(cell ?? ''))),
      );

      return (
        headers.has(this.normalize('Corporate')) ||
        headers.has(this.normalize('Corporate Name')) ||
        headers.has(this.normalize('Branch Code'))
      );
    });

    if (headerRowIndex === -1) {
      throw new BadRequestException(
        'Could not identify the Excel header row.',
      );
    }

    const headers = rows[headerRowIndex].map((cell) =>
      String(cell ?? '').replace(/^\uFEFF/, '').trim(),
    );

    const columnIndexes = this.getColumnIndexes(
      headers,
      requiredColumns,
    );

    const excelRows = rows
      .slice(headerRowIndex + 1)
      .filter((row) =>
        row.some((cell) => String(cell ?? '').trim() !== ''),
      );

    if (!excelRows.length) {
      throw new BadRequestException(
        'Excel file contains no branch records.',
      );
    }

    const records: BankBranchRecord[] = [];

    let skippedRows = 0;

    for (const row of excelRows) {
      const corporate = this.getCellValue(
        row,
        columnIndexes,
        'Corporate',
      );

      const corporateName = this.getCellValue(
        row,
        columnIndexes,
        'Corporate Name',
      );

      const branchCode = this.getCellValue(
        row,
        columnIndexes,
        'Branch Code',
      );

      // Skip rows with invalid mandatory values
      if (
        !this.isValidValue(corporate) ||
        !this.isValidValue(corporateName) ||
        !this.isValidValue(branchCode)
      ) {
        skippedRows++;
        continue;
      }

      records.push({
        corporate,
        corporateName,
        branchCode,
        branchName: this.getOptionalValue(
          this.getCellValue(row, columnIndexes, 'Branch Name'),
        ),
        network: this.getOptionalValue(
          this.getCellValue(row, columnIndexes, 'Network'),
        ),
        zone: this.getOptionalValue(
          this.getCellValue(row, columnIndexes, 'Zone'),
        ),
        region: this.getOptionalValue(
          this.getCellValue(row, columnIndexes, 'Region'),
        ),
        sbigBranchId: this.getOptionalValue(
          this.getCellValue(row, columnIndexes, 'SBI GI Branch'),
        ),
        circle: this.getOptionalValue(
          this.getCellValue(row, columnIndexes, 'Circle'),
        ),
      });
    }

    if (!records.length) {
      throw new BadRequestException(
        'No valid bank and branch records found in the Excel file.',
      );
    }

    // Corporate code/name consistency check (case-insensitive)
    const bankNames = new Map<string, string>();

    for (const record of records) {
      const existingName = bankNames.get(record.corporate);

      if (
        existingName &&
        this.normalize(existingName) !==
        this.normalize(record.corporateName)
      ) {
        throw new BadRequestException(
          `Corporate "${record.corporate}" has multiple Corporate Names in the uploaded file.`,
        );
      }

      if (!existingName) {
        bankNames.set(record.corporate, record.corporateName);
      }
    }

    // Insert/update banks and branches atomically
    const result = await this.prisma.$transaction(async (tx) => {
      const bankIds = new Map<string, number>();

      let banksProcessed = 0;
      let branchesProcessed = 0;

      for (const record of records) {
        let bankId = bankIds.get(record.corporate);

        if (!bankId) {
          const bank = await tx.bank.upsert({
            where: {
              bankCode: record.corporate,
            },
            create: {
              bankCode: record.corporate,
              bankName: record.corporateName,
              address: null,
              isActive: true,
            },
            update: {
              bankName: record.corporateName,
              isActive: true,
            },
            select: {
              id: true,
            },
          });

          bankId = bank.id;
          bankIds.set(record.corporate, bankId);
          banksProcessed++;
        }

        await tx.bankBranch.upsert({
          where: {
            bankId_branchCode: {
              bankId,
              branchCode: record.branchCode,
            },
          },
          create: {
            bankId,
            branchCode: record.branchCode,
            branchName: record.branchName ?? '',
            network: record.network,
            zone: record.zone,
            region: record.region,
            sbigBranchId: record.sbigBranchId ? Number(record.sbigBranchId) : null,
            circle: record.circle,
            updatedAt: new Date(),
          },
          update: {
            branchName: record.branchName ?? '',
            network: record.network,
            zone: record.zone,
            region: record.region,
            sbigBranchId: record.sbigBranchId ? Number(record.sbigBranchId) : null,
            circle: record.circle,
          },
        });

        branchesProcessed++;
      }

      return {
        banksProcessed,
        branchesProcessed,
      };
    });

    return {
      totalRows: excelRows.length,
      ...result,
      skippedRows,
    };
  }

  // --------------------------------------------------
  // RRB USERS UPLOAD
  // POST /api/v1/rrb-users/upload/users
  // --------------------------------------------------

  async uploadUsers(file?: Express.Multer.File) {
    this.validateFile(file);

    const rows = this.readExcelRows(file!);

    const requiredColumns = [
      'Corporate',
      'Name',
      'Mobile no',
      'Email ID',
      'Branch Code',
    ];

    const headerRowIndex = this.findHeaderRow(
      rows,
      requiredColumns,
    );

    const headers = rows[headerRowIndex].map((cell) =>
      String(cell ?? '').replace(/^\uFEFF/, '').trim(),
    );

    const columnIndexes = this.getColumnIndexes(
      headers,
      requiredColumns,
    );

    const excelRows = rows
      .slice(headerRowIndex + 1)
      .filter((row) =>
        row.some((cell) => String(cell ?? '').trim() !== ''),
      );

    if (!excelRows.length) {
      throw new BadRequestException(
        'Excel file contains no user records.',
      );
    }

    const summary = {
      totalRows: excelRows.length,
      inserted: 0,
      skippedMissingValues: 0,
      skippedInvalidCorporate: 0,
      skippedInvalidBranch: 0,
      skippedDuplicates: 0,
    };

    // Track duplicates within this upload
    const uploadedMobiles = new Set<string>();
    const uploadedEmails = new Set<string>();

    // Load existing banks
    const banks = await this.prisma.bank.findMany({
      select: {
        id: true,
        bankCode: true,
      },
    });

    const bankMap = new Map(
      banks.map((bank) => [
        this.normalize(bank.bankCode),
        bank.id,
      ]),
    );

    // Load existing branches
    const branches = await this.prisma.bankBranch.findMany({
      select: {
        id: true,
        bankId: true,
        branchCode: true,
      },
    });

    const branchMap = new Map(
      branches.map((branch) => [
        `${branch.bankId}_${this.normalize(branch.branchCode)}`,
        branch.id,
      ]),
    );

    // Load existing global mobile numbers and emails
    const existingUsers = await this.prisma.rrbUser.findMany({
      select: {
        mobileNo: true,
        email: true,
      },
    });

    const existingMobiles = new Set(
      existingUsers
        .map((user) => user.mobileNo?.trim())
        .filter((value): value is string => !!value)
        .map((value) => value.toLowerCase()),
    );

    const existingEmails = new Set(
      existingUsers.map((user) => user.email.trim().toLowerCase()),
    );

    for (const row of excelRows) {
      const corporate = this.getCellValue(
        row,
        columnIndexes,
        'Corporate',
      );

      const name = this.getCellValue(
        row,
        columnIndexes,
        'Name',
      );

      const mobileNo = this.getCellValue(
        row,
        columnIndexes,
        'Mobile no',
      );

      const email = this.getCellValue(
        row,
        columnIndexes,
        'Email ID',
      ).toLowerCase();

      const branchCode = this.getCellValue(
        row,
        columnIndexes,
        'Branch Code',
      );

      // Skip rows with missing mandatory values
      if (
        !this.isValidValue(corporate) ||
        !this.isValidValue(name) ||
        !this.isValidValue(mobileNo) ||
        !this.isValidValue(email) ||
        !this.isValidValue(branchCode)
      ) {
        summary.skippedMissingValues++;
        continue;
      }

      // Corporate must already exist
      const bankId = bankMap.get(this.normalize(corporate));

      if (!bankId) {
        summary.skippedInvalidCorporate++;
        continue;
      }

      // Branch must belong to the resolved bank
      const branchId = branchMap.get(
        `${bankId}_${this.normalize(branchCode)}`,
      );

      if (!branchId) {
        summary.skippedInvalidBranch++;
        continue;
      }

      const normalizedMobile = mobileNo.trim().toLowerCase();
      const normalizedEmail = email.trim().toLowerCase();

      // Check duplicates globally and within this upload
      if (
        existingMobiles.has(normalizedMobile) ||
        existingEmails.has(normalizedEmail) ||
        uploadedMobiles.has(normalizedMobile) ||
        uploadedEmails.has(normalizedEmail)
      ) {
        summary.skippedDuplicates++;
        continue;
      }

      try {
        await this.prisma.rrbUser.create({
          data: {
            bankId,
            branchId,
            employeeName: name,
            mobileNo: mobileNo.trim(),
            email: normalizedEmail,
            employeeId: null,
            position: null,
            dateOfBirth: null,
            gender: null,
            isActive: true,
          },
        });

        existingMobiles.add(normalizedMobile);
        existingEmails.add(normalizedEmail);
        uploadedMobiles.add(normalizedMobile);
        uploadedEmails.add(normalizedEmail);

        summary.inserted++;
      } catch (error) {
        // Handle concurrent uploads and unique constraint violations
        if (
          error &&
          typeof error === 'object' &&
          'code' in error &&
          error.code === 'P2002'
        ) {
          summary.skippedDuplicates++;
          continue;
        }

        throw error;
      }
    }

    return summary;
  }

  async getStatistics() {
    const [
      totalSPs,
      totalBanks,
      totalBranches,
      activeSPs,
      transferredSPs,
      retiredSPs,
      inactiveSPs,
      resignedSPs,
    ] = await Promise.all([
      this.prisma.rrbUser.count(),
      this.prisma.bank.count(),
      this.prisma.bankBranch.count(),
      this.prisma.rrbUser.count({
        where: { spStatus: SP_STATUS.ACTIVE },
      }),
      this.prisma.rrbUser.count({
        where: { spStatus: SP_STATUS.TRANSFERRED },
      }),
      this.prisma.rrbUser.count({
        where: { spStatus: SP_STATUS.RETIRED },
      }),
      this.prisma.rrbUser.count({
        where: { spStatus: SP_STATUS.INACTIVE },
      }),
      this.prisma.rrbUser.count({
        where: { spStatus: SP_STATUS.RESIGNED },
      }),
    ]);

    return {
      totalSPs,
      totalBanks,
      totalBranches,
      activeSPs,
      transferredSPs,
      retiredSPs,
      inactiveSPs,
      resignedSPs,
    };
  }

  async searchUsers(search: string) {
    const query = search?.trim();

    if (!query) return [];

    const users = await this.prisma.rrbUser.findMany({
      where: {
        OR: [
          { employeeName: { contains: query } },
          { mobileNo: { contains: query } },
        ],
      },
      take: 5,
      orderBy: {
        employeeName: 'asc',
      },
      select: {
        id: true,
        employeeId: true,
        employeeName: true,
        mobileNo: true,
        email: true,
        isActive: true,
        spStatus: true,
        bank: {
          select: {
            bankName: true,
          },
        },
        branch: {
          select: {
            branchCode: true,
            branchName: true,
          },
        },
      },
    });

    return users.map((user) => ({
      id: user.id,
      employeeId: user.employeeId,
      employeeName: user.employeeName,
      mobileNo: user.mobileNo,
      email: user.email,
      isActive: user.isActive,
      spStatus: user.spStatus,
      spStatusLabel: SP_STATUS_LABELS
      [user.spStatus] ?? 'Unknown',
      bankName: user.bank.bankName,
      branchCode: user.branch?.branchCode ?? null,
      branchName: user.branch?.branchName ?? null,
    }));
  }


  async getMilestones(userId: number) {
    const user = await this.prisma.rrbUser.findUnique({
      where: { id: userId },
      select: {
        id: true,
        bankId: true,
        employeeId: true,
        panNo: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const pan = user.panNo?.trim().toUpperCase() || null;
    const employeeId = user.employeeId?.trim() || null;

    // Format dates consistently.
    const formatDate = (value: Date | null | undefined): string | null => {
      if (!value) return null;

      return new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(value);
    };

    const cleanValue = (value: string | null | undefined): string | null => {
      return value?.trim() || null;
    };

    // Return empty dashboard when neither identifier is available.
    if (!pan && !employeeId) {
      return {
        totalMilestones: 5,
        completedCount: 0,
        overallProgress: 0,
        currentMilestone: null,
        milestones: [],
      };
    }

    // 1. Fetch latest milestone using PAN, otherwise employee ID.
    const milestone = await this.prisma.milestoneLog.findFirst({
      where: pan
        ? { pan }
        : { employeeId },
      orderBy: [
        { createdAt: 'desc' },
        { id: 'desc' },
      ],
    });

    if (!milestone) {
      return {
        totalMilestones: 5,
        completedCount: 0,
        overallProgress: 0,
        currentMilestone: null,
        milestones: [],
      };
    }

    // 2. Resolve SP application.
    let application = null;

    if (milestone.spFormId) {
      application = await this.prisma.spForm.findUnique({
        where: {
          id: milestone.spFormId,
        },
      });
    } else if (pan) {
      application = await this.prisma.spForm.findFirst({
        where: {
          pan,
        },
        orderBy: [
          { createdAt: 'desc' },
          { id: 'desc' },
        ],
      });
    }

    // 3. Fetch registration approver.
    const registration = employeeId
      ? await this.prisma.rrbRegistration.findFirst({
        where: {
          bankId: user.bankId,
          employeeId,
          status: 'APPROVED',
        },
        orderBy: [
          { approvedRejectDate: 'desc' },
          { id: 'desc' },
        ],
        select: {
          approvedRejectUserId: true,
        },
      })
      : null;

    const approver = registration?.approvedRejectUserId
      ? await this.prisma.ssoUser.findUnique({
        where: {
          id: registration.approvedRejectUserId,
        },
        select: {
          employeeName: true,
        },
      })
      : null;

    // 4. Fetch examination master information.
    const [examCenter, examLanguage] = await Promise.all([
      application?.examCenterLocation
        ? this.prisma.examCenter.findUnique({
          where: {
            center: application.examCenterLocation,
          },
          select: {
            center: true,
          },
        })
        : null,

      application?.examLanguage
        ? this.prisma.examLanguage.findUnique({
          where: {
            language: application.examLanguage,
          },
          select: {
            language: true,
          },
        })
        : null,
    ]);

    // 5. Fetch licensing information from III dump tables.
    const [corRecord, liveSpRecord] = pan
      ? await Promise.all([
        this.prisma.corDump.findFirst({
          where: {
            pan,
          },
          orderBy: [
            { updatedAt: 'desc' },
            { id: 'desc' },
          ],
        }),

        this.prisma.liveSpMis.findFirst({
          where: {
            panHrms: pan,
          },
          orderBy: [
            { updatedAt: 'desc' },
            { id: 'desc' },
          ],
        }),
      ])
      : [null, null];

    // 6. Build frontend detail values.
    const milestones = [
      {
        number: '01',
        title: 'Registration',
        details: [
          {
            label: 'Registration Date',
            value: formatDate(milestone.registrationRequest),
          },
          {
            label: 'Registration Approved By',
            value: cleanValue(approver?.employeeName),
          },
        ],
      },
      {
        number: '02',
        title: 'SP Application',
        details: [
          {
            label: 'Application Submitted',
            value: formatDate(milestone.formSubmit),
          },
          {
            label: 'Application Approved',
            value: formatDate(milestone.formApprove),
          },
          {
            label: 'Application No.',
            value: cleanValue(application?.applicationNumber),
          },
        ],
      },
      {
        number: '03',
        title: 'Training',
        details: [
          {
            label: 'URN Number',
            value: cleanValue(milestone.urn) ??
              cleanValue(application?.urn),
          },
          {
            label: 'URN Generated Date',
            value: formatDate(milestone.urnGenerate),
          },
          {
            label: 'Training Start Date',
            value: formatDate(milestone.trainingStart) ??
              formatDate(application?.trainingStartDate),
          },
          {
            label: 'Training Complete Date',
            value: formatDate(milestone.trainingComplete) ??
              formatDate(application?.trainingEndDate),
          },
        ],
      },
      {
        number: '04',
        title: 'Examination',
        details: [
          {
            label: 'Exam Center / Language',
            value: examCenter?.center && examLanguage?.language
              ? `${examCenter.center} | ${examLanguage.language}`
              : null,
          },
          {
            label: 'Batch ID',
            value: cleanValue(application?.batchId),
          },
          {
            label: 'Batch ID Generated Date',
            value: formatDate(milestone.batchidGenerate) ??
              formatDate(application?.batchIdGenDate),
          },
          {
            label: 'Exam Date',
            value: formatDate(milestone.examDate) ??
              formatDate(application?.examAppearedDate),
          },
          {
            label: 'Exam Result',
            value: cleanValue(application?.examResult) ??
              (milestone.examPass
                ? 'Pass'
                : milestone.examFail
                  ? 'Fail'
                  : null),
          },
        ],
      },
      {
        number: '05',
        title: 'Licensing',
        details: [
          {
            label: 'COR Number',
            value: cleanValue(corRecord?.corNo),
          },
          {
            label: 'Party ID',
            value: cleanValue(liveSpRecord?.mdmPartyId),
          },
          {
            label: 'Licensing Date',
            value: formatDate(corRecord?.certificateIssuedOn),
          },
          {
            label: 'License Valid From',
            value: formatDate(corRecord?.validFrom),
          },
          {
            label: 'License Valid Till',
            value: formatDate(corRecord?.validTill),
          },
          {
            label: 'Live SP Code',
            value: cleanValue(liveSpRecord?.spCode),
          },
        ],
      },
    ];

    // 7. Calculate status and progress sequentially.
    let previousMilestonesCompleted = true;

    const calculatedMilestones = milestones.map((item) => {
      const totalDetails = item.details.length;

      const validDetails = item.details.filter(
        (detail) =>
          detail.value !== null &&
          detail.value !== undefined &&
          detail.value.trim() !== '',
      ).length;

      let status: 'Completed' | 'In Progress' | 'Not Started';
      let progress = 0;

      if (!previousMilestonesCompleted) {
        // Do not allow progress until all previous milestones are completed.
        status = 'Not Started';
      } else if (validDetails === totalDetails) {
        status = 'Completed';
        progress = 100;
      } else if (validDetails > 0) {
        status = 'In Progress';
        progress = Math.round((validDetails / totalDetails) * 100);
      } else {
        status = 'Not Started';
      }

      // The next milestone can progress only if this one is completed.
      previousMilestonesCompleted = status === 'Completed';

      return {
        ...item,
        status,
        progress,
      };
    });

    // 8. Calculate overall dashboard progress.
    const completedCount = calculatedMilestones.filter(
      (item) => item.status === 'Completed',
    ).length;

    const overallProgress = Math.round(
      calculatedMilestones.reduce(
        (total, item) => total + item.progress / 5,
        0,
      ),
    );

    // 9. Identify current milestone.
    const currentMilestone = calculatedMilestones.find(
      (item) => item.status === 'In Progress',
    );

    return {
      totalMilestones: 5,
      completedCount,
      overallProgress,
      currentMilestone: currentMilestone?.title ?? null,
      milestones: calculatedMilestones,
    };
  }

}
