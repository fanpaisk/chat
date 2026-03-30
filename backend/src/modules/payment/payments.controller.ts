import { Body, Controller, Get, Headers, Param, Post, Req, UseGuards } from "@nestjs/common";
import type { Request } from "express";

import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Public } from "../../common/decorators/public.decorator";
import { RawResponse } from "../../common/decorators/raw-response.decorator";
import type { JwtUser } from "../../common/types/jwt-user.type";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CreatePaymentDto } from "./dto/create-payment.dto";
import { MockCompletePaymentDto } from "./dto/mock-complete-payment.dto";
import { PaymentService } from "./payment.service";

@Controller("payments")
export class PaymentsController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post("create")
  @UseGuards(JwtAuthGuard)
  async createPayment(@CurrentUser() user: JwtUser, @Body() dto: CreatePaymentDto) {
    return this.paymentService.createPayment(user.sub, dto);
  }

  @Post("mock-complete")
  @UseGuards(JwtAuthGuard)
  async mockComplete(@CurrentUser() user: JwtUser, @Body() dto: MockCompletePaymentDto) {
    return this.paymentService.mockCompletePayment(user.sub, dto);
  }

  @Public()
  @Get("result/:orderNo")
  async getResult(@Param("orderNo") orderNo: string) {
    return this.paymentService.getPaymentResult(orderNo);
  }

  @Public()
  @Post("callback")
  @RawResponse()
  async callback(@Req() request: Request, @Headers() headers: Record<string, unknown>, @Body() body: Record<string, unknown>) {
    const gatewayCode = String(headers["x-gateway-code"] ?? body.gatewayCode ?? "PLAYOFFER");
    return this.paymentService.handleCallback(gatewayCode, body, headers);
  }
}