import { Controller, Get, UseGuards } from "@nestjs/common";

import { CurrentUser } from "../../common/decorators/current-user.decorator";
import type { JwtUser } from "../../common/types/jwt-user.type";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { UserService } from "./user.service";

@Controller("users")
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get("me")
  async getCurrentUser(@CurrentUser() user: JwtUser) {
    return this.userService.getCurrentUserProfile(user.sub);
  }

  @Get("member-status")
  async getMemberStatus(@CurrentUser() user: JwtUser) {
    return this.userService.getMemberStatus(user.sub);
  }
}