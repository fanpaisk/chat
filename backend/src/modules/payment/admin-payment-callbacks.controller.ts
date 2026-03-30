import { Controller, Get, Query, UseGuards } from "@nestjs/common";

import { Roles } from "../../common/decorators/roles.decorator";
import { RolesGuard } from "../../common/guards/roles.guard";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { AdminPaymentCallbackQueryDto } from "./dto/admin-payment-callback-query.dto";
import { PaymentService } from "./payment.service";

@Controller("admin/payment-callbacks")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
export class AdminPaymentCallbacksController {
  constructor(private readonly paymentService: PaymentService) {}

  @Get()
  async getCallbacks(@Query() query: AdminPaymentCallbackQueryDto) {
    return this.paymentService.listPaymentCallbacks(query);
  }
}