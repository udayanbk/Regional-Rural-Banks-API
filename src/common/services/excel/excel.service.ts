
import * as XLSX from 'xlsx';
import * as fs from 'node:fs';
import { BadRequestException, Injectable } from '@nestjs/common';

export interface ParsedExcel {
    workbook: XLSX.WorkBook;
    sheetName: string;
    headers: string[];
    rows: Record<string, unknown>[];
}

@Injectable()
export class ExcelService {

    // Read uploaded file from memory or disk
    async readFile(file?: Express.Multer.File): Promise<Buffer> {
        if (!file) {
            throw new BadRequestException('Please upload a file.');
        }

        const buffer = file.buffer?.length
            ? file.buffer
            : file.path && fs.existsSync(file.path)
                ? await fs.promises.readFile(file.path)
                : null;

        if (!buffer?.length) {
            throw new BadRequestException('Unable to read uploaded file.');
        }

        return buffer;
    }

    // Convert uploaded Excel into workbook
    async readWorkbook(file?: Express.Multer.File): Promise<XLSX.WorkBook> {
        const buffer = await this.readFile(file);

        try {
            return XLSX.read(buffer, {
                type: 'buffer',
                cellDates: true,
            });
        } catch {
            throw new BadRequestException('Invalid or corrupted Excel file.');
        }
    }

    // Get worksheet
    getSheet(
        workbook: XLSX.WorkBook,
        sheetName?: string,
    ): XLSX.WorkSheet {
        const name = sheetName || workbook.SheetNames[0];

        if (!name || !workbook.Sheets[name]) {
            throw new BadRequestException('Excel sheet not found.');
        }

        return workbook.Sheets[name];
    }

    // Get column headers
    getHeaders(worksheet: XLSX.WorkSheet): string[] {
        const data = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
            header: 1,
            range: 0,
            blankrows: false,
        });

        return (data[0] ?? []).map(value => String(value ?? '').trim());
    }

    // Validate required column headers
    validateHeaders(
        actualHeaders: string[],
        requiredHeaders: string[],
    ): void {
        if (!actualHeaders.length) {
            throw new BadRequestException(
                'Uploaded Excel file is empty or headers are missing.',
            );
        }

        const missingHeaders = requiredHeaders.filter(
            header => !actualHeaders.includes(header),
        );

        if (missingHeaders.length) {
            throw new BadRequestException(
                `Invalid Excel format. Missing required columns: ${missingHeaders.join(', ')}`,
            );
        }

        const duplicateHeaders = actualHeaders.filter(
            (header, index) =>
                header && actualHeaders.indexOf(header) !== index,
        );

        if (duplicateHeaders.length) {
            throw new BadRequestException(
                `Duplicate Excel columns found: ${[...new Set(duplicateHeaders)].join(', ')}`,
            );
        }
    }

    // Convert worksheet into JSON rows using normalized headers
    getRows(worksheet: XLSX.WorkSheet): Record<string, unknown>[] {
        const data = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
            header: 1,
            defval: '',
            blankrows: false,
            raw: true,
        });

        const headers = (data[0] ?? []).map(
            value => String(value ?? '').trim(),
        );

        if (!headers.length) {
            return [];
        }

        return data.slice(1).map(row => {
            const result: Record<string, unknown> = {};

            headers.forEach((header, index) => {
                if (header) {
                    result[header] = row[index] ?? '';
                }
            });

            return result;
        });
    }

    // Complete Excel parsing with optional header validation
    async parseFile(
        file?: Express.Multer.File,
        requiredHeaders: string[] = [],
        sheetName?: string,
    ): Promise<ParsedExcel> {
        const workbook = await this.readWorkbook(file);
        const worksheet = this.getSheet(workbook, sheetName);
        const headers = this.getHeaders(worksheet);

        if (requiredHeaders.length) {
            this.validateHeaders(headers, requiredHeaders);
        }

        const rows = this.getRows(worksheet);

        return {
            workbook,
            sheetName: sheetName || workbook.SheetNames[0],
            headers,
            rows,
        };
    }

    // Delete temporary uploaded file
    async deleteUploadedFile(file?: Express.Multer.File): Promise<void> {
        if (file?.path && fs.existsSync(file.path)) {
            await fs.promises.unlink(file.path);
        }
    }

    // Create Excel workbook from JSON data
    createWorkbook(
        data: Record<string, unknown>[],
        sheetName = 'Sheet1',
    ): XLSX.WorkBook {
        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(data);

        XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

        return workbook;
    }

    // Generate Excel buffer
    exportExcel(workbook: XLSX.WorkBook): Buffer {
        return XLSX.write(workbook, {
            type: 'buffer',
            bookType: 'xlsx',
        }) as Buffer;
    }
}
