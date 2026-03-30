import { IsOptional, IsString, MaxLength } from "class-validator";

export class AdminPaymentCallbackQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  orderNo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  gatewayCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  callbackStatus?: string;
}