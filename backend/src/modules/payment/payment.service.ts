import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { MembershipService } from "../membership/membership.service";
import { PrismaService } from "../prisma/prisma.service";
import { AdminOrderQueryDto } from "./dto/admin-order-query.dto";
import { AdminPaymentCallbackQueryDto } from "./dto/admin-payment-callback-query.dto";
import { CreateOrderDto } from "./dto/create-order.dto";
import { CreatePaymentDto } from "./dto/create-payment.dto";
import { MockCompletePaymentDto } from "./dto/mock-complete-payment.dto";
import { PlayOfferGateway } from "./gateways/playoffer.gateway";

@Injectable()
export class PaymentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membershipService: MembershipService,
    private readonly playOfferGateway: PlayOfferGateway,
  ) {}

  async createOrder(userId: number, dto: CreateOrderDto, meta: { ip: string | null; userAgent: string | null }) {
    const plan = await this.prisma.membershipPlan.findFirst({
      where: {
        id: BigInt(dto.planId),
        status: "ENABLED",
        isDeleted: false,
      },
    });

    if (!plan) {
      throw new NotFoundException("套餐不存在或已停用");
    }

    const paymentConfig = await this.prisma.paymentConfig.findFirst({
      where: { status: "ENABLED" },
      orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
    });

    const order = await this.prisma.paymentOrder.create({
      data: {
        orderNo: this.generateOrderNo(),
        userId: BigInt(userId),
        planId: plan.id,
        paymentConfigId: paymentConfig?.id ?? null,
        amountCent: plan.amountCent,
        status: "PENDING",
        paymentChannel: paymentConfig?.gatewayCode ?? "PLAYOFFER",
        subject: `${plan.planName} 充值订单`,
        body: plan.description ?? `${plan.planName}，有效期 ${plan.durationDays} 天`,
        expireAt: new Date(Date.now() + 30 * 60 * 1000),
        clientIp: meta.ip,
        clientUserAgent: meta.userAgent,
      },
      include: {
        plan: true,
      },
    });

    return this.mapOrder(order);
  }

  async listMyOrders(userId: number) {
    const orders = await this.prisma.paymentOrder.findMany({
      where: { userId: BigInt(userId) },
      include: { plan: true },
      orderBy: { createdAt: "desc" },
    });

    return orders.map((order) => this.mapOrder(order));
  }

  async getMyOrder(userId: number, orderId: number) {
    const order = await this.prisma.paymentOrder.findFirst({
      where: {
        id: BigInt(orderId),
        userId: BigInt(userId),
      },
      include: {
        plan: true,
        paymentConfig: true,
      },
    });

    if (!order) {
      throw new NotFoundException("订单不存在");
    }

    return this.mapOrder(order);
  }

  async createPayment(userId: number, dto: CreatePaymentDto) {
    const order = await this.prisma.paymentOrder.findFirst({
      where: {
        id: BigInt(dto.orderId),
        userId: BigInt(userId),
      },
      include: {
        plan: true,
        paymentConfig: true,
      },
    });

    if (!order) {
      throw new NotFoundException("订单不存在");
    }

    if (order.status === "PAID") {
      return {
        order: this.mapOrder(order),
        payment: {
          alreadyPaid: true,
        },
      };
    }

    const paymentConfig = order.paymentConfig ?? await this.prisma.paymentConfig.findFirst({
      where: { status: "ENABLED" },
      orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
    });

    if (!paymentConfig) {
      throw new BadRequestException("尚未配置支付网关");
    }

    const paymentSession = await this.playOfferGateway.createPayment(paymentConfig, {
      id: order.id,
      orderNo: order.orderNo,
      amountCent: order.amountCent,
      subject: order.subject,
      body: order.body,
    });

    const updatedOrder = await this.prisma.paymentOrder.update({
      where: { id: order.id },
      data: {
        paymentConfigId: paymentConfig.id,
        paymentChannel: paymentSession.paymentChannel,
        extraDataJson: {
          createPaymentResponse: paymentSession.rawResponse,
          mockMode: paymentSession.mockMode,
          payUrl: paymentSession.payUrl,
          qrCodeText: paymentSession.qrCodeText,
        } as Prisma.InputJsonValue,
      },
      include: { plan: true },
    });

    return {
      order: this.mapOrder(updatedOrder),
      payment: {
        gatewayCode: paymentSession.gatewayCode,
        paymentChannel: paymentSession.paymentChannel,
        mockMode: paymentSession.mockMode,
        payUrl: paymentSession.payUrl,
        qrCodeText: paymentSession.qrCodeText,
      },
    };
  }

  async getPaymentResult(orderNo: string) {
    const order = await this.prisma.paymentOrder.findUnique({
      where: { orderNo },
      include: { plan: true, user: true },
    });

    if (!order) {
      throw new NotFoundException("订单不存在");
    }

    return {
      ...this.mapOrder(order),
      userId: Number(order.userId),
      username: order.user.username,
      isMember: this.membershipService.isEligibleForChat(order.user),
      memberExpireAt: order.user.memberExpireAt,
    };
  }

  async mockCompletePayment(userId: number, dto: MockCompletePaymentDto) {
    const order = await this.prisma.paymentOrder.findFirst({
      where: {
        id: BigInt(dto.orderId),
        userId: BigInt(userId),
      },
      include: {
        paymentConfig: true,
      },
    });

    if (!order) {
      throw new NotFoundException("订单不存在");
    }

    const callbackPayload = {
      orderNo: order.orderNo,
      amountCent: order.amountCent,
      status: "SUCCESS",
      trade_no: `MOCK-${order.orderNo}`,
      mock: true,
    };

    await this.handleCallback(order.paymentConfig?.gatewayCode ?? "PLAYOFFER", callbackPayload, {
      "x-mock-callback": "true",
    });

    return this.getPaymentResult(order.orderNo);
  }

  async handleCallback(gatewayCode: string | undefined, body: Record<string, unknown>, headers: Record<string, unknown>) {
    const orderNo = String(body.orderNo ?? body.order_no ?? body.out_trade_no ?? body.outTradeNo ?? "");
    const thirdPartyOrderNo = String(body.trade_no ?? body.tradeNo ?? body.transactionId ?? "");

    if (!orderNo) {
      throw new BadRequestException("回调缺少订单号");
    }

    const order = await this.prisma.paymentOrder.findUnique({
      where: { orderNo },
      include: { paymentConfig: true, plan: true, user: true },
    });

    const callbackLog = await this.prisma.paymentCallback.create({
      data: {
        orderId: order?.id ?? null,
        orderNo,
        thirdPartyOrderNo: thirdPartyOrderNo || null,
        gatewayCode: gatewayCode ?? order?.paymentConfig?.gatewayCode ?? "PLAYOFFER",
        callbackStatus: "RECEIVED",
        requestHeadersJson: headers as Prisma.InputJsonValue,
        requestBodyRaw: JSON.stringify(body),
      },
    });

    if (!order) {
      await this.prisma.paymentCallback.update({
        where: { id: callbackLog.id },
        data: {
          callbackStatus: "FAILED",
          errorMessage: "订单不存在",
          processedAt: new Date(),
        },
      });
      throw new NotFoundException("订单不存在");
    }

    const paymentConfig = order.paymentConfig ?? await this.prisma.paymentConfig.findFirst({
      where: { status: "ENABLED" },
      orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
    });

    if (!paymentConfig) {
      throw new BadRequestException("支付配置不存在");
    }

    const verifyPassed = this.playOfferGateway.verifyCallback(paymentConfig, body);
    if (!verifyPassed) {
      await this.prisma.paymentCallback.update({
        where: { id: callbackLog.id },
        data: {
          callbackStatus: "REJECTED",
          verifyResult: "FAIL",
          errorMessage: "回调验签失败",
          processedAt: new Date(),
        },
      });
      throw new ForbiddenException("回调验签失败");
    }

    const amountCent = this.resolveCallbackAmountCent(body, order.amountCent);
    if (amountCent !== order.amountCent) {
      await this.prisma.paymentCallback.update({
        where: { id: callbackLog.id },
        data: {
          callbackStatus: "FAILED",
          verifyResult: "PASS",
          errorMessage: "回调金额与订单金额不一致",
          processedAt: new Date(),
        },
      });
      throw new BadRequestException("回调金额异常");
    }

    const isSuccess = this.playOfferGateway.isSuccessStatus(paymentConfig, body);
    if (!isSuccess) {
      await this.prisma.paymentCallback.update({
        where: { id: callbackLog.id },
        data: {
          callbackStatus: "FAILED",
          verifyResult: "PASS",
          errorMessage: "回调状态不是成功状态",
          processedAt: new Date(),
        },
      });
      return "ignored";
    }

    if (order.status !== "PAID") {
      await this.prisma.paymentOrder.update({
        where: { id: order.id },
        data: {
          status: "PAID",
          paidAt: new Date(),
          paymentChannel: paymentConfig.gatewayName,
          thirdPartyOrderNo: thirdPartyOrderNo || order.thirdPartyOrderNo,
          extraDataJson: {
            ...((order.extraDataJson as Record<string, unknown> | null) ?? {}),
            callbackPayload: body,
          } as Prisma.InputJsonValue,
        },
      });

      await this.membershipService.activateMembershipByPaidOrder(order.id);
    }

    await this.prisma.paymentCallback.update({
      where: { id: callbackLog.id },
      data: {
        callbackStatus: "PROCESSED",
        verifyResult: "PASS",
        responseBodyRaw: "success",
        processedAt: new Date(),
      },
    });

    return "success";
  }

  async listAdminOrders(query: AdminOrderQueryDto) {
    const orders = await this.prisma.paymentOrder.findMany({
      where: {
        orderNo: query.orderNo
          ? {
              contains: query.orderNo,
            }
          : undefined,
        status: query.status
          ? {
              equals: query.status,
            }
          : undefined,
        user: query.username
          ? {
              username: {
                contains: query.username,
              },
            }
          : undefined,
      },
      include: { plan: true, user: true },
      orderBy: { createdAt: "desc" },
    });

    return orders.map((order) => ({
      ...this.mapOrder(order),
      username: order.user.username,
    }));
  }

  async getAdminOrderDetail(orderId: number) {
    const order = await this.prisma.paymentOrder.findUnique({
      where: { id: BigInt(orderId) },
      include: {
        plan: true,
        user: true,
        paymentConfig: true,
        callbacks: {
          orderBy: {
            receivedAt: "desc",
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException("订单不存在");
    }

    return {
      ...this.mapOrder(order),
      username: order.user.username,
      planDescription: order.plan.description,
      subject: order.subject,
      body: order.body,
      paymentConfig: order.paymentConfig
        ? {
            id: Number(order.paymentConfig.id),
            gatewayCode: order.paymentConfig.gatewayCode,
            gatewayName: order.paymentConfig.gatewayName,
            notifyUrl: order.paymentConfig.notifyUrl,
            returnUrl: order.paymentConfig.returnUrl,
            status: order.paymentConfig.status,
          }
        : null,
      callbacks: order.callbacks.map((callback) => this.mapCallback(callback)),
    };
  }

  async listPaymentCallbacks(query: AdminPaymentCallbackQueryDto) {
    const callbacks = await this.prisma.paymentCallback.findMany({
      where: {
        orderNo: query.orderNo
          ? {
              contains: query.orderNo,
            }
          : undefined,
        gatewayCode: query.gatewayCode
          ? {
              contains: query.gatewayCode,
            }
          : undefined,
        callbackStatus: query.callbackStatus
          ? {
              equals: query.callbackStatus,
            }
          : undefined,
      },
      include: {
        paymentOrder: {
          include: {
            user: true,
          },
        },
      },
      orderBy: {
        receivedAt: "desc",
      },
      take: 200,
    });

    return callbacks.map((callback) => ({
      ...this.mapCallback(callback),
      username: callback.paymentOrder?.user.username ?? null,
      orderStatus: callback.paymentOrder?.status ?? null,
    }));
  }

  private generateOrderNo() {
    const now = new Date();
    const parts = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
      String(now.getHours()).padStart(2, "0"),
      String(now.getMinutes()).padStart(2, "0"),
      String(now.getSeconds()).padStart(2, "0"),
      String(now.getMilliseconds()).padStart(3, "0"),
      String(Math.floor(1000 + Math.random() * 9000)),
    ];
    return parts.join("");
  }

  private resolveCallbackAmountCent(payload: Record<string, unknown>, fallbackAmountCent: number) {
    const directCent = payload.amountCent ?? payload.amount_cent ?? payload.total_fee;
    if (directCent !== undefined && directCent !== null && directCent !== "") {
      const value = Number(directCent);
      if (Number.isFinite(value)) {
        return Math.round(value);
      }
    }

    const yuanValue = payload.amount ?? payload.total_amount ?? payload.payAmount;
    if (yuanValue !== undefined && yuanValue !== null && yuanValue !== "") {
      const raw = String(yuanValue).trim();
      const numericValue = Number(raw);
      if (Number.isFinite(numericValue)) {
        if (raw.includes(".")) {
          return Math.round(numericValue * 100);
        }

        if (Math.round(numericValue) === fallbackAmountCent) {
          return Math.round(numericValue);
        }

        return Math.round(numericValue * 100);
      }
    }

    return fallbackAmountCent;
  }

  private mapCallback(callback: {
    id: bigint;
    orderId: bigint | null;
    orderNo: string | null;
    thirdPartyOrderNo: string | null;
    gatewayCode: string | null;
    callbackStatus: string;
    verifyResult: string | null;
    requestHeadersJson: Prisma.JsonValue | null;
    requestBodyRaw: string | null;
    responseBodyRaw: string | null;
    errorMessage: string | null;
    receivedAt: Date;
    processedAt: Date | null;
  }) {
    return {
      id: Number(callback.id),
      orderId: callback.orderId ? Number(callback.orderId) : null,
      orderNo: callback.orderNo,
      thirdPartyOrderNo: callback.thirdPartyOrderNo,
      gatewayCode: callback.gatewayCode,
      callbackStatus: callback.callbackStatus,
      verifyResult: callback.verifyResult,
      requestHeadersJson: callback.requestHeadersJson ?? null,
      requestBodyRaw: callback.requestBodyRaw,
      responseBodyRaw: callback.responseBodyRaw,
      errorMessage: callback.errorMessage,
      receivedAt: callback.receivedAt,
      processedAt: callback.processedAt,
    };
  }

  private mapOrder(order: {
    id: bigint;
    orderNo: string;
    userId: bigint;
    planId: bigint;
    plan?: { planName: string } | null;
    amountCent: number;
    currency: string;
    status: string;
    paymentChannel: string | null;
    thirdPartyOrderNo: string | null;
    paidAt: Date | null;
    expireAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    extraDataJson?: Prisma.JsonValue | null;
  }) {
    return {
      id: Number(order.id),
      orderNo: order.orderNo,
      userId: Number(order.userId),
      planId: Number(order.planId),
      planName: order.plan?.planName ?? null,
      amountCent: order.amountCent,
      currency: order.currency,
      status: order.status,
      paymentChannel: order.paymentChannel,
      thirdPartyOrderNo: order.thirdPartyOrderNo,
      paidAt: order.paidAt,
      expireAt: order.expireAt,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      extraDataJson: order.extraDataJson ?? null,
    };
  }
}