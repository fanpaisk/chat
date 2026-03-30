import { Injectable, NotFoundException } from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";

type MembershipSubject = {
  role?: string;
  memberExpireAt?: Date | string | null;
};

@Injectable()
export class MembershipService {
  constructor(private readonly prisma: PrismaService) {}

  isEligibleForChat(subject: MembershipSubject | null | undefined): boolean {
    if (!subject) {
      return false;
    }

    if (subject.role === "ADMIN") {
      return true;
    }

    if (!subject.memberExpireAt) {
      return false;
    }

    const expireAt = new Date(subject.memberExpireAt);
    return expireAt.getTime() > Date.now();
  }

  calculateNextExpireAt(currentExpireAt: Date | null, durationDays: number): Date {
    const now = new Date();
    const baseDate =
      currentExpireAt && currentExpireAt.getTime() > now.getTime() ? currentExpireAt : now;
    const nextDate = new Date(baseDate);
    nextDate.setDate(nextDate.getDate() + durationDays);
    return nextDate;
  }

  async activateMembershipByPaidOrder(orderId: bigint) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.paymentOrder.findUnique({
        where: { id: orderId },
        include: {
          user: true,
          plan: true,
          membershipRecords: true,
        },
      });

      if (!order) {
        throw new NotFoundException("订单不存在");
      }

      const existingRecord = order.membershipRecords.find((item) => item.sourceOrderId === orderId);
      if (existingRecord) {
        return {
          userId: Number(order.user.id),
          memberExpireAt: order.user.memberExpireAt,
          recordId: Number(existingRecord.id),
        };
      }

      const beforeExpireAt = order.user.memberExpireAt;
      const afterExpireAt = this.calculateNextExpireAt(beforeExpireAt, order.plan.durationDays);
      const changeType = beforeExpireAt && beforeExpireAt.getTime() > Date.now() ? "RENEWAL" : "PURCHASE";

      const [user, record] = await Promise.all([
        tx.user.update({
          where: { id: order.user.id },
          data: {
            memberExpireAt: afterExpireAt,
          },
        }),
        tx.userMembershipRecord.create({
          data: {
            userId: order.user.id,
            changeType,
            sourceOrderId: order.id,
            planId: order.plan.id,
            beforeExpireAt,
            afterExpireAt,
            changeDays: order.plan.durationDays,
            remark: `支付订单 ${order.orderNo} 开通会员`,
          },
        }),
      ]);

      return {
        userId: Number(user.id),
        memberExpireAt: user.memberExpireAt,
        recordId: Number(record.id),
      };
    });
  }
}