import { Body, Controller, Get, Param, ParseIntPipe, Patch, Query, UseGuards } from "@nestjs/common";

import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { RolesGuard } from "../../common/guards/roles.guard";
import type { JwtUser } from "../../common/types/jwt-user.type";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { GrantMemberDto } from "./dto/grant-member.dto";
import { UpdateUserRoleDto } from "./dto/update-user-role.dto";
import { UpdateUserStatusDto } from "./dto/update-user-status.dto";
import { AdminUserService } from "./admin-user.service";

@Controller("admin/users")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
export class AdminUserController {
  constructor(private readonly adminUserService: AdminUserService) {}

  @Get()
  async getUsers(@Query("keyword") keyword?: string) {
    return this.adminUserService.listUsers(keyword);
  }

  @Patch(":id/role")
  async updateRole(
    @CurrentUser() user: JwtUser,
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateUserRoleDto,
  ) {
    return this.adminUserService.updateUserRole(user.sub, id, dto.role);
  }

  @Patch(":id/status")
  async updateStatus(
    @CurrentUser() user: JwtUser,
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.adminUserService.updateUserStatus(user.sub, id, dto.accountStatus);
  }

  @Patch(":id/member")
  async grantMembership(
    @CurrentUser() user: JwtUser,
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: GrantMemberDto,
  ) {
    return this.adminUserService.grantMembership(user.sub, id, dto.durationDays, dto.remark);
  }
}