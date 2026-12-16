import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { config } from '../../config/constants.js';
import * as fs from 'node:fs/promises';
import path from 'path';

@Injectable()
export class SsoDataReportsService {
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

    async dailyDump() {
        console.log('hi - Daily Dump');
        return { success: true, message: 'hi - Daily Dump' };
    }

    async spMilestones() {
        console.log('hi - SP Milestones Report');
        return { success: true, message: 'hi - SP Milestones Report' };
    }
}
