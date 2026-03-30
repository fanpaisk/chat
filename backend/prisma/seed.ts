import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminUsername = process.env.ADMIN_USERNAME ?? "admin";
  const adminPassword = process.env.ADMIN_PASSWORD ?? "Admin123456";
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  const admin = await prisma.user.upsert({
    where: { username: adminUsername },
    update: {
      role: "ADMIN",
      accountStatus: "ACTIVE",
      passwordHash,
    },
    create: {
      username: adminUsername,
      passwordHash,
      role: "ADMIN",
      accountStatus: "ACTIVE",
    },
  });

  await prisma.membershipPlan.upsert({
    where: { id: BigInt(1) },
    update: {
      planName: "月卡会员",
      amountCent: 2990,
      durationDays: 30,
      description: "开通 30 天会员对话权限",
      status: "ENABLED",
      sortOrder: 1,
      createdBy: admin.id,
      updatedBy: admin.id,
    },
    create: {
      id: BigInt(1),
      planName: "月卡会员",
      amountCent: 2990,
      durationDays: 30,
      description: "开通 30 天会员对话权限",
      status: "ENABLED",
      sortOrder: 1,
      createdBy: admin.id,
      updatedBy: admin.id,
    },
  });

  await prisma.membershipPlan.upsert({
    where: { id: BigInt(2) },
    update: {
      planName: "季卡会员",
      amountCent: 7990,
      durationDays: 90,
      description: "开通 90 天会员对话权限",
      status: "ENABLED",
      sortOrder: 2,
      createdBy: admin.id,
      updatedBy: admin.id,
    },
    create: {
      id: BigInt(2),
      planName: "季卡会员",
      amountCent: 7990,
      durationDays: 90,
      description: "开通 90 天会员对话权限",
      status: "ENABLED",
      sortOrder: 2,
      createdBy: admin.id,
      updatedBy: admin.id,
    },
  });

  await prisma.aiModel.upsert({
    where: { id: BigInt(1) },
    update: {
      modelName: "默认模拟模型",
      providerName: "Mock Provider",
      providerCode: "MOCK",
      baseUrl: "mock://chat",
      modelCode: "mock-chat-v1",
      status: "ENABLED",
      sortOrder: 1,
      isDefault: true,
      createdBy: admin.id,
      updatedBy: admin.id,
    },
    create: {
      id: BigInt(1),
      modelName: "默认模拟模型",
      providerName: "Mock Provider",
      providerCode: "MOCK",
      baseUrl: "mock://chat",
      modelCode: "mock-chat-v1",
      status: "ENABLED",
      sortOrder: 1,
      isDefault: true,
      createdBy: admin.id,
      updatedBy: admin.id,
    },
  });

  const systemConfigs = [
    {
      configKey: "site_name",
      configValue: "大模型对话系统",
      valueType: "STRING",
      description: "站点名称",
    },
    {
      configKey: "register_enabled",
      configValue: "true",
      valueType: "BOOLEAN",
      description: "是否允许注册",
    },
    {
      configKey: "chat_welcome_message",
      configValue: "欢迎使用大模型对话系统",
      valueType: "STRING",
      description: "默认欢迎语",
    },
  ];

  for (const config of systemConfigs) {
    await prisma.systemConfig.upsert({
      where: { configKey: config.configKey },
      update: {
        configValue: config.configValue,
        valueType: config.valueType,
        description: config.description,
        updatedBy: admin.id,
      },
      create: {
        ...config,
        updatedBy: admin.id,
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });