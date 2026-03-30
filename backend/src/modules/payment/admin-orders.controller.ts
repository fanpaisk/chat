import { Controller, Get, Param, ParseIntPipe, Query, UseGuards } from "@nestjs/common";

import { Roles } from "../../common/decorators/roles.decorator";
import { RolesGuard } from "../../common/guards/roles.guard";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { AdminOrderQueryDto } from "./dto/admin-order-query.dto";
import { PaymentService } from "./payment.service";

@Controller("admin/orders")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
export class AdminOrdersController {
  constructor(private readonly paymentService: PaymentService) {}

  @Get()
  async getOrders(@Query() query: AdminOrderQueryDto) {
    return this.paymentService.listAdminOrders(query);
  }

  @Get(":id")
  async getOrderDetail(@Param("id", ParseIntPipe) id: number) {
    return this.paymentService.getAdminOrderDetail(id);
  }
}