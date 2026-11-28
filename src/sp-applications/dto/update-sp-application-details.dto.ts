
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

const emptyToNull = ({ value }: { value: unknown }) =>
  value === '' ? null : value;

export class UpdateSpApplicationDetailsDto {
  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(10)
  title?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  first_name?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  middle_name?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  last_name?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'DOB must be in YYYY-MM-DD format',
  })
  dob?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  birth_place?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{5}[0-9]{4}[A-Z]$/, {
    message: 'Enter a valid PAN number',
  })
  pan?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @IsIn(['male', 'female'])
  gender?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @IsIn(['gen', 'sc', 'st', 'obc'])
  caste_category?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nationality?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @IsIn(['12_pass', 'grad', 'post_grad'])
  education?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  roll_no?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  board?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(15)
  month_of_passing?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}$/)
  year_of_passing?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  profession?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  other_qualification?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  comm_house_no?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  comm_street?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  comm_city?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  comm_state?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  comm_district?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @Matches(/^\d{6}$/)
  comm_pincode?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(20)
  comm_contact_no?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @Matches(/^[6-9]\d{9}$/)
  comm_mobile?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @IsEmail()
  @MaxLength(100)
  comm_email?: string | null;

  @IsOptional()
  @IsBoolean()
  same_as_communication?: boolean | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  perm_house_no?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  perm_street?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  perm_city?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  perm_state?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  perm_district?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @Matches(/^\d{6}$/)
  perm_pincode?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(20)
  perm_contact_no?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @Matches(/^[6-9]\d{9}$/)
  perm_mobile?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @IsEmail()
  @MaxLength(100)
  perm_email?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @IsIn(['composite', 'general'])
  composite_or_general?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @IsIn(['rural', 'urban'])
  area_of_operations?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  exam_center_location?: string | null;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(30)
  exam_language?: string | null;
}
