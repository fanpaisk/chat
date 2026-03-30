import { Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module";
import { MembershipModule } from "../membership/membership.module";
import { AdminPaymentCallbacksController } from "./admin-payment-callbacks.controller";
import { AdminOrdersController } from "./admin-orders.controller";
import { OrdersController } from "./orders.controller";
import { PaymentsController } from "./payments.controller";
import { PlayOfferGateway } from "./gateways/playoffer.gateway";
import { PaymentService } from "./payment.service";

@Module({
  imports: [AuthModule, MembershipModule],
  controllers: [OrdersController, PaymentsController, AdminOrdersController, AdminPaymentCallbacksController],
  providers: [PaymentService, PlayOfferGateway],
  exports: [PaymentService],
})
export class PaymentModule {}