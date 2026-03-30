import { Body, Controller, Get, Param, ParseIntPipe, Post, Put, UseGuards } from "@nestjs/common";

import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { RolesGuard } from "../../common/guards/roles.guard";
import type { JwtUser } from "../../common/types/jwt-user.type";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { AdminPlanService } from "./admin-plan.service";
import { CreatePlanDto } from "./dto/create-plan.dto";
import { UpdatePlanDto } from "./dto/update-plan.dto";

@Controller("admin/plans")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
export class AdminPlanController {
  constructor(private readonly adminPlanService: AdminPlanService) {}

  @Get()
  async getPlans() {
    return this.adminPlanService.listPlans();
  }

  @Post()
  async createPlan(@CurrentUser() user: JwtUser, @Body() dto: CreatePlanDto) {
    return this.adminPlanService.createPlan(user.sub, dto);
  }

  @Put(":id")
  async updatePlan(
    @CurrentUser() user: JwtUser,
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdatePlanDto,
  ) {
    return this.adminPlanService.updatePlan(user.sub, id, dto);
  }
}