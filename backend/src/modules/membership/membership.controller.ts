import { Controller, Get } from "@nestjs/common";

import { MembershipPlanService } from "./membership-plan.service";

@Controller("plans")
export class MembershipController {
  constructor(private readonly membershipPlanService: MembershipPlanService) {}

  @Get()
  async getPlans() {
    return this.membershipPlanService.getPublicPlans();
  }
}