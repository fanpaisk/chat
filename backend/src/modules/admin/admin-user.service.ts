import { Injectable, NotFoundException } from "@nestjs/common";

import { MembershipService } from "../membership/membership.service";
import { PrismaService } from "../prisma/prisma.service";
import { AdminAuditService } from "./admin-audit.service";

@Injectable()
export class AdminUserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membershipService: MembershipService,
    private readonly auditService: AdminAuditService,
  ) {}

  async listUsers(keyword?: string) {
    const users = await this.prisma.user.findMany({
      where: keyword
        ? {
            username: {
              contains: keyword,
            },
          }
        : undefined,
      orderBy: {
        createdAt: "desc",
      },
    });

    return users.map((user) => ({
      id: Number(user.id),
      username: user.username,
      role: user.role,
      accountStatus: user.accountStatus,
      memberExpireAt: user.memberExpireAt,
      isMember: this.membershipService.isEligibleForChat(user),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    }));
  }

  async updateUserRole(adminUserId: number, targetUserId: number, role: "USER" | "ADMIN") {
    const user = await this.ensureUserExists(targetUserId);
    const updatedUser = await this.prisma.user.update({
      where: { id: user.id },
      data: { role },
    });

    await this.auditService.logOperation({
      adminUserId,
      module: "users",
      action: "update-role",
      targetType: "user",
      targetId: String(targetUserId),
      detail: {
        beforeRole: user.role,
        afterRole: role,
      },
    });

    return this.mapUser(updatedUser);
  }

  async updateUserStatus(adminUserId: number, targetUserId: number, accountStatus: "ACTIVE" | "DISABLED" | "LOCKED") {
    const user = await this.ensureUserExists(targetUserId);
    const updatedUser = await this.prisma.user.update({
      where: { id: user.id },
      data: { accountStatus },
    });

    await this.auditService.logOperation({
      adminUserId,
      module: "users",
      action: "update-status",
      targetType: "user",
      targetId: String(targetUserId),
      detail: {
        beforeStatus: user.accountStatus,
        afterStatus: accountStatus,
      },
    });

    return this.mapUser(updatedUser);
  }

  async grantMembership(adminUserId: number, targetUserId: number, durationDays: number, remark?: string) {
    const user = await this.ensureUserExists(targetUserId);
    const nextExpireAt = this.membershipService.calculateNextExpireAt(user.memberExpireAt, durationDays);

    const [updatedUser] = await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { memberExpireAt: nextExpireAt },
      }),
      this.prisma.userMembershipRecord.create({
        data: {
          userId: user.id,
          changeType: "ADMIN_GRANT",
          beforeExpireAt: user.memberExpireAt,
          afterExpireAt: nextExpireAt,
          changeDays: durationDays,
          operatorUserId: BigInt(adminUserId),
          remark: remark ?? "管理员补发会员",
        },
      }),
    ]);

    await this.auditService.logOperation({
      adminUserId,
      module: "users",
      action: "grant-member",
      targetType: "user",
      targetId: String(targetUserId),
      detail: {
        beforeExpireAt: user.memberExpireAt,
        afterExpireAt: nextExpireAt,
        durationDays,
        remark: remark ?? null,
      },
    });

    return this.mapUser(updatedUser);
  }

  private async ensureUserExists(targetUserId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: BigInt(targetUserId) },
    });

    if (!user) {
      throw new NotFoundException("用户不存在");
    }

    return user;
  }

  private mapUser(user: {
    id: bigint;
    username: string;
    role: string;
    accountStatus: string;
    memberExpireAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: Number(user.id),
      username: user.username,
      role: user.role,
      accountStatus: user.accountStatus,
      memberExpireAt: user.memberExpireAt,
      isMember: this.membershipService.isEligibleForChat(user),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}