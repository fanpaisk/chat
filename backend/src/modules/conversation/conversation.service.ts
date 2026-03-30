import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { decryptText } from "../../common/utils/crypto.util";
import { MembershipService } from "../membership/membership.service";
import { ModelService } from "../model/model.service";
import { PrismaService } from "../prisma/prisma.service";
import { ChatDto } from "./dto/chat.dto";
import { CreateConversationDto } from "./dto/create-conversation.dto";

@Injectable()
export class ConversationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly modelService: ModelService,
    private readonly membershipService: MembershipService,
  ) {}

  async createConversation(userId: number, dto: CreateConversationDto) {
    const model = dto.modelId
      ? await this.modelService.getEnabledModelById(BigInt(dto.modelId))
      : await this.modelService.getDefaultEnabledModel();

    const conversation = await this.prisma.conversation.create({
      data: {
        userId: BigInt(userId),
        title: dto.title?.trim() || "新对话",
        modelId: model.id,
        status: "ACTIVE",
      },
    });

    return this.mapConversation(conversation);
  }

  async listConversations(userId: number) {
    const conversations = await this.prisma.conversation.findMany({
      where: {
        userId: BigInt(userId),
        status: { not: "DELETED" },
      },
      orderBy: [{ lastMessageAt: "desc" }, { updatedAt: "desc" }],
    });

    return conversations.map((item) => this.mapConversation(item));
  }

  async getMessages(userId: number, conversationId: number) {
    await this.ensureOwnership(userId, conversationId);

    const messages = await this.prisma.conversationMessage.findMany({
      where: { conversationId: BigInt(conversationId) },
      orderBy: { seq: "asc" },
    });

    return messages.map((item) => ({
      id: Number(item.id),
      conversationId: Number(item.conversationId),
      modelId: item.modelId ? Number(item.modelId) : null,
      role: item.role,
      content: item.content,
      seq: item.seq,
      roundNo: item.roundNo,
      createdAt: item.createdAt,
    }));
  }

  async deleteConversation(userId: number, conversationId: number) {
    await this.ensureOwnership(userId, conversationId);

    const conversation = await this.prisma.conversation.update({
      where: { id: BigInt(conversationId) },
      data: {
        status: "DELETED",
        deletedAt: new Date(),
      },
    });

    return this.mapConversation(conversation);
  }

  async chat(userId: number, conversationId: number, dto: ChatDto) {
    const conversation = await this.ensureOwnership(userId, conversationId);
    const user = await this.prisma.user.findUnique({ where: { id: BigInt(userId) } });

    if (!user) {
      throw new NotFoundException("用户不存在");
    }

    if (!this.membershipService.isEligibleForChat(user)) {
      throw new ForbiddenException("当前账号不是会员，无法使用聊天功能");
    }

    const model = dto.modelId
      ? await this.modelService.getEnabledModelById(BigInt(dto.modelId))
      : conversation.modelId
        ? await this.modelService.getEnabledModelById(conversation.modelId)
        : await this.modelService.getDefaultEnabledModel();

    const latestMessage = await this.prisma.conversationMessage.findFirst({
      where: { conversationId: conversation.id },
      orderBy: { seq: "desc" },
    });

    const nextSeq = latestMessage ? latestMessage.seq + 1 : 1;
    const nextRoundNo = latestMessage?.roundNo ? latestMessage.roundNo + 1 : 1;

    const userMessage = await this.prisma.conversationMessage.create({
      data: {
        conversationId: conversation.id,
        userId: BigInt(userId),
        modelId: model.id,
        role: "user",
        content: dto.content,
        seq: nextSeq,
        roundNo: nextRoundNo,
      },
    });

    const title = conversation.title === "新对话"
      ? dto.content.slice(0, 20)
      : conversation.title;

    await this.prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        title,
        modelId: model.id,
        messageCount: { increment: 1 },
        lastMessageAt: userMessage.createdAt,
      },
    });

    const contextMessages = await this.prisma.conversationMessage.findMany({
      where: {
        conversationId: conversation.id,
        roundNo: {
          gte: Math.max(1, nextRoundNo - 4),
          lte: nextRoundNo,
        },
      },
      orderBy: { seq: "asc" },
    });

    const modelInput = contextMessages.map((message) => ({
      role: message.role,
      content: message.content,
    }));

    let completionResult: {
      content: string;
      httpStatus: number | null;
      latencyMs: number;
      requestPayload: Record<string, unknown>;
      responsePayload: Prisma.JsonValue | null;
    };

    try {
      completionResult = await this.generateAssistantReply(model, modelInput, dto.content);
    } catch (error) {
      await this.prisma.aiCallLog.create({
        data: {
          userId: BigInt(userId),
          conversationId: conversation.id,
          messageId: userMessage.id,
          modelId: model.id,
          providerCode: model.providerCode,
          requestPayloadJson: {
            modelName: model.modelName,
            contextMessages: modelInput,
          } as Prisma.InputJsonValue,
          responsePayloadJson: {
            error: error instanceof Error ? error.message : "模型调用失败",
          } as Prisma.InputJsonValue,
          httpStatus: error instanceof HttpException ? error.getStatus() : null,
          successFlag: false,
          errorCode: "MODEL_CALL_FAILED",
          errorMessage: error instanceof Error ? error.message : "模型调用失败",
        },
      });
      throw error;
    }

    const assistantMessage = await this.prisma.$transaction(async (tx) => {
      const createdAssistantMessage = await tx.conversationMessage.create({
        data: {
          conversationId: conversation.id,
          userId: BigInt(userId),
          modelId: model.id,
          role: "assistant",
          content: completionResult.content,
          seq: nextSeq + 1,
          roundNo: nextRoundNo,
        },
      });

      await tx.conversation.update({
        where: { id: conversation.id },
        data: {
          title,
          modelId: model.id,
          messageCount: { increment: 1 },
          lastMessageAt: createdAssistantMessage.createdAt,
        },
      });

      await tx.aiCallLog.create({
        data: {
          userId: BigInt(userId),
          conversationId: conversation.id,
          messageId: userMessage.id,
          modelId: model.id,
          providerCode: model.providerCode,
          requestPayloadJson: completionResult.requestPayload as Prisma.InputJsonValue,
          responsePayloadJson: completionResult.responsePayload as Prisma.InputJsonValue | undefined,
          httpStatus: completionResult.httpStatus,
          successFlag: true,
          latencyMs: completionResult.latencyMs,
        },
      });

      return createdAssistantMessage;
    });

    return {
      conversation: {
        ...this.mapConversation({
          ...conversation,
          title,
          modelId: model.id,
          lastMessageAt: assistantMessage.createdAt,
          messageCount: conversation.messageCount + 2,
        }),
      },
      userMessage: this.mapMessage(userMessage),
      assistantMessage: this.mapMessage(assistantMessage),
      contextWindowRounds: 5,
      model: {
        id: Number(model.id),
        modelName: model.modelName,
        providerCode: model.providerCode,
      },
    };
  }

  private async ensureOwnership(userId: number, conversationId: number) {
    const conversation = await this.prisma.conversation.findFirst({
      where: {
        id: BigInt(conversationId),
        userId: BigInt(userId),
        status: { not: "DELETED" },
      },
    });

    if (!conversation) {
      throw new NotFoundException("会话不存在");
    }

    return conversation;
  }

  private async generateAssistantReply(
    model: {
      providerCode: string;
      modelName: string;
      baseUrl: string;
      apiKeyEncrypted: string | null;
      modelCode: string;
      temperature: Prisma.Decimal | null;
      maxOutputTokens: number | null;
      timeoutMs: number;
      extraConfigJson: Prisma.JsonValue | null;
    },
    contextMessages: Array<{ role: string; content: string }>,
    latestPrompt: string,
  ) {
    if (model.providerCode.toUpperCase() === "MOCK" || model.baseUrl.startsWith("mock://")) {
      return {
        content: `【${model.modelName}】已收到你的消息：${latestPrompt}\n\n当前上下文条数：${contextMessages.length}，服务端已按最近 5 轮对话进行上下文控制。`,
        httpStatus: 200,
        latencyMs: 0,
        requestPayload: {
          model: model.modelCode,
          messages: contextMessages,
          mock: true,
        },
        responsePayload: {
          mock: true,
        } as Prisma.JsonValue,
      };
    }

    const apiKey = decryptText(model.apiKeyEncrypted)?.trim();
    if (!apiKey) {
      throw new BadRequestException("当前模型未配置 API Key");
    }

    const endpoint = this.resolveChatCompletionEndpoint(model.baseUrl);
    const requestBody: Record<string, unknown> = {
      model: model.modelCode,
      messages: contextMessages,
      stream: false,
    };

    if (model.temperature !== null) {
      requestBody.temperature = Number(model.temperature);
    }

    if (model.maxOutputTokens !== null) {
      requestBody.max_tokens = model.maxOutputTokens;
    }

    const extraConfig = (model.extraConfigJson ?? {}) as Record<string, unknown>;
    if (typeof extraConfig.enable_thinking === "boolean") {
      requestBody.enable_thinking = extraConfig.enable_thinking;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), model.timeoutMs || 60000);
    const startedAt = Date.now();

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      const rawText = await response.text();
      const latencyMs = Date.now() - startedAt;
      let payload: Record<string, unknown> | null = null;

      try {
        payload = rawText ? JSON.parse(rawText) as Record<string, unknown> : null;
      } catch {
        payload = rawText ? { rawText } : null;
      }

      if (!response.ok) {
        const errorMessage = this.extractProviderErrorMessage(payload, rawText);
        throw new BadGatewayException(`模型调用失败(${response.status})：${errorMessage}`);
      }

      const content = this.extractAssistantContent(payload);
      if (!content) {
        throw new BadGatewayException("模型响应中没有可用回复内容");
      }

      return {
        content,
        httpStatus: response.status,
        latencyMs,
        requestPayload: requestBody,
        responsePayload: payload as Prisma.JsonValue | null,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      if (error instanceof Error && error.name === "AbortError") {
        throw new BadGatewayException(`模型请求超时，已超过 ${model.timeoutMs || 60000}ms`);
      }

      throw new BadGatewayException(error instanceof Error ? error.message : "模型调用失败");
    } finally {
      clearTimeout(timeout);
    }
  }

  private resolveChatCompletionEndpoint(baseUrl: string) {
    const normalizedBaseUrl = baseUrl.trim();

    if (!/^https?:\/\//i.test(normalizedBaseUrl)) {
      throw new BadRequestException("当前模型 Base URL 不是有效的 HTTP 地址");
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(normalizedBaseUrl);
    } catch {
      throw new BadRequestException("当前模型 Base URL 格式不正确");
    }

    const trimmedPath = parsedUrl.pathname.replace(/\/+$/, "");
    if (trimmedPath.endsWith("/chat/completions")) {
      return parsedUrl.toString();
    }

    parsedUrl.pathname = `${trimmedPath}/chat/completions`;
    return parsedUrl.toString();
  }

  private extractProviderErrorMessage(payload: Record<string, unknown> | null, rawText: string) {
    if (payload?.error && typeof payload.error === "object") {
      const errorObject = payload.error as Record<string, unknown>;
      if (typeof errorObject.message === "string" && errorObject.message.trim()) {
        return errorObject.message.trim();
      }
    }

    if (typeof payload?.message === "string" && payload.message.trim()) {
      return payload.message.trim();
    }

    if (rawText.trim()) {
      return rawText.slice(0, 300);
    }

    return "请求失败";
  }

  private extractAssistantContent(payload: Record<string, unknown> | null) {
    const choices = Array.isArray(payload?.choices) ? payload.choices : [];
    const firstChoice = choices[0] as Record<string, unknown> | undefined;
    const message = firstChoice?.message as Record<string, unknown> | undefined;
    const content = message?.content;

    if (typeof content === "string" && content.trim()) {
      return content;
    }

    if (Array.isArray(content)) {
      const textParts = content
        .map((item) => {
          if (typeof item === "string") {
            return item;
          }

          if (item && typeof item === "object") {
            const part = item as Record<string, unknown>;
            if (typeof part.text === "string") {
              return part.text;
            }
          }

          return "";
        })
        .filter(Boolean);

      if (textParts.length > 0) {
        return textParts.join("\n");
      }
    }

    if (typeof payload?.output_text === "string" && payload.output_text.trim()) {
      return payload.output_text;
    }

    return null;
  }

  private mapConversation(conversation: {
    id: bigint;
    title: string;
    modelId: bigint | null;
    status: string;
    messageCount: number;
    lastMessageAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: Number(conversation.id),
      title: conversation.title,
      modelId: conversation.modelId ? Number(conversation.modelId) : null,
      status: conversation.status,
      messageCount: conversation.messageCount,
      lastMessageAt: conversation.lastMessageAt,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
    };
  }

  private mapMessage(message: {
    id: bigint;
    conversationId: bigint;
    modelId: bigint | null;
    role: string;
    content: string;
    seq: number;
    roundNo: number | null;
    createdAt: Date;
  }) {
    return {
      id: Number(message.id),
      conversationId: Number(message.conversationId),
      modelId: message.modelId ? Number(message.modelId) : null,
      role: message.role,
      content: message.content,
      seq: message.seq,
      roundNo: message.roundNo,
      createdAt: message.createdAt,
    };
  }
}
