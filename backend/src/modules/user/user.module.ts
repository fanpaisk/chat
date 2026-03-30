import { Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module";
import { MembershipModule } from "../membership/membership.module";
import { UserController } from "./user.controller";
import { UserService } from "./user.service";

@Module({
  imports: [MembershipModule, AuthModule],
  controllers: [UserController],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule {}