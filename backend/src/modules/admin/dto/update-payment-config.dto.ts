import { IsBoolean, IsObject, IsOptional, IsString, MaxLength } from "class-validator";

export class UpdatePaymentConfigDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  gatewayCode?: string;

  @IsString()
  @MaxLength(128)
  gatewayName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  merchantId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  appId?: string;

  @IsOptional()
  @IsString()
  apiKey?: string;

  @IsOptional()
  @IsString()
  apiSecret?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  notifyUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  returnUrl?: string;

  @IsOptional()
  @IsObject()
  extraConfigJson?: Record<string, unknown>;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}