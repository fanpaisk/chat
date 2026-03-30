import { Injectable } from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class MembershipPlanService {
  constructor(private readonly prisma: PrismaService) {}

  async getPublicPlans() {
    const plans = await this.prisma.membershipPlan.findMany({
      where: {
        status: "ENABLED",
        isDeleted: false,
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    return plans.map((plan) => ({
      id: Number(plan.id),
      planName: plan.planName,
      amountCent: plan.amountCent,
      durationDays: plan.durationDays,
      description: plan.description,
      status: plan.status,
      sortOrder: plan.sortOrder,
      createdAt: plan.createdAt,
      updatedAt: plan.updatedAt,
    }));
  }
}