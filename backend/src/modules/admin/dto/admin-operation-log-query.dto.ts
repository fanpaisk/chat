import { IsOptional, IsString, MaxLength } from "class-validator";

export class AdminOperationLogQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  module?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  action?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  username?: string;
}