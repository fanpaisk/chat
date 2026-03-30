import { IsInt, IsOptional, IsString, IsIn, MaxLength, Min } from "class-validator";

export class UpdatePlanDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  planName?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  amountCent?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  durationDays?: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsIn(["ENABLED", "DISABLED"])
  status?: "ENABLED" | "DISABLED";
}