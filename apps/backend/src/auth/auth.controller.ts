import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Throttle } from '@nestjs/throttler';
import { randomBytes, randomUUID, pbkdf2Sync, timingSafeEqual } from 'crypto';
import { DatabaseService } from '../database/database.service';
import { Public } from '../common/decorators/public.decorator';
import { LoginDto, OneClickDto, RegisterDto } from './auth.dto';

const hashPassword = (password: string, salt: string) =>
  pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');

const safeEqual = (a: string, b: string) => {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
};

type UserRow = {
  id: string;
  phone: string | null;
  email: string | null;
  nickname: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  city: string | null;
  bio: string | null;
  pet_name: string | null;
  pet_breed: string | null;
  pet_gender: string | null;
  pet_birthday: string | null;
};

const toPublicUser = (u: UserRow) => ({
  id: u.id,
  phone: u.phone,
  email: u.email,
  nickname: u.nickname,
  avatarUrl: u.avatar_url,
  coverUrl: u.cover_url,
  city: u.city,
  bio: u.bio,
  petName: u.pet_name,
  petBreed: u.pet_breed,
  petGender: u.pet_gender,
  petBirthday: u.pet_birthday,
});

@Controller('api/auth')
@Public()
export class AuthController {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  private async signToken(user: Pick<UserRow, 'id' | 'phone' | 'email'>) {
    return this.jwtService.signAsync({
      sub: user.id,
      phone: user.phone,
      email: user.email,
    });
  }

  @Post('register')
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  async register(@Body() body: RegisterDto) {
    const phone = body.phone.trim();
    const email = body.email?.trim().toLowerCase() || null;
    const password = body.password;
    const nickname = body.nickname?.trim() || '';
    const city = body.city?.trim() || null;
    const avatarUrl = body.avatarUrl?.trim() || null;
    const coverUrl = body.coverUrl?.trim() || null;
    const bio = body.bio?.trim() || null;
    const petName = body.petName?.trim() || null;
    const petBreed = body.petBreed?.trim() || null;
    const petGender = body.petGender?.trim() || null;
    const petBirthday = body.petBirthday?.trim() || null;

    const existing = await this.databaseService.query<{ id: string }>(
      `
        SELECT id FROM users
        WHERE phone = $1 OR email = $2 OR (nickname IS NOT NULL AND nickname = $3)
        LIMIT 1
      `,
      [phone, email, nickname || null],
    );
    if (existing.length > 0) {
      throw new BadRequestException('该账号已存在');
    }

    const id = randomUUID();
    const salt = randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);
    const displayName = nickname || phone;

    await this.databaseService.query(
      `
        INSERT INTO users (
          id, phone, email, password_hash, password_salt,
          nickname, avatar_url, cover_url, city, bio,
          pet_name, pet_breed, pet_gender, pet_birthday,
          created_at, updated_at, last_login_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10, $11,
          $12, $13, $14,
          NOW(), NOW(), NOW()
        )
      `,
      [
        id,
        phone,
        email,
        passwordHash,
        salt,
        displayName,
        avatarUrl,
        coverUrl,
        city,
        bio,
        petName,
        petBreed,
        petGender,
        petBirthday,
      ],
    );

    const user: UserRow = {
      id,
      phone,
      email,
      nickname: displayName,
      avatar_url: avatarUrl,
      cover_url: coverUrl,
      city,
      bio,
      pet_name: petName,
      pet_breed: petBreed,
      pet_gender: petGender,
      pet_birthday: petBirthday,
    };

    const token = await this.signToken(user);
    return { user: toPublicUser(user), token };
  }

  @Post('login')
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  async login(@Body() body: LoginDto) {
    const identifier = body.identifier.trim();

    const rows = await this.databaseService.query<
      UserRow & { password_hash: string; password_salt: string }
    >(
      `
        SELECT
          id, phone, email, password_hash, password_salt,
          nickname, avatar_url, cover_url, city, bio,
          pet_name, pet_breed, pet_gender, pet_birthday
        FROM users
        WHERE phone = $1 OR email = $1 OR nickname = $1
        LIMIT 1
      `,
      [identifier],
    );

    const user = rows[0];
    if (!user) {
      throw new UnauthorizedException('账号或密码错误');
    }

    const hash = hashPassword(body.password, user.password_salt);
    if (!safeEqual(hash, user.password_hash)) {
      throw new UnauthorizedException('账号或密码错误');
    }

    await this.databaseService.query(
      'UPDATE users SET last_login_at = NOW(), updated_at = NOW() WHERE id = $1',
      [user.id],
    );

    const token = await this.signToken(user);
    return { user: toPublicUser(user), token };
  }

  @Post('one-click')
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  async oneClick(@Body() body: OneClickDto) {
    const phone = body.phone.trim();

    const rows = await this.databaseService.query<UserRow>(
      `
        SELECT
          id, phone, email, nickname, avatar_url, cover_url, city, bio,
          pet_name, pet_breed, pet_gender, pet_birthday
        FROM users
        WHERE phone = $1
        LIMIT 1
      `,
      [phone],
    );

    const existing = rows[0];
    if (existing) {
      await this.databaseService.query(
        'UPDATE users SET last_login_at = NOW(), updated_at = NOW() WHERE id = $1',
        [existing.id],
      );
      const token = await this.signToken(existing);
      return { user: toPublicUser(existing), token };
    }

    const id = randomUUID();
    const salt = randomBytes(16).toString('hex');
    const passwordSeed = randomBytes(12).toString('hex');
    const passwordHash = hashPassword(passwordSeed, salt);
    const displayName = phone;

    await this.databaseService.query(
      `
        INSERT INTO users (
          id, phone, email, password_hash, password_salt,
          nickname, avatar_url, cover_url, city, bio,
          pet_name, pet_breed, pet_gender, pet_birthday,
          created_at, updated_at, last_login_at
        ) VALUES (
          $1, $2, NULL, $3, $4, $5,
          NULL, NULL, NULL, NULL,
          NULL, NULL, NULL, NULL,
          NOW(), NOW(), NOW()
        )
      `,
      [id, phone, passwordHash, salt, displayName],
    );

    const user: UserRow = {
      id,
      phone,
      email: null,
      nickname: displayName,
      avatar_url: null,
      cover_url: null,
      city: null,
      bio: null,
      pet_name: null,
      pet_breed: null,
      pet_gender: null,
      pet_birthday: null,
    };

    const token = await this.signToken(user);
    return { user: toPublicUser(user), token };
  }
}
