import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as XLSX from 'xlsx';
import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ExcelService } from '../../common/services/excel/excel.service.js';
import { config } from '../../config/constants.js';
import { MILESTONE_STATUS } from '../../common/constants/sp-status.js';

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
                    ? fs.readFile(file.path)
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
                                pan
                            },
                        });

                        if (!spForm) {
                            throw new Error(`REFERENCE_ID_PAN_NOT_FOUND : ${applicationNumber}, ${pan}`);
                        }


                        // Update application status.
                        const spExamEntryCheck = await tx.spExam.findFirst({
                            where: {
                                spFormId: spForm?.id,
                                spUserId: String(spForm?.createdByUserId),
                            }
                        });
                        if (spExamEntryCheck) {
                            await tx.spExam.update({
                                where: {
                                    id: spExamEntryCheck.id
                                },
                                data: {
                                    urn,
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

                        // update sp form status
                        await tx.spForm.update({
                            where: {
                                id: spForm.id
                            },
                            data: {
                                applicationStatus: MILESTONE_STATUS.UrnGenerated
                            }
                        })

                        // Search milestone using PAN + URN.
                        const existingMilestone = await tx.milestoneLog.findFirst({
                            where: {
                                pan: spForm.pan,
                                spFormId: spForm.id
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
                                    branchId: spForm.branchId,
                                    urnGenerate: now,
                                    insurerType: spForm.compositeOrGeneral,
                                    employeeId: String(spForm.createdByUserId),
                                    formApprove: spForm.hoUpdateDate,
                                },
                            });
                        } else {
                            // Create milestone if not available.
                            await tx.milestoneLog.create({
                                data: {
                                    spFormId: spForm.id,
                                    branchId: spForm.branchId,
                                    spUserId: spForm.createdByUserId,
                                    pan: spForm.pan,
                                    urn,
                                    urnGenerate: now,
                                    insurerType: spForm.compositeOrGeneral,
                                    formApprove: spForm.hoUpdateDate,
                                    employeeId: String(spForm.createdByUserId),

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
            if (file?.path) {
                try {
                    await fs.unlink(file.path);
                } catch (error: any) {
                    if (error.code !== 'ENOENT') {
                        console.error('Failed to remove temporary uploaded file:', error);
                    }
                }
            }
        }
    }

    async bulkSpExamRequest(
        file?: Express.Multer.File,
        ssoUser?: {
            id: number | string;
            employeeId?: string | null;
        },
    ) {
        if (!file) {
            throw new BadRequestException('Please upload an Excel file.');
        }
        console.log("------------------------------------------ssoUser----------------------", ssoUser)
        if (!ssoUser?.id || !ssoUser.employeeId?.trim()) {
            throw new BadRequestException(
                'Invalid SSO user session or employee ID.',
            );
        }

        const requiredHeaders = [
            'Corporate',
            'App No',
            'URN Ref No',
            'Candidate/Corporate Name',
            'Mobile No',
            'Exam Center Location',
            'Exam Language',
            'Email ID',
            'PAN',
            'SBIGI Branch ID',
            'SBIGI Branch Name',
            'Circle',
            'Exam Date 1',
            'Exam Date 2',
            'Exam Date 3',
            'Payment mode',
            'Batch ID',
            'Request received From',
            'Request received Date',
        ];

        const { headers, rows } = await this.excelService.parseFile(
            file,
            requiredHeaders,
        );

        if (!rows.length) {
            throw new BadRequestException('No records found in uploaded Excel.');
        }

        const ssoUserId = Number(ssoUser.id);

        if (!Number.isSafeInteger(ssoUserId) || ssoUserId <= 0) {
            throw new BadRequestException('Invalid SSO user ID.');
        }

        const now = new Date();

        // Always calculate the permitted date range using the Indian calendar.
        const getISTDate = (date: Date): string =>
            new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Asia/Kolkata',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
            }).format(date);

        const addDays = (dateString: string, days: number): string => {
            const [year, month, day] = dateString.split('-').map(Number);
            const date = new Date(Date.UTC(year, month - 1, day + days));

            return date.toISOString().slice(0, 10);
        };

        const todayIST = getISTDate(now);
        const minExamDate = addDays(todayIST, 30);
        const maxExamDate = addDays(todayIST, 60);

        // Convert Excel date values into YYYY-MM-DD.
        const parseExcelDate = (value: unknown): string => {
            if (value instanceof Date && !Number.isNaN(value.getTime())) {
                return getISTDate(value);
            }

            if (typeof value === 'number') {
                const parsed = XLSX.SSF.parse_date_code(value);

                if (!parsed) {
                    throw new Error('Invalid examination date.');
                }

                return [
                    parsed.y,
                    String(parsed.m).padStart(2, '0'),
                    String(parsed.d).padStart(2, '0'),
                ].join('-');
            }

            const text = String(value ?? '').trim();

            if (!text) {
                throw new Error('Examination date is required.');
            }

            let year: number;
            let month: number;
            let day: number;

            let match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);

            if (match) {
                [, year, month, day] = match.map(Number);
            } else {
                match = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(text);

                if (!match) {
                    throw new Error(
                        `Invalid date format "${text}". Use DD/MM/YYYY or YYYY-MM-DD.`,
                    );
                }

                day = Number(match[1]);
                month = Number(match[2]);
                year = Number(match[3]);
            }

            const date = new Date(Date.UTC(year, month - 1, day));

            if (
                date.getUTCFullYear() !== year ||
                date.getUTCMonth() !== month - 1 ||
                date.getUTCDate() !== day
            ) {
                throw new Error(`Invalid examination date "${text}".`);
            }

            return date.toISOString().slice(0, 10);
        };

        const toDbDate = (date: string): Date =>
            new Date(`${date}T00:00:00.000Z`);

        const getText = (row: Record<string, unknown>, key: string): string =>
            String(row[key] ?? '').trim();

        const results: Record<string, unknown>[] = [];

        let successCount = 0;
        let failedCount = 0;

        // Process records sequentially to avoid overwhelming the DB connection pool.
        for (let index = 0; index < rows.length; index++) {
            const row = rows[index];

            // Header is Excel row 1, so first data row is Excel row 2.
            const excelRowNumber = index + 2;

            const appNumber = getText(row, 'App No');

            try {
                const corporate = getText(row, 'Corporate').toUpperCase();
                const urn = getText(row, 'URN Ref No');
                const candidateName = getText(row, 'Candidate/Corporate Name');
                const mobileNo = getText(row, 'Mobile No');
                const centerName = getText(row, 'Exam Center Location');
                const languageName = getText(row, 'Exam Language');
                const email = getText(row, 'Email ID');
                const pan = getText(row, 'PAN');
                const branchName = getText(row, 'SBIGI Branch Name');
                const circle = getText(row, 'Circle');
                const batchId = getText(row, 'Batch ID');
                const requestedBy = getText(row, 'Request received From');

                if (corporate !== 'RRB-SP') {
                    throw new Error('Corporate must be RRB-SP.');
                }

                if (!appNumber) {
                    throw new Error('App No is required.');
                }

                if (!urn) {
                    throw new Error('URN Ref No is required.');
                }

                if (!pan) {
                    throw new Error('PAN is required.');
                }

                if (!candidateName || !mobileNo || !email || !branchName || !circle) {
                    throw new Error(
                        'Candidate Name, Mobile No, Email ID, SBIGI Branch Name and Circle are required.',
                    );
                }

                if (!centerName) {
                    throw new Error('Exam Center Location is required.');
                }

                if (!languageName) {
                    throw new Error('Exam Language is required.');
                }

                if (batchId) {
                    throw new Error('Batch ID must be blank.');
                }

                if (requestedBy !== ssoUser.employeeId.trim()) {
                    throw new Error(
                        'Request received From does not match the logged-in SSO employee ID.',
                    );
                }

                const paymentValue = getText(row, 'Payment mode').toLowerCase();

                if (!['online', 'bank'].includes(paymentValue)) {
                    throw new Error('Payment mode must be Online or Bank.');
                }

                const examDates = [
                    parseExcelDate(row['Exam Date 1']),
                    parseExcelDate(row['Exam Date 2']),
                    parseExcelDate(row['Exam Date 3']),
                ];

                if (new Set(examDates).size !== 3) {
                    throw new Error('All three examination dates must be different.');
                }

                for (const examDate of examDates) {
                    if (examDate < minExamDate || examDate > maxExamDate) {
                        throw new Error(
                            `Examination dates must be between ${minExamDate} and ${maxExamDate}.`,
                        );
                    }
                }

                await this.prisma.$transaction(async (tx) => {
                    // 1. Match the application number and PAN together.
                    const spForm = await tx.spForm.findFirst({
                        where: {
                            applicationNumber: appNumber,
                            pan: {
                                equals: pan,
                            },
                        },
                        select: {
                            id: true,
                            applicationNumber: true,
                            createdByUserId: true,
                            pan: true,
                            trainingStatus: true,
                            trainingComplete: true,
                            applicationStatus: true,
                        },
                    });

                    if (!spForm) {
                        throw new Error(
                            'Application not found for the supplied App No and PAN.',
                        );
                    }

                    // 2. Find the exam record belonging to this application and URN.
                    const existingExam = await tx.spExam.findFirst({
                        where: {
                            spFormId: spForm.id,
                            urn,
                        },
                        orderBy: {
                            id: 'desc',
                        },
                    });

                    if (!existingExam) {
                        throw new Error(
                            'URN does not match the supplied application and PAN.',
                        );
                    }

                    // 3. Check whether an examination request was already submitted.
                    if (
                        existingExam.reqReceivedDate ||
                        spForm.applicationStatus === 'Exam Request Submitted'
                    ) {
                        throw new Error('Examination request already submitted.');
                    }

                    // 4. Check training completion.
                    if (
                        spForm.trainingStatus !== 'COMPLETED' ||
                        spForm.trainingComplete !== true
                    ) {
                        throw new Error('Training not completed.');
                    }

                    // 5. Validate examination center.
                    const examCenter = await tx.examCenter.findFirst({
                        where: {
                            center: centerName,
                        },
                        select: {
                            id: true,
                            center: true,
                        },
                    });

                    if (!examCenter) {
                        throw new Error(`Invalid examination center: ${centerName}.`);
                    }

                    // 6. Validate examination language.
                    const examLanguage = await tx.examLanguage.findFirst({
                        where: {
                            language: languageName,
                        },
                        select: {
                            id: true,
                            language: true,
                        },
                    });

                    if (!examLanguage) {
                        throw new Error(`Invalid examination language: ${languageName}.`);
                    }

                    // 7. Update examination request.
                    // Keep URN, result and batch-related fields unchanged.
                    await tx.spExam.update({
                        where: {
                            id: existingExam.id,
                        },
                        data: {
                            spFormId: spForm.id,
                            spUserId: String(spForm.createdByUserId),
                            spLanguageId: examLanguage.id,
                            examDate1: toDbDate(examDates[0]),
                            examDate2: toDbDate(examDates[1]),
                            examDate3: toDbDate(examDates[2]),
                            preferredLocation: examCenter.center,
                            paymentMode: paymentValue,
                            reqReceivedDate: toDbDate(todayIST),
                            reqUserType: 'SSO',
                            reqUserId: ssoUserId,
                            updatedAt: now,
                        },
                    });

                    // 8. Update application status.
                    await tx.spForm.update({
                        where: {
                            id: spForm.id,
                        },
                        data: {
                            applicationStatus: 'Exam Request Submitted',
                            updatedAt: now,
                        },
                    });

                    // 9. Update or create milestone log.
                    // employeeId is deliberately not required.
                    const milestone = await tx.milestoneLog.findFirst({
                        where: {
                            spFormId: spForm.id,
                        },
                        orderBy: {
                            id: 'desc',
                        },
                    });

                    if (milestone) {
                        await tx.milestoneLog.update({
                            where: {
                                id: milestone.id,
                            },
                            data: {
                                examFormSubmit: now,
                                updatedAt: now,
                            },
                        });
                    } else {
                        await tx.milestoneLog.create({
                            data: {
                                spFormId: spForm.id,
                                spUserId: spForm.createdByUserId,
                                pan: spForm.pan,
                                urn,
                                examFormSubmit: now,
                                createdAt: now,
                                updatedAt: now,
                            },
                        });
                    }
                });

                successCount++;

                results.push({
                    ...row,
                    'Request received Date': todayIST,
                    'Upload Status': 'SUCCESS',
                    Remarks: 'Examination request submitted successfully.',
                });
            } catch (error) {
                failedCount++;

                results.push({
                    ...row,
                    'Request received Date': todayIST,
                    'Upload Status': 'FAILED',
                    Remarks:
                        error instanceof Error
                            ? error.message
                            : 'Unknown error while processing row.',
                });
            }
        }

        // Generate the response workbook.
        const responseWorkbook = this.excelService.createWorkbook(
            results,
            'Upload Response',
        );

        // Preserve the original column order and append response columns.
        const responseSheet = responseWorkbook.Sheets['Upload Response'];

        const responseHeaders = [
            ...headers,
            'Upload Status',
            'Remarks',
        ];

        const responseRows = results.map((result) =>
            responseHeaders.map((header) => result[header] ?? ''),
        );

        responseWorkbook.Sheets['Upload Response'] =
            XLSX.utils.aoa_to_sheet([
                responseHeaders,
                ...responseRows,
            ]);

        const responseDirectory = config.storage.sp_exam;

        await fs.mkdir(responseDirectory, { recursive: true });

        // const responseFileId = randomUUID();
        const responseFileName = `Bulk_Exam_Response.xlsx`;
        const responseFilePath = path.join(
            responseDirectory,
            responseFileName,
        );

        const responseBuffer = this.excelService.exportExcel(responseWorkbook);

        await fs.writeFile(responseFilePath, responseBuffer);

        return {
            success: true,
            message: 'Bulk examination request processing completed.',
            data: {
                totalRows: rows.length,
                successCount,
                failedCount,
                // responseFileId,
                responseFileName,
            },
        };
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

    async bulkBatch(
        file: Express.Multer.File,
        ssoUser: {
            employeeId: string | null;
            id: number;
        },
    ) {
        if (!file) {
            throw new BadRequestException('Please upload a file.');
        }

        if (!ssoUser.employeeId?.trim()) {
            throw new BadRequestException(
                'Logged-in SSO employee ID is missing.',
            );
        }

        const requiredHeaders = [
            'Corporate',
            'App No',
            'URN Ref No',
            'PAN',
            'Batch ID',
            'Exam Center Location',
            'Exam Language',
            '1st Pref Exam Date',
            '2nd Pref Exam Date',
            '3rd Pref Exam Date'
        ];

        const { rows } = await this.excelService.parseFile(
            file,
            requiredHeaders,
        );

        if (!rows.length) {
            throw new BadRequestException('Excel file contains no records.');
        }

        let rowsUpdated = 0;
        let rowsFound = 0;

        const importError: Record<string, string> = {};

        for (const sheetRow of rows) {
            rowsFound++;

            try {
                const corporate = String(
                    sheetRow['Corporate'] ?? '',
                ).trim().toUpperCase();

                const applicationNumber = String(
                    sheetRow['App No'] ?? '',
                ).trim();

                const urn = String(
                    sheetRow['URN Ref No'] ?? '',
                ).trim();

                const pan = String(
                    sheetRow['PAN'] ?? '',
                ).trim().toUpperCase();

                const batchId = String(
                    sheetRow['Batch ID'] ?? '',
                ).trim();

                // 1. Validate Excel data.
                if (corporate !== 'RRB-SP') {
                    throw new Error('Invalid Corporate. Expected RRB-SP.');
                }

                if (!applicationNumber) {
                    throw new Error('Application Number is missing.');
                }

                if (!urn) {
                    throw new Error('URN is missing.');
                }

                if (!pan) {
                    throw new Error('PAN is missing.');
                }

                if (!batchId) {
                    throw new Error('Batch ID is missing.');
                }

                // 2. Validate and update records transactionally.
                await this.prisma.$transaction(async (tx) => {
                    const now = new Date();

                    // Step 1: Find milestone using PAN + URN.
                    const milestone = await tx.milestoneLog.findFirst({
                        where: { pan, urn },
                    });

                    // Step 2: Find SP Form using Application Number + PAN.
                    const spForm = await tx.spForm.findFirst({
                        where: {
                            applicationNumber,
                            pan,
                        },
                    });

                    // Step 3: Find SP Exam using spFormId + URN.
                    // Prefer the SP Form ID; fall back to milestone SP Form ID.
                    const spFormId = spForm?.id ?? milestone?.spFormId;

                    const exam = spFormId
                        ? await tx.spExam.findFirst({
                            where: {
                                spFormId,
                                urn,
                            },
                        })
                        : null;

                    // Step 4: Update SP Exam if found.
                    if (exam) {
                        await tx.spExam.update({
                            where: { id: exam.id },
                            data: {
                                batchId,
                                batchIdGenDate: now,
                                batchSsoId: Number(ssoUser.employeeId),
                            },
                        });
                    }

                    // Step 5: Update milestone if found.
                    if (milestone) {
                        await tx.milestoneLog.update({
                            where: { id: milestone.id },
                            data: {
                                batchidGenerate: now,
                            },
                        });
                    }

                    // Step 6: Update SP Form if found.
                    if (spForm) {
                        await tx.spForm.update({
                            where: { id: spForm.id },
                            data: {
                                applicationStatus:
                                    MILESTONE_STATUS.ConfirmedForExamination,
                            },
                        });
                    }

                    // Step 7: Fail only if none of the three records were found.
                    if (!exam && !milestone && !spForm) {
                        throw new Error(
                            `No matching records found for Application Number ${applicationNumber}, PAN ${pan} and URN ${urn}.`,
                        );
                    }
                });

                rowsUpdated++;
            } catch (error) {
                importError[`#${rowsFound}`] =
                    error instanceof Error
                        ? error.message
                        : 'Unknown error.';
            }
        }

        return {
            reqFileName: file.originalname,
            rowsFound,
            rowsUpdated,
            rowsFailed: rowsFound - rowsUpdated,
            importError,
        };
    }
}
