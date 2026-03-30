import { BadRequestException, Injectable } from "@nestjs/common";
import { createHash } from "crypto";

import { decryptText } from "../../../common/utils/crypto.util";

type PaymentGatewayConfig = {
  id: bigint;
  gatewayCode: string;
  gatewayName: string;
  merchantId: string | null;
  appId: string | null;
  apiKeyEncrypted: string | null;
  apiSecretEncrypted: string | null;
  notifyUrl: string | null;
  returnUrl: string | null;
  extraConfigJson: unknown;
};

type OrderContext = {
  id: bigint;
  orderNo: string;
  amountCent: number;
  subject: string | null;
  body: string | null;
};

@Injectable()
export class PlayOfferGateway {
  async createPayment(config: PaymentGatewayConfig, order: OrderContext) {
    const extraConfig = (config.extraConfigJson ?? {}) as Record<string, unknown>;
    const mockMode = Boolean(extraConfig.mockMode) || !config.merchantId || !config.appId;

    if (mockMode) {
      return {
        gatewayCode: config.gatewayCode,
        paymentChannel: config.gatewayName,
        mockMode: true,
        payUrl: `${config.returnUrl ?? "http://localhost:5173/payment-result"}?orderNo=${order.orderNo}&mock=1`,
        qrCodeText: `MOCK-PAY:${order.orderNo}`,
        rawResponse: {
          mode: "mock",
          orderNo: order.orderNo,
          amountCent: order.amountCent,
        },
      };
    }

    const createOrderUrl = typeof extraConfig.createOrderUrl === "string" ? extraConfig.createOrderUrl : null;
    if (!createOrderUrl) {
      throw new BadRequestException("支付配置缺少 createOrderUrl，当前无法发起真实支付");
    }

    const payload = {
      merchantId: config.merchantId,
      appId: config.appId,
      orderNo: order.orderNo,
      amountCent: order.amountCent,
      amountYuan: (order.amountCent / 100).toFixed(2),
      notifyUrl: config.notifyUrl,
      returnUrl: config.returnUrl,
      subject: order.subject,
      body: order.body,
      apiKey: decryptText(config.apiKeyEncrypted),
      apiSecret: decryptText(config.apiSecretEncrypted),
    };

    const response = await fetch(createOrderUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const rawText = await response.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = { rawText };
    }

    if (!response.ok) {
      throw new BadRequestException(`支付下单失败: ${response.status}`);
    }

    return {
      gatewayCode: config.gatewayCode,
      paymentChannel: config.gatewayName,
      mockMode: false,
      payUrl: parsed.payUrl ?? parsed.url ?? parsed.data?.payUrl ?? null,
      qrCodeText: parsed.qrCodeText ?? parsed.data?.qrCodeText ?? null,
      rawResponse: parsed,
    };
  }

  verifyCallback(config: PaymentGatewayConfig, payload: Record<string, unknown>) {
    const extraConfig = (config.extraConfigJson ?? {}) as Record<string, unknown>;
    const mockMode = Boolean(extraConfig.mockMode) || !config.merchantId || !config.appId;
    if (mockMode) {
      return true;
    }

    if (extraConfig.skipVerify === true) {
      return true;
    }

    const signatureField = typeof extraConfig.signatureField === "string"
      ? extraConfig.signatureField
      : "sign";
    const expectedSignature = payload[signatureField];
    const secret = decryptText(config.apiSecretEncrypted) || decryptText(config.apiKeyEncrypted);

    if (!expectedSignature || !secret) {
      return false;
    }

    const fieldWhitelist = Array.isArray(extraConfig.signFields)
      ? extraConfig.signFields.map((item) => String(item))
      : null;
    const algorithm = String(extraConfig.signAlgorithm ?? "sha256").toLowerCase();

    const signSource = Object.entries(payload)
      .filter(([key, value]) => {
        if (key === signatureField || value === undefined || value === null || value === "") {
          return false;
        }

        return fieldWhitelist ? fieldWhitelist.includes(key) : true;
      })
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${String(value)}`)
      .join("&");

    const content = signSource ? `${signSource}&key=${secret}` : `key=${secret}`;
    const actualSignature = createHash(algorithm === "md5" ? "md5" : "sha256")
      .update(content)
      .digest("hex")
      .toUpperCase();

    return actualSignature === String(expectedSignature).trim().toUpperCase();
  }

  isSuccessStatus(config: PaymentGatewayConfig, payload: Record<string, unknown>) {
    const extraConfig = (config.extraConfigJson ?? {}) as Record<string, unknown>;
    const successStatuses = Array.isArray(extraConfig.successStatuses)
      ? extraConfig.successStatuses.map((item) => String(item).toUpperCase())
      : ["SUCCESS", "PAID"];

    const status = String(
      payload.status ?? payload.trade_status ?? payload.pay_status ?? payload.paymentStatus ?? "",
    ).toUpperCase();

    return successStatuses.includes(status);
  }
}