import { Module } from "@nestjs/common";

import { MembershipController } from "./membership.controller";
import { MembershipPlanService } from "./membership-plan.service";
import { MembershipService } from "./membership.service";

@Module({
  controllers: [MembershipController],
  providers: [MembershipService, MembershipPlanService],
  exports: [MembershipService, MembershipPlanService],
})
export class MembershipModule {}