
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
                    //step-1 fields-----------------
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

                    // STEP 2 - PERSONAL INFORMATION
                    title: true,
                    firstName: true,
                    middleName: true,
                    lastName: true,
                    dob: true,
                    birthPlace: true,
                    pan: true,
                    gender: true,
                    casteCategory: true,
                    nationality: true,

                    // STEP 2 - EDUCATION & PROFESSIONAL
                    education: true,
                    rollNo: true,
                    board: true,
                    monthOfPassing: true,
                    yearOfPassing: true,
                    profession: true,
                    otherQualification: true,

                    // STEP 2 - COMMUNICATION ADDRESS
                    commHouseNo: true,
                    commStreet: true,
                    commCity: true,
                    commState: true,
                    commDistrict: true,
                    commPincode: true,
                    commContactNo: true,
                    commMobile: true,
                    commEmail: true,

                    // STEP 2 - PERMANENT ADDRESS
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
                    ...application,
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
        // Confirm that this application belongs to the logged-in employee.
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

        if (!["DRAFT", "DISCREPANCY"].includes(application.applicationStatus)) {
            throw new ConflictException(
                'Only draft applications can be updated.',
            );
        }

        // Map frontend snake_case fields to Prisma camelCase fields.
        const updateData = {
            title: dto.title,
            firstName: dto.first_name,
            middleName: dto.middle_name,
            lastName: dto.last_name,
            dob: dto.dob ? this.parseDate(dto.dob) : dto.dob,
            birthPlace: dto.birth_place,
            pan: dto.pan,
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

            compositeOrGeneral: dto.composite_or_general,
            areaOfOperations: dto.area_of_operations,
            examCenterLocation: dto.exam_center_location,
            examLanguage: dto.exam_language,
        };

        // updateMany protects against a concurrent application submission.
        const result = await this.prisma.spForm.updateMany({
            where: {
                id: applicationId,
                createdByUserId: userId,
                applicationStatus: {
                    in: ['DRAFT', 'DISCREPANCY'],
                },
            },
            data: updateData,
        });

        if (result.count === 0) {
            throw new ConflictException(
                'Application could not be updated. It may no longer be in draft status.',
            );
        }

        const updatedApplication = await this.prisma.spForm.findFirst({
            where: {
                id: applicationId,
                createdByUserId: userId,
            },
            select: {
                id: true,
                applicationNumber: true,
                applicationStatus: true,

                title: true,
                firstName: true,
                middleName: true,
                lastName: true,
                dob: true,
                birthPlace: true,
                pan: true,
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

                compositeOrGeneral: true,
                areaOfOperations: true,
                examCenterLocation: true,
                examLanguage: true,
            },
        });

        return {
            message: 'Application details saved successfully.',
            data: updatedApplication,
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

        const { createdBy, ...applicationData } = application;

        return {
            message: 'Application loaded successfully',
            data: applicationData,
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
        });

        if (!existing) {
            throw new NotFoundException('Application not found.');
        }

        // Keep the same field mapping from your existing updateDetails().
        // Include all personal, education, communication, permanent
        // address and examination preference fields.
        const updateData = {
            // Paste your existing RRB updateDetails() field mapping here.
        };

        const result = await this.prisma.spForm.updateMany({
            where: {
                id: applicationId,
                applicationStatus: 'DISCREPANCY',
            },
            data: {
                ...updateData,
                soeUpdateDate: new Date(),
            },
        });

        if (result.count !== 1) {
            throw new ConflictException(
                'Application is no longer available for editing.',
            );
        }

        const updatedApplication = await this.prisma.spForm.findUnique({
            where: { id: applicationId },
        });

        return {
            message: 'Application details saved successfully.',
            data: updatedApplication,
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

        // 1. Verify application exists
        const application = await this.prisma.spForm.findUnique({
            where: { id: applicationId },
        });

        if (!application) {
            throw new NotFoundException('Application not found.');
        }

        // 2. Check whether URN is already assigned to another application
        const existingUrn = await this.prisma.spExam.findFirst({
            where: {
                urn: normalizedUrn,
                // id: { not: applicationId },
            },
            select: { id: true },
        });

        if (existingUrn) {
            throw new ConflictException(
                'This URN number is already assigned to another application.',
            );
        }

        await this.prisma.spForm.update({
            where: {
                id: applicationId,
                createdByUserId: application.createdByUserId,
            },
            data: {
                applicationStatus: "URN_GENERATED"
            }
        });

        // 3. Create URN
        await this.prisma.spExam.create({
            data: {
                spFormId: applicationId,
                spUserId: application.createdByUserId.toString(),
                urn: normalizedUrn,
                reqUserId: ssoUserId
            }
        });

        const milestone = await this.prisma.milestoneLog.findFirst({
            where: {
                spFormId: application.id,
                spUserId: application.createdByUserId,
            },
            select: {
                id: true,
            },
        });

        if (milestone) {
            await this.prisma.milestoneLog.update({
                where: {
                    id: milestone.id,
                },
                data: {
                    urn: normalizedUrn,
                    insurerType: application?.compositeOrGeneral?.toUpperCase(),
                    urnGenerate: new Date()
                },
            });
        }

        // 4. Return success
        return {
            success: true,
            message: 'URN generated successfully.',
            applicationId,
            urnNumber: normalizedUrn,
        };
    }


    async ssoUpdateSpTraining(body: TrainingUpdateDto) {
        const {
            applicationId,
            trainingHrsCompleted,
            trainingPayment,
            trainingStatus,
        } = body;

        return this.prisma.$transaction(async (tx) => {
            // 1. Find application and its examination details.
            const spForm = await tx.spForm.findUnique({
                where: {
                    id: applicationId,
                },
                include: {
                    spExams: {
                        select: {
                            urn: true,
                        },
                    },
                },
            });

            if (!spForm) {
                throw new NotFoundException('SP application not found.');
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

            // 2. Update SP application training details.
            await tx.spForm.update({
                where: {
                    id: applicationId,
                },
                data: {
                    trainingPayment,
                    trainingHrsCompleted,
                    trainingStatus,
                    trainingComplete,
                },
            });

            // 3. Find corresponding milestone using PAN + URN.
            const urn = spForm.spExams.find((exam) => exam.urn)?.urn;

            if (!spForm.pan || !urn) {
                throw new BadRequestException(
                    'PAN or URN is missing for this application.',
                );
            }

            const milestone = await tx.milestoneLog.findFirst({
                where: {
                    pan: spForm.pan,
                    urn,
                },
            });

            const milestoneData = {
                ...(trainingPayment && { trainingPayment: now }),
                ...(trainingComplete && { trainingComplete: now }),
            };
            console.log("milestone", milestone)
            if (milestone) {
                // 4. Update existing milestone.
                await tx.milestoneLog.update({
                    where: {
                        id: milestone.id,
                    },
                    data: {
                        ...milestoneData,
                        spFormId: spForm.id,
                    },
                });
            } else {
                // 5. Create milestone if not available.
                await tx.milestoneLog.create({
                    data: {
                        spFormId: spForm.id,
                        pan: spForm.pan,
                        urn,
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
            where: {
                createdByUserId: userId,
            },
            select: {
                id: true,
                applicationNumber: true,
                applicationStatus: true,
                trainingComplete: true,

                spExams: {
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

        const exam = spForm.spExams[0] ?? null;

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
                    center: true,
                    district: true,
                    state: true,
                    pincode: true,
                    address1: true,
                    address2: true,
                    address3: true,
                },
                orderBy: {
                    center: 'asc',
                },
            }),
        ]);

        return {
            applicationId: spForm.id,
            applicationNumber: spForm.applicationNumber,
            applicationStatus: spForm.applicationStatus,
            trainingComplete: spForm.trainingComplete,

            examination: exam
                ? {
                    urn: exam.urn,
                    examStatus: exam.examStatus,
                    preferredLanguageId: exam.preferredLanguageId,
                    spLanguageId: exam.spLanguageId,
                    examDate1: exam.examDate1,
                    examDate2: exam.examDate2,
                    examDate3: exam.examDate3,
                    preferredLocation: exam.preferredLocation,
                    paymentMode: exam.paymentMode,
                    spRemarks: exam.spRemarks,
                    examAppearedDate: exam.examAppearedDate,
                    examEndDate: exam.examEndDate,
                    examEnrollmentNo: exam.examEnrollmentNo,
                    examinationBatchNo: exam.examinationBatchNo,
                    batchId: exam.batchId,
                    examResultDate: exam.examResultDate,
                    examResult: exam.examResult,
                    examMarks: exam.examMarks,
                    scoreCardRegNo: exam.scoreCardRegNo,
                }
                : null,

            examLanguages,
            examCenters,

            requestSubmitted: Boolean(exam?.reqReceivedDate),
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

            // 1. Verify application and ownership.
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

            // 2. Verify selected exam language.
            const examLanguage = await tx.examLanguage.findUnique({
                where: {
                    id: spLanguageId,
                },
            });

            if (!examLanguage) {
                throw new BadRequestException('Invalid examination language.');
            }

            // Convert date strings into MySQL DATE-compatible values.
            const toDate = (value: string) =>
                new Date(`${value}T00:00:00.000Z`);

            const now = new Date();

            const requestData = {
                spFormId: spForm.id,
                spUserId: String(userId),
                spLanguageId,
                examDate1: toDate(examDate1),
                examDate2: toDate(examDate2),
                examDate3: toDate(examDate3),
                preferredLocation,
                paymentMode,
                spRemarks: spRemarks?.trim() || null,
                reqReceivedDate: new Date(
                    `${now.toISOString().slice(0, 10)}T00:00:00.000Z`,
                ),
                reqUserType: 'SP',
                reqUserId: userId,
                updatedAt: now,
            };

            // 3. Check whether an SP exam record already exists.
            const existingExam = await tx.spExam.findFirst({
                where: {
                    spFormId: spForm.id,
                },
                orderBy: {
                    id: 'desc',
                },
            });

            let examRequest;

            if (existingExam) {
                // Update existing record without disturbing URN,
                // examination results or batch-related fields.
                examRequest = await tx.spExam.update({
                    where: {
                        id: existingExam.id,
                    },
                    data: requestData,
                });
            } else {
                // Create new examination request.
                examRequest = await tx.spExam.create({
                    data: {
                        ...requestData,
                        createdAt: now,
                    },
                });
            }

            // 4. Update SP Form application status.
            await tx.spForm.update({
                where: {
                    id: spForm.id,
                },
                data: {
                    applicationStatus: 'Exam Request Submitted',
                    updatedAt: now,
                },
            });

            // 5. Update milestone_logs for this specific application.
            const existingMilestone = await tx.milestoneLog.findFirst({
                where: {
                    spFormId: spForm.id,
                },
                orderBy: {
                    id: 'desc',
                },
            });

            if (existingMilestone) {
                await tx.milestoneLog.update({
                    where: {
                        id: existingMilestone.id,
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
                        spUserId: userId,
                        pan: spForm.pan,
                        examFormSubmit: now,
                        createdAt: now,
                        updatedAt: now,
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
                    trainingStatus: {
                        in: ['IN_PROGRESS', 'COMPLETED'],
                    },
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

                    spExams: {
                        orderBy: {
                            id: 'desc',
                        },
                        take: 1,
                    },
                },
                orderBy: {
                    createdAt: 'desc',
                },
            }),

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
                    center: true,
                    district: true,
                    state: true,
                    pincode: true,
                    address1: true,
                    address2: true,
                    address3: true,
                },
                orderBy: {
                    center: 'asc',
                },
            }),
        ]);

        const userIds = [
            ...new Set(applications.map((application) => application.createdByUserId)),
        ];

        const rrbUsers = await this.prisma.rrbUser.findMany({
            where: {
                id: {
                    in: userIds,
                },
            },
            select: {
                id: true,
                employeeId: true,
                employeeName: true,
            },
        });

        const userMap = new Map(
            rrbUsers.map((user) => [user.id, user]),
        );

        const formattedApplications = applications.map((application) => {
            const exam = application.spExams[0] ?? null;
            const rrbUser = userMap.get(application.createdByUserId);

            return {
                applicationId: application.id,
                applicationNumber: application.applicationNumber,
                candidateName: application.candidateName,

                // SP number and RRB employee details are separate fields.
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

                examination: exam
                    ? {
                        urn: exam.urn,
                        examStatus: exam.examStatus,
                        preferredLanguageId: exam.preferredLanguageId,
                        spLanguageId: exam.spLanguageId,
                        examDate1: exam.examDate1,
                        examDate2: exam.examDate2,
                        examDate3: exam.examDate3,
                        preferredLocation: exam.preferredLocation,
                        paymentMode: exam.paymentMode,
                        spRemarks: exam.spRemarks,
                        reqReceivedDate: exam.reqReceivedDate,
                        examAppearedDate: exam.examAppearedDate,
                        examEndDate: exam.examEndDate,
                        examEnrollmentNo: exam.examEnrollmentNo,
                        examinationBatchNo: exam.examinationBatchNo,
                        batchId: exam.batchId,
                        examResultDate: exam.examResultDate,
                        examResult: exam.examResult,
                        examMarks: exam.examMarks,
                        scoreCardRegNo: exam.scoreCardRegNo,
                    }
                    : null,

                requestSubmitted: Boolean(exam?.reqReceivedDate),
                canSubmitExamRequest:
                    application.trainingStatus === 'COMPLETED' &&
                    Boolean(exam?.urn) &&
                    !exam?.reqReceivedDate,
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
            // 1. Verify SP application.
            const spForm = await tx.spForm.findFirst({
                where: {
                    id: applicationId,
                    applicationNumber,
                },
                select: {
                    id: true,
                    applicationNumber: true,
                    createdByUserId: true,
                    pan: true,
                    trainingStatus: true,
                    applicationStatus: true,
                },
            });

            if (!spForm) {
                throw new NotFoundException('SP application not found.');
            }

            // 2. Training must be completed.
            if (spForm.trainingStatus !== 'COMPLETED') {
                throw new ConflictException(
                    'Examination request can only be submitted after training is completed.',
                );
            }

            // 3. Find existing examination record and verify URN.
            const existingExam = await tx.spExam.findFirst({
                where: {
                    spFormId: spForm.id,
                },
                orderBy: {
                    id: 'desc',
                },
            });

            if (!existingExam || !existingExam.urn) {
                throw new BadRequestException(
                    'URN has not been generated for this SP application.',
                );
            }

            // 4. Prevent duplicate examination requests.
            if (
                existingExam.reqReceivedDate ||
                spForm.applicationStatus === 'Exam Request Submitted'
            ) {
                throw new ConflictException(
                    'Examination request has already been submitted.',
                );
            }

            // 5. Verify examination language.
            const examLanguage = await tx.examLanguage.findUnique({
                where: {
                    id: spLanguageId,
                },
            });

            if (!examLanguage) {
                throw new BadRequestException(
                    'Invalid examination language.',
                );
            }

            // 6. Validate examination dates.
            const dateValues = [examDate1, examDate2, examDate3];

            const toDate = (value: string): Date => {
                const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

                if (!match) {
                    throw new BadRequestException(
                        'Invalid examination date format.',
                    );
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
                    throw new BadRequestException(
                        'Invalid examination date.',
                    );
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

            // 7. Prepare examination request.
            const requestData = {
                spFormId: spForm.id,
                spUserId: String(spForm.createdByUserId),
                spLanguageId,
                examDate1: examDates[0],
                examDate2: examDates[1],
                examDate3: examDates[2],
                preferredLocation,
                paymentMode,
                spRemarks: spRemarks?.trim() || null,

                reqReceivedDate: new Date(
                    `${todayInIndia}T00:00:00.000Z`,
                ),

                reqUserType: 'SSO',
                reqUserId: ssoUserId,
                updatedAt: now,
            };

            // 8. Update existing examination record.
            // URN, result and batch details remain unchanged.
            const examRequest = await tx.spExam.update({
                where: {
                    id: existingExam.id,
                },
                data: requestData,
            });

            // 9. Update SP application status.
            await tx.spForm.update({
                where: {
                    id: spForm.id,
                },
                data: {
                    applicationStatus: 'Exam Request Submitted',
                    updatedAt: now,
                },
            });

            // 10. Update milestone log for this application.
            const existingMilestone = await tx.milestoneLog.findFirst({
                where: {
                    spFormId: spForm.id,
                },
                orderBy: {
                    id: 'desc',
                },
            });

            if (existingMilestone) {
                await tx.milestoneLog.update({
                    where: {
                        id: existingMilestone.id,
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
                        examFormSubmit: now,
                        createdAt: now,
                        updatedAt: now,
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
