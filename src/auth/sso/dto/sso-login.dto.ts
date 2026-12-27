import { IsEmail, IsString, MaxLength } from 'class-validator';

export class SsoLoginDto {
  // @IsEmail()
  @IsString()
  @MaxLength(5)
  ssoEmpId: string;

  @IsString()
  @MaxLength(128)
  password: string;
}