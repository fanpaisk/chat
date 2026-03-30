import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";

import { AdminModule } from "./modules/admin/admin.module";
import { AuthModule } from "./modules/auth/auth.module";
import { ConversationModule } from "./modules/conversation/conversation.module";
import { MembershipModule } from "./modules/membership/membership.module";
import { ModelModule } from "./modules/model/model.module";
import { PaymentModule } from "./modules/payment/payment.module";
import { PrismaModule } from "./modules/prisma/prisma.module";
import { UserModule } from "./modules/user/user.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env.local", ".env"],
    }),
    PrismaModule,
    MembershipModule,
    AuthModule,
    UserModule,
    ModelModule,
    ConversationModule,
    PaymentModule,
    AdminModule,
  ],
})
export class AppModule {}