import { Body, Controller, Get, Headers, Ip, Param, ParseIntPipe, Post, Req, UseGuards } from "@nestjs/common";
import type { Request } from "express";

import { CurrentUser } from "../../common/decorators/current-user.decorator";
import type { JwtUser } from "../../common/types/jwt-user.type";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CreateOrderDto } from "./dto/create-order.dto";
import { PaymentService } from "./payment.service";

@Controller("orders")
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post()
  async createOrder(
    @CurrentUser() user: JwtUser,
    @Body() dto: CreateOrderDto,
    @Req() request: Request,
    @Ip() ip: string,
    @Headers("user-agent") userAgent?: string,
  ) {
    return this.paymentService.createOrder(user.sub, dto, {
      ip: ip || request.ip || null,
      userAgent: userAgent ?? null,
    });
  }

  @Get("my")
  async getMyOrders(@CurrentUser() user: JwtUser) {
    return this.paymentService.listMyOrders(user.sub);
  }

  @Get(":id")
  async getOrder(@CurrentUser() user: JwtUser, @Param("id", ParseIntPipe) id: number) {
    return this.paymentService.getMyOrder(user.sub, id);
  }
}