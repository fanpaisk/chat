import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AdminAuditService {
  constructor(private readonly prisma: PrismaService) {}

  async logOperation(params: {
    adminUserId: number;
    module: string;
    action: string;
    targetType?: string;
    targetId?: string;
    detail?: Record<string, unknown>;
  }) {
    await this.prisma.adminOperationLog.create({
      data: {
        adminUserId: BigInt(params.adminUserId),
        module: params.module,
        action: params.action,
        targetType: params.targetType ?? null,
        targetId: params.targetId ?? null,
        operationDetailJson: (params.detail ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });
  }

  async listOperations(query: {
    module?: string;
    action?: string;
    username?: string;
  }) {
    const logs = await this.prisma.adminOperationLog.findMany({
      where: {
        module: query.module
          ? {
              contains: query.module,
            }
          : undefined,
        action: query.action
          ? {
              contains: query.action,
            }
          : undefined,
        adminUser: query.username
          ? {
              username: {
                contains: query.username,
              },
            }
          : undefined,
      },
      include: {
        adminUser: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 200,
    });

    return logs.map((log) => ({
      id: Number(log.id),
      adminUserId: Number(log.adminUserId),
      adminUsername: log.adminUser.username,
      module: log.module,
      action: log.action,
      targetType: log.targetType,
      targetId: log.targetId,
      requestMethod: log.requestMethod,
      requestPath: log.requestPath,
      requestIp: log.requestIp,
      operationDetailJson: log.operationDetailJson ?? null,
      createdAt: log.createdAt,
    }));
  }
}