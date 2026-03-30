import { Body, Controller, Get, Put, UseGuards } from "@nestjs/common";

import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { RolesGuard } from "../../common/guards/roles.guard";
import type { JwtUser } from "../../common/types/jwt-user.type";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { AdminPaymentConfigService } from "./admin-payment-config.service";
import { UpdatePaymentConfigDto } from "./dto/update-payment-config.dto";

@Controller("admin/payment-config")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
export class AdminPaymentConfigController {
  constructor(private readonly adminPaymentConfigService: AdminPaymentConfigService) {}

  @Get()
  async getPaymentConfig() {
    return this.adminPaymentConfigService.getPaymentConfig();
  }

  @Put()
  async updatePaymentConfig(@CurrentUser() user: JwtUser, @Body() dto: UpdatePaymentConfigDto) {
    return this.adminPaymentConfigService.upsertPaymentConfig(user.sub, dto);
  }
}