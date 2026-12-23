
import { BadRequestException, Injectable } from '@nestjs/common';
import type { Express } from 'express';
import * as XLSX from 'xlsx';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class BranchMasterService {
  constructor(private readonly prisma: PrismaService) { }

  async upload(file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Please upload an Excel file.');
    }

    const allowedExtensions = ['.xlsx', '.xls'];
    const extension = file.originalname
      .substring(file.originalname.lastIndexOf('.'))
      .toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      throw new BadRequestException(
        'Only .xlsx and .xls files are allowed.',
      );
    }

    if (!file.buffer || file.buffer.length === 0) {
      throw new BadRequestException('Uploaded Excel file is empty.');
    }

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

    let rows: unknown[][];

    try {
      const workbook = XLSX.read(file.buffer, { type: 'buffer' });

      const sheetName = 'Data';
      const worksheet = workbook.Sheets[sheetName];

      if (!worksheet) {
        throw new BadRequestException(
          `Worksheet "${sheetName}" not found in the uploaded Excel file.`,
        );
      }

      rows = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        defval: '',
        blankrows: false,
      }) as unknown[][];

      if (!rows.length) {
        throw new BadRequestException('Excel worksheet is empty.');
      }
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new BadRequestException(
        'Unable to read the Excel file. Please check that it is a valid Excel document.',
      );
    }

    const normalize = (value: string) =>
      value.trim().replace(/\s+/g, ' ').toLowerCase();

    // Automatically identify the header row
    const headerRowIndex = rows.findIndex((row) => {
      const rowColumns = new Set(
        row.map((cell) => normalize(String(cell ?? ''))),
      );

      return (
        rowColumns.has(normalize('Corporate')) ||
        rowColumns.has(normalize('Corporate Name')) ||
        rowColumns.has(normalize('Branch Code'))
      );
    });

    if (headerRowIndex === -1) {
      throw new BadRequestException(
        'Could not identify the Excel header row.',
      );
    }

    const headers = rows[headerRowIndex].map((header) =>
      String(header ?? '').replace(/^\uFEFF/, '').trim(),
    );

    // Validate required columns
    const uploadedColumns = new Set(headers.map(normalize));

    const missingColumns = requiredColumns.filter(
      (column) => !uploadedColumns.has(normalize(column)),
    );

    if (missingColumns.length) {
      throw new BadRequestException({
        success: false,
        message: 'Excel file is missing required columns.',
        missingColumns,
        requiredColumns,
      });
    }

    // Map Excel columns to their indexes
    const columnIndexes = new Map(
      headers.map((header, index) => [normalize(header), index]),
    );

    const getCellValue = (
      row: unknown[],
      column: string,
    ): string => {
      const index = columnIndexes.get(normalize(column));

      return index === undefined
        ? ''
        : String(row[index] ?? '').trim();
    };

    // Treat empty, "-" and "_" as invalid values
    const isValidValue = (value: string): boolean => {
      const normalizedValue = value.trim();

      return (
        normalizedValue !== '' &&
        normalizedValue !== '-' &&
        normalizedValue !== '_'
      );
    };

    // Optional fields become null when empty, "-" or "_"
    const getOptionalValue = (
      row: unknown[],
      column: string,
    ): string | null => {
      const value = getCellValue(row, column);

      return isValidValue(value) ? value : null;
    };

    // Read Excel data rows
    const branchRows = rows
      .slice(headerRowIndex + 1)
      .filter((row) =>
        row.some((cell) => String(cell ?? '').trim() !== ''),
      );

    if (!branchRows.length) {
      throw new BadRequestException(
        'Excel file contains no branch records.',
      );
    }

    // Prepare records and skip rows with invalid mandatory values
    const records = branchRows
      .map((row) => {
        const corporate = getCellValue(row, 'Corporate');
        const corporateName = getCellValue(row, 'Corporate Name');
        const branchCode = getCellValue(row, 'Branch Code');

        // Skip this row if any mandatory value is missing or invalid
        if (
          !isValidValue(corporate) ||
          !isValidValue(corporateName) ||
          !isValidValue(branchCode)
        ) {
          return null;
        }

        return {
          corporate,
          corporateName,
          branchCode,
          branchName: getOptionalValue(row, 'Branch Name'),
          network: getOptionalValue(row, 'Network'),
          zone: getOptionalValue(row, 'Zone'),
          region: getOptionalValue(row, 'Region'),
          sbigBranchId: getOptionalValue(row, 'SBI GI Branch'),
          circle: getOptionalValue(row, 'Circle'),
        };
      })
      .filter((record) => record !== null);

    if (!records.length) {
      throw new BadRequestException(
        'No valid branch records found in the Excel file.',
      );
    }

    // Check Corporate code/name consistency
    // Check Corporate code/name consistency (case-insensitive)
    const bankNames = new Map<string, string>();

    for (const record of records) {
      const existingName = bankNames.get(record.corporate);

      if (
        existingName &&
        existingName.trim().toLowerCase() !==
        record.corporateName.trim().toLowerCase()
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
    return await this.prisma.$transaction(async (tx) => {
      const bankIds = new Map<string, number>();

      let banksProcessed = 0;
      let branchesProcessed = 0;

      for (const record of records) {
        let bankId = bankIds.get(record.corporate);

        // Find or create bank using Corporate as bank_code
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

        // Insert/update branch using bankId + branchCode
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
        skippedRows: branchRows.length - records.length,
      };
    });
  }

  async getStatistics() {
    const [
      totalBranches,
      totalBanks,
      activeBranches,
      inactiveBranches,
      networks,
      zones,
    ] = await Promise.all([
      this.prisma.bankBranch.count(),
      this.prisma.bank.count(),
      this.prisma.bankBranch.count({
        where: { isActive: true },
      }),
      this.prisma.bankBranch.count({
        where: { isActive: false },
      }),
      this.prisma.bankBranch.groupBy({
        by: ['network'],
        where: { network: { not: null } },
      }),
      this.prisma.bankBranch.groupBy({
        by: ['zone'],
        where: { zone: { not: null } },
      }),
    ]);

    return {
      totalBranches,
      totalBanks,
      totalNetworks: networks.filter((item) => item.network?.trim()).length,
      totalZones: zones.filter((item) => item.zone?.trim()).length,
      activeBranches,
      inactiveBranches,
    };
  }

  async searchBranches(search: string) {
    const query = search?.trim();

    if (!query) return [];

    const branches = await this.prisma.bankBranch.findMany({
      where: {
        OR: [
          { branchName: { contains: query } },
          { branchCode: { contains: query } },
          {
            bank: {
              is: {
                bankName: { contains: query },
              },
            },
          },
        ],
      },
      take: 5,
      orderBy: {
        branchName: 'asc',
      },
      select: {
        id: true,
        branchCode: true,
        branchName: true,
        network: true,
        zone: true,
        region: true,
        circle: true,
        sbigBranchId: true,
        isActive: true,
        bank: {
          select: {
            bankName: true,
          },
        },
      },
    });

    return branches.map((branch) => ({
      id: branch.id,
      branchCode: branch.branchCode,
      branchName: branch.branchName,
      bankName: branch.bank.bankName,
      network: branch.network,
      zone: branch.zone,
      region: branch.region,
      circle: branch.circle,
      sbigBranchId: branch.sbigBranchId,
      isActive: branch.isActive,
    }));
  }

  async uploadRrbMapping(file?: Express.Multer.File) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Please upload a valid Excel file.');
    }

    const extension = file.originalname
      .substring(file.originalname.lastIndexOf('.'))
      .toLowerCase();

    if (!['.xlsx', '.xls'].includes(extension)) {
      throw new BadRequestException('Only .xlsx and .xls files are allowed.');
    }

    const workbook = XLSX.read(file.buffer, { type: 'buffer' });
    const sheetName = 'RRB Bank';
    if (!sheetName) {
      throw new BadRequestException('Excel worksheet not found.');
    }

    const rows = XLSX.utils.sheet_to_json<unknown[]>(
      workbook.Sheets[sheetName],
      {
        header: 1,
        defval: '',
        blankrows: false,
        raw: false,
      },
    );

    const normalize = (value: unknown) =>
      String(value ?? '').trim().replace(/\s+/g, ' ');

    const upper = (value: unknown) => normalize(value).toUpperCase();

    const requiredColumns = [
      'Bank Name',
      'Sub Channel-2',
      'SBI GIC Branch',
      'Bank code',
      'Bank Branch Name',
      'IMD Code/Sales Channel Code',
      'Agreement code',
      'Zone',
      'Circles',
    ];

    const headerIndex = rows.findIndex((row) => {
      const headers = new Set(row.map((cell) => upper(cell)));
      return requiredColumns.every((column) => headers.has(upper(column)));
    });

    if (headerIndex === -1) {
      throw new BadRequestException(
        'Excel header row is missing required columns.',
      );
    }

    const headers = rows[headerIndex].map((cell) => upper(cell));
    const indexes = new Map(headers.map((header, index) => [header, index]));

    const records = rows
      .slice(headerIndex + 1)
      .map((row, index) => {
        const get = (column: string) => {
          const columnIndex = indexes.get(upper(column));
          return columnIndex === undefined
            ? ''
            : normalize(row[columnIndex]);
        };

        return {
          excelRow: headerIndex + index + 2,
          bankCode: upper(get('Bank Name')),
          bankName: upper(get('Sub Channel-2')),
          sbigBranchName: upper(get('SBI GIC Branch')),
          branchCode: get('Bank code'),
          branchName: upper(get('Bank Branch Name')),
          imdCode: get('IMD Code/Sales Channel Code'),
          agreementCode: get('Agreement code'),
          zone: upper(get('Zone')),
          circleName: upper(get('Circles')),
        };
      })
      .filter((record) =>
        Object.values(record).some((value) => String(value).trim() !== ''),
      );

    if (!records.length) {
      throw new BadRequestException('No branch records found in Excel.');
    }

    // Validate mandatory values before starting the transaction.
    for (const record of records) {
      const missing = [
        ['Bank Name', record.bankCode],
        ['Sub Channel-2', record.bankName],
        ['SBI GIC Branch', record.sbigBranchName],
        ['Bank code', record.branchCode],
        ['Bank Branch Name', record.branchName],
        ['Circles', record.circleName],
      ].filter(([, value]) => !value);

      if (missing.length) {
        throw new BadRequestException(
          `Missing required values at Excel row ${record.excelRow}: ${missing.map(([name]) => name).join(', ')}`,
        );
      }
    }

    // A bank code must not have multiple names in the same upload.
    const bankNames = new Map<string, string>();

    for (const record of records) {
      if (!bankNames.has(record.bankCode)) {
        bankNames.set(record.bankCode, record.bankName);
      }
    }

    return this.prisma.$transaction(
      async (tx) => {
        const bankCache = new Map<string, number>();
        const sbigBranchCache = new Map<string, number>();
        const circleCache = new Map<string, string>();

        let banksProcessed = 0;
        let sbigBranchesCreated = 0;
        let circlesCreated = 0;
        let branchesCreated = 0;
        let branchesUpdated = 0;

        for (const record of records) {
          // 1. Find or create SBI GIC branch.
          let sbigBranchId = sbigBranchCache.get(record.sbigBranchName);

          if (!sbigBranchId) {
            let sbigBranch = await tx.sbigBranch.findFirst({
              where: {
                branchName: record.sbigBranchName,
              },
              select: { id: true },
            });

            if (!sbigBranch) {
              sbigBranch = await tx.sbigBranch.create({
                data: {
                  branchName: record.sbigBranchName,
                },
                select: { id: true },
              });

              sbigBranchesCreated++;
            }

            sbigBranchId = sbigBranch.id;
            sbigBranchCache.set(record.sbigBranchName, sbigBranchId);
          }

          // 2. Find or create circle.
          let circleCode = circleCache.get(record.circleName);

          if (!circleCode) {
            const existingCircle = await tx.branchCircle.findFirst({
              where: {
                circleName: record.circleName,
              },
              select: {
                circleCode: true,
              },
            });

            if (existingCircle) {
              circleCode = existingCircle.circleCode;
            } else {
              circleCode = record.circleName.replace(/\s+/g, '_');

              // Avoid assigning the same code to a different circle.
              const conflictingCircle = await tx.branchCircle.findUnique({
                where: { circleCode },
                select: { circleName: true },
              });

              if (conflictingCircle) {
                throw new BadRequestException(
                  `Circle code "${circleCode}" is already assigned to "${conflictingCircle.circleName}".`,
                );
              }

              await tx.branchCircle.create({
                data: {
                  circleCode,
                  circleName: record.circleName,
                },
              });

              circlesCreated++;
            }

            circleCache.set(record.circleName, circleCode);
          }

          // 3. Find or create bank.
          let bankId = bankCache.get(record.bankCode);

          if (!bankId) {
            const bank = await tx.bank.upsert({
              where: {
                bankCode: record.bankCode,
              },
              create: {
                bankCode: record.bankCode,
                bankName: bankNames.get(record.bankCode)!,
                isActive: true,
              },
              update: {},
              select: { id: true },
            });

            bankId = bank.id;
            bankCache.set(record.bankCode, bankId);
            banksProcessed++;
          }

          // 4. Find or create/update bank branch.
          const existingBranch = await tx.bankBranch.findUnique({
            where: {
              bankId_branchCode: {
                bankId,
                branchCode: record.branchCode,
              },
            },
            select: { id: true },
          });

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
              branchName: record.branchName,
              imdCode: record.imdCode || null,
              agreementCode: record.agreementCode || null,
              zone: record.zone || null,
              sbigBranchId,
              circleCode,
            },
            update: {
              branchName: record.branchName,
              imdCode: record.imdCode || null,
              agreementCode: record.agreementCode || null,
              zone: record.zone || null,
              sbigBranchId,
              circleCode,
            },
          });

          if (existingBranch) {
            branchesUpdated++;
          } else {
            branchesCreated++;
          }
        }

        return {
          totalRows: records.length,
          banksProcessed,
          sbigBranchesCreated,
          circlesCreated,
          branchesCreated,
          branchesUpdated,
        };
      },
      {
        maxWait: 10000,
        timeout: 120000,
      },
    );
  }
}
