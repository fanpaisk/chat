import { IsOptional, IsString, MaxLength } from "class-validator";

export class AdminOrderQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  orderNo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  username?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  status?: string;
}