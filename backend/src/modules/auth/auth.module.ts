import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";

import { MembershipModule } from "../membership/membership.module";
import { AuthController } from "./auth.controller";
import { AuthRateLimitService } from "./auth-rate-limit.service";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./guards/jwt-auth.guard";
import { JwtStrategy } from "./strategies/jwt.strategy";

@Module({
  imports: [PassportModule, JwtModule.register({}), MembershipModule],
  controllers: [AuthController],
  providers: [AuthService, AuthRateLimitService, JwtStrategy, JwtAuthGuard],
  exports: [AuthService, AuthRateLimitService, JwtAuthGuard],
})
export class AuthModule {}