import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { Prisma, User } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { createHash } from "crypto";

import { MembershipService } from "../membership/membership.service";
import { PrismaService } from "../prisma/prisma.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";

type RequestMeta = {
  ip: string | null;
  userAgent: string | null;
};

type AuthPayload = {
  sub: number;
  username: string;
  role: string;
  memberExpireAt: string | null;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly membershipService: MembershipService,
  ) {}

  async checkUsername(username: string) {
    const count = await this.prisma.user.count({ where: { username } });

    return {
      username,
      available: count === 0,
      suggestion: count === 0 ? null : `${username}${Math.floor(1000 + Math.random() * 9000)}`,
    };
  }

  async register(dto: RegisterDto, meta: RequestMeta) {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException("两次输入的密码不一致");
    }

    const usernameStatus = await this.checkUsername(dto.username);
    if (!usernameStatus.available) {
      throw new BadRequestException("用户名已存在");
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    try {
      const user = await this.prisma.user.create({
        data: {
          username: dto.username,
          passwordHash,
          role: "USER",
          accountStatus: "ACTIVE",
          registerIp: meta.ip,
        },
      });

      return {
        message: "注册成功",
        user: this.mapUserProfile(user),
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new BadRequestException("用户名已存在");
      }

      throw error;
    }
  }

  async login(dto: LoginDto, meta: RequestMeta) {
    const user = await this.prisma.user.findUnique({ where: { username: dto.username } });

    if (!user) {
      await this.recordLoginLog({
        userId: null,
        username: dto.username,
        ip: meta.ip,
        userAgent: meta.userAgent,
        loginResult: "FAIL",
        failReason: "用户名不存在",
      });
      throw new UnauthorizedException("用户名或密码错误");
    }

    const passwordMatched = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatched) {
      await this.recordLoginLog({
        userId: user.id,
        username: dto.username,
        ip: meta.ip,
        userAgent: meta.userAgent,
        loginResult: "FAIL",
        failReason: "密码错误",
      });
      throw new UnauthorizedException("用户名或密码错误");
    }

    if (user.accountStatus !== "ACTIVE") {
      await this.recordLoginLog({
        userId: user.id,
        username: dto.username,
        ip: meta.ip,
        userAgent: meta.userAgent,
        loginResult: "FAIL",
        failReason: `账号状态异常:${user.accountStatus}`,
      });
      throw new ForbiddenException("账号当前不可登录");
    }

    const tokens = await this.issueTokens(user);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: {
          lastLoginAt: new Date(),
          lastLoginIp: meta.ip,
        },
      }),
      this.prisma.userRefreshToken.create({
        data: {
          userId: user.id,
          tokenHash: this.hashToken(tokens.refreshToken),
          deviceType: "web",
          deviceName: meta.userAgent,
          ip: meta.ip,
          expiresAt: tokens.refreshTokenExpiresAt,
        },
      }),
      this.prisma.userLoginLog.create({
        data: {
          userId: user.id,
          username: user.username,
          ip: meta.ip,
          userAgent: meta.userAgent,
          loginResult: "SUCCESS",
        },
      }),
    ]);

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.accessTokenExpiresIn,
      user: this.mapUserProfile(user),
    };
  }

  async refreshToken(refreshToken: string) {
    let payload: AuthPayload;

    try {
      payload = await this.jwtService.verifyAsync<AuthPayload>(refreshToken, {
        secret: this.configService.get<string>(
          "JWT_REFRESH_SECRET",
          "replace-with-refresh-secret",
        ),
      });
    } catch {
      throw new UnauthorizedException("刷新令牌无效或已过期");
    }

    const hashedToken = this.hashToken(refreshToken);
    const tokenRecord = await this.prisma.userRefreshToken.findFirst({
      where: {
        tokenHash: hashedToken,
        revokedAt: null,
      },
    });

    if (!tokenRecord) {
      throw new UnauthorizedException("刷新令牌不存在");
    }

    if (tokenRecord.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException("刷新令牌已过期");
    }

    const user = await this.prisma.user.findUnique({
      where: { id: BigInt(payload.sub) },
    });

    if (!user || user.accountStatus !== "ACTIVE") {
      throw new UnauthorizedException("用户状态异常");
    }

    const tokens = await this.issueTokens(user);

    await this.prisma.$transaction([
      this.prisma.userRefreshToken.update({
        where: { id: tokenRecord.id },
        data: { revokedAt: new Date() },
      }),
      this.prisma.userRefreshToken.create({
        data: {
          userId: user.id,
          tokenHash: this.hashToken(tokens.refreshToken),
          deviceType: tokenRecord.deviceType,
          deviceName: tokenRecord.deviceName,
          ip: tokenRecord.ip,
          expiresAt: tokens.refreshTokenExpiresAt,
        },
      }),
    ]);

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.accessTokenExpiresIn,
      user: this.mapUserProfile(user),
    };
  }

  private async issueTokens(user: Pick<User, "id" | "username" | "role" | "memberExpireAt">) {
    const accessExpiresIn = this.configService.get<string>("JWT_ACCESS_EXPIRES_IN", "2h");
    const refreshExpiresIn = this.configService.get<string>("JWT_REFRESH_EXPIRES_IN", "30d");

    const payload: AuthPayload = {
      sub: Number(user.id),
      username: user.username,
      role: user.role,
      memberExpireAt: user.memberExpireAt ? user.memberExpireAt.toISOString() : null,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>(
          "JWT_ACCESS_SECRET",
          "replace-with-access-secret",
        ),
        expiresIn: accessExpiresIn as never,
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>(
          "JWT_REFRESH_SECRET",
          "replace-with-refresh-secret",
        ),
        expiresIn: refreshExpiresIn as never,
      }),
    ]);

    return {
      accessToken,
      refreshToken,
      accessTokenExpiresIn: accessExpiresIn,
      refreshTokenExpiresAt: this.computeExpiryDate(refreshExpiresIn),
    };
  }

  private computeExpiryDate(expiresIn: string): Date {
    const unit = expiresIn.slice(-1);
    const value = Number(expiresIn.slice(0, -1));
    const nextDate = new Date();

    switch (unit) {
      case "h":
        nextDate.setHours(nextDate.getHours() + value);
        return nextDate;
      case "d":
        nextDate.setDate(nextDate.getDate() + value);
        return nextDate;
      case "m":
        nextDate.setMinutes(nextDate.getMinutes() + value);
        return nextDate;
      default:
        nextDate.setDate(nextDate.getDate() + 30);
        return nextDate;
    }
  }

  private hashToken(token: string) {
    return createHash("sha256").update(token).digest("hex");
  }

  private mapUserProfile(user: User) {
    return {
      id: Number(user.id),
      username: user.username,
      role: user.role,
      accountStatus: user.accountStatus,
      nickname: user.nickname,
      avatarUrl: user.avatarUrl,
      memberExpireAt: user.memberExpireAt,
      isMember: this.membershipService.isEligibleForChat(user),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  private async recordLoginLog(params: {
    userId: bigint | null;
    username: string;
    ip: string | null;
    userAgent: string | null;
    loginResult: string;
    failReason?: string;
  }) {
    await this.prisma.userLoginLog.create({
      data: {
        userId: params.userId,
        username: params.username,
        ip: params.ip,
        userAgent: params.userAgent,
        loginResult: params.loginResult,
        failReason: params.failReason ?? null,
      },
    });
  }
}