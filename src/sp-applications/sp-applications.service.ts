
import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateSpApplicationDto } from './dto/create-sp-application.dto.js';
import { UpdateSpApplicationDetailsDto } from './dto/update-sp-application-details.dto.js';
import { GenerateUrnDto } from './dto/generate-urn.dto.js';
import { SSO_ROLES } from '../common/constants/roles.constant.js';
import { TrainingUpdateDto } from './dto/training.dto.js';
import { SubmitSpExamRequestDto } from './dto/submit-sp-exam-request.dto.js';
import { monthOptions, qualificationOptions } from '../common/constants/misc-constants.js';

@Injectable()
export class SpApplicationsService {
    constructor(private readonly prisma: PrismaService) { }

    private parseDate(value: string): Date {
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

        if (!match) {
            throw new BadRequestException('Invalid Step 1 date');
        }

        const year = Number(match[1]);
        const month = Number(match[2]);
        const day = Number(match[3]);

        const date = new Date(Date.UTC(year, month - 1, day));

        if (
            date.getUTCFullYear() !== year ||
            date.getUTCMonth() !== month - 1 ||
            date.getUTCDate() !== day
        ) {
            throw new BadRequestException('Invalid Step 1 date');
        }

        return date;
    }

    private generateApplicationNumber(id: number): string {
        const year = new Date().getFullYear();

        return `RRBSP${year}${String(id).padStart(6, '0')}`;
    }

    private async getExistingApplication(userId: number) {
        const application = await this.prisma.spForm.findUnique({
            where: {
                createdByUserId: userId,
            },
            select: {
                id: true,
                applicationNumber: true,
                applicationStatus: true,
                createdAt: true,
            },
        });

        if (!application) {
            return null;
        }

        if (application.applicationStatus === 'SUBMITTED') {
            throw new ConflictException(
                'You have already submitted an application',
            );
        }

        return {
            message: 'You already have an existing draft application',
            data: application,
        };
    }



    async getMyApplication(userId: number) {
        const [employee, application] = await Promise.all([
            this.prisma.rrbUser.findUnique({
                where: { id: userId },
                select: {
                    employeeName: true,
                    employeeId: true,
                    mobileNo: true,
                    email: true,
                },
            }),

            this.prisma.spForm.findUnique({
                where: { createdByUserId: userId },
                select: {
                    // STEP 1 - APPLICATION DETAILS
                    id: true,
                    applicationNumber: true,
                    applicationStatus: true,
                    discrepancyCount: true,
                    candidateName: true,
                    rrbSpNumber: true,
                    custEmail: true,
                    secondEmail: true,
                    branchId: true,
                    cifNo: true,
                    mobileNo: true,
                    place: true,
                    step1Date: true,
                    corpAgentName: true,
                    contactPersonEmail: true,
                    createdAt: true,
                    updatedAt: true,
                    branch: {
                        select: {
                            id: true,
                            branchCode: true,
                            branchName: true,
                        },
                    },

                    // PAN - STORED IN SP FORM
                    pan: true,

                    // STEP 2 - PERSONAL, EDUCATION & ADDRESS DETAILS
                    spDetails: {
                        select: {
                            title: true,
                            firstName: true,
                            middleName: true,
                            lastName: true,
                            dob: true,
                            birthPlace: true,
                            gender: true,
                            casteCategory: true,
                            nationality: true,

                            education: true,
                            rollNo: true,
                            board: true,
                            monthOfPassing: true,
                            yearOfPassing: true,
                            profession: true,
                            otherQualification: true,

                            commHouseNo: true,
                            commStreet: true,
                            commCity: true,
                            commState: true,
                            commDistrict: true,
                            commPincode: true,
                            commContactNo: true,
                            commMobile: true,
                            commEmail: true,

                            sameAsCommunication: true,
                            permHouseNo: true,
                            permStreet: true,
                            permCity: true,
                            permState: true,
                            permDistrict: true,
                            permPincode: true,
                            permContactNo: true,
                            permMobile: true,
                            permEmail: true,
                        },
                    },

                    // STEP 2 - EXAMINATION PREFERENCES
                    compositeOrGeneral: true,
                    areaOfOperations: true,
                    examCenterLocation: true,
                    examLanguage: true,
                },
            }),
        ]);

        let discrepancies: { id: number; discrepancy: string | null }[] = [];
        let otherRemarks: string | null = null;

        if (application?.applicationStatus === 'DISCREPANCY') {
            const latestDiscrepancy = await this.prisma.discrepancyDetails.findFirst({
                where: {
                    spFormId: application.id,
                },
                orderBy: [
                    { discrepancyCount: 'desc' },
                    { id: 'desc' },
                ],
                select: {
                    discrepancyId: true,
                    discrepancy: true,
                },
            });

            if (latestDiscrepancy) {
                const discrepancyIds = [
                    ...new Set(
                        (latestDiscrepancy.discrepancyId ?? '')
                            .split(',')
                            .map((id) => Number(id.trim()))
                            .filter((id) => Number.isInteger(id) && id > 0),
                    ),
                ];

                if (discrepancyIds.length > 0) {
                    const reasons = await this.prisma.spDiscrepancy.findMany({
                        where: {
                            id: { in: discrepancyIds },
                        },
                        select: {
                            id: true,
                            discrepancy: true,
                        },
                    });

                    // Preserve the order in which reasons were selected.
                    const reasonMap = new Map(
                        reasons.map((reason) => [reason.id, reason]),
                    );

                    discrepancies = discrepancyIds
                        .map((id) => reasonMap.get(id))
                        .filter(
                            (reason): reason is NonNullable<typeof reason> =>
                                reason !== undefined,
                        );
                }

                otherRemarks = latestDiscrepancy.discrepancy;
            }
        }

        const { spDetails, ...applicationData } = application ?? {};

        return {
            message: application ? 'Application found' : 'No application found',

            employee: employee
                ? {
                    employeeName: employee.employeeName,
                    employeeId: employee.employeeId,
                    mobileNo: employee.mobileNo,
                    email: employee.email,
                }
                : null,

            data: application
                ? {
                    ...applicationData,
                    ...(spDetails ?? {}),
                    discrepancies,
                    otherRemarks,
                }
                : null,
        };
    }



    async create(
        dto: CreateSpApplicationDto,
        userId: number,
        bankId: number,
    ) {
        // 1. Check whether the employee already has an application.
        const existing = await this.getExistingApplication(userId);

        if (existing) {
            return existing;
        }

        // 2. Validate selected branch against authenticated employee's bank.
        const branch = await this.prisma.bankBranch.findFirst({
            where: {
                id: dto.branch_id,
                bankId,
                isActive: true,
                bank: {
                    isActive: true,
                },
            },
            select: {
                id: true,
            },
        });

        if (!branch) {
            throw new BadRequestException(
                'Invalid or inactive branch selected',
            );
        }

        // 3. Validate date.
        const step1Date = this.parseDate(dto.step_1_date);

        try {
            // 4. Create application and generate its application number.
            return await this.prisma.$transaction(async (tx) => {
                const application = await tx.spForm.create({
                    data: {
                        createdByUserId: userId,

                        candidateName: dto.candidate_name.trim(),
                        rrbSpNumber: dto.rrbSpNumber.trim(),
                        custEmail: dto.cust_email.trim().toLowerCase(),
                        secondEmail: dto.second_email?.trim().toLowerCase() || null,

                        branchId: branch.id,

                        cifNo: dto.cif_no?.trim() || null,
                        mobileNo: dto.mobile_no.trim(),
                        place: dto.place.trim(),
                        step1Date,

                        corpAgentName: dto.corp_agent_name.trim(),
                        contactPersonEmail: dto.contact_person_emailid
                            .trim()
                            .toLowerCase(),

                        applicationStatus: 'DRAFT',
                    },
                    select: {
                        id: true,
                    },
                });

                const applicationNumber = this.generateApplicationNumber(
                    application.id,
                );

                const updatedApplication = await tx.spForm.update({
                    where: {
                        id: application.id,
                    },
                    data: {
                        applicationNumber,
                    },
                    select: {
                        id: true,
                        applicationNumber: true,
                        applicationStatus: true,
                        createdAt: true,
                    },
                });

                return {
                    message: 'Application draft created successfully',
                    data: updatedApplication,
                };
            });
        } catch (error: unknown) {
            // Handle simultaneous requests for the same employee.
            if (
                typeof error === 'object' &&
                error !== null &&
                'code' in error &&
                error.code === 'P2002'
            ) {
                const existingApplication =
                    await this.getExistingApplication(userId);

                if (existingApplication) {
                    return existingApplication;
                }

                throw new ConflictException(
                    'An application already exists for this employee',
                );
            }

            throw error;
        }
    }


    async updatePrimary(
        applicationId: number,
        dto: CreateSpApplicationDto,
        userId: number,
        bankId: number,
    ) {
        // 1. Find application belonging to the authenticated employee.
        const existing = await this.prisma.spForm.findFirst({
            where: {
                id: applicationId,
                createdByUserId: userId,
            },
            select: {
                id: true,
                applicationStatus: true,
            },
        });

        if (!existing) {
            throw new NotFoundException('Application not found');
        }

        // 2. Only draft applications can be edited.
        if (!["DRAFT", "DISCREPANCY"].includes(existing.applicationStatus)) {
            throw new ConflictException(
                'Only draft applications can be updated',
            );
        }

        // 3. Verify selected branch belongs to employee's bank.
        const branch = await this.prisma.bankBranch.findFirst({
            where: {
                id: dto.branch_id,
                bankId,
                isActive: true,
                bank: {
                    isActive: true,
                },
            },
            select: {
                id: true,
            },
        });

        if (!branch) {
            throw new BadRequestException(
                'Invalid or inactive branch selected',
            );
        }

        // 4. Validate date.
        const step1Date = this.parseDate(dto.step_1_date);

        // 5. Update only if the application is still a draft.
        const result = await this.prisma.spForm.updateMany({
            where: {
                id: applicationId,
                createdByUserId: userId,
                applicationStatus: {
                    in: ['DRAFT', 'DISCREPANCY'],
                },
            },
            data: {
                candidateName: dto.candidate_name.trim(),
                rrbSpNumber: dto.rrbSpNumber.trim(),
                custEmail: dto.cust_email.trim().toLowerCase(),
                secondEmail: dto.second_email?.trim().toLowerCase() || null,

                branchId: branch.id,

                cifNo: dto.cif_no?.trim() || null,
                mobileNo: dto.mobile_no.trim(),
                place: dto.place.trim(),
                step1Date,

                corpAgentName: dto.corp_agent_name.trim(),
                contactPersonEmail: dto.contact_person_emailid
                    .trim()
                    .toLowerCase(),
            },
        });


        if (result.count !== 1) {
            throw new ConflictException(
                'Application could not be updated. It may no longer be a draft.',
            );
        }

        // 6. Return updated application.
        const updated = await this.prisma.spForm.findUnique({
            where: {
                id: applicationId,
            },
            select: {
                id: true,
                applicationNumber: true,
                applicationStatus: true,
                candidateName: true,
                rrbSpNumber: true,
                custEmail: true,
                secondEmail: true,
                branchId: true,
                cifNo: true,
                mobileNo: true,
                place: true,
                step1Date: true,
                corpAgentName: true,
                contactPersonEmail: true,
                updatedAt: true,
                branch: {
                    select: {
                        id: true,
                        branchCode: true,
                        branchName: true,
                    },
                },
            },
        });

        return {
            message: 'Primary information updated successfully',
            data: updated,
        };
    }



    async updateDetails(
        applicationId: number,
        dto: UpdateSpApplicationDetailsDto,
        userId: number,
    ) {
        const application = await this.prisma.spForm.findFirst({
            where: {
                id: applicationId,
                createdByUserId: userId,
            },
            select: {
                id: true,
                applicationStatus: true,
            },
        });

        if (!application) {
            throw new NotFoundException('Application not found.');
        }

        if (!['DRAFT', 'DISCREPANCY'].includes(application.applicationStatus)) {
            throw new ConflictException(
                'Only draft applications can be updated.',
            );
        }

        // Fields stored in SpDetails
        const detailsData = {
            title: dto.title,
            firstName: dto.first_name,
            middleName: dto.middle_name,
            lastName: dto.last_name,
            dob: dto.dob ? this.parseDate(dto.dob) : dto.dob,
            birthPlace: dto.birth_place,
            gender: dto.gender,
            casteCategory: dto.caste_category,
            nationality: dto.nationality,

            education: dto.education,
            rollNo: dto.roll_no,
            board: dto.board,
            monthOfPassing: dto.month_of_passing,
            yearOfPassing: dto.year_of_passing,
            profession: dto.profession,
            otherQualification: dto.other_qualification,

            commHouseNo: dto.comm_house_no,
            commStreet: dto.comm_street,
            commCity: dto.comm_city,
            commState: dto.comm_state,
            commDistrict: dto.comm_district,
            commPincode: dto.comm_pincode,
            commContactNo: dto.comm_contact_no,
            commMobile: dto.comm_mobile,
            commEmail: dto.comm_email,

            sameAsCommunication: dto.same_as_communication,
            permHouseNo: dto.perm_house_no,
            permStreet: dto.perm_street,
            permCity: dto.perm_city,
            permState: dto.perm_state,
            permDistrict: dto.perm_district,
            permPincode: dto.perm_pincode,
            permContactNo: dto.perm_contact_no,
            permMobile: dto.perm_mobile,
            permEmail: dto.perm_email,
        };

        // Fields remaining in SpForm
        const formData = {
            pan: dto.pan,
            compositeOrGeneral: dto.composite_or_general,
            areaOfOperations: dto.area_of_operations,
            examCenterLocation: dto.exam_center_location,
            examLanguage: dto.exam_language,
        };

        const updatedApplication = await this.prisma.$transaction(async (tx) => {
            // Protect against concurrent application submission.
            const result = await tx.spForm.updateMany({
                where: {
                    id: applicationId,
                    createdByUserId: userId,
                    applicationStatus: {
                        in: ['DRAFT', 'DISCREPANCY'],
                    },
                },
                data: formData,
            });

            if (result.count === 0) {
                throw new ConflictException(
                    'Application could not be updated. It may no longer be in draft status.',
                );
            }

            // Create or update the related SpDetails record.
            await tx.spDetails.upsert({
                where: {
                    spFormId: applicationId,
                },
                create: {
                    spFormId: applicationId,
                    ...detailsData,
                },
                update: detailsData,
            });

            return tx.spForm.findFirst({
                where: {
                    id: applicationId,
                    createdByUserId: userId,
                },
                select: {
                    id: true,
                    applicationNumber: true,
                    applicationStatus: true,
                    pan: true,

                    compositeOrGeneral: true,
                    areaOfOperations: true,
                    examCenterLocation: true,
                    examLanguage: true,

                    spDetails: {
                        select: {
                            title: true,
                            firstName: true,
                            middleName: true,
                            lastName: true,
                            dob: true,
                            birthPlace: true,
                            gender: true,
                            casteCategory: true,
                            nationality: true,

                            education: true,
                            rollNo: true,
                            board: true,
                            monthOfPassing: true,
                            yearOfPassing: true,
                            profession: true,
                            otherQualification: true,

                            commHouseNo: true,
                            commStreet: true,
                            commCity: true,
                            commState: true,
                            commDistrict: true,
                            commPincode: true,
                            commContactNo: true,
                            commMobile: true,
                            commEmail: true,

                            sameAsCommunication: true,
                            permHouseNo: true,
                            permStreet: true,
                            permCity: true,
                            permState: true,
                            permDistrict: true,
                            permPincode: true,
                            permContactNo: true,
                            permMobile: true,
                            permEmail: true,
                        },
                    },
                },
            });
        });

        const { spDetails, ...formResult } = updatedApplication ?? {};

        return {
            message: 'Application details saved successfully.',
            data: updatedApplication
                ? {
                    ...formResult,
                    ...(spDetails ?? {}),
                }
                : null,
        };
    }


    async submitApplication(applicationId: number, userId: number, employeeId: string | null) {
        const mandatoryDocumentTypes = [
            'candidate_photo',
            'candidate_signature',
            'pan_card',
            'address_proof',
            'education_proof',
            'emp_id_card',
        ] as const;

        return this.prisma.$transaction(async (tx) => {
            // 1. Verify application ownership and status.
            const application = await tx.spForm.findFirst({
                where: {
                    id: applicationId,
                    createdByUserId: userId,
                },
                select: {
                    id: true,
                    pan: true,
                    applicationNumber: true,
                    applicationStatus: true,
                    compositeOrGeneral: true,
                },
            });

            if (!application) {
                throw new NotFoundException('Application not found.');
            }

            if (!["DRAFT", "DISCREPANCY"].includes(application.applicationStatus)) {
                throw new ConflictException(
                    'Only draft applications can be submitted.',
                );
            }

            // 2. Retrieve distinct mandatory document types uploaded.
            const uploadedDocuments = await tx.spFormDocument.findMany({
                where: {
                    spFormId: applicationId,
                    documentType: {
                        in: [...mandatoryDocumentTypes],
                    },
                },
                select: {
                    documentType: true,
                },
                distinct: ['documentType'],
            });

            const uploadedTypes = new Set(
                uploadedDocuments.map((document) => document.documentType),
            );

            const missingDocuments = mandatoryDocumentTypes.filter(
                (type) => !uploadedTypes.has(type),
            );

            if (missingDocuments.length > 0) {
                throw new BadRequestException({
                    message: 'Please upload all mandatory documents before submission.',
                    missingDocuments,
                });
            }

            // 3. Change status only if the application is still a draft.
            const updateResult = await tx.spForm.updateMany({
                where: {
                    id: applicationId,
                    createdByUserId: userId,
                    applicationStatus: {
                        in: ['DRAFT', 'DISCREPANCY'],
                    },
                },
                data: {
                    applicationStatus: 'SUBMITTED',
                    spUpdateDate: new Date()
                },
            });

            await tx.milestoneLog.updateMany({
                where: {
                    spUserId: userId,
                    employeeId: employeeId,
                },
                data: {
                    formSubmit: new Date(),
                    pan: application.pan,
                    insurerType: application.compositeOrGeneral,
                    spFormId: application.id
                },
            });

            if (updateResult.count !== 1) {
                throw new ConflictException(
                    'Application could not be submitted. It may no longer be a draft.',
                );
            }

            // 4. Return submitted application details.
            const submittedApplication = await tx.spForm.findUnique({
                where: {
                    id: applicationId,
                },
                select: {
                    id: true,
                    applicationNumber: true,
                    applicationStatus: true,
                    updatedAt: true,
                },
            });

            return {
                message: 'Application submitted successfully.',
                data: submittedApplication,
            };
        });
    }

    async getDiscrepancyReasons() {
        const discrepancies = await this.prisma.spDiscrepancy.findMany({
            select: {
                id: true,
                discrepancy: true,
            },
            orderBy: {
                id: 'asc',
            },
        });

        return {
            message: 'Discrepancy reasons retrieved successfully',
            data: discrepancies,
            total: discrepancies.length,
        };
    }

    async getApplications(
        filters: {
            applicationNumber?: string;
            employeeId?: string;
            status?: string;
        },
        userRole: string,
        bankId: number,
    ) {
        console.log("filters", filters);
        console.log("userRole", userRole);
        const statusCondition =
            userRole === SSO_ROLES.LE ? { notIn: ['DRAFT', 'DISCREPANCY'] as never }
                : userRole === SSO_ROLES.SSE ? { notIn: ['DRAFT', 'DISCREPANCY'] as never }
                    : { equals: 'DISCREPANCY' as never };


        const where = {
            AND: [
                {
                    applicationStatus: statusCondition,
                },

                ...(userRole === SSO_ROLES.SOE
                    ? [
                        {
                            createdBy: {
                                bankId,
                            },
                        },
                    ]
                    : []),

                ...(filters.applicationNumber?.trim()
                    ? [
                        {
                            applicationNumber: {
                                contains: filters.applicationNumber.trim(),
                            },
                        },
                    ]
                    : []),

                ...(filters.employeeId?.trim()
                    ? [
                        {
                            rrbSpNumber: {
                                contains: filters.employeeId.trim(),
                            },
                        },
                    ]
                    : []),

                ...(filters.status?.trim()
                    ? [
                        {
                            applicationStatus: filters.status.trim() as never,
                        },
                    ]
                    : []),
            ],
        };


        const applications = await this.prisma.spForm.findMany({
            where,
            select: {
                id: true,
                applicationNumber: true,
                candidateName: true,
                rrbSpNumber: true,
                applicationStatus: true,
                createdAt: true,
                updatedAt: true,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        return {
            message: 'SP applications retrieved successfully',
            data: applications.map((application) => ({
                id: application.id,
                applicationNumber: application.applicationNumber,
                candidateName: application.candidateName,
                employeeId: application.rrbSpNumber,
                urnNo: null,
                remarks: null,
                status: application.applicationStatus,
                createdAt: application.createdAt,
                updatedAt: application.updatedAt,
            })),
            total: applications.length,
        };
    }

    async raiseDiscrepancy(
        applicationId: number,
        licensingUserId: number,
        input: {
            discrepancyIds: number[];
            otherRemarks?: string;
        },
    ) {
        const { discrepancyIds, otherRemarks } = input;

        // Validate selected IDs.
        if (
            !Array.isArray(discrepancyIds) ||
            discrepancyIds.length === 0 ||
            discrepancyIds.some(
                (id) => !Number.isInteger(id) || id <= 0,
            )
        ) {
            throw new BadRequestException(
                'Please select at least one valid discrepancy reason.',
            );
        }

        const selectedIds = [...new Set(discrepancyIds)];

        const hasOther = selectedIds.includes(22);
        const remarks = otherRemarks?.trim() ?? '';

        if (hasOther && remarks.length < 5) {
            throw new BadRequestException(
                'Other discrepancy remarks must contain at least 5 characters.',
            );
        }

        if (!hasOther && remarks) {
            throw new BadRequestException(
                'Other remarks are allowed only when Other is selected.',
            );
        }

        return this.prisma.$transaction(async (tx) => {
            // 1. Verify the application.
            const application = await tx.spForm.findUnique({
                where: {
                    id: applicationId,
                },
                select: {
                    id: true,
                    // createdByUserId: true,
                    applicationNumber: true,
                    rrbSpNumber: true,
                    applicationStatus: true,
                    discrepancyCount: true,
                },
            });

            if (!application) {
                throw new NotFoundException('SP application not found.');
            }

            if (
                application.applicationStatus === 'DRAFT' ||
                application.applicationStatus === 'DISCREPANCY'
            ) {
                throw new ConflictException(
                    'Discrepancy cannot be raised for this application status.',
                );
            }

            // 2. Verify all selected master discrepancy IDs.
            const existingReasons = await tx.spDiscrepancy.findMany({
                where: {
                    id: {
                        in: selectedIds,
                    },
                },
                select: {
                    id: true,
                },
            });

            if (existingReasons.length !== selectedIds.length) {
                throw new BadRequestException(
                    'One or more selected discrepancy reasons are invalid.',
                );
            }

            const finalDiscrepancyIds = selectedIds;

            // 4. Increment discrepancy count.
            const nextDiscrepancyCount =
                application.discrepancyCount + 1;

            // 5. Insert discrepancy details.
            const discrepancyDetails = await tx.discrepancyDetails.create({
                data: {
                    spFormId: application.id,
                    spReferenceId: application.applicationNumber,
                    spPfNo: application.rrbSpNumber,
                    discrepancyCount: nextDiscrepancyCount,
                    discrepancyId: finalDiscrepancyIds.join(','),
                    discrepancy: hasOther ? remarks : null,
                    licensingId: licensingUserId,
                    discrepancyDate: new Date(),
                    updateBy: 'LE',
                    status: 'discrepancy',
                    finalStatus: 'Discrepancy',
                    createdAt: new Date(),
                    updatedAt: new Date(),
                },
            });

            // 6. Update application status and discrepancy count.
            const spFormUpdate = await tx.spForm.update({
                where: {
                    id: application.id,
                },
                data: {
                    applicationStatus: 'DISCREPANCY',
                    discrepancyCount: nextDiscrepancyCount,
                },
            });

            return {
                message: 'Discrepancy raised successfully.',
                data: {
                    applicationId: application.id,
                    applicationNumber: application.applicationNumber,
                    discrepancyCount: nextDiscrepancyCount,
                    discrepancyIds: finalDiscrepancyIds,
                    discrepancyDetailsId: discrepancyDetails.id,
                    applicationStatus: 'DISCREPANCY',
                },
            };
        });
    }

    async approveApplication(applicationId: number) {
        return this.prisma.$transaction(async (tx) => {
            const application = await tx.spForm.findUnique({
                where: { id: applicationId },
                select: {
                    id: true,
                    createdByUserId: true,
                    branchId: true,
                    pan: true,
                    applicationNumber: true,
                    applicationStatus: true,
                },
            });

            if (!application) {
                throw new NotFoundException("SP application not found.");
            }

            if (application.applicationStatus !== "SUBMITTED") {
                throw new ConflictException(
                    "Only submitted applications can be approved.",
                );
            }

            const now = new Date();

            await tx.spForm.update({
                where: { id: applicationId },
                data: {
                    applicationStatus: "APPROVED",
                    hoUpdateDate: now
                },
            });

            // Update the latest discrepancy record, if one exists.
            const latestDiscrepancy = await tx.discrepancyDetails.findFirst({
                where: {
                    spFormId: applicationId,
                },
                orderBy: [
                    { discrepancyCount: "desc" },
                    { id: "desc" },
                ],
                select: {
                    id: true,
                },
            });

            if (latestDiscrepancy) {
                await tx.discrepancyDetails.update({
                    where: {
                        id: latestDiscrepancy.id,
                    },
                    data: {
                        hoApproveDate: now,
                        updatedAt: now,
                    },
                });
            }

            const milestone = await tx.milestoneLog.findFirst({
                where: {
                    spFormId: application.id,
                    spUserId: application.createdByUserId,
                },
                select: {
                    id: true,
                },
            });

            if (milestone) {
                await tx.milestoneLog.update({
                    where: {
                        id: milestone.id,
                    },
                    data: {
                        pan: application.pan,
                        branchId: application.branchId,
                        formApprove: new Date()
                    },
                });
            }

            return {
                message: "SP application approved successfully.",
                data: {
                    applicationId: application.id,
                    applicationNumber: application.applicationNumber,
                    applicationStatus: "APPROVED",
                    hoApproveDate: now,
                },
            };
        });
    }


    async getApplicationForSsoEdit(applicationId: number) {
        const application = await this.prisma.spForm.findUnique({
            where: { id: applicationId },
            include: {
                createdBy: {
                    select: {
                        bankId: true,
                    },
                },
                branch: {
                    select: {
                        id: true,
                        branchCode: true,
                        branchName: true,
                    },
                },
                spDetails: true,
            },
        });

        if (!application) {
            throw new NotFoundException('Application not found');
        }

        if (application.applicationStatus !== 'DISCREPANCY') {
            throw new ConflictException(
                'Only applications with discrepancy status can be edited.',
            );
        }

        const { createdBy, spDetails, ...applicationData } = application;

        return {
            message: 'Application loaded successfully',
            data: {
                ...applicationData,
                ...(spDetails ?? {}),
            },
        };
    }


    async updatePrimaryBySso(
        applicationId: number,
        dto: CreateSpApplicationDto,
    ) {
        // 1. Find application and original RRB owner's bank.
        const existing = await this.prisma.spForm.findUnique({
            where: { id: applicationId },
            select: {
                id: true,
                applicationStatus: true,
                createdBy: {
                    select: {
                        bankId: true,
                    },
                },
            },
        });

        if (!existing) {
            throw new NotFoundException('Application not found');
        }

        // 2. SSO editors can only edit applications with DISCREPANCY status.
        if (existing.applicationStatus !== 'DISCREPANCY') {
            throw new ConflictException(
                'Only applications with discrepancy status can be updated.',
            );
        }

        // 3. Validate branch against the original RRB user's bank.
        const branch = await this.prisma.bankBranch.findFirst({
            where: {
                id: dto.branch_id,
                bankId: existing.createdBy.bankId,
                isActive: true,
                bank: {
                    isActive: true,
                },
            },
            select: {
                id: true,
            },
        });

        if (!branch) {
            throw new BadRequestException(
                'Invalid or inactive branch selected for this RRB.',
            );
        }

        // 4. Validate date using your existing helper.
        const step1Date = this.parseDate(dto.step_1_date);

        // 5. Update only while the application is still in DISCREPANCY.
        // createdByUserId is deliberately not changed.
        const result = await this.prisma.spForm.updateMany({
            where: {
                id: applicationId,
                applicationStatus: 'DISCREPANCY',
            },
            data: {
                candidateName: dto.candidate_name.trim(),
                rrbSpNumber: dto.rrbSpNumber.trim(),
                custEmail: dto.cust_email.trim().toLowerCase(),
                secondEmail: dto.second_email?.trim().toLowerCase() || null,

                branchId: branch.id,

                cifNo: dto.cif_no?.trim() || null,
                mobileNo: dto.mobile_no.trim(),
                place: dto.place.trim(),
                step1Date,

                corpAgentName: dto.corp_agent_name.trim(),
                contactPersonEmail: dto.contact_person_emailid
                    .trim()
                    .toLowerCase(),

                soeUpdateDate: new Date(),
            },
        });

        if (result.count !== 1) {
            throw new ConflictException(
                'Application could not be updated. Its status may have changed.',
            );
        }

        // 6. Return the updated primary information.
        const updated = await this.prisma.spForm.findUnique({
            where: { id: applicationId },
            select: {
                id: true,
                applicationNumber: true,
                applicationStatus: true,
                candidateName: true,
                rrbSpNumber: true,
                custEmail: true,
                secondEmail: true,
                branchId: true,
                cifNo: true,
                mobileNo: true,
                place: true,
                step1Date: true,
                corpAgentName: true,
                contactPersonEmail: true,
                soeUpdateDate: true,
                updatedAt: true,
                branch: {
                    select: {
                        id: true,
                        branchCode: true,
                        branchName: true,
                    },
                },
            },
        });

        return {
            message: 'Primary information updated successfully',
            data: updated,
        };
    }

    async searchBranchesForSsoEdit(
        applicationId: number,
        searchTerm: string,
    ) {
        const query = searchTerm.trim();

        if (query.length < 2) {
            throw new BadRequestException(
                'Enter at least 2 characters to search branches.',
            );
        }

        // Get the original RRB application's bank.
        const application = await this.prisma.spForm.findUnique({
            where: { id: applicationId },
            select: {
                applicationStatus: true,
                createdBy: {
                    select: {
                        bankId: true,
                    },
                },
            },
        });

        if (!application) {
            throw new NotFoundException('Application not found');
        }

        if (application.applicationStatus !== 'DISCREPANCY') {
            throw new ConflictException(
                'Only applications with discrepancy status can be edited.',
            );
        }

        return this.prisma.bankBranch.findMany({
            where: {
                bankId: application.createdBy.bankId,
                isActive: true,
                bank: {
                    isActive: true,
                },
                OR: [
                    {
                        branchCode: {
                            contains: query,
                        },
                    },
                    {
                        branchName: {
                            contains: query,
                        },
                    },
                ],
            },
            select: {
                id: true,
                branchCode: true,
                branchName: true,
                bankId: true,
            },
            orderBy: {
                branchCode: 'asc',
            },
            take: 10,
        });
    }


    async updateDetailsBySso(
        applicationId: number,
        dto: UpdateSpApplicationDetailsDto,
    ) {
        const existing = await this.prisma.spForm.findFirst({
            where: {
                id: applicationId,
                applicationStatus: 'DISCREPANCY',
            },
            select: {
                id: true,
            },
        });

        if (!existing) {
            throw new NotFoundException(
                'Application not found or is no longer available for editing.',
            );
        }

        // Personal, education and address information belongs to SpDetails.
        const detailsData = {
            title: dto.title,
            firstName: dto.first_name,
            middleName: dto.middle_name,
            lastName: dto.last_name,
            dob: dto.dob ? this.parseDate(dto.dob) : dto.dob,
            birthPlace: dto.birth_place,
            gender: dto.gender,
            casteCategory: dto.caste_category,
            nationality: dto.nationality,

            education: dto.education,
            rollNo: dto.roll_no,
            board: dto.board,
            monthOfPassing: dto.month_of_passing,
            yearOfPassing: dto.year_of_passing,
            profession: dto.profession,
            otherQualification: dto.other_qualification,

            commHouseNo: dto.comm_house_no,
            commStreet: dto.comm_street,
            commCity: dto.comm_city,
            commState: dto.comm_state,
            commDistrict: dto.comm_district,
            commPincode: dto.comm_pincode,
            commContactNo: dto.comm_contact_no,
            commMobile: dto.comm_mobile,
            commEmail: dto.comm_email,

            sameAsCommunication: dto.same_as_communication,
            permHouseNo: dto.perm_house_no,
            permStreet: dto.perm_street,
            permCity: dto.perm_city,
            permState: dto.perm_state,
            permDistrict: dto.perm_district,
            permPincode: dto.perm_pincode,
            permContactNo: dto.perm_contact_no,
            permMobile: dto.perm_mobile,
            permEmail: dto.perm_email,
        };

        // PAN and examination preferences remain in SpForm.
        const formData = {
            pan: dto.pan,
            compositeOrGeneral: dto.composite_or_general,
            areaOfOperations: dto.area_of_operations,
            examCenterLocation: dto.exam_center_location,
            examLanguage: dto.exam_language,
        };

        const updatedApplication = await this.prisma.$transaction(async (tx) => {
            // Protect against concurrent submission.
            const result = await tx.spForm.updateMany({
                where: {
                    id: applicationId,
                    applicationStatus: 'DISCREPANCY',
                },
                data: {
                    ...formData,
                    soeUpdateDate: new Date(),
                },
            });

            if (result.count !== 1) {
                throw new ConflictException(
                    'Application is no longer available for editing.',
                );
            }

            await tx.spDetails.upsert({
                where: {
                    spFormId: applicationId,
                },
                create: {
                    spFormId: applicationId,
                    ...detailsData,
                },
                update: detailsData,
            });

            return tx.spForm.findUnique({
                where: {
                    id: applicationId,
                },
                include: {
                    branch: {
                        select: {
                            id: true,
                            branchCode: true,
                            branchName: true,
                        },
                    },
                    spDetails: true,
                },
            });
        });

        if (!updatedApplication) {
            throw new NotFoundException('Application not found.');
        }

        const { spDetails, ...applicationData } = updatedApplication;

        return {
            message: 'Application details saved successfully.',
            data: {
                ...applicationData,
                ...(spDetails ?? {}),
            },
        };
    }


    async submitApplicationBySso(applicationId: number) {
        const mandatoryDocumentTypes = [
            'candidate_photo',
            'candidate_signature',
            'pan_card',
            'address_proof',
            'education_proof',
            'emp_id_card',
        ] as const;

        return this.prisma.$transaction(async (tx) => {
            // 1. Verify application exists and is in DISCREPANCY status.
            const application = await tx.spForm.findFirst({
                where: {
                    id: applicationId,
                    applicationStatus: 'DISCREPANCY',
                },
                select: {
                    id: true,
                    applicationNumber: true,
                    applicationStatus: true,
                },
            });

            if (!application) {
                throw new NotFoundException(
                    'Application not found or is not available for SSO submission.',
                );
            }

            // 2. Retrieve distinct mandatory document types uploaded.
            const uploadedDocuments = await tx.spFormDocument.findMany({
                where: {
                    spFormId: applicationId,
                    documentType: {
                        in: [...mandatoryDocumentTypes],
                    },
                },
                select: {
                    documentType: true,
                },
                distinct: ['documentType'],
            });

            const uploadedTypes = new Set(
                uploadedDocuments.map((document) => document.documentType),
            );

            const missingDocuments = mandatoryDocumentTypes.filter(
                (type) => !uploadedTypes.has(type),
            );

            if (missingDocuments.length > 0) {
                throw new BadRequestException({
                    message:
                        'Please upload all mandatory documents before submission.',
                    missingDocuments,
                });
            }

            // 3. Change status only if the application is still in DISCREPANCY.
            const updateResult = await tx.spForm.updateMany({
                where: {
                    id: applicationId,
                    applicationStatus: 'DISCREPANCY',
                },
                data: {
                    applicationStatus: 'SUBMITTED',
                    soeUpdateDate: new Date(),
                },
            });

            if (updateResult.count !== 1) {
                throw new ConflictException(
                    'Application could not be submitted. Its status may have changed.',
                );
            }


            // 4. Return submitted application details.
            const submittedApplication = await tx.spForm.findUnique({
                where: {
                    id: applicationId,
                },
                select: {
                    id: true,
                    applicationNumber: true,
                    applicationStatus: true,
                    soeUpdateDate: true,
                    updatedAt: true,
                },
            });

            return {
                message: 'Application submitted successfully.',
                data: submittedApplication,
            };
        });
    }

    async generateSPUrn(body: GenerateUrnDto, ssoUserId: number) {
        const { applicationId, urnNumber } = body;
        const normalizedUrn = urnNumber?.trim()?.toUpperCase();

        if (!applicationId || !normalizedUrn) {
            throw new BadRequestException(
                'Application ID and URN number are required.',
            );
        }

        return this.prisma.$transaction(async (tx) => {
            const application = await tx.spForm.findUnique({
                where: { id: applicationId },
                select: {
                    id: true,
                    createdByUserId: true,
                    compositeOrGeneral: true,
                },
            });

            if (!application) {
                throw new NotFoundException('Application not found.');
            }

            const existingUrn = await tx.spForm.findFirst({
                where: {
                    urn: normalizedUrn,
                    id: { not: applicationId },
                },
                select: { id: true },
            });

            if (existingUrn) {
                throw new ConflictException(
                    'This URN number is already assigned to another application.',
                );
            }

            await tx.spForm.update({
                where: { id: applicationId },
                data: {
                    urn: normalizedUrn,
                    reqUserId: ssoUserId,
                    applicationStatus: 'URN_GENERATED',
                },
            });

            const milestone = await tx.milestoneLog.findFirst({
                where: {
                    spFormId: application.id,
                    spUserId: application.createdByUserId,
                },
                select: { id: true },
            });

            if (milestone) {
                await tx.milestoneLog.update({
                    where: { id: milestone.id },
                    data: {
                        urn: normalizedUrn,
                        insurerType: application.compositeOrGeneral?.toUpperCase(),
                        urnGenerate: new Date(),
                    },
                });
            }

            return {
                success: true,
                message: 'URN generated successfully.',
                applicationId,
                urnNumber: normalizedUrn,
            };
        });
    }

    async ssoUpdateSpTraining(body: TrainingUpdateDto) {
        const {
            applicationId,
            trainingHrsCompleted,
            trainingPayment,
            trainingStatus,
        } = body;

        return this.prisma.$transaction(async (tx) => {
            const spForm = await tx.spForm.findUnique({
                where: { id: applicationId },
                select: {
                    id: true,
                    pan: true,
                    urn: true,
                    trainingHrsSelected: true,
                },
            });

            if (!spForm) {
                throw new NotFoundException('SP application not found.');
            }

            if (!spForm.urn?.trim()) {
                throw new BadRequestException(
                    "Training update is allowed only after URN generation.",
                );
            }

            if (
                spForm.trainingHrsSelected !== null &&
                trainingHrsCompleted > spForm.trainingHrsSelected
            ) {
                throw new BadRequestException(
                    'Completed training hours cannot exceed selected training hours.',
                );
            }

            const now = new Date();
            const trainingComplete = trainingStatus === 'COMPLETED';

            await tx.spForm.update({
                where: { id: applicationId },
                data: {
                    trainingPayment,
                    trainingHrsCompleted,
                    trainingStatus,
                    trainingComplete,
                },
            });

            if (!spForm.pan || !spForm.urn) {
                throw new BadRequestException(
                    'PAN or URN is missing for this application.',
                );
            }

            const milestone = await tx.milestoneLog.findFirst({
                where: {
                    pan: spForm.pan,
                    urn: spForm.urn,
                },
            });

            const milestoneData = {
                ...(trainingPayment && { trainingPayment: now }),
                ...(trainingComplete && { trainingComplete: now }),
            };

            if (milestone) {
                await tx.milestoneLog.update({
                    where: { id: milestone.id },
                    data: {
                        ...milestoneData,
                        spFormId: spForm.id,
                    },
                });
            } else {
                await tx.milestoneLog.create({
                    data: {
                        spFormId: spForm.id,
                        pan: spForm.pan,
                        urn: spForm.urn,
                        ...milestoneData,
                    },
                });
            }

            return {
                success: true,
                message: 'Training details updated successfully.',
            };
        });
    }

    async getSpTrainingDetails(userId: number) {
        const spForm = await this.prisma.spForm.findUnique({
            where: {
                createdByUserId: userId,
            },
            select: {
                id: true,
                applicationNumber: true,
                applicationStatus: true,

                trainingPayment: true,
                trainingComplete: true,
                trainingStartDate: true,
                trainingEndDate: true,
                trainingHrsSelected: true,
                trainingHrsCompleted: true,
                trainingStatus: true,

                milestoneLogs: {
                    select: {
                        trainingPayment: true,
                        trainingStart: true,
                        trainingComplete: true,
                    },
                    orderBy: {
                        createdAt: 'desc',
                    },
                    take: 1,
                },
            },
        });

        if (!spForm) {
            throw new NotFoundException('SP application not found.');
        }

        const milestone = spForm.milestoneLogs[0] ?? null;

        return {
            applicationId: spForm.id,
            applicationNumber: spForm.applicationNumber,
            applicationStatus: spForm.applicationStatus,

            training: {
                trainingPayment: spForm.trainingPayment,
                trainingComplete: spForm.trainingComplete,
                trainingStartDate:
                    spForm.trainingStartDate ?? milestone?.trainingStart ?? null,
                trainingEndDate: spForm.trainingEndDate,
                trainingHrsSelected: spForm.trainingHrsSelected,
                trainingHrsCompleted: spForm.trainingHrsCompleted,
                trainingStatus: spForm.trainingStatus,

                paymentDate: milestone?.trainingPayment ?? null,
                trainingStart: milestone?.trainingStart ?? null,
                trainingCompletedDate: milestone?.trainingComplete ?? null,
            },
        };
    }

    async getSpExaminationDetails(userId: number) {
        const spForm = await this.prisma.spForm.findUnique({
            where: { createdByUserId: userId },
            select: {
                id: true,
                applicationNumber: true,
                applicationStatus: true,
                trainingComplete: true,
                urn: true,
                examStatus: true,
                preferredLanguageId: true,
                spLanguageId: true,
                examDate1: true,
                examDate2: true,
                examDate3: true,
                preferredLocationId: true,
                paymentMode: true,
                spRemarks: true,
                reqReceivedDate: true,
                examAppearedDate: true,
                examEndDate: true,
                examEnrollmentNo: true,
                examinationBatchNo: true,
                batchId: true,
                examResultDate: true,
                examResult: true,
                examMarks: true,
                scoreCardRegNo: true,
            },
        });

        if (!spForm) {
            throw new NotFoundException('SP application not found.');
        }

        const [examLanguages, examCenters] = await Promise.all([
            this.prisma.examLanguage.findMany({
                where: { language: { not: null } },
                select: { id: true, language: true },
                orderBy: { language: 'asc' },
            }),
            this.prisma.examCenter.findMany({
                select: {
                    id: true,
                    center: true,
                    district: true,
                    state: true,
                    pincode: true,
                    address1: true,
                    address2: true,
                    address3: true,
                },
                orderBy: { center: 'asc' },
            }),
        ]);

        const hasExamDetails = Boolean(
            spForm.urn ||
            spForm.reqReceivedDate ||
            spForm.spLanguageId ||
            spForm.examDate1 ||
            spForm.examDate2 ||
            spForm.examDate3 ||
            spForm.examStatus,
        );
        const preferredLocation = examCenters.find(
            (center) => center.id === spForm.preferredLocationId,
        )?.center ?? null;

        return {
            applicationId: spForm.id,
            applicationNumber: spForm.applicationNumber,
            applicationStatus: spForm.applicationStatus,
            trainingComplete: spForm.trainingComplete,
            examination: hasExamDetails
                ? {
                    urn: spForm.urn,
                    examStatus: spForm.examStatus,
                    preferredLanguageId: spForm.preferredLanguageId,
                    spLanguageId: spForm.spLanguageId,
                    examDate1: spForm.examDate1,
                    examDate2: spForm.examDate2,
                    examDate3: spForm.examDate3,
                    preferredLocation,
                    preferredLocationId: spForm.preferredLocationId,
                    paymentMode: spForm.paymentMode,
                    spRemarks: spForm.spRemarks,
                    examAppearedDate: spForm.examAppearedDate,
                    examEndDate: spForm.examEndDate,
                    examEnrollmentNo: spForm.examEnrollmentNo,
                    examinationBatchNo: spForm.examinationBatchNo,
                    batchId: spForm.batchId,
                    examResultDate: spForm.examResultDate,
                    examResult: spForm.examResult,
                    examMarks: spForm.examMarks,
                    scoreCardRegNo: spForm.scoreCardRegNo,
                }
                : null,
            examLanguages,
            examCenters,
            requestSubmitted: Boolean(spForm.reqReceivedDate),
        };
    }

    async submitSpExaminationRequest(
        rrbUser: { id: number | string },
        body: SubmitSpExamRequestDto,
    ) {
        const userId = Number(rrbUser.id);

        if (!Number.isSafeInteger(userId) || userId <= 0) {
            throw new BadRequestException('Invalid user session.');
        }

        const {
            applicationId,
            applicationNumber,
            spLanguageId,
            examDate1,
            examDate2,
            examDate3,
            preferredLocation,
            paymentMode,
            spRemarks,
        } = body;

        return this.prisma.$transaction(async (tx) => {
            const spForm = await tx.spForm.findFirst({
                where: {
                    id: applicationId,
                    applicationNumber,
                    createdByUserId: userId,
                },
                select: {
                    id: true,
                    applicationNumber: true,
                    createdByUserId: true,
                    pan: true,
                },
            });

            if (!spForm) {
                throw new NotFoundException(
                    'Application not found or you are not authorized to submit this request.',
                );
            }

            const examLanguage = await tx.examLanguage.findUnique({
                where: { id: spLanguageId },
                select: { id: true },
            });

            if (!examLanguage) {
                throw new BadRequestException('Invalid examination language.');
            }

            // The DTO/API continues to receive the selected center name.
            // Store its corresponding ExamCenter primary key in SpForm.
            const examCenter = await tx.examCenter.findFirst({
                where: { center: preferredLocation },
                select: { id: true },
            });

            if (!examCenter) {
                throw new BadRequestException('Invalid preferred examination location.');
            }

            const toDate = (value: string) =>
                new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
            const now = new Date();

            const examRequest = await tx.spForm.update({
                where: { id: spForm.id },
                data: {
                    spLanguageId,
                    examDate1: toDate(examDate1),
                    examDate2: toDate(examDate2),
                    examDate3: toDate(examDate3),
                    preferredLocationId: examCenter.id,
                    paymentMode,
                    spRemarks: spRemarks?.trim() || null,
                    reqReceivedDate: new Date(
                        `${now.toISOString().slice(0, 10)}T00:00:00.000Z`,
                    ),
                    reqUserType: 'SP',
                    reqUserId: userId,
                    applicationStatus: 'Exam Request Submitted',
                },
            });

            const existingMilestone = await tx.milestoneLog.findFirst({
                where: { spFormId: spForm.id },
                orderBy: { id: 'desc' },
            });

            if (existingMilestone) {
                await tx.milestoneLog.update({
                    where: { id: existingMilestone.id },
                    data: { examFormSubmit: now },
                });
            } else {
                await tx.milestoneLog.create({
                    data: {
                        spFormId: spForm.id,
                        spUserId: userId,
                        pan: spForm.pan,
                        examFormSubmit: now,
                    },
                });
            }

            return examRequest;
        });
    }

    async getSsoExaminationApplications() {
        const [applications, examLanguages, examCenters] = await Promise.all([
            this.prisma.spForm.findMany({
                where: {
                    trainingStatus: { in: ['IN_PROGRESS', 'COMPLETED'] },
                },
                select: {
                    id: true,
                    applicationNumber: true,
                    candidateName: true,
                    rrbSpNumber: true,
                    pan: true,
                    applicationStatus: true,
                    trainingStatus: true,
                    trainingComplete: true,
                    trainingHrsSelected: true,
                    trainingHrsCompleted: true,
                    trainingPayment: true,
                    trainingStartDate: true,
                    trainingEndDate: true,
                    createdByUserId: true,
                    createdAt: true,
                    urn: true,
                    examStatus: true,
                    preferredLanguageId: true,
                    spLanguageId: true,
                    examDate1: true,
                    examDate2: true,
                    examDate3: true,
                    preferredLocationId: true,
                    paymentMode: true,
                    spRemarks: true,
                    reqReceivedDate: true,
                    examAppearedDate: true,
                    examEndDate: true,
                    examEnrollmentNo: true,
                    examinationBatchNo: true,
                    batchId: true,
                    examResultDate: true,
                    examResult: true,
                    examMarks: true,
                    scoreCardRegNo: true,
                },
                orderBy: { createdAt: 'desc' },
            }),
            this.prisma.examLanguage.findMany({
                where: { language: { not: null } },
                select: { id: true, language: true },
                orderBy: { language: 'asc' },
            }),
            this.prisma.examCenter.findMany({
                select: {
                    id: true,
                    center: true,
                    district: true,
                    state: true,
                    pincode: true,
                    address1: true,
                    address2: true,
                    address3: true,
                },
                orderBy: { center: 'asc' },
            }),
        ]);

        const userIds = [
            ...new Set(applications.map((application) => application.createdByUserId)),
        ];

        const rrbUsers = await this.prisma.rrbUser.findMany({
            where: { id: { in: userIds } },
            select: { id: true, employeeId: true, employeeName: true },
        });

        const userMap = new Map(rrbUsers.map((user) => [user.id, user]));

        const formattedApplications = applications.map((application) => {
            const rrbUser = userMap.get(application.createdByUserId);
            const preferredLocation = examCenters.find(
                (center) => center.id === application.preferredLocationId,
            )?.center ?? null;
            const hasExamDetails = Boolean(
                application.urn ||
                application.reqReceivedDate ||
                application.spLanguageId ||
                application.examDate1 ||
                application.examDate2 ||
                application.examDate3 ||
                application.examStatus,
            );

            return {
                applicationId: application.id,
                applicationNumber: application.applicationNumber,
                candidateName: application.candidateName,
                rrbSpNumber: application.rrbSpNumber,
                rrbEmployeeId: rrbUser?.employeeId ?? null,
                rrbEmployeeName: rrbUser?.employeeName ?? null,
                pan: application.pan,
                applicationStatus: application.applicationStatus,
                training: {
                    trainingStatus: application.trainingStatus,
                    trainingComplete: application.trainingComplete,
                    trainingHrsSelected: application.trainingHrsSelected,
                    trainingHrsCompleted: application.trainingHrsCompleted,
                    trainingPayment: application.trainingPayment,
                    trainingStartDate: application.trainingStartDate,
                    trainingEndDate: application.trainingEndDate,
                },
                examination: hasExamDetails
                    ? {
                        urn: application.urn,
                        examStatus: application.examStatus,
                        preferredLanguageId: application.preferredLanguageId,
                        spLanguageId: application.spLanguageId,
                        examDate1: application.examDate1,
                        examDate2: application.examDate2,
                        examDate3: application.examDate3,
                        preferredLocation,
                        preferredLocationId: application.preferredLocationId,
                        paymentMode: application.paymentMode,
                        spRemarks: application.spRemarks,
                        reqReceivedDate: application.reqReceivedDate,
                        examAppearedDate: application.examAppearedDate,
                        examEndDate: application.examEndDate,
                        examEnrollmentNo: application.examEnrollmentNo,
                        examinationBatchNo: application.examinationBatchNo,
                        batchId: application.batchId,
                        examResultDate: application.examResultDate,
                        examResult: application.examResult,
                        examMarks: application.examMarks,
                        scoreCardRegNo: application.scoreCardRegNo,
                    }
                    : null,
                requestSubmitted: Boolean(application.reqReceivedDate),
                canSubmitExamRequest:
                    application.trainingStatus === 'COMPLETED' &&
                    Boolean(application.urn) &&
                    !application.reqReceivedDate,
            };
        });

        return {
            applications: formattedApplications,
            examLanguages,
            examCenters,
            total: formattedApplications.length,
        };
    }

    async submitSsoSpExaminationRequest(
        ssoUser: { id: number | string },
        body: SubmitSpExamRequestDto,
    ) {
        const ssoUserId = Number(ssoUser.id);

        if (!Number.isSafeInteger(ssoUserId) || ssoUserId <= 0) {
            throw new BadRequestException('Invalid SSO user session.');
        }

        const {
            applicationId,
            applicationNumber,
            spLanguageId,
            examDate1,
            examDate2,
            examDate3,
            preferredLocation,
            paymentMode,
            spRemarks,
        } = body;

        return this.prisma.$transaction(async (tx) => {
            const spForm = await tx.spForm.findFirst({
                where: { id: applicationId, applicationNumber },
                select: {
                    id: true,
                    applicationNumber: true,
                    createdByUserId: true,
                    pan: true,
                    urn: true,
                    reqReceivedDate: true,
                    trainingStatus: true,
                    applicationStatus: true,
                },
            });

            if (!spForm) {
                throw new NotFoundException('SP application not found.');
            }

            if (spForm.trainingStatus !== 'COMPLETED') {
                throw new ConflictException(
                    'Examination request can only be submitted after training is completed.',
                );
            }

            if (!spForm.urn) {
                throw new BadRequestException(
                    'URN has not been generated for this SP application.',
                );
            }

            if (
                spForm.reqReceivedDate ||
                spForm.applicationStatus === 'Exam Request Submitted'
            ) {
                throw new ConflictException(
                    'Examination request has already been submitted.',
                );
            }

            const examLanguage = await tx.examLanguage.findUnique({
                where: { id: spLanguageId },
                select: { id: true },
            });

            if (!examLanguage) {
                throw new BadRequestException('Invalid examination language.');
            }

            const examCenter = await tx.examCenter.findFirst({
                where: { center: preferredLocation },
                select: { id: true },
            });

            if (!examCenter) {
                throw new BadRequestException('Invalid preferred examination location.');
            }

            const dateValues = [examDate1, examDate2, examDate3];
            const toDate = (value: string): Date => {
                const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

                if (!match) {
                    throw new BadRequestException('Invalid examination date format.');
                }

                const year = Number(match[1]);
                const month = Number(match[2]);
                const day = Number(match[3]);
                const date = new Date(Date.UTC(year, month - 1, day));

                if (
                    date.getUTCFullYear() !== year ||
                    date.getUTCMonth() !== month - 1 ||
                    date.getUTCDate() !== day
                ) {
                    throw new BadRequestException('Invalid examination date.');
                }

                return date;
            };

            if (new Set(dateValues).size !== 3) {
                throw new BadRequestException(
                    'Please select three different examination dates.',
                );
            }

            const now = new Date();
            const todayInIndia = new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Asia/Kolkata',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
            }).format(now);

            const today = toDate(todayInIndia);
            const minDate = new Date(today);
            minDate.setUTCDate(minDate.getUTCDate() + 30);
            const maxDate = new Date(today);
            maxDate.setUTCDate(maxDate.getUTCDate() + 60);
            const minDateString = minDate.toISOString().slice(0, 10);
            const maxDateString = maxDate.toISOString().slice(0, 10);

            for (const value of dateValues) {
                toDate(value);
                if (value < minDateString || value > maxDateString) {
                    throw new BadRequestException(
                        'All examination dates must be between 30 and 60 days from today.',
                    );
                }
            }

            const examDates = dateValues.map(toDate);
            const examRequest = await tx.spForm.update({
                where: { id: spForm.id },
                data: {
                    spLanguageId,
                    examDate1: examDates[0],
                    examDate2: examDates[1],
                    examDate3: examDates[2],
                    preferredLocationId: examCenter.id,
                    paymentMode,
                    spRemarks: spRemarks?.trim() || null,
                    reqReceivedDate: new Date(`${todayInIndia}T00:00:00.000Z`),
                    reqUserType: 'SSO',
                    reqUserId: ssoUserId,
                    applicationStatus: 'Exam Request Submitted',
                },
            });

            const existingMilestone = await tx.milestoneLog.findFirst({
                where: { spFormId: spForm.id },
                orderBy: { id: 'desc' },
            });

            if (existingMilestone) {
                await tx.milestoneLog.update({
                    where: { id: existingMilestone.id },
                    data: { examFormSubmit: now },
                });
            } else {
                await tx.milestoneLog.create({
                    data: {
                        spFormId: spForm.id,
                        spUserId: spForm.createdByUserId,
                        pan: spForm.pan,
                        examFormSubmit: now,
                    },
                });
            }

            return examRequest;
        });
    }

    async getDetailsPageDropdown() {
        const [examLanguages, examCenters] = await Promise.all([
            this.prisma.examLanguage.findMany({
                where: {
                    language: {
                        not: null,
                    },
                },
                select: {
                    id: true,
                    language: true,
                },
                orderBy: {
                    language: 'asc',
                },
            }),

            this.prisma.examCenter.findMany({
                select: {
                    id: true,
                    center: true
                },
                orderBy: {
                    center: 'asc',
                },
            }),
        ]);
        return {
            examLanguages,
            examCenters,
            monthOptions,
            qualificationOptions
        }
    }
}
