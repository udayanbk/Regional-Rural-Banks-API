import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class GenerateUrnDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  applicationId: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(25)
  urnNumber: string;
}