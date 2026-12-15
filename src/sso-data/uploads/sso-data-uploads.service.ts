import * as xlsx from 'xlsx';
import * as fs from 'node:fs';
import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ExcelService } from '../../common/services/excel/excel.service.js';

const EXAM_CENTER_HEADERS = [
    'Center Name',
    'District',
    'State',
    'Pincode',
    'Is active?',
    'Center Type',
    'Address line 1',
    'Address line 2',
    'Address line 3',
];

@Injectable()
export class SsoDataUploadsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly excelService: ExcelService,
    ) { }

    async bulkUrn(file?: Express.Multer.File) {
        console.log('hi - Bulk Update URN', file?.originalname);

        if (!file) {
            throw new BadRequestException('Please upload a file.');
        }

        const rowsFound = 0;
        let rowsUpdated = 0;
        const importError: Record<string, string> = {};

        try {
            // Read uploaded file from memory or disk.
            const fileBuffer = file.buffer?.length
                ? file.buffer
                : file.path
                    ? fs.readFileSync(file.path)
                    : null;

            if (!fileBuffer) {
                throw new BadRequestException('Unable to read uploaded file.');
            }

            const requiredColumns = [
                'Corporate',
                'App No',
                'URN Ref No',
                'PAN',
                'Date of Data Shared with SPOC',
            ];

            const { rows: sheetData } = await this.excelService.parseFile(
                file,
                requiredColumns,
            );

            let rowNumber = 0;

            for (const sheetRow of sheetData) {
                rowNumber++;

                try {
                    const corporate = String(sheetRow['Corporate'] ?? '').trim().toLowerCase() === "rrb-sp";
                    const applicationNumber = String(sheetRow['App No'] ?? '').trim();
                    const urn = String(sheetRow['URN Ref No'] ?? '').trim();
                    const pan = String(sheetRow['PAN'] ?? '').trim();
                    const spocDate = String(sheetRow['Date of Data Shared with SPOC'] ?? '').trim();

                    if (!corporate) {
                        throw new Error('Invalid Corporate..');
                    }

                    if (!applicationNumber) {
                        throw new Error('Reference Id : blank field');
                    }

                    if (!urn) {
                        throw new Error('URN Invalid : blank field');
                    }

                    if (!pan) {
                        throw new Error('PAN Invalid : blank field');
                    }

                    if (!spocDate) {
                        throw new Error('SPOC Date Invalid');
                    }

                    await this.prisma.$transaction(async (tx) => {
                        // Find application using Application Number.
                        const spForm = await tx.spForm.findUnique({
                            where: {
                                applicationNumber,
                            },
                        });

                        if (!spForm) {
                            throw new Error(`REFERENCE_ID_NOT_FOUND : ${applicationNumber}`);
                        }

                        if (!spForm.pan?.trim()) {
                            throw new Error(`PAN_NOT_FOUND : ${applicationNumber}`);
                        }

                        // Update application status.
                        const spExamEntryCheck = await tx.spExam.findFirst({
                            where: {
                                spFormId: spForm?.id
                            }
                        });
                        if (spExamEntryCheck) {
                            await tx.spForm.update({
                                where: {
                                    id: spForm.id,
                                },
                                data: {
                                    applicationStatus: 'pending_training_registration',
                                },
                            });
                        }
                        else {
                            await tx.spExam.create({
                                data: {
                                    spFormId: spForm.id,
                                    spUserId: spForm.createdByUserId != null
                                        ? String(spForm.createdByUserId)
                                        : null,
                                    urn,
                                    dateSharedWithSpoc: spForm.hoUpdateDate

                                }
                            })
                        }

                        // Search milestone using PAN + URN.
                        const existingMilestone = await tx.milestoneLog.findFirst({
                            where: {
                                pan: spForm.pan,
                                urn,
                            },
                        });

                        const now = new Date();

                        if (existingMilestone) {
                            // Update existing milestone.
                            await tx.milestoneLog.update({
                                where: {
                                    id: existingMilestone.id,
                                },
                                data: {
                                    urn,
                                    urnGenerate: now,
                                    insurerType: spForm.compositeOrGeneral
                                },
                            });
                        } else {
                            // Create milestone if not available.
                            await tx.milestoneLog.create({
                                data: {
                                    spFormId: spForm.id,
                                    spUserId: spForm.createdByUserId,
                                    pan: spForm.pan,
                                    urn,
                                    urnGenerate: now,
                                    insurerType: spForm.compositeOrGeneral
                                },
                            });
                        }
                    });

                    rowsUpdated++;
                } catch (error) {
                    importError[`#${rowNumber}`] =
                        error instanceof Error ? error.message : 'Unknown error';
                }
            }

            return {
                success: true,
                message: 'URN Bulk Update submitted successfully.',
                data: {
                    reqFileName: file.originalname,
                    import_error: importError,
                    rows_found: rowNumber,
                    rows_updated: rowsUpdated,
                },
            };
        } finally {
            // Remove temporary uploaded file when disk storage is used.
            if (file.path && fs.existsSync(file.path)) {
                fs.unlinkSync(file.path);
            }
        }
    }

    async iiiStatus(file?: Express.Multer.File) {
        console.log('hi - SP III Status Dump', file?.originalname);
        return { success: true, message: 'hi - SP III Status Dump' };
    }

    async cor(file?: Express.Multer.File) {
        console.log('hi - COR Dump', file?.originalname);
        return { success: true, message: 'hi - COR Dump' };
    }

    async freshTraining(file?: Express.Multer.File) {
        console.log('hi - Fresh Training Report', file?.originalname);
        return { success: true, message: 'hi - Fresh Training Report' };
    }

    async renewalTraining(file?: Express.Multer.File) {
        console.log('hi - Renewal Training Report', file?.originalname);
        return { success: true, message: 'hi - Renewal Training Report' };
    }

    async examCenters(file?: Express.Multer.File) {
        try {
            const { rows } = await this.excelService.parseFile(
                file,
                EXAM_CENTER_HEADERS,
                'Active Exam Center',
            );

            if (!rows.length) {
                throw new BadRequestException('Empty Exam Centers.');
            }

            const data = rows.map((row, index) => {
                const centerName = String(row['Center Name'] ?? '').trim();
                const district = String(row['District'] ?? '').trim();
                const state = String(row['State'] ?? '').trim();
                const pincodeValue = String(row['Pincode'] ?? '').trim();
                const activeValue = String(row['Is active?'] ?? '').trim();
                const address1 = String(row['Address line 1'] ?? '').trim();
                const address2 = String(row['Address line 2'] ?? '').trim();
                const address3 = String(row['Address line 3'] ?? '').trim();

                if (!centerName || !district || !state || !pincodeValue) {
                    throw new BadRequestException(
                        `Required value missing at Excel row ${index + 2}.`,
                    );
                }

                if (!/^\d{6}$/.test(pincodeValue)) {
                    throw new BadRequestException(
                        `Invalid Pincode at Excel row ${index + 2}.`,
                    );
                }

                if (!['Active', 'Inactive'].includes(activeValue)) {
                    throw new BadRequestException(
                        `Invalid Is active? value at Excel row ${index + 2}. Use Active or Inactive.`,
                    );
                }

                return {
                    center: centerName,
                    district,
                    state,
                    pincode: pincodeValue,
                    isActive: activeValue,
                    address1,
                    address2,
                    address3,
                };
            });

            // Detect duplicate exam centers in the uploaded file
            const centerNames = data.map(item =>
                item.center.toLowerCase(),
            );

            if (new Set(centerNames).size !== centerNames.length) {
                throw new BadRequestException(
                    'Duplicate Exam Center names found in uploaded Excel.',
                );
            }

            // Replace existing records atomically
            await this.prisma.$transaction(async (tx) => {
                await tx.examCenter.deleteMany({});

                await tx.examCenter.createMany({
                    data,
                });
            });

            return {
                success: true,
                message: 'Exam Centers Updated Successfully.',
                totalRecords: data.length,
            };
        } finally {
            await this.excelService.deleteUploadedFile(file);
        }
    }
}
