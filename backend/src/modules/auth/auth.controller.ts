import { Body, Controller, Get, Headers, Ip, Post, Query, Req } from "@nestjs/common";
import type { Request } from "express";

import { Public } from "../../common/decorators/public.decorator";
import { CheckUsernameDto } from "./dto/check-username.dto";
import { LoginDto } from "./dto/login.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import { RegisterDto } from "./dto/register.dto";
import { AuthRateLimitService } from "./auth-rate-limit.service";
import { AuthService } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly authRateLimitService: AuthRateLimitService,
  ) {}

  @Public()
  @Get("check-username")
  async checkUsername(@Query() query: CheckUsernameDto) {
    return this.authService.checkUsername(query.username);
  }

  @Public()
  @Post("register")
  async register(
    @Body() dto: RegisterDto,
    @Req() request: Request,
    @Ip() ip: string,
    @Headers("user-agent") userAgent?: string,
  ) {
    const requestIp = ip || request.ip || null;
    this.authRateLimitService.consume(
      this.authRateLimitService.buildKey("register", requestIp),
      5,
      60 * 60 * 1000,
      "注册请求过于频繁",
    );

    return this.authService.register(dto, {
      ip: requestIp,
      userAgent: userAgent ?? null,
    });
  }

  @Public()
  @Post("login")
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Ip() ip: string,
    @Headers("user-agent") userAgent?: string,
  ) {
    const requestIp = ip || request.ip || null;
    this.authRateLimitService.consume(
      this.authRateLimitService.buildKey("login", requestIp, dto.username),
      10,
      10 * 60 * 1000,
      "登录尝试过于频繁",
    );

    return this.authService.login(dto, {
      ip: requestIp,
      userAgent: userAgent ?? null,
    });
  }

  @Public()
  @Post("refresh")
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshToken(dto.refreshToken);
  }
}