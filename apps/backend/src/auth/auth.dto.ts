import {
  IsEmail,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';

const PHONE_RE = /^1[3-9]\d{9}$/;

export class RegisterDto {
  @Matches(PHONE_RE, { message: '请输入正确的 11 位手机号' })
  phone!: string;

  @IsString()
  @Length(6, 64, { message: '密码至少 6 位' })
  password!: string;

  @IsOptional()
  @IsEmail({}, { message: '邮箱格式不正确' })
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  nickname?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  avatarUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  coverUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  petName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  petBreed?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  petGender?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  petBirthday?: string;
}

export class LoginDto {
  @IsString()
  @Length(1, 64, { message: '请输入账号' })
  identifier!: string;

  @IsString()
  @Length(6, 64, { message: '密码至少 6 位' })
  password!: string;
}

export class OneClickDto {
  @Matches(PHONE_RE, { message: '请输入正确的 11 位手机号' })
  phone!: string;
}
