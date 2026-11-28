
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateSpApplicationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  candidate_name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  rrbSpNumber: string;

  @IsEmail()
  @MaxLength(100)
  cust_email: string;

  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === ''
      ? undefined
      : value,
  )
  @IsOptional()
  @IsEmail()
  @MaxLength(100)
  second_email?: string;

  // Accepted for frontend compatibility.
  // The backend does not trust or persist these values.
  @IsOptional()
  @IsString()
  branch_code?: string;

  @IsOptional()
  @IsString()
  branch_address?: string;

  @IsInt()
  branch_id: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  cif_no?: string;

  @IsString()
  @Matches(/^[6-9]\d{9}$/)
  mobile_no: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  place: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  step_1_date: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  corp_agent_name: string;

  @IsEmail()
  @MaxLength(100)
  contact_person_emailid: string;
}
