import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { pbkdf2Sync, randomBytes } from 'crypto';
import { AuthController } from './auth.controller';
import { DatabaseService } from '../database/database.service';

const hash = (pwd: string, salt: string) =>
  pbkdf2Sync(pwd, salt, 100000, 64, 'sha512').toString('hex');

const baseUserRow = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: '00000000-0000-0000-0000-000000000001',
  phone: '13900001111',
  email: null,
  nickname: 'tester',
  avatar_url: null,
  cover_url: null,
  city: null,
  bio: null,
  pet_name: null,
  pet_breed: null,
  pet_gender: null,
  pet_birthday: null,
  ...overrides,
});

describe('AuthController', () => {
  let controller: AuthController;
  let dbQuery: jest.Mock;
  let jwt: JwtService;

  beforeEach(async () => {
    dbQuery = jest.fn();
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: DatabaseService,
          useValue: { query: dbQuery },
        },
        {
          provide: JwtService,
          useValue: new JwtService({
            secret: 'test-secret',
            signOptions: { expiresIn: '1h' },
          }),
        },
      ],
    }).compile();

    controller = moduleRef.get(AuthController);
    jwt = moduleRef.get(JwtService);
  });

  describe('register', () => {
    it('returns user + valid jwt when phone is new', async () => {
      dbQuery
        .mockResolvedValueOnce([]) // existence check
        .mockResolvedValueOnce([]); // insert

      const result = await controller.register({
        phone: '13900001111',
        password: 'pwd1234',
        nickname: 'newone',
      } as never);

      expect(result.user.phone).toBe('13900001111');
      expect(result.user.nickname).toBe('newone');
      expect(result.token).toEqual(expect.any(String));
      const decoded = await jwt.verifyAsync<{ sub: string }>(result.token);
      expect(decoded.sub).toBe(result.user.id);
      expect(dbQuery).toHaveBeenCalledTimes(2);
    });

    it('rejects when phone already exists', async () => {
      dbQuery.mockResolvedValueOnce([{ id: 'existing' }]);
      await expect(
        controller.register({
          phone: '13900001111',
          password: 'pwd1234',
        } as never),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(dbQuery).toHaveBeenCalledTimes(1);
    });
  });

  describe('login', () => {
    it('returns user + jwt on correct password', async () => {
      const salt = randomBytes(8).toString('hex');
      const password = 'right-password';
      dbQuery
        .mockResolvedValueOnce([
          {
            ...baseUserRow(),
            password_hash: hash(password, salt),
            password_salt: salt,
          },
        ])
        .mockResolvedValueOnce([]); // last_login_at update

      const result = await controller.login({
        identifier: '13900001111',
        password,
      } as never);

      expect(result.user.id).toBe(baseUserRow().id);
      const decoded = await jwt.verifyAsync<{ sub: string }>(result.token);
      expect(decoded.sub).toBe(result.user.id);
    });

    it('rejects when user does not exist', async () => {
      dbQuery.mockResolvedValueOnce([]);
      await expect(
        controller.login({ identifier: 'nope', password: 'x' } as never),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects on wrong password', async () => {
      const salt = randomBytes(8).toString('hex');
      dbQuery.mockResolvedValueOnce([
        {
          ...baseUserRow(),
          password_hash: hash('actual-password', salt),
          password_salt: salt,
        },
      ]);
      await expect(
        controller.login({
          identifier: '13900001111',
          password: 'wrong-password',
        } as never),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('oneClick', () => {
    it('signs in existing user', async () => {
      dbQuery.mockResolvedValueOnce([baseUserRow()]).mockResolvedValueOnce([]); // update last_login_at

      const result = await controller.oneClick({
        phone: '13900001111',
      } as never);
      expect(result.user.id).toBe(baseUserRow().id);
      expect(result.token).toEqual(expect.any(String));
    });

    it('creates a new user when phone unseen', async () => {
      dbQuery
        .mockResolvedValueOnce([]) // not found
        .mockResolvedValueOnce([]); // insert

      const result = await controller.oneClick({
        phone: '13900009999',
      } as never);
      expect(result.user.phone).toBe('13900009999');
      expect(result.user.nickname).toBe('13900009999');
      const decoded = await jwt.verifyAsync<{ phone: string }>(result.token);
      expect(decoded.phone).toBe('13900009999');
    });
  });
});
