import { Injectable, NotFoundException } from "@nestjs/common";

import { MembershipService } from "../membership/membership.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class UserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membershipService: MembershipService,
  ) {}

  async getCurrentUserProfile(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: BigInt(userId) },
    });

    if (!user) {
      throw new NotFoundException("用户不存在");
    }

    return this.toProfile(user);
  }

  async getMemberStatus(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: BigInt(userId) },
      select: {
        id: true,
        role: true,
        memberExpireAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException("用户不存在");
    }

    return {
      userId: Number(user.id),
      role: user.role,
      memberExpireAt: user.memberExpireAt,
      isMember: this.membershipService.isEligibleForChat(user),
    };
  }

  toProfile(user: {
    id: bigint;
    username: string;
    role: string;
    accountStatus: string;
    memberExpireAt: Date | null;
    nickname: string | null;
    avatarUrl: string | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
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
}