import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { config } from '../../config/constants.js';
import * as XLSX from 'xlsx';
import { PrismaService } from '../../prisma/prisma.service.js';
import * as fs from 'node:fs/promises';
import path from 'path';

@Injectable()
export class SsoDataReportsService {
    constructor(
        private readonly prisma: PrismaService
    ) { }
    async getBulkExamResponseFile() {

        const fileName = `Bulk_Exam_Response.xlsx`;
        const filePath = path.join(config.storage.sp_exam, fileName);

        try {
            await fs.access(filePath);
        } catch {
            throw new NotFoundException('Bulk exam response file not found.');
        }

        return { filePath, fileName };
    }

    async pendingBatchExport(ssoUser: {
        employeeId: string | null;
        role: string;
    }) {
        // 1. Fetch submitted examination requests waiting for Batch ID.
        const examRows = await this.prisma.spExam.findMany({
            where: {
                reqReceivedDate: { not: null },
                urn: { not: null },
                NOT: {
                    urn: '',
                },
                OR: [
                    { batchId: null },
                    { batchId: '' },
                ],
            },
            orderBy: { id: 'asc' },
            select: {
                id: true,
                spFormId: true,
                urn: true,
                spLanguageId: true,
                preferredLocation: true,
                examDate1: true,
                examDate2: true,
                examDate3: true,
                paymentMode: true,
                batchId: true,
            },
        });

        // 2. Prepare application IDs and language IDs.
        const spFormIds = [
            ...new Set(
                examRows
                    .map((exam) => exam.spFormId)
                    .filter((id): id is number => id !== null),
            ),
        ];

        const languageIds = [
            ...new Set(
                examRows
                    .map((exam) => exam.spLanguageId)
                    .filter((id): id is number => id !== null),
            ),
        ];

        // 3. Fetch application details, languages and milestone dates.
        const [spForms, languages, milestones] = await Promise.all([
            spFormIds.length
                ? this.prisma.spForm.findMany({
                    where: {
                        id: { in: spFormIds },
                    },
                    select: {
                        id: true,
                        applicationNumber: true,
                        candidateName: true,
                        mobileNo: true,
                        custEmail: true,
                        pan: true,
                    },
                })
                : Promise.resolve([]),

            languageIds.length
                ? this.prisma.examLanguage.findMany({
                    where: {
                        id: { in: languageIds },
                    },
                    select: {
                        id: true,
                        language: true,
                    },
                })
                : Promise.resolve([]),

            spFormIds.length
                ? this.prisma.milestoneLog.findMany({
                    where: {
                        spFormId: { in: spFormIds },
                        examFormSubmit: { not: null },
                    },
                    orderBy: {
                        id: 'desc',
                    },
                    select: {
                        spFormId: true,
                        examFormSubmit: true,
                    },
                })
                : Promise.resolve([]),
        ]);

        // 4. Create lookup maps.
        const spFormMap = new Map(
            spForms.map((form) => [form.id, form]),
        );

        const languageMap = new Map(
            languages.map((language) => [
                language.id,
                language.language ?? '',
            ]),
        );

        // Milestones are ordered latest first, so retain the first per SP form.
        const milestoneMap = new Map<number, Date>();

        for (const milestone of milestones) {
            if (
                milestone.spFormId !== null &&
                milestone.examFormSubmit &&
                !milestoneMap.has(milestone.spFormId)
            ) {
                milestoneMap.set(
                    milestone.spFormId,
                    milestone.examFormSubmit,
                );
            }
        }

        // 5. Format dates as YYYY-MM-DD in Indian Standard Time.
        const formatDate = (value: Date | null): string => {
            if (!value) return '';

            const parts = new Intl.DateTimeFormat('en-GB', {
                timeZone: 'Asia/Kolkata',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
            }).formatToParts(value);

            const get = (type: string) =>
                parts.find((part) => part.type === type)?.value ?? '';

            return `${get('year')}-${get('month')}-${get('day')}`;
        };

        // 6. Excel headers matching the Nivaran report.
        const headers = [
            'Corporate',
            'App No',
            'URN Ref No',
            'Candidate/Corporate Name',
            'Mobile No',
            'Exam Center Location',
            'Exam Language',
            'Email ID',
            'PAN',
            'SBIGI Branch',
            'Circle',
            '1st Pref Exam Date',
            '2nd Pref Exam Date',
            '3rd Pref Exam Date',
            'Payment mode',
            'Batch ID',
            'Request received From SSO ID',
            'Request received From',
            'Request received date',
        ];

        // 7. Prepare Excel rows.
        const rows = examRows.flatMap((exam) => {
            if (exam.spFormId === null) return [];

            const spForm = spFormMap.get(exam.spFormId);

            if (!spForm) return [];

            const paymentMode = exam.paymentMode?.trim().toLowerCase() ?? '';

            return [[
                'RRB-SP',
                spForm.applicationNumber ?? '',
                exam.urn ?? '',
                spForm.candidateName ?? '',
                spForm.mobileNo ?? '',
                exam.preferredLocation ?? '',
                exam.spLanguageId
                    ? languageMap.get(exam.spLanguageId) ?? ''
                    : '',
                spForm.custEmail ?? '',
                spForm.pan ?? '',
                '', // SBIGI Branch
                '', // Circle
                formatDate(exam.examDate1),
                formatDate(exam.examDate2),
                formatDate(exam.examDate3),
                paymentMode,
                exam.batchId ?? '',
                ssoUser.employeeId ?? '',
                ssoUser.role ?? '',
                formatDate(milestoneMap.get(exam.spFormId) ?? null),
            ]];
        });

        // 8. Generate workbook.
        const worksheet = XLSX.utils.aoa_to_sheet([
            headers,
            ...rows,
        ]);

        worksheet['!cols'] = [
            { wch: 15 },
            { wch: 20 },
            { wch: 22 },
            { wch: 30 },
            { wch: 16 },
            { wch: 35 },
            { wch: 18 },
            { wch: 30 },
            { wch: 16 },
            { wch: 20 },
            { wch: 20 },
            { wch: 18 },
            { wch: 18 },
            { wch: 18 },
            { wch: 15 },
            { wch: 18 },
            { wch: 25 },
            { wch: 25 },
            { wch: 22 },
        ];

        const workbook = XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(
            workbook,
            worksheet,
            'Pending Batch ID',
        );

        return XLSX.write(workbook, {
            bookType: 'xlsx',
            type: 'buffer',
        }) as Buffer;
    }

    async iiiSummary() {
        console.log('hi - III Update Summary');
        return { success: true, message: 'hi - III Update Summary' };
    }

    async urnReference() {
        console.log('hi - Reference Format URN');
        return { success: true, message: 'hi - Reference Format URN' };
    }

    async approvedCases() {
        console.log('hi - Approved OK Cases');
        return { success: true, message: 'hi - Approved OK Cases' };
    }

    async discrepancy() {
        console.log('hi - Discrepancy Report');
        return { success: true, message: 'hi - Discrepancy Report' };
    }

async downloadDailyDump(): Promise<Buffer> {
  // 1. Fetch all SP applications.
  const spForms = await this.prisma.spForm.findMany({
    select: {
      id: true,
      applicationNumber: true,
      pan: true,
      firstName: true,
      middleName: true,
      lastName: true,
      mobileNo: true,
      custEmail: true,
      applicationStatus: true,
      updatedAt: true,
      rmUpdateDate: true,
      soeUpdateDate: true,
      hoUpdateDate: true,

      branch: {
        select: {
          branchCode: true,
          branchName: true,
          circleName: true,
          regionName: true,
          micrCode: true,
          ifsc: true,
          rmUserId: true,
          sbigBranchId: true,
          bank: {
            select: {
              bankName: true,
            },
          },
        },
      },

      spExams: {
        orderBy: { id: 'desc' },
        take: 1,
        select: {
          urn: true,
        },
      },

      milestoneLogs: {
        orderBy: { id: 'desc' },
        take: 1,
        select: {
          urnGenerate: true,
          trainingPayment: true,
          trainingComplete: true,
          examDate: true,
          examPass: true,
          corNoGenerate: true,
        },
      },
    },
    orderBy: {
      id: 'asc',
    },
  });

  // 2. Collect unique branch and RM IDs.
  const sbigBranchIds = [
    ...new Set(
      spForms
        .map((form) => form.branch?.sbigBranchId)
        .filter((id): id is number => id !== null && id !== undefined),
    ),
  ];

  const rmUserIds = [
    ...new Set(
      spForms
        .map((form) => form.branch?.rmUserId)
        .filter((id): id is number => id !== null && id !== undefined),
    ),
  ];

  // 3. Fetch SOE mappings and RM users.
  const [soeMappings, rmUsers] = await Promise.all([
    sbigBranchIds.length
      ? this.prisma.salesSupportUsersMap.findMany({
          where: {
            sbigBranchId: { in: sbigBranchIds },
          },
          select: {
            sbigBranchId: true,
            ssoUser: {
              select: {
                employeeName: true,
                employeeId: true,
              },
            },
          },
        })
      : Promise.resolve([]),

    rmUserIds.length
      ? this.prisma.ssoUser.findMany({
          where: {
            id: { in: rmUserIds },
          },
          select: {
            id: true,
            employeeName: true,
            employeeId: true,
          },
        })
      : Promise.resolve([]),
  ]);

  // 4. Lookup maps.
  const soeMap = new Map(
    soeMappings.map((mapping) => [
      mapping.sbigBranchId,
      mapping.ssoUser,
    ]),
  );

  const rmMap = new Map(
    rmUsers.map((user) => [user.id, user]),
  );

  // 5. Reference report headers.
  const headers = [
    'CHANNEL',
    'ENTITYTYPE',
    'BRANCH',
    'CMSCODE',
    'PANNUMBER',
    'APPLICANTNAME',
    'MOBILE',
    'EMAILID',
    'CIRLCE',
    'REGION',
    'SALESOPERATIONSEXECUTIVENAME',
    'SALESOPERATIONSEXECUTIVEEMPNO',
    'WORKITEMSTATUS',
    'App Received Date',
    'RM Update Date',
    'SOE Update Date',
    'HO Update Date',
    'APPROVER NAME',
    'APPROVER EMP NO',
    'URN',
    'URNCREATEDDATE',
    'TRAININGREGISTRATIONDATE',
    'TRAININGCOMPLETION',
    'EXAMSCHEDULED',
    'EXAMPASSEDDATE',
    'CORLICENSEDATE',
    'BANKBRANCHNAME',
    'ACCOUNTNUMBER',
    'IFSCCODE',
    'MICRCODE',
    'BANKNAME',
    'RMNAME',
    'RMCODE',
    'RRBBANK',
  ];

  // 6. Build Excel rows.
  const rows = spForms.map((form) => {
    const branch = form.branch;
    const exam = form.spExams[0] ?? null;
    const milestone = form.milestoneLogs[0] ?? null;

    const soe = branch?.sbigBranchId
      ? soeMap.get(branch.sbigBranchId)
      : null;

    const rm = branch?.rmUserId
      ? rmMap.get(branch.rmUserId)
      : null;

    const applicantName = [
      form.firstName,
      form.middleName,
      form.lastName,
    ]
      .filter((name) => name?.trim())
      .join(' ');

    return {
      CHANNEL: 'SB Group',
      ENTITYTYPE: 'RRB-SP',
      BRANCH: branch?.branchCode ?? '',
      CMSCODE: form.applicationNumber ?? '',
      PANNUMBER: form.pan ?? '',
      APPLICANTNAME: applicantName,
      MOBILE: form.mobileNo ?? '',
      EMAILID: form.custEmail ?? '',
      CIRLCE: branch?.circleName ?? '',
      REGION: branch?.regionName ?? '',

      SALESOPERATIONSEXECUTIVENAME: soe?.employeeName ?? '',
      SALESOPERATIONSEXECUTIVEEMPNO: soe?.employeeId ?? '',

      WORKITEMSTATUS: form.applicationStatus ?? '',
      'App Received Date': form.updatedAt ?? '',
      'RM Update Date': form.rmUpdateDate ?? '',
      'SOE Update Date': form.soeUpdateDate ?? '',
      'HO Update Date': form.hoUpdateDate ?? '',

      'APPROVER NAME': '',
      'APPROVER EMP NO': '',

      URN: exam?.urn ?? '',
      URNCREATEDDATE: milestone?.urnGenerate ?? '',
      TRAININGREGISTRATIONDATE: milestone?.trainingPayment ?? '',
      TRAININGCOMPLETION: milestone?.trainingComplete ?? '',
      EXAMSCHEDULED: milestone?.examDate ?? '',
      EXAMPASSEDDATE: milestone?.examPass ?? '',
      CORLICENSEDATE: milestone?.corNoGenerate ?? '',

      BANKBRANCHNAME: branch?.branchName ?? '',
      ACCOUNTNUMBER: '',
      IFSCCODE: branch?.ifsc ?? '',
      MICRCODE: branch?.micrCode ?? '',
      BANKNAME: branch?.bank.bankName ?? '',

      RMNAME: rm?.employeeName ?? '',
      RMCODE: rm?.employeeId ?? '',
      RRBBANK: '',
    };
  });

  // 7. Generate workbook.
  const worksheet = XLSX.utils.json_to_sheet(rows, {
    header: headers,
    cellDates: true,
  });

  // Header widths.
  worksheet['!cols'] = headers.map((header) => ({
    wch: Math.max(header.length + 3, 18),
  }));

  // Freeze first row and enable filters.
  worksheet['!freeze'] = {
    xSplit: 0,
    ySplit: 1,
  };

  worksheet['!autofilter'] = {
    ref: `A1:${XLSX.utils.encode_col(headers.length - 1)}${rows.length + 1}`,
  };

  // Date formatting.
  const dateHeaders = [
    'App Received Date',
    'RM Update Date',
    'SOE Update Date',
    'HO Update Date',
    'URNCREATEDDATE',
    'TRAININGREGISTRATIONDATE',
    'TRAININGCOMPLETION',
    'EXAMSCHEDULED',
    'EXAMPASSEDDATE',
    'CORLICENSEDATE',
  ];

  for (const header of dateHeaders) {
    const columnIndex = headers.indexOf(header);

    for (let rowIndex = 1; rowIndex <= rows.length; rowIndex++) {
      const cellAddress = XLSX.utils.encode_cell({
        r: rowIndex,
        c: columnIndex,
      });

      const cell = worksheet[cellAddress];

      if (cell?.t === 'd') {
        cell.z = 'dd-mm-yyyy';
      }
    }
  }

  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    'Daily Dump',
  );

  const buffer = XLSX.write(workbook, {
    type: 'buffer',
    bookType: 'xlsx',
    cellDates: true,
  });

  return buffer as Buffer;
}

    async spMilestones() {
        console.log('hi - SP Milestones Report');
        return { success: true, message: 'hi - SP Milestones Report' };
    }
}
