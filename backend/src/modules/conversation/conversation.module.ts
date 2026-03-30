import { Module } from "@nestjs/common";

import { MemberGuard } from "../../common/guards/member.guard";
import { AuthModule } from "../auth/auth.module";
import { MembershipModule } from "../membership/membership.module";
import { ModelModule } from "../model/model.module";
import { ConversationController } from "./conversation.controller";
import { ConversationService } from "./conversation.service";

@Module({
  imports: [AuthModule, MembershipModule, ModelModule],
  controllers: [ConversationController],
  providers: [ConversationService, MemberGuard],
})
export class ConversationModule {}