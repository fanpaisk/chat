import { Module } from "@nestjs/common";

import { RolesGuard } from "../../common/guards/roles.guard";
import { AuthModule } from "../auth/auth.module";
import { MembershipModule } from "../membership/membership.module";
import { PaymentModule } from "../payment/payment.module";
import { AdminAuditController } from "./admin-audit.controller";
import { AdminAuditService } from "./admin-audit.service";
import { AdminController } from "./admin.controller";
import { AdminPaymentConfigController } from "./admin-payment-config.controller";
import { AdminPaymentConfigService } from "./admin-payment-config.service";
import { AdminPlanController } from "./admin-plan.controller";
import { AdminPlanService } from "./admin-plan.service";
import { AdminUserController } from "./admin-user.controller";
import { AdminUserService } from "./admin-user.service";

@Module({
  imports: [AuthModule, MembershipModule, PaymentModule],
  controllers: [
    AdminController,
    AdminAuditController,
    AdminUserController,
    AdminPlanController,
    AdminPaymentConfigController,
  ],
  providers: [
    RolesGuard,
    AdminAuditService,
    AdminUserService,
    AdminPlanService,
    AdminPaymentConfigService,
  ],
  exports: [AdminAuditService],
})
export class AdminModule {}