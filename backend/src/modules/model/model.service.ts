import { Injectable, NotFoundException } from "@nestjs/common";

import { decryptText, encryptText, maskSecret } from "../../common/utils/crypto.util";
import { AdminAuditService } from "../admin/admin-audit.service";
import { PrismaService } from "../prisma/prisma.service";
import { CreateModelDto } from "./dto/create-model.dto";
import { UpdateModelDto } from "./dto/update-model.dto";

@Injectable()
export class ModelService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adminAuditService: AdminAuditService,
  ) {}

  async listAdminModels() {
    const models = await this.prisma.aiModel.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    return models.map((model) => ({
      id: Number(model.id),
      modelName: model.modelName,
      providerName: model.providerName,
      providerCode: model.providerCode,
      baseUrl: model.baseUrl,
      modelCode: model.modelCode,
      status: model.status,
      sortOrder: model.sortOrder,
      isDefault: model.isDefault,
      maskedApiKey: maskSecret(decryptText(model.apiKeyEncrypted)),
      createdAt: model.createdAt,
      updatedAt: model.updatedAt,
    }));
  }

  async listAvailableModels() {
    const models = await this.prisma.aiModel.findMany({
      where: { status: "ENABLED" },
      orderBy: [{ isDefault: "desc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
    });

    return models.map((model) => ({
      id: Number(model.id),
      modelName: model.modelName,
      providerName: model.providerName,
      providerCode: model.providerCode,
      modelCode: model.modelCode,
      isDefault: model.isDefault,
    }));
  }

  async createModel(adminUserId: number, dto: CreateModelDto) {
    if (dto.status === "ENABLED") {
      await this.clearDefaultIfNeeded();
    }

    const providerName = this.resolveProviderName(dto.providerName, dto.baseUrl);
    const providerCode = this.resolveProviderCode(dto.providerCode, dto.baseUrl);

    const model = await this.prisma.aiModel.create({
      data: {
        modelName: dto.modelName,
        providerName,
        providerCode,
        baseUrl: dto.baseUrl,
        apiKeyEncrypted: dto.apiKey?.trim() ? encryptText(dto.apiKey.trim()) : null,
        modelCode: dto.modelCode,
        status: dto.status ?? "ENABLED",
        sortOrder: dto.sortOrder ?? 0,
        isDefault: false,
        createdBy: BigInt(adminUserId),
        updatedBy: BigInt(adminUserId),
      },
    });

    await this.adminAuditService.logOperation({
      adminUserId,
      module: "models",
      action: "create",
      targetType: "model",
      targetId: String(model.id),
      detail: {
        modelName: dto.modelName,
        providerCode,
        modelCode: dto.modelCode,
        status: dto.status ?? "ENABLED",
      },
    });

    return this.mapAdminModel(model);
  }

  async updateModel(adminUserId: number, modelId: number, dto: UpdateModelDto) {
    const existing = await this.prisma.aiModel.findUnique({
      where: { id: BigInt(modelId) },
    });

    if (!existing) {
      throw new NotFoundException("模型不存在");
    }

    const providerName = dto.baseUrl
      ? this.resolveProviderName(existing.providerName, dto.baseUrl)
      : existing.providerName;
    const providerCode = dto.baseUrl
      ? this.resolveProviderCode(existing.providerCode, dto.baseUrl)
      : existing.providerCode;

    const nextApiKeyEncrypted = dto.apiKey === undefined
      ? undefined
      : dto.apiKey.trim()
        ? encryptText(dto.apiKey.trim())
        : existing.apiKeyEncrypted;

    const model = await this.prisma.aiModel.update({
      where: { id: existing.id },
      data: {
        modelName: dto.modelName,
        providerName,
        providerCode,
        baseUrl: dto.baseUrl,
        apiKeyEncrypted: nextApiKeyEncrypted,
        modelCode: dto.modelCode,
        status: dto.status,
        sortOrder: dto.sortOrder,
        updatedBy: BigInt(adminUserId),
      },
    });

    await this.adminAuditService.logOperation({
      adminUserId,
      module: "models",
      action: "update",
      targetType: "model",
      targetId: String(modelId),
      detail: {
        beforeStatus: existing.status,
        afterStatus: dto.status ?? existing.status,
        modelName: dto.modelName,
        providerCode,
        modelCode: dto.modelCode,
        apiKeyUpdated: Boolean(dto.apiKey?.trim()),
      },
    });

    return this.mapAdminModel(model);
  }

  async deleteModel(adminUserId: number, modelId: number) {
    const existing = await this.prisma.aiModel.findUnique({
      where: { id: BigInt(modelId) },
    });

    if (!existing) {
      throw new NotFoundException("模型不存在");
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.aiModel.delete({
        where: { id: existing.id },
      });

      if (existing.isDefault) {
        const fallbackModel = await tx.aiModel.findFirst({
          where: { status: "ENABLED" },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        });

        if (fallbackModel) {
          await tx.aiModel.update({
            where: { id: fallbackModel.id },
            data: {
              isDefault: true,
              updatedBy: BigInt(adminUserId),
            },
          });
        }
      }
    });

    await this.adminAuditService.logOperation({
      adminUserId,
      module: "models",
      action: "delete",
      targetType: "model",
      targetId: String(modelId),
      detail: {
        modelName: existing.modelName,
        modelCode: existing.modelCode,
        providerCode: existing.providerCode,
        wasDefault: existing.isDefault,
      },
    });

    return {
      id: modelId,
      deleted: true,
    };
  }

  async setDefaultModel(adminUserId: number, modelId: number) {
    const model = await this.prisma.aiModel.findUnique({
      where: { id: BigInt(modelId) },
    });

    if (!model) {
      throw new NotFoundException("模型不存在");
    }

    await this.prisma.$transaction([
      this.prisma.aiModel.updateMany({
        where: { isDefault: true },
        data: { isDefault: false },
      }),
      this.prisma.aiModel.update({
        where: { id: model.id },
        data: {
          isDefault: true,
          updatedBy: BigInt(adminUserId),
        },
      }),
    ]);

    await this.adminAuditService.logOperation({
      adminUserId,
      module: "models",
      action: "set-default",
      targetType: "model",
      targetId: String(modelId),
      detail: {
        modelName: model.modelName,
        providerCode: model.providerCode,
        modelCode: model.modelCode,
      },
    });

    return this.getModelById(modelId);
  }

  async getModelById(modelId: number) {
    const model = await this.prisma.aiModel.findUnique({
      where: { id: BigInt(modelId) },
    });

    if (!model) {
      throw new NotFoundException("模型不存在");
    }

    return this.mapAdminModel(model);
  }

  async getEnabledModelById(modelId: bigint) {
    const model = await this.prisma.aiModel.findFirst({
      where: {
        id: modelId,
        status: "ENABLED",
      },
    });

    if (!model) {
      throw new NotFoundException("模型不存在或已停用");
    }

    return model;
  }

  async getDefaultEnabledModel() {
    const model = await this.prisma.aiModel.findFirst({
      where: { status: "ENABLED" },
      orderBy: [{ isDefault: "desc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
    });

    if (!model) {
      throw new NotFoundException("当前没有可用模型");
    }

    return model;
  }

  private async clearDefaultIfNeeded() {
    await this.prisma.aiModel.updateMany({
      where: { isDefault: true },
      data: { isDefault: false },
    });
  }

  private resolveProviderName(providerName: string | undefined, baseUrl: string) {
    if (providerName?.trim()) {
      return providerName.trim();
    }

    if (baseUrl.startsWith("mock://")) {
      return "Mock Provider";
    }

    try {
      const hostname = new URL(baseUrl).hostname.replace(/^www\./, "");
      return hostname || "Custom Provider";
    } catch {
      return "Custom Provider";
    }
  }

  private resolveProviderCode(providerCode: string | undefined, baseUrl: string) {
    if (providerCode?.trim()) {
      return providerCode.trim().toUpperCase();
    }

    if (baseUrl.startsWith("mock://")) {
      return "MOCK";
    }

    try {
      const hostname = new URL(baseUrl).hostname.replace(/^www\./, "");
      const normalized = hostname
        .split(".")[0]
        ?.replace(/[^a-zA-Z0-9]+/g, "_")
        .toUpperCase();
      return normalized || "CUSTOM";
    } catch {
      return "CUSTOM";
    }
  }

  private mapAdminModel(model: {
    id: bigint;
    modelName: string;
    providerName: string;
    providerCode: string;
    baseUrl: string;
    apiKeyEncrypted: string | null;
    modelCode: string;
    status: string;
    sortOrder: number;
    isDefault: boolean;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: Number(model.id),
      modelName: model.modelName,
      providerName: model.providerName,
      providerCode: model.providerCode,
      baseUrl: model.baseUrl,
      modelCode: model.modelCode,
      status: model.status,
      sortOrder: model.sortOrder,
      isDefault: model.isDefault,
      maskedApiKey: maskSecret(decryptText(model.apiKeyEncrypted)),
      createdAt: model.createdAt,
      updatedAt: model.updatedAt,
    };
  }
}
