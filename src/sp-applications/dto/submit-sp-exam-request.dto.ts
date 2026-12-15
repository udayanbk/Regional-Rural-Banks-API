
import { Transform } from 'class-transformer';
import {
    IsDateString,
    IsInt,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
    Min,
} from 'class-validator';

export class SubmitSpExamRequestDto {

    @Transform(({ value }) => Number(value))
    @IsInt()
    @Min(1)
    applicationId: number;

    @IsString()
    @IsNotEmpty()
    applicationNumber: string;

    @Transform(({ value }) => Number(value))
    @IsInt()
    @Min(1)
    spLanguageId: number;

    @IsDateString()
    examDate1: string;

    @IsDateString()
    examDate2: string;

    @IsDateString()
    examDate3: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(50)
    preferredLocation: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(10)
    paymentMode: string;

    @IsOptional()
    @IsString()
    @MaxLength(220)
    spRemarks?: string;
}
