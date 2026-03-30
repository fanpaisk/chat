import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put, UseGuards } from "@nestjs/common";

import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { RolesGuard } from "../../common/guards/roles.guard";
import type { JwtUser } from "../../common/types/jwt-user.type";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CreateModelDto } from "./dto/create-model.dto";
import { UpdateModelDto } from "./dto/update-model.dto";
import { ModelService } from "./model.service";

@Controller("admin/models")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
export class AdminModelController {
  constructor(private readonly modelService: ModelService) {}

  @Get()
  async getModels() {
    return this.modelService.listAdminModels();
  }

  @Post()
  async createModel(@CurrentUser() user: JwtUser, @Body() dto: CreateModelDto) {
    return this.modelService.createModel(user.sub, dto);
  }

  @Put(":id")
  async updateModel(
    @CurrentUser() user: JwtUser,
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateModelDto,
  ) {
    return this.modelService.updateModel(user.sub, id, dto);
  }

  @Patch(":id/default")
  async setDefaultModel(@CurrentUser() user: JwtUser, @Param("id", ParseIntPipe) id: number) {
    return this.modelService.setDefaultModel(user.sub, id);
  }

  @Delete(":id")
  async deleteModel(@CurrentUser() user: JwtUser, @Param("id", ParseIntPipe) id: number) {
    return this.modelService.deleteModel(user.sub, id);
  }
}
