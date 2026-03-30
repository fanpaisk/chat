import { Controller, Get, Query, UseGuards } from "@nestjs/common";

import { Roles } from "../../common/decorators/roles.decorator";
import { RolesGuard } from "../../common/guards/roles.guard";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { AdminOperationLogQueryDto } from "./dto/admin-operation-log-query.dto";
import { AdminAuditService } from "./admin-audit.service";

@Controller("admin/operation-logs")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
export class AdminAuditController {
  constructor(private readonly adminAuditService: AdminAuditService) {}

  @Get()
  async getOperationLogs(@Query() query: AdminOperationLogQueryDto) {
    return this.adminAuditService.listOperations(query);
  }
}