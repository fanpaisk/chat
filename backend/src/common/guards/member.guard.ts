import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";

import { MembershipService } from "../../modules/membership/membership.service";
import { PrismaService } from "../../modules/prisma/prisma.service";
import type { JwtUser } from "../types/jwt-user.type";

@Injectable()
export class MemberGuard implements CanActivate {
  constructor(
    private readonly membershipService: MembershipService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user as JwtUser | undefined;

    if (!user) {
      throw new ForbiddenException("用户未登录");
    }

    const freshUser = await this.prisma.user.findUnique({
      where: { id: BigInt(user.sub) },
    });

    if (freshUser && this.membershipService.isEligibleForChat(freshUser)) {
      return true;
    }

    throw new ForbiddenException("当前账号不是会员，无法使用聊天功能");
  }
}