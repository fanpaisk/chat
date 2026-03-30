import { Injectable, NotFoundException } from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";
import { AdminAuditService } from "./admin-audit.service";
import { CreatePlanDto } from "./dto/create-plan.dto";
import { UpdatePlanDto } from "./dto/update-plan.dto";

@Injectable()
export class AdminPlanService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AdminAuditService,
  ) {}

  async listPlans() {
    const plans = await this.prisma.membershipPlan.findMany({
      where: { isDeleted: false },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    return plans.map((plan) => this.mapPlan(plan));
  }

  async createPlan(adminUserId: number, dto: CreatePlanDto) {
    const plan = await this.prisma.membershipPlan.create({
      data: {
        planName: dto.planName,
        amountCent: dto.amountCent,
        durationDays: dto.durationDays,
        description: dto.description ?? null,
        sortOrder: dto.sortOrder ?? 0,
        status: dto.status ?? "ENABLED",
        createdBy: BigInt(adminUserId),
        updatedBy: BigInt(adminUserId),
      },
    });

    await this.auditService.logOperation({
      adminUserId,
      module: "plans",
      action: "create",
      targetType: "plan",
      targetId: String(plan.id),
      detail: { ...dto },
    });

    return this.mapPlan(plan);
  }

  async updatePlan(adminUserId: number, planId: number, dto: UpdatePlanDto) {
    await this.ensurePlanExists(planId);

    const plan = await this.prisma.membershipPlan.update({
      where: { id: BigInt(planId) },
      data: {
        planName: dto.planName,
        amountCent: dto.amountCent,
        durationDays: dto.durationDays,
        description: dto.description,
        sortOrder: dto.sortOrder,
        status: dto.status,
        updatedBy: BigInt(adminUserId),
      },
    });

    await this.auditService.logOperation({
      adminUserId,
      module: "plans",
      action: "update",
      targetType: "plan",
      targetId: String(planId),
      detail: { ...dto },
    });

    return this.mapPlan(plan);
  }

  private async ensurePlanExists(planId: number) {
    const plan = await this.prisma.membershipPlan.findUnique({
      where: { id: BigInt(planId) },
    });

    if (!plan || plan.isDeleted) {
      throw new NotFoundException("套餐不存在");
    }

    return plan;
  }

  private mapPlan(plan: {
    id: bigint;
    planName: string;
    amountCent: number;
    durationDays: number;
    description: string | null;
    status: string;
    sortOrder: number;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: Number(plan.id),
      planName: plan.planName,
      amountCent: plan.amountCent,
      durationDays: plan.durationDays,
      description: plan.description,
      status: plan.status,
      sortOrder: plan.sortOrder,
      createdAt: plan.createdAt,
      updatedAt: plan.updatedAt,
    };
  }
}