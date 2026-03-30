import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { decryptText, encryptText, maskSecret } from "../../common/utils/crypto.util";
import { PrismaService } from "../prisma/prisma.service";
import { AdminAuditService } from "./admin-audit.service";
import { UpdatePaymentConfigDto } from "./dto/update-payment-config.dto";

@Injectable()
export class AdminPaymentConfigService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AdminAuditService,
  ) {}

  async getPaymentConfig() {
    const config = await this.prisma.paymentConfig.findFirst({
      orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
    });

    if (!config) {
      return {
        gatewayCode: "PLAYOFFER",
        gatewayName: "PlayOffer",
        merchantId: "",
        appId: "",
        notifyUrl: "",
        returnUrl: "",
        extraConfigJson: {},
        isDefault: true,
        maskedApiKey: null,
        maskedApiSecret: null,
      };
    }

    return {
      id: Number(config.id),
      gatewayCode: config.gatewayCode,
      gatewayName: config.gatewayName,
      merchantId: config.merchantId,
      appId: config.appId,
      notifyUrl: config.notifyUrl,
      returnUrl: config.returnUrl,
      extraConfigJson: config.extraConfigJson ?? {},
      isDefault: config.isDefault,
      status: config.status,
      maskedApiKey: maskSecret(decryptText(config.apiKeyEncrypted)),
      maskedApiSecret: maskSecret(decryptText(config.apiSecretEncrypted)),
      updatedAt: config.updatedAt,
    };
  }

  async upsertPaymentConfig(adminUserId: number, dto: UpdatePaymentConfigDto) {
    const existing = await this.prisma.paymentConfig.findFirst({
      orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
    });

    const nextGatewayCode = dto.gatewayCode ?? existing?.gatewayCode ?? "PLAYOFFER";
    const encryptedApiKey = dto.apiKey !== undefined ? encryptText(dto.apiKey) : existing?.apiKeyEncrypted ?? null;
    const encryptedApiSecret = dto.apiSecret !== undefined ? encryptText(dto.apiSecret) : existing?.apiSecretEncrypted ?? null;
    const extraConfig = (dto.extraConfigJson ?? {}) as Prisma.InputJsonValue;

    const config = existing
      ? await this.prisma.paymentConfig.update({
          where: { id: existing.id },
          data: {
            gatewayCode: nextGatewayCode,
            gatewayName: dto.gatewayName,
            merchantId: dto.merchantId ?? null,
            appId: dto.appId ?? null,
            apiKeyEncrypted: encryptedApiKey,
            apiSecretEncrypted: encryptedApiSecret,
            notifyUrl: dto.notifyUrl ?? null,
            returnUrl: dto.returnUrl ?? null,
            extraConfigJson: extraConfig,
            isDefault: dto.isDefault ?? true,
            status: "ENABLED",
            updatedBy: BigInt(adminUserId),
          },
        })
      : await this.prisma.paymentConfig.create({
          data: {
            gatewayCode: nextGatewayCode,
            gatewayName: dto.gatewayName,
            merchantId: dto.merchantId ?? null,
            appId: dto.appId ?? null,
            apiKeyEncrypted: encryptedApiKey,
            apiSecretEncrypted: encryptedApiSecret,
            notifyUrl: dto.notifyUrl ?? null,
            returnUrl: dto.returnUrl ?? null,
            extraConfigJson: extraConfig,
            isDefault: dto.isDefault ?? true,
            status: "ENABLED",
            createdBy: BigInt(adminUserId),
            updatedBy: BigInt(adminUserId),
          },
        });

    await this.auditService.logOperation({
      adminUserId,
      module: "payment-config",
      action: existing ? "update" : "create",
      targetType: "payment_config",
      targetId: String(config.id),
      detail: {
        gatewayCode: nextGatewayCode,
        gatewayName: dto.gatewayName,
        merchantId: dto.merchantId ?? null,
        appId: dto.appId ?? null,
        notifyUrl: dto.notifyUrl ?? null,
        returnUrl: dto.returnUrl ?? null,
        isDefault: dto.isDefault ?? true,
      },
    });

    return this.getPaymentConfig();
  }
}